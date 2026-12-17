"""Abfallkalender (ZAW Darmstadt-Dieburg): Einrichtung, Kalender, Sensoren, Optionen."""

from datetime import timedelta
from unittest.mock import patch

from homeassistant import config_entries
from homeassistant.data_entry_flow import FlowResultType
from homeassistant.util import dt as dt_util
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.hasos.abfall import (
    AbfallDaten,
    AbfallError,
    normalize,
    parse_arten,
    parse_termine,
    tage_text,
)
from custom_components.hasos.const import (
    CONF_ABFALL_ARTEN,
    CONF_TYP,
    DOMAIN,
    TYP_ABFALL,
    parcel_entries,
)

CLIENT = "custom_components.hasos.abfall.ZawClient"
FLOW_CLIENT = "custom_components.hasos.config_flow.ZawClient"

# So liefert der ZAW seine Daten (gekürzt, ausgedachte Adresse).
TRASH = [
    {"title": "Bioabfall", "name": "ZAW_BIO", "_name": "ZAW_BIO", "color": "008d34",
     "default_off": 0},
    {"title": "Gelber Sack", "name": "ZAW_GELB", "_name": "ZAW_GELB", "color": "fecb00",
     "default_off": 0},
    {"title": "Restmüll Container wöchentlich", "name": "ZAW_REST_W", "_name": "ZAW_REST_W",
     "color": "a3a3a3", "default_off": 1},
]
ORTE = [
    {"name": "Musterstadt", "_name": "Musterstadt", "id": "1", "area_id": "0",
     "has_streets": True},
    {"name": "Beispieldorf", "_name": "Beispieldorf", "id": "2", "area_id": "7",
     "has_streets": False},
]
STRASSEN = [
    {"name": "Musterweg", "_name": "Musterweg", "id": "11", "area_id": "3"},
    {"name": "Beispielstr.", "_name": "Beispielstr.", "id": "12", "area_id": "4"},
]


def _dates(today):
    def tag(n):
        return (today + timedelta(n)).isoformat()

    return [
        {"title": "Gelber Sack", "trash_name": "ZAW_GELB", "day": tag(1)},
        {"title": "Bioabfall", "trash_name": "ZAW_BIO", "day": tag(1)},
        {"title": "Restmüll Container wöchentlich", "trash_name": "ZAW_REST_W",
         "day": today.isoformat()},
        {"title": "Bioabfall", "trash_name": "ZAW_BIO", "day": tag(15)},
        {"title": "kaputt", "trash_name": "ZAW_BIO", "day": "kein Datum"},
    ]


def _daten():
    termine = parse_termine(_dates(dt_util.now().date()))
    return AbfallDaten(arten=parse_arten(TRASH), termine=termine)


def _entry(options=None):
    return MockConfigEntry(
        domain=DOMAIN,
        title="Abfallkalender Musterstadt",
        unique_id="zaw_1_3",
        data={CONF_TYP: TYP_ABFALL, "ort": "Musterstadt", "strasse": "Musterweg",
              "city_id": "1", "area_id": "3"},
        options=options or {},
        minor_version=2,
    )


def test_parse():
    arten = parse_arten(TRASH)
    assert arten["ZAW_BIO"].name == "Biotonne"
    assert arten["ZAW_BIO"].farbe == "#008d34"
    assert arten["ZAW_REST_W"].standard_aus
    termine = parse_termine(_dates(dt_util.now().date()))
    assert len(termine) == 4  # der kaputte Eintrag fällt weg
    assert termine == sorted(termine, key=lambda t: (t.tag, t.art))
    assert normalize("Haupt-Straße") == normalize("haupt str.")
    assert tage_text(0) == "Heute" and tage_text(1) == "Morgen" and tage_text(5) == "In 5 Tagen"


async def test_flow_ort_und_strasse(hass):
    with (
        patch(f"{FLOW_CLIENT}.orte", return_value=ORTE),
        patch(f"{FLOW_CLIENT}.strassen", return_value=STRASSEN),
        patch("custom_components.hasos.async_setup_entry", return_value=True),
    ):
        result = await hass.config_entries.flow.async_init(
            DOMAIN, context={"source": config_entries.SOURCE_USER}
        )
        result = await hass.config_entries.flow.async_configure(
            result["flow_id"], {"next_step_id": "abfall"}
        )
        assert result["step_id"] == "abfall"
        result = await hass.config_entries.flow.async_configure(result["flow_id"], {"ort": "1"})
        assert result["step_id"] == "abfall_strasse"
        assert result["description_placeholders"] == {"ort": "Musterstadt"}
        result = await hass.config_entries.flow.async_configure(
            result["flow_id"], {"strasse": "11"}
        )
    assert result["type"] is FlowResultType.CREATE_ENTRY
    assert result["data"] == {CONF_TYP: TYP_ABFALL, "ort": "Musterstadt",
                              "strasse": "Musterweg", "city_id": "1", "area_id": "3"}
    assert result["result"].unique_id == "zaw_1_3"


