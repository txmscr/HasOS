"""Abfallkalender: Abfuhrtermine des ZAW Darmstadt-Dieburg.

Der ZAW stellt seine Termine (wie in der App "ZAW Abfall-App") über eine öffentliche
JSON-Schnittstelle bereit: Orte, Straßen je Ort, Abfallarten und Termine je Abfuhrbezirk
(``area_id``). Ein Abfall-Eintrag merkt sich Ort und Straße samt ihren IDs und fragt die
Termine zweimal am Tag ab.
"""

from __future__ import annotations

import logging
from dataclasses import dataclass
from datetime import date, timedelta
from typing import Any

import aiohttp
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.helpers.device_registry import DeviceEntryType, DeviceInfo
from homeassistant.helpers.update_coordinator import DataUpdateCoordinator, UpdateFailed
from homeassistant.util import dt as dt_util

from .const import (
    CONF_ABFALL_AREA_ID,
    CONF_ABFALL_ARTEN,
    CONF_ABFALL_CITY_ID,
    CONF_ABFALL_ORT,
    CONF_ABFALL_STRASSE,
    DOMAIN,
)

_LOGGER = logging.getLogger(__name__)

ZAW_API = "https://zaw.jumomind.com/mmapp/api.php"
ZAW_NAME = "ZAW Darmstadt-Dieburg"
UPDATE_INTERVAL = timedelta(hours=12)
_TIMEOUT = aiohttp.ClientTimeout(total=30)

# Kurze Namen für Kalender und Sensoren; der ZAW-Titel steht in der Beschreibung.
KURZNAMEN = {
    "ZAW_BIO": "Biotonne",
    "ZAW_GELB": "Gelber Sack",
    "ZAW_PAP": "Papier",
    "ZAW_REST_2W": "Restmüll",
    "ZAW_REST_W": "Restmüll Container",
    "ZAW_SCHAD": "Schadstoffmobil",
}
ICONS = {
    "ZAW_BIO": "mdi:leaf",
    "ZAW_GELB": "mdi:recycle",
    "ZAW_PAP": "mdi:newspaper-variant-outline",
    "ZAW_REST_2W": "mdi:trash-can",
    "ZAW_REST_W": "mdi:trash-can-outline",
    "ZAW_SCHAD": "mdi:biohazard",
}
DEFAULT_ICON = "mdi:delete-empty"


class AbfallError(Exception):
    """Der ZAW war nicht erreichbar oder hat Unerwartetes geliefert."""


@dataclass(frozen=True, slots=True)
class Abfallart:
    """Eine Abfallart des ZAW (z. B. ZAW_BIO)."""

    key: str
    titel: str
    farbe: str | None
    standard_aus: bool

    @property
    def name(self) -> str:
        return KURZNAMEN.get(self.key) or self.titel

    @property
    def icon(self) -> str:
        return ICONS.get(self.key, DEFAULT_ICON)


@dataclass(frozen=True, slots=True)
class Abholung:
    """Ein Abfuhrtermin."""

    tag: date
    art: str  # key der Abfallart


@dataclass(slots=True)
class AbfallDaten:
    arten: dict[str, Abfallart]
    termine: list[Abholung]


def _farbe(value: Any) -> str | None:
    text = str(value or "").strip().lstrip("#")
    if len(text) == 6 and all(c in "0123456789abcdefABCDEF" for c in text):
        return f"#{text.lower()}"
    return None


def parse_arten(raw: Any) -> dict[str, Abfallart]:
    if not isinstance(raw, list):
        raise AbfallError("Abfallarten: keine Liste")
    arten: dict[str, Abfallart] = {}
    for item in raw:
        if not isinstance(item, dict) or not item.get("name"):
            continue
        key = str(item["name"])
        arten[key] = Abfallart(
            key=key,
            titel=str(item.get("title") or key),
            farbe=_farbe(item.get("color")),
            standard_aus=bool(int(item.get("default_off") or 0)),
        )
    return arten


def parse_termine(raw: Any) -> list[Abholung]:
    if not isinstance(raw, list):
        raise AbfallError("Termine: keine Liste")
    termine: set[Abholung] = set()
    for item in raw:
        if not isinstance(item, dict):
            continue
        try:
            tag = date.fromisoformat(str(item.get("day")))
        except ValueError:
            continue
        if item.get("trash_name"):
            termine.add(Abholung(tag=tag, art=str(item["trash_name"])))
    return sorted(termine, key=lambda t: (t.tag, t.art))


def normalize(text: str | None) -> str:
    """Für den Vergleich von Straßen: "Hauptstraße" = "hauptstr." = "Hauptstrasse"."""
    value = (text or "").casefold().strip().replace("ß", "ss")
    for long in ("strasse", "str."):
        value = value.replace(long, "str")
    return " ".join(value.replace("-", " ").split())


