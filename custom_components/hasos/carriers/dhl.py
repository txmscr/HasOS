"""DHL via the official Shipment Tracking – Unified API, or without a key via the
public tracking page of dhl.de (the JSON its "Sendungsverfolgung" loads).

The public lookup is no official API: DHL may change or block it at any time. It is only
used while no key is set (or DHL rejects the key), asked as seldom as every other carrier,
and a change of its format shows as an error of this one carrier, never more.
"""

from __future__ import annotations

import logging
import re
from datetime import date, datetime
from typing import Any

import aiohttp

from ..const import MAX_EVENTS
from ..models import ParcelStatus, TrackingEvent, TrackingResult
from .base import (
    BERLIN,
    AuthError,
    Carrier,
    CarrierUnavailable,
    Match,
    MissingCredentials,
    NotFound,
    ParseError,
    RateLimited,
    plain_text,
)

_LOGGER = logging.getLogger(__name__)

DHL_URL = "https://api-eu.dhl.com/track/shipments"
DHL_PUBLIC_URL = "https://www.dhl.de/int-verfolgen/data/search"
# The public lookup answers a browser only (a client without one is kept waiting).
_PUBLIC_HEADERS = {
    "Accept": "application/json, text/plain, */*",
    "Accept-Language": "de-DE,de;q=0.9",
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
        "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
    ),
}
_PROBE_NUMBER = "00340000000000000000"
_TIMEOUT = aiohttp.ClientTimeout(total=20)

_CODE_MAP = {
    "pre-transit": ParcelStatus.PRE_TRANSIT,
    "transit": ParcelStatus.IN_TRANSIT,
    "delivered": ParcelStatus.DELIVERED,
    "failure": ParcelStatus.EXCEPTION,
    "unknown": ParcelStatus.UNKNOWN,
}

_SHORT_CODE_MAP = {
    "ZU": ParcelStatus.DELIVERED,
    "PO": ParcelStatus.OUT_FOR_DELIVERY,
    "VA": ParcelStatus.PRE_TRANSIT,
    "EE": ParcelStatus.IN_TRANSIT,
    "AA": ParcelStatus.IN_TRANSIT,
}
_COUNTRIES = {"deutschland", "germany"}


def _ts(value: str | None) -> datetime | None:
    if not value:
        return None
    parsed = datetime.fromisoformat(value)
    return parsed if parsed.tzinfo else parsed.replace(tzinfo=BERLIN)


def _estimate(value: Any) -> tuple[date | None, datetime | None]:
    """Day (in German time) and moment of one estimate value.

    DHL sends a bare day ("2026-10-05") or a timestamp; a bare day has no moment.
    Anything unreadable is ignored: an estimate is optional and may be missing anyway.
    """
    if not isinstance(value, str):
        return None, None
    text = value.strip()
    try:
        if len(text) == 10:
            return date.fromisoformat(text), None
        parsed = datetime.fromisoformat(text)
    except ValueError:
        return None, None
    moment = parsed.replace(tzinfo=BERLIN) if parsed.tzinfo is None else parsed.astimezone(BERLIN)
    return moment.date(), moment


def _eta(shipment: dict[str, Any]) -> tuple[date | None, datetime | None, datetime | None]:
    """Delivery day and time window of a shipment (each None when DHL names none).

    The window is "estimatedDeliveryTimeFrame"; up to v0.3.16 another key was read, it
    is still accepted. The day is the window's day, else "estimatedTimeOfDelivery".
    """
    frame = shipment.get("estimatedDeliveryTimeFrame")
    if not isinstance(frame, dict) or not frame:
        frame = shipment.get("estimatedTimeOfDeliveryTimeFrame")
    if not isinstance(frame, dict):
        frame = {}
    from_day, eta_from = _estimate(frame.get("estimatedFrom"))
    to_day, eta_to = _estimate(frame.get("estimatedThrough"))
    day, _ = _estimate(shipment.get("estimatedTimeOfDelivery"))
    return from_day or to_day or day, eta_from, eta_to


def _text(value: Any) -> str:
    """A text of DHL's answer as plain text ("" for none); DHL may send HTML (issue #18)."""
    return plain_text(value) if isinstance(value, str) else ""


def _locality(node: dict[str, Any] | None) -> str | None:
    raw = (((node or {}).get("location") or {}).get("address") or {}).get("addressLocality")
    if not isinstance(raw, str):
        return raw
    value = _text(raw)
    for country in ("Deutschland", "Germany"):
        if value.lower().endswith(f", {country.lower()}"):
            value = value[: -len(country) - 2].strip()
            break
    if not value or value.lower() in _COUNTRIES:
        return None
    return value


