"""Abfallkalender: Abfuhrtermine vieler Entsorger als Kalender und Sensoren.

Zwei Quellen:

* **Jumomind**: Viele Entsorger (z. B. ZAW Darmstadt-Dieburg, MyMüll.de mit vielen Städten
  und Kreisen) nutzen dieselbe öffentliche JSON-Schnittstelle: Orte, Straßen je Ort,
  Abfallarten und Termine je Abfuhrbezirk (``area_id``). Ein Eintrag merkt sich
  Entsorger, Ort, Straße und ihre IDs.
* **iCal**: Für alle anderen Entsorger die Adresse ihres Kalender-Exports (.ics).

Die Termine werden zweimal am Tag abgefragt.
"""

from __future__ import annotations

import hashlib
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

from .abfall_ical import parse_ical, webcal_zu_https
from .const import (
    CONF_ABFALL_ANBIETER,
    CONF_ABFALL_AREA_ID,
    CONF_ABFALL_ARTEN,
    CONF_ABFALL_CITY_ID,
    CONF_ABFALL_ORT,
    CONF_ABFALL_STRASSE,
    CONF_ABFALL_URL,
    DOMAIN,
)

_LOGGER = logging.getLogger(__name__)

UPDATE_INTERVAL = timedelta(hours=12)
_TIMEOUT = aiohttp.ClientTimeout(total=30)
ICAL = "ical"
# Einträge aus v2.1.0 haben keinen Entsorger gespeichert: das war immer der ZAW.
DEFAULT_ANBIETER = "zaw"
# Wie weit eine Wiederholung im iCal-Kalender ausgerollt wird.
ICAL_TAGE = 400
_MAX_ICAL_BYTES = 5_000_000

# Entsorger mit der Jumomind-Schnittstelle: Kürzel -> (Anzeigename, Webseite).
JUMOMIND: dict[str, tuple[str, str]] = {
    "zaw": ("ZAW Darmstadt-Dieburg", "https://www.zaw-online.de"),
    "aoe": ("Landkreis Altötting", "https://www.lra-aoe.de"),
    "lka": ("Landkreis Aurich (MKW Großefehn)", "https://mkw-grossefehn.de"),
    "hom": ("Bad Homburg v. d. Höhe", "https://www.bad-homburg.de"),
    "bdg": ("Barnim (Kreiswerke Barnim)", "https://www.kreiswerke-barnim.de"),
    "zac": ("Celle (ZAC)", "https://www.zacelle.de"),
    "ben": ("Grafschaft Bentheim", "https://awb.grafschaft-bentheim.de"),
    "hat": ("Hattersheim am Main", "https://www.hattersheim.de"),
    "hox": ("Kreis Höxter", "https://abfallservice.kreis-hoexter.de"),
    "ingol": ("Ingolstadt (INKB)", "https://www.in-kb.de"),
    "enwi": ("Landkreis Harz (enwi)", "https://www.enwi-hz.de"),
    "kbl": ("Langen (KBL)", "https://www.kbl-langen.de"),
    "lue": ("Lübbecke", "https://www.luebbecke.de"),
    "mkk": ("Main-Kinzig-Kreis", "https://abfall-mkk.de"),
    "sbm": ("Minden", "https://www.minden.de"),
    "mymuell": (
        "MyMüll.de (viele Orte, z. B. Darmstadt, Ulm, Flensburg, Neumünster, Salzgitter, "
        "Wilhelmshaven, LK Aschaffenburg, Biberach, Eichstätt, Friesland, Leer, Mettmann, "
        "Paderborn)",
        "https://www.mymuell.de",
    ),
    "esn": ("Neustadt an der Weinstraße", "https://www.neustadt.eu"),
    "ksr": ("Recklinghausen (KSR)", "https://www.zbh-ksr.de"),
    "rhe": ("Rhein-Hunsrück Entsorgung", "https://www.rh-entsorgung.de"),
    "ros": ("Rosbach v. d. Höhe", "https://www.rosbach-hessen.de"),
    "udg": ("Uckermark (UDG)", "https://www.udg-uckermark.de"),
    "wol": ("Wolfenbüttel (ALW)", "https://www.alw-wf.de"),
}
_API = "https://{service}.jumomind.com/mmapp/api.php"

