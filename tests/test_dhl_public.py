"""DHL without an API key: the public lookup of dhl.de (unofficial, synthetic answers)."""

import re
from datetime import date

import aiohttp
import pytest
from aioresponses import aioresponses

from custom_components.hasos.carriers import build_carriers
from custom_components.hasos.carriers.base import (
    CarrierUnavailable,
    NotFound,
    ParseError,
    RateLimited,
)
from custom_components.hasos.carriers.dhl import (
    DHL_PUBLIC_URL,
    DHL_URL,
    DhlCarrier,
    parse_dhl_public,
)
from custom_components.hasos.models import ParcelStatus

NUMBER = "00340999999999999901"
PUBLIC = re.compile(re.escape(DHL_PUBLIC_URL) + r"\?.*")
API = re.compile(re.escape(DHL_URL) + r"\?.*")


def _answer(progress=3, delivered=False, events=None, delivery=None, **extra):
    details = {
        "sendungsverlauf": {
            "status": extra.pop("text", "Die Sendung wurde im Start-Paketzentrum bearbeitet."),
            "datumAktuellerStatus": "2026-12-18T18:30:00+01:00",
            "fortschritt": progress,
            "maximalFortschritt": 5,
            "events": events
            if events is not None
            else [
                {"datum": "2026-12-17T20:00:00+01:00",
                 "status": "Die Auftragsdaten wurden elektronisch übermittelt."},
                {"datum": "2026-12-18T18:30:00+01:00", "ort": "Beispielstadt",
                 "status": "Die Sendung wurde im Start-Paketzentrum bearbeitet."},
            ],
        },
        "istZugestellt": delivered,
        "zustellung": delivery or {},
        **extra,
    }
    return {"sendungen": [{"id": NUMBER, "hasCompleteDetails": True,
                           "sendungsdetails": details}], "rateLimited": False}


def test_in_transit():
    r = parse_dhl_public(_answer())
    assert r.status is ParcelStatus.IN_TRANSIT
    assert r.location == "Beispielstadt"
    assert [e.text for e in r.events][0].startswith("Die Sendung wurde im Start")
    assert r.events[0].timestamp > r.events[1].timestamp  # newest first


def test_out_for_delivery_with_window():
    r = parse_dhl_public(_answer(
        progress=4, text="Die Sendung wurde in das Zustellfahrzeug geladen.",
        delivery={"zustellzeitfensterVon": "2026-12-19T10:00:00+01:00",
                  "zustellzeitfensterBis": "2026-12-19T12:00:00+01:00"},
    ))
    assert r.status is ParcelStatus.OUT_FOR_DELIVERY
    assert r.eta_date == date(2026, 12, 19)
    assert r.eta_from.hour == 10 and r.eta_to.hour == 12


def test_delivered():
    r = parse_dhl_public(_answer(progress=5, delivered=True,
                                 text="Die Sendung wurde erfolgreich zugestellt."))
    assert r.status is ParcelStatus.DELIVERED
    assert r.delivered_at is not None and r.eta_date is None


def test_pickup_at_packstation():
    r = parse_dhl_public(_answer(
        progress=5, text="Die Sendung liegt in der Packstation 123 zur Abholung bereit.",
        delivery={"abholcodeAvailable": True},
    ))
    assert r.status is ParcelStatus.AWAITING_PICKUP
    assert r.pickup_point == "Packstation 123"


@pytest.mark.parametrize(
    ("progress", "status"),
    [(0, ParcelStatus.PRE_TRANSIT), (1, ParcelStatus.PRE_TRANSIT),
     (2, ParcelStatus.IN_TRANSIT)],
)
def test_progress(progress, status):
    assert parse_dhl_public(_answer(progress=progress, text="Bearbeitet")).status is status


def test_problem_and_return():
    r = parse_dhl_public(_answer(text="Der Empfänger wurde nicht angetroffen."))
    assert r.status is ParcelStatus.EXCEPTION
    r = parse_dhl_public(_answer(retoure=True, text="Rücksendung"))
    assert r.status is ParcelStatus.EXCEPTION


def test_not_found_rate_limited_and_odd_answers():
    with pytest.raises(NotFound):
        parse_dhl_public({"sendungen": [{"id": NUMBER, "sendungNichtGefunden": True,
                                         "sendungsdetails": {"sendungsverlauf": {}}}]})
    with pytest.raises(NotFound):
        parse_dhl_public({"sendungen": [{"id": NUMBER}]})
    with pytest.raises(RateLimited):
        parse_dhl_public({"rateLimited": True, "sendungen": []})
    with pytest.raises(ParseError):
        parse_dhl_public({"sendungen": []})
    with pytest.raises(ParseError):
        parse_dhl_public([])


async def test_no_key_asks_the_public_lookup_like_a_browser():
    with aioresponses() as m:
        m.get(PUBLIC, payload=_answer())
        async with aiohttp.ClientSession() as session:
            carrier = DhlCarrier(session, None, public=True)
            assert carrier.configured and carrier.keyless
            result = await carrier.fetch(NUMBER, "10115")
        assert result.status is ParcelStatus.IN_TRANSIT
        [(method, url)] = list(m.requests)
        assert url.query["piececode"] == NUMBER and url.query["zip"] == "10115"
        headers = m.requests[(method, url)][0].kwargs["headers"]
        assert "Mozilla" in headers["User-Agent"] and "DHL-API-Key" not in headers


async def test_public_lookup_errors():
    async def fetch(status, **kw):
        with aioresponses() as m:
            m.get(PUBLIC, status=status, **kw)
            async with aiohttp.ClientSession() as session:
                return await DhlCarrier(session, None, public=True).fetch(NUMBER, None)

    with pytest.raises(NotFound):
        await fetch(404)
    with pytest.raises(RateLimited):
        await fetch(429)
    with pytest.raises(CarrierUnavailable):
        await fetch(403, body="Access Denied")
    with pytest.raises(ParseError):
        await fetch(200, body="<html>Wartung</html>")


async def test_rejected_key_falls_back_to_the_public_lookup():
    with aioresponses() as m:
        m.get(API, status=401)
        m.get(PUBLIC, payload=_answer(), repeat=True)
        async with aiohttp.ClientSession() as session:
            carrier = DhlCarrier(session, "bad", public=True)
            assert not carrier.keyless
            assert (await carrier.fetch(NUMBER, None)).status is ParcelStatus.IN_TRANSIT
            assert carrier.keyless
            # the key is not tried again
            assert (await carrier.fetch(NUMBER, None)).status is ParcelStatus.IN_TRANSIT
        assert sum(1 for (_, url) in m.requests if str(url).startswith(DHL_URL)) == 1


async def test_build_carriers_uses_the_public_lookup():
    async with aiohttp.ClientSession() as session:
        assert build_carriers(session, None)["dhl"].configured