def _refine(status: ParcelStatus, text: str) -> ParcelStatus:
    lower = text.lower()
    if status is not ParcelStatus.IN_TRANSIT:
        return status
    if "zustellfahrzeug" in lower or "in zustellung" in lower:
        return ParcelStatus.OUT_FOR_DELIVERY
    if "zur abholung bereit" in lower or "abholbereit" in lower:
        return ParcelStatus.AWAITING_PICKUP
    if "zustellbasis" in lower:
        return ParcelStatus.AT_DELIVERY_DEPOT
    return status


def parse_dhl(data: dict[str, Any]) -> TrackingResult:
    """Normalise a Unified API response."""
    try:
        shipment = data["shipments"][0]
        current = shipment["status"]
    except (KeyError, IndexError, TypeError) as err:
        raise ParseError("no shipment in DHL response") from err

    text = _text(current.get("description")) or _text(current.get("status"))
    known = _SHORT_CODE_MAP.get(current.get("status"))
    status = known or _refine(_CODE_MAP.get(current.get("statusCode"), ParcelStatus.UNKNOWN), text)

    eta_date, eta_from, eta_to = _eta(shipment)

    events = [
        TrackingEvent(
            timestamp=_ts(ev.get("timestamp")),
            text=_text(ev.get("description")) or _text(ev.get("status")),
            location=_locality(ev),
        )
        for ev in (shipment.get("events") or [])[:MAX_EVENTS]
        if ev.get("timestamp")
    ]

    return TrackingResult(
        status=status,
        status_text=text or None,
        eta_date=eta_date,
        eta_from=eta_from,
        eta_to=eta_to,
        location=_locality(current),
        pickup_point=_locality(current) if status is ParcelStatus.AWAITING_PICKUP else None,
        pickup_until=None,
        delivered_at=_ts(current.get("timestamp")) if status is ParcelStatus.DELIVERED else None,
        events=events,
    )


# ----- public lookup (no key) -----

_COUNTDOWN_KEY = re.compile(r"CD(\d{2})")


def _stops_away(live: Any) -> tuple[int | None, bool]:
    """Stops of the driver before this parcel, from dhl.de's "liveTracking" block.

    "countdownTextKey": CD01 = one stop; CD02 = the number in "countdown"; CD10..CD50 =
    "more than" that many. DHL fills it only when it knows the recipient's postcode
    ("authorized"); anything else or unreadable is none (the line is optional).
    """
    if not isinstance(live, dict):
        return None, False
    key = live.get("countdownTextKey")
    found = _COUNTDOWN_KEY.fullmatch(key) if isinstance(key, str) else None
    if not found:
        return None, False
    number = int(found.group(1))
    if number == 1:
        return 1, False
    if number == 2:
        count = live.get("countdown")
        if isinstance(count, str) and count.isdigit():
            count = int(count)
        if type(count) is int and count > 0:
            return count, False
        return None, False
    if number % 10 == 0 and 10 <= number <= 50:
        return number, True
    return None, False

_PICKUP_PLACE = re.compile(
    r"\b(Packstation|Postfiliale|Filiale|Paketshop|Paketbox|Poststation)(?:\s+(\d+))?",
    re.IGNORECASE,
)
_PROBLEM = re.compile(
    r"nicht zugestellt|zustellversuch|nicht angetroffen|adresse|anschrift|beschädigt",
    re.IGNORECASE,
)


def _public_ts(value: Any) -> datetime | None:
    if not isinstance(value, str) or not value:
        return None
    try:
        return _ts(value)
    except ValueError:
        return None


def _public_place(value: Any) -> str | None:
    if not isinstance(value, str):
        return None
    text = _text(value)
    if not text or text.lower() in _COUNTRIES:
        return None
    return text