class ZawClient:
    """Die öffentliche Termin-Schnittstelle des ZAW Darmstadt-Dieburg."""

    def __init__(self, session: aiohttp.ClientSession) -> None:
        self._session = session

    async def _get(self, **params: Any) -> Any:
        try:
            async with self._session.get(
                ZAW_API,
                params={k: str(v) for k, v in params.items()},
                timeout=_TIMEOUT,
                headers={"Accept": "application/json"},
            ) as resp:
                resp.raise_for_status()
                return await resp.json(content_type=None)
        except (aiohttp.ClientError, TimeoutError, ValueError) as err:
            raise AbfallError(str(err) or type(err).__name__) from err

    async def orte(self) -> list[dict[str, Any]]:
        """[{"id", "name", "area_id", "has_streets"}], nach Name sortiert."""
        raw = await self._get(r="cities_web")
        if not isinstance(raw, list):
            raise AbfallError("Orte: keine Liste")
        orte = [o for o in raw if isinstance(o, dict) and o.get("id") and o.get("name")]
        return sorted(orte, key=lambda o: normalize(o["name"]))

    async def strassen(self, city_id: str) -> list[dict[str, Any]]:
        """[{"id", "name", "area_id"}], nach Name sortiert."""
        raw = await self._get(r="streets", city_id=city_id)
        if not isinstance(raw, list):
            raise AbfallError("Straßen: keine Liste")
        strassen = [s for s in raw if isinstance(s, dict) and s.get("name")]
        return sorted(strassen, key=lambda s: normalize(s["name"]))

    async def daten(self, city_id: str, area_id: str) -> AbfallDaten:
        arten = parse_arten(await self._get(r="trash", city_id=city_id, area_id=area_id))
        termine = parse_termine(
            await self._get(r="dates/0", city_id=city_id, area_id=area_id, ws=3)
        )
        return AbfallDaten(arten=arten, termine=termine)


def gewaehlte_arten(entry: ConfigEntry, daten: AbfallDaten) -> set[str]:
    """Die Abfallarten, die Kalender und Sensoren zeigen.

    Ohne Auswahl in den Optionen: alle, die der ZAW nicht selbst ausblendet (z. B. die
    wöchentlichen Restmüll-Container).
    """
    gewaehlt = entry.options.get(CONF_ABFALL_ARTEN)
    if isinstance(gewaehlt, list):
        return set(gewaehlt)
    return {key for key, art in daten.arten.items() if not art.standard_aus}


class AbfallCoordinator(DataUpdateCoordinator[AbfallDaten]):
    """Holt die Termine eines Abfuhrbezirks zweimal am Tag."""

    def __init__(self, hass: HomeAssistant, entry: ConfigEntry) -> None:
        super().__init__(
            hass,
            _LOGGER,
            config_entry=entry,
            name=f"{DOMAIN}_abfall",
            update_interval=UPDATE_INTERVAL,
        )
        self.entry = entry
        self.client = ZawClient(async_get_clientsession(hass))
        # Termine von heute bleiben bis Mitternacht, auch wenn der ZAW sie nicht mehr liefert.
        self._heute: list[Abholung] = []

    async def _async_update_data(self) -> AbfallDaten:
        data = self.entry.data
        try:
            daten = await self.client.daten(data[CONF_ABFALL_CITY_ID], data[CONF_ABFALL_AREA_ID])
        except AbfallError as err:
            raise UpdateFailed(f"ZAW nicht erreichbar: {err}") from err
        heute = dt_util.now().date()
        alte = [t for t in self._heute if t.tag == heute and t not in daten.termine]
        daten.termine = sorted([*alte, *daten.termine], key=lambda t: (t.tag, t.art))
        self._heute = [t for t in daten.termine if t.tag == heute]
        return daten

    @property
    def ort(self) -> str:
        teile = (self.entry.data.get(CONF_ABFALL_STRASSE), self.entry.data.get(CONF_ABFALL_ORT))
        return ", ".join(t for t in teile if t)

    def sichtbare_termine(self) -> list[Abholung]:
        if not self.data:
            return []
        arten = gewaehlte_arten(self.entry, self.data)
        return [t for t in self.data.termine if t.art in arten]

    def art(self, key: str) -> Abfallart:
        if self.data and key in self.data.arten:
            return self.data.arten[key]
        return Abfallart(key=key, titel=KURZNAMEN.get(key, key), farbe=None, standard_aus=False)

    @property
    def device_info(self) -> DeviceInfo:
        return DeviceInfo(
            identifiers={(DOMAIN, f"abfall_{self.entry.entry_id}")},
            name="Abfall",
            manufacturer=ZAW_NAME,
            model="Abfallkalender",
            entry_type=DeviceEntryType.SERVICE,
            configuration_url="https://www.zaw-online.de",
        )


def tage_bis(tag: date) -> int:
    return (tag - dt_util.now().date()).days


def tage_text(tage: int) -> str:
    if tage == 0:
        return "Heute"
    if tage == 1:
        return "Morgen"
    if tage == 2:
        return "Übermorgen"
    return f"In {tage} Tagen"