# Kurze Namen und Symbole je Abfallart, erkannt an Stichworten im Titel des Entsorgers.
# Reihenfolge zählt: das erste passende Stichwort gewinnt.
_ARTEN: tuple[tuple[tuple[str, ...], str, str], ...] = (
    (("schadstoff", "problemabfall", "sondermüll"), "Schadstoffmobil", "mdi:biohazard"),
    (("weihnacht", "tannenbaum", "christbaum"), "Weihnachtsbäume", "mdi:pine-tree"),
    (("grünschnitt", "gruenschnitt", "grünabfall", "garten", "laub"), "Grünschnitt",
     "mdi:tree"),
    (("sperr",), "Sperrmüll", "mdi:sofa"),
    (("elektro",), "Elektroschrott", "mdi:television-classic"),
    (("glas",), "Glas", "mdi:bottle-wine"),
    (("bio",), "Biotonne", "mdi:leaf"),
    (("gelb", "wertstoff", "verpackung", "lvp"), "Gelber Sack", "mdi:recycle"),
    (("papier", "pappe", "ppk", "blau"), "Papier", "mdi:newspaper-variant-outline"),
    (("rest", "hausmüll", "grau", "schwarz"), "Restmüll", "mdi:trash-can"),
)
# Die ZAW-Arten aus v2.1.0 behalten ihre Namen (und damit ihre Entitäten).
KURZNAMEN = {
    "ZAW_BIO": "Biotonne",
    "ZAW_GELB": "Gelber Sack",
    "ZAW_PAP": "Papier",
    "ZAW_REST_2W": "Restmüll",
    "ZAW_REST_W": "Restmüll Container",
    "ZAW_SCHAD": "Schadstoffmobil",
}
DEFAULT_ICON = "mdi:delete-empty"
_KURZ = 30


def _erkennen(titel: str) -> tuple[str, str] | None:
    lower = titel.casefold()
    for worte, name, icon in _ARTEN:
        if any(w in lower for w in worte):
            return name, icon
    return None


class AbfallError(Exception):
    """Der Entsorger war nicht erreichbar oder hat Unerwartetes geliefert."""