def parse_dhl_public(data: Any) -> TrackingResult:
    """Normalise the answer of dhl.de's public lookup.

    NotFound for a number DHL does not know (yet), RateLimited when it says so,
    ParseError for anything else that is not a shipment.
    """
    if not isinstance(data, dict):
        raise ParseError("no shipment in DHL's public answer")
    if data.get("rateLimited") is True:
        raise RateLimited(None)
    try:
        shipment = data["sendungen"][0]
    except (KeyError, IndexError, TypeError) as err:
        raise ParseError("no shipment in DHL's public answer") from err
    if not isinstance(shipment, dict):
        raise ParseError("no shipment in DHL's public answer")
    details = shipment.get("sendungsdetails")
    history = details.get("sendungsverlauf") if isinstance(details, dict) else None
    if shipment.get("sendungNichtGefunden") or not isinstance(history, dict):
        raise NotFound(str(shipment.get("id") or ""))
    delivery = details.get("zustellung") if isinstance(details.get("zustellung"), dict) else {}
    raw_events = history.get("events") if isinstance(history.get("events"), list) else []
    events = [
        TrackingEvent(
            timestamp=ts,
            text=_text(ev.get("status")),
            location=_public_place(ev.get("ort")),
        )
        for ev in raw_events
        if isinstance(ev, dict) and (ts := _public_ts(ev.get("datum")))
    ]
    events.sort(key=lambda e: e.timestamp, reverse=True)
    text = _text(history.get("status")) or (events[0].text if events else "")
    last_text = events[0].text if events else ""
    both = f"{text} {last_text}"
    progress = history.get("fortschritt")
    top = history.get("maximalFortschritt")
    returning = details.get("retoure") is True or details.get("ruecksendung") is True or any(
        isinstance(ev, dict) and ev.get("ruecksendung") is True for ev in raw_events[-1:]
    )
    pickup = (
        delivery.get("abholcodeAvailable") is True
        or bool(delivery.get("packageStationType"))
        or delivery.get("benachrichtigtInFiliale") is True
        or "abhol" in both.lower()
    )
    if details.get("istZugestellt") is True:
        status = ParcelStatus.DELIVERED
    elif returning:
        status = ParcelStatus.EXCEPTION
    elif pickup:
        status = ParcelStatus.AWAITING_PICKUP
    elif _PROBLEM.search(both):
        status = ParcelStatus.EXCEPTION
    elif isinstance(progress, int) and isinstance(top, int) and top > 0 and progress >= top:
        status = ParcelStatus.DELIVERED
    elif progress == 4:
        status = ParcelStatus.OUT_FOR_DELIVERY
    elif progress in (2, 3):
        status = _refine(ParcelStatus.IN_TRANSIT, both)
    elif progress in (0, 1):
        status = ParcelStatus.PRE_TRANSIT
    else:
        status = _refine(ParcelStatus.IN_TRANSIT if events else ParcelStatus.UNKNOWN, both)
    eta_from = _public_ts(delivery.get("zustellzeitfensterVon"))
    eta_to = _public_ts(delivery.get("zustellzeitfensterBis"))
    eta_day = (eta_from or eta_to).astimezone(BERLIN).date() if (eta_from or eta_to) else None
    place = None
    if status is ParcelStatus.AWAITING_PICKUP:
        for candidate in (last_text, text):
            if found := _PICKUP_PLACE.search(candidate):
                place = " ".join(p for p in found.groups() if p)
                break
    location = next((e.location for e in events if e.location), None)
    stops, stops_min = (
        _stops_away(details.get("liveTracking"))
        if status is ParcelStatus.OUT_FOR_DELIVERY
        else (None, False)
    )
    current = _public_ts(history.get("datumAktuellerStatus"))
    return TrackingResult(
        status=status,
        status_text=text or None,
        eta_date=None if status in (ParcelStatus.DELIVERED, ParcelStatus.AWAITING_PICKUP)
        else eta_day,
        eta_from=eta_from if status is not ParcelStatus.DELIVERED else None,
        eta_to=eta_to if status is not ParcelStatus.DELIVERED else None,
        location=location,
        pickup_point=place,
        pickup_until=None,
        delivered_at=(current or (events[0].timestamp if events else None))
        if status is ParcelStatus.DELIVERED
        else None,
        events=events[:MAX_EVENTS],
        stops_away=stops,
        stops_min=stops_min,
    )


# International shipments: a UPU S10 number issued in Germany ("CQ…DE", "RR…DE"). No other
# carrier's rule takes 13 characters, so it is a sure match. This rule only serves
# "Automatisch" for a number typed in: one of another country ("…AT", "…CH", "…NL", "…BE")
# belongs to that country's post and stays no match. A parcel a DHL mail creates with such
# a number carries "dhl" and is asked at DHL without this rule (issue #34).
_S10 = re.compile(r"[A-Z]{2}\d{9}DE")