async def test_flow_ort_ohne_strassen_und_doppelt(hass):
    with (
        patch(f"{FLOW_CLIENT}.orte", return_value=ORTE),
        patch("custom_components.hasos.async_setup_entry", return_value=True),
    ):
        for expected in (FlowResultType.CREATE_ENTRY, FlowResultType.ABORT):
            result = await hass.config_entries.flow.async_init(
                DOMAIN, context={"source": config_entries.SOURCE_USER}
            )
            result = await hass.config_entries.flow.async_configure(
                result["flow_id"], {"next_step_id": "abfall"}
            )
            result = await hass.config_entries.flow.async_configure(
                result["flow_id"], {"ort": "2"}
            )
            assert result["type"] is expected
    assert result["reason"] == "already_configured"


async def test_flow_zaw_nicht_erreichbar(hass):
    with patch(f"{FLOW_CLIENT}.orte", side_effect=AbfallError("weg")):
        result = await hass.config_entries.flow.async_init(
            DOMAIN, context={"source": config_entries.SOURCE_USER}
        )
        result = await hass.config_entries.flow.async_configure(
            result["flow_id"], {"next_step_id": "abfall"}
        )
    assert result["errors"] == {"base": "abfall_cannot_connect"}


async def test_kalender_und_sensoren(hass):
    entry = _entry()
    entry.add_to_hass(hass)
    with patch(f"{CLIENT}.daten", return_value=_daten()):
        assert await hass.config_entries.async_setup(entry.entry_id)
        await hass.async_block_till_done()
    morgen = (dt_util.now().date() + timedelta(1)).isoformat()

    naechste = hass.states.get("sensor.abfall_nachste_abholung")
    assert naechste.state == morgen  # der Container (standardmäßig aus) zählt nicht
    assert naechste.attributes["arten"] == ["Biotonne", "Gelber Sack"]
    assert naechste.attributes["text"] == "Morgen: Biotonne, Gelber Sack"
    bio = hass.states.get("sensor.abfall_biotonne")
    assert bio.state == morgen and bio.attributes["tage"] == 1
    assert bio.attributes["farbe"] == "#008d34"
    assert len(bio.attributes["termine"]) == 2
    assert hass.states.get("sensor.abfall_restmull_container") is None

    result = await hass.services.async_call(
        "calendar", "get_events",
        {"entity_id": "calendar.abfall", "duration": {"days": 30}},
        blocking=True, return_response=True,
    )
    events = result["calendar.abfall"]["events"]
    assert [e["summary"] for e in events] == ["Biotonne", "Gelber Sack", "Biotonne"]
    assert events[0]["start"] == morgen
    assert events[0]["location"] == "Musterweg, Musterstadt"
    # Kein Paket-Eintrag: die Paket-Dienste finden den Abfallkalender nicht.
    assert parcel_entries(hass) == []


async def test_optionen_waehlen_arten(hass):
    entry = _entry()
    entry.add_to_hass(hass)
    with patch(f"{CLIENT}.daten", return_value=_daten()):
        assert await hass.config_entries.async_setup(entry.entry_id)
        await hass.async_block_till_done()
        result = await hass.config_entries.options.async_init(entry.entry_id)
        assert result["step_id"] == "abfall_arten"
        result = await hass.config_entries.options.async_configure(
            result["flow_id"], {CONF_ABFALL_ARTEN: ["ZAW_REST_W"]}
        )
        await hass.async_block_till_done()
    assert result["type"] is FlowResultType.CREATE_ENTRY
    assert entry.options == {CONF_ABFALL_ARTEN: ["ZAW_REST_W"]}
    naechste = hass.states.get("sensor.abfall_nachste_abholung")
    assert naechste.state == dt_util.now().date().isoformat()
    assert naechste.attributes["text"] == "Heute: Restmüll Container"


async def test_zaw_nicht_erreichbar_beim_start(hass):
    entry = _entry()
    entry.add_to_hass(hass)
    with patch(f"{CLIENT}.daten", side_effect=AbfallError("weg")):
        await hass.config_entries.async_setup(entry.entry_id)
        await hass.async_block_till_done()
    assert entry.state is config_entries.ConfigEntryState.SETUP_RETRY


async def test_pakete_und_abfall_nebeneinander(hass):
    """Paket-Dienste und Websocket greifen immer den Paket-Eintrag, nie den Abfallkalender."""
    from custom_components.hasos.diagnostics import async_get_config_entry_diagnostics

    abfall = _entry()
    abfall.add_to_hass(hass)
    pakete = MockConfigEntry(domain=DOMAIN, data={"postcode": "10115"}, minor_version=2)
    pakete.add_to_hass(hass)
    with patch(f"{CLIENT}.daten", return_value=_daten()):
        assert await hass.config_entries.async_setup(abfall.entry_id)  # lädt beide
        await hass.async_block_till_done()
        await hass.services.async_call(
            DOMAIN, "add_parcel", {"number": "00340999999999999901"}, blocking=True
        )
    assert parcel_entries(hass) == [pakete]
    assert "00340999999999999901" in pakete.runtime_data.store.parcels
    assert hass.states.get("calendar.pakete") is not None
    assert hass.states.get("calendar.abfall") is not None
    diag = await async_get_config_entry_diagnostics(hass, abfall)
    assert diag["typ"] == "abfall" and diag["termine"] == 4
    assert "Musterweg" not in str(diag)
    assert await hass.config_entries.async_unload(abfall.entry_id)