@dataclass(frozen=True, slots=True)
class Abfallart:
    """Eine Abfallart (z. B. ZAW_BIO, bei iCal der Titel der Termine)."""

    key: str
    titel: str
    farbe: str | None
    standard_aus: bool

    @property
    def name(self) -> str:
        """Kurzer Name für Kalender und Sensor: ein kurzer Titel bleibt, wie er ist."""
        if self.key in KURZNAMEN:
            return KURZNAMEN[self.key]
        if len(self.titel) <= _KURZ:
            return self.titel
        erkannt = _erkennen(self.titel)
        return erkannt[0] if erkannt else self.titel

    @property
    def icon(self) -> str:
        erkannt = _erkennen(self.titel)
        return erkannt[1] if erkannt else DEFAULT_ICON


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
        try:
            aus = bool(int(item.get("default_off") or 0))
        except (TypeError, ValueError):
            aus = False
        arten[key] = Abfallart(
            key=key,
            titel=str(item.get("title") or key),
            farbe=_farbe(item.get("color")),
            standard_aus=aus,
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


def anbieter_name(key: str) -> str:
    if key == ICAL:
        return "iCal-Kalender"
    return JUMOMIND.get(key, (key, ""))[0]


class JumomindClient:
    """Die öffentliche Termin-Schnittstelle eines Jumomind-Entsorgers."""

    def __init__(self, session: aiohttp.ClientSession, service: str = DEFAULT_ANBIETER) -> None:
        if service not in JUMOMIND:
            raise AbfallError(f"Unbekannter Entsorger: {service}")
        self._session = session
        self._url = _API.format(service=service)

    async def _get(self, **params: Any) -> Any:
        try:
            async with self._session.get(
                self._url,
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
        """[{"id", "name", "area_id", "houseNumbers"?}], nach Name sortiert."""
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


def hausnummern(strasse: dict[str, Any]) -> list[tuple[str, str]]:
    """(Hausnummer, area_id) einer Straße, die in mehreren Bezirken liegt; sonst leer."""
    raw = strasse.get("houseNumbers")
    if not isinstance(raw, list):
        return []
    paare = [
        (str(p[0]).strip(), str(p[1]))
        for p in raw
        if isinstance(p, (list, tuple)) and len(p) >= 2 and str(p[0]).strip()
    ]
    if len({area for _, area in paare}) < 2:
        return []
    return paare


class IcalClient:
    """Ein Abfuhrkalender als iCal-Adresse."""

    def __init__(self, session: aiohttp.ClientSession, url: str) -> None:
        self._session = session
        self._url = webcal_zu_https(url)

    async def daten(self) -> AbfallDaten:
        try:
            async with self._session.get(self._url, timeout=_TIMEOUT) as resp:
                resp.raise_for_status()
                body = await resp.content.read(_MAX_ICAL_BYTES + 1)
        except (aiohttp.ClientError, TimeoutError, ValueError) as err:
            # Die Adresse kann die Anschrift enthalten: nie in Fehlertext oder Log.
            raise AbfallError(type(err).__name__) from err
        if len(body) > _MAX_ICAL_BYTES:
            raise AbfallError("iCal-Datei zu groß")
        heute = dt_util.now().date()
        try:
            eintraege = parse_ical(
                body.decode("utf-8", errors="replace"), heute + timedelta(days=ICAL_TAGE)
            )
        except ValueError as err:
            raise AbfallError(str(err)) from err
        termine = sorted(
            {Abholung(tag=tag, art=titel) for tag, titel in eintraege if tag >= heute},
            key=lambda t: (t.tag, t.art),
        )
        arten = {
            titel: Abfallart(key=titel, titel=titel, farbe=None, standard_aus=False)
            for _, titel in eintraege
        }
        return AbfallDaten(arten=arten, termine=termine)


def url_id(url: str) -> str:
    """Kurze ID einer iCal-Adresse für die unique_id (die Adresse selbst bleibt privat)."""
    return hashlib.sha256(webcal_zu_https(url).encode()).hexdigest()[:16]


def gewaehlte_arten(entry: ConfigEntry, daten: AbfallDaten) -> set[str]:
    """Die Abfallarten, die Kalender und Sensoren zeigen.

    Ohne Auswahl in den Optionen: alle, die der Entsorger nicht selbst ausblendet (z. B.
    beim ZAW die wöchentlichen Restmüll-Container).
    """
    gewaehlt = entry.options.get(CONF_ABFALL_ARTEN)
    if isinstance(gewaehlt, list):
        return set(gewaehlt)
    return {key for key, art in daten.arten.items() if not art.standard_aus}


def entry_anbieter(entry: ConfigEntry) -> str:
    return str(entry.data.get(CONF_ABFALL_ANBIETER) or DEFAULT_ANBIETER)


class AbfallCoordinator(DataUpdateCoordinator[AbfallDaten]):
    """Holt die Termine eines Abfall-Eintrags zweimal am Tag."""

    def __init__(self, hass: HomeAssistant, entry: ConfigEntry) -> None:
        super().__init__(
            hass,
            _LOGGER,
            config_entry=entry,
            name=f"{DOMAIN}_abfall",
            update_interval=UPDATE_INTERVAL,
        )
        self.entry = entry
        self.anbieter = entry_anbieter(entry)
        self._session = async_get_clientsession(hass)
        # Termine von heute bleiben bis Mitternacht, auch wenn die Quelle sie nicht mehr liefert.
        self._heute: list[Abholung] = []

    async def _hole(self) -> AbfallDaten:
        data = self.entry.data
        if self.anbieter == ICAL:
            return await IcalClient(self._session, data[CONF_ABFALL_URL]).daten()
        client = JumomindClient(self._session, self.anbieter)
        return await client.daten(data[CONF_ABFALL_CITY_ID], data[CONF_ABFALL_AREA_ID])

    async def _async_update_data(self) -> AbfallDaten:
        try:
            daten = await self._hole()
        except AbfallError as err:
            raise UpdateFailed(f"{anbieter_name(self.anbieter)} nicht erreichbar: {err}") from err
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
        webseite = JUMOMIND.get(self.anbieter, ("", ""))[1]
        return DeviceInfo(
            identifiers={(DOMAIN, f"abfall_{self.entry.entry_id}")},
            name="Abfall",
            manufacturer=anbieter_name(self.anbieter),
            model="Abfallkalender",
            entry_type=DeviceEntryType.SERVICE,
            configuration_url=webseite or None,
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