class DhlCarrier(Carrier):
    """DHL Germany."""

    key = "dhl"
    name = "DHL"

    def __init__(
        self, session: aiohttp.ClientSession, api_key: str | None, public: bool = False
    ) -> None:
        self._session = session
        self._api_key = api_key
        # Without a key (or with one DHL rejects) the public lookup of dhl.de is asked.
        self._public = public
        self._key_rejected = False

    @property
    def configured(self) -> bool:
        """DHL can be asked: an API key is set, or the public lookup is used."""
        return bool(self._api_key) or self._public

    @property
    def keyless(self) -> bool:
        """The public lookup is used for the next call (no key, or the key was rejected)."""
        return self._public and (not self._api_key or self._key_rejected)

    @staticmethod
    def matches(number: str) -> Match:
        if len(number) == 20 and number.isdigit() and number.startswith("00340"):
            return Match.SURE
        if _S10.fullmatch(number):
            return Match.SURE
        if number.startswith("JJD"):
            return Match.POSSIBLE
        if len(number) == 12 and number.isdigit():
            return Match.POSSIBLE
        return Match.NO

    async def _get(self, params: dict[str, str]) -> aiohttp.ClientResponse:
        if not self._api_key:
            raise MissingCredentials("DHL API key missing")
        try:
            return await self._session.get(
                DHL_URL,
                params=params,
                headers={"DHL-API-Key": self._api_key, "Accept": "application/json"},
                timeout=_TIMEOUT,
            )
        except (TimeoutError, aiohttp.ClientError) as err:
            raise CarrierUnavailable(str(err)) from err

    async def fetch(self, number: str, postcode: str | None) -> TrackingResult:
        if self.keyless:
            return await self._fetch_public(number, postcode)
        try:
            return await self._fetch_api(number, postcode)
        except AuthError:
            if not self._public:
                raise
            self._key_rejected = True
            _LOGGER.warning(
                "DHL rejected the API key; DHL parcels are looked up without a key until "
                "the integration is reloaded"
            )
            return await self._fetch_public(number, postcode)

    async def _fetch_public(self, number: str, postcode: str | None) -> TrackingResult:
        params = {"piececode": number, "language": "de"}
        if postcode:
            params["zip"] = postcode
        try:
            resp = await self._session.get(
                DHL_PUBLIC_URL, params=params, headers=_PUBLIC_HEADERS, timeout=_TIMEOUT
            )
        except (TimeoutError, aiohttp.ClientError) as err:
            raise CarrierUnavailable(str(err)) from err
        async with resp:
            if resp.status == 200:
                try:
                    data = await resp.json(content_type=None)
                except (ValueError, aiohttp.ContentTypeError) as err:
                    raise ParseError("DHL's public lookup returned a non-JSON body") from err
                return parse_dhl_public(data)
            if resp.status == 404:
                raise NotFound(number)
            if resp.status == 429:
                retry = resp.headers.get("Retry-After")
                raise RateLimited(int(retry) if retry and retry.isdigit() else None)
            # 403: blocked (bot protection); like any other failure, tried again later.
            raise CarrierUnavailable(f"DHL public lookup HTTP {resp.status}")

    async def _fetch_api(self, number: str, postcode: str | None) -> TrackingResult:
        # No "service": DHL finds it from the number, and a fixed one ("parcel-de") would
        # turn Express and eCommerce shipments into a 404. No country codes either.
        params = {"trackingNumber": number, "language": "de"}
        if postcode:
            params["recipientPostalCode"] = postcode
        resp = await self._get(params)
        async with resp:
            if resp.status == 200:
                try:
                    data = await resp.json(content_type=None)
                except (ValueError, aiohttp.ContentTypeError) as err:
                    raise ParseError("DHL returned a non-JSON body") from err
                return parse_dhl(data)
            if resp.status == 404:
                raise NotFound(number)
            if resp.status in (401, 403):
                raise AuthError(f"DHL rejected key ({resp.status})")
            if resp.status == 429:
                retry = resp.headers.get("Retry-After")
                raise RateLimited(int(retry) if retry and retry.isdigit() else None)
            raise CarrierUnavailable(f"DHL HTTP {resp.status}")

    async def validate_key(self) -> bool:
        """True if the key is accepted (probe number answers 404 or 200)."""
        resp = await self._get({"trackingNumber": _PROBE_NUMBER, "language": "de"})
        async with resp:
            return resp.status not in (401, 403)
