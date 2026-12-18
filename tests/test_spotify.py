"""Spotify-Zusatz der Spotify-Karte: nutzt die Anmeldung der offiziellen Spotify-Integration."""

import json
from datetime import timedelta
from types import SimpleNamespace
from unittest.mock import AsyncMock

import pytest
from homeassistant.config_entries import ConfigEntryState
from homeassistant.setup import async_setup_component
from homeassistant.util import dt as dt_util
from pytest_homeassistant_custom_component.common import MockConfigEntry, async_fire_time_changed

from custom_components.hasos.spotify import async_register_spotify_websocket, element

GERAETE = {"devices": [
    {"id": "a1", "name": "Wohnzimmer", "type": "AVR", "is_active": True, "volume_percent": 40,
     "supports_volume": True},
    {"id": "b2", "name": "Handy", "type": "Smartphone", "is_active": False, "volume_percent": 100},
]}
TITEL = {"uri": "spotify:track:1", "type": "track", "name": "Lied", "duration_ms": 200000,
         "artists": [{"name": "A"}, {"name": "B"}],
         "album": {"name": "Album", "uri": "spotify:album:9",
                   "images": [{"url": "gross", "width": 640}, {"url": "mittel", "width": 300},
                              {"url": "klein", "width": 64}]}}
SUCHE = {"tracks": {"items": [TITEL]},
         "playlists": {"items": [None, {"uri": "spotify:playlist:7", "type": "playlist",
                                        "name": "Mix", "owner": {"display_name": "Tim"},
                                        "images": [{"url": "pl"}]}]}}


def _client():
    antworten = {
        "v1/me/player/devices": GERAETE,
        "v1/me/player/queue": {"currently_playing": TITEL, "queue": [TITEL, TITEL]},
        "v1/search": SUCHE,
    }

    async def get(pfad, params=None):
        return json.dumps(antworten[pfad])

    return SimpleNamespace(
        _get=AsyncMock(side_effect=get), _put=AsyncMock(return_value=""),
        add_to_queue=AsyncMock(), set_volume=AsyncMock(),
    )


@pytest.fixture(autouse=True)
def _spotify_entladen(hass):
    """Den nur vorgetäuschten Spotify-Eintrag am Ende nicht wirklich entladen lassen."""
    yield
    for e in hass.config_entries.async_entries("spotify"):
        e.mock_state(hass, ConfigEntryState.NOT_LOADED)


async def _setup(hass, mit_spotify=True):
    assert await async_setup_component(hass, "websocket_api", {})
    async_register_spotify_websocket(hass)
    if not mit_spotify:
        return None
    entry = MockConfigEntry(domain="spotify", title="Spotify")
    entry.add_to_hass(hass)
    entry.mock_state(hass, ConfigEntryState.LOADED)
    client = _client()
    entry.runtime_data = SimpleNamespace(
        coordinator=SimpleNamespace(client=client, async_request_refresh=AsyncMock()),
        devices=SimpleNamespace(async_request_refresh=AsyncMock()),
    )
    return client


async def _ws(hass_ws_client, hass, **msg):
    ws = await hass_ws_client(hass)
    await ws.send_json({"id": 1, **msg})
    return await ws.receive_json()


def test_element_titel():
    e = element(TITEL)
    assert e["unter"] == "A, B"
    assert e["bild"] == "mittel"
    assert e["album_uri"] == "spotify:album:9"
    assert element(None) is None


async def test_ohne_spotify(hass, hass_ws_client):
    await _setup(hass, mit_spotify=False)
    r = await _ws(hass_ws_client, hass, type="hasos/spotify/status")
    assert r["result"] == {"spotify": False, "timer": None}
    r = await _ws(hass_ws_client, hass, type="hasos/spotify/geraete")
    assert not r["success"] and r["error"]["code"] == "not_found"


async def test_geraete_und_warteschlange(hass, hass_ws_client):
    await _setup(hass)
    r = await _ws(hass_ws_client, hass, type="hasos/spotify/geraete")
    g = r["result"]["geraete"]
    assert [x["name"] for x in g] == ["Wohnzimmer", "Handy"]
    assert g[0]["aktiv"] and g[0]["typ"] == "avr" and g[0]["lautstaerke"] == 40
    r = await _ws(hass_ws_client, hass, type="hasos/spotify/warteschlange")
    assert r["result"]["jetzt"]["name"] == "Lied"
    assert len(r["result"]["liste"]) == 2


async def test_suche(hass, hass_ws_client):
    client = await _setup(hass)
    r = await _ws(hass_ws_client, hass, type="hasos/spotify/suche", text="mix",
                  typen=["track", "playlist"], limit=30)
    assert r["result"]["track"][0]["uri"] == "spotify:track:1"
    assert r["result"]["playlist"] == [
        {"uri": "spotify:playlist:7", "art": "playlist", "name": "Mix", "unter": "Tim",
         "album": None, "album_uri": None, "bild": "pl", "dauer": None}]
    params = client._get.call_args.kwargs["params"]
    assert params["limit"] == 10 and params["type"] == "track,playlist"


async def test_abspielen_in_playlist(hass, hass_ws_client):
    client = await _setup(hass)
    r = await _ws(hass_ws_client, hass, type="hasos/spotify/abspielen", device_id="b2",
                  context_uri="spotify:playlist:7", offset_uri="spotify:track:1")
    assert r["success"]
    pfad, daten = client._put.call_args.args
    assert pfad == "v1/me/player/play"
    assert daten == {"context_uri": "spotify:playlist:7", "offset": {"uri": "spotify:track:1"}}
    assert client._put.call_args.kwargs["params"] == {"device_id": "b2"}


async def test_uebertragen_anhaengen_lautstaerke(hass, hass_ws_client):
    client = await _setup(hass)
    r = await _ws(hass_ws_client, hass, type="hasos/spotify/uebertragen", device_id="b2")
    assert r["success"]
    assert client._put.call_args.args == ("v1/me/player", {"device_ids": ["b2"], "play": True})
    r = await _ws(hass_ws_client, hass, type="hasos/spotify/anhaengen", uri="spotify:track:1")
    client.add_to_queue.assert_awaited_once_with("spotify:track:1", None)
    r = await _ws(hass_ws_client, hass, type="hasos/spotify/lautstaerke", device_id="a1",
                  lautstaerke=55)
    client.set_volume.assert_awaited_once_with(55, "a1")


async def test_fehler_von_spotify(hass, hass_ws_client):
    client = await _setup(hass)
    client._put.side_effect = RuntimeError("Player command failed: Restriction violated")
    r = await _ws(hass_ws_client, hass, type="hasos/spotify/uebertragen", device_id="b2")
    assert not r["success"]
    assert r["error"]["code"] == "spotify_error"
    assert "Restriction" in r["error"]["message"]


async def test_einschlaf_timer(hass, hass_ws_client):
    client = await _setup(hass)
    r = await _ws(hass_ws_client, hass, type="hasos/spotify/timer", minuten=30)
    assert 1790 <= r["result"]["rest"] <= 1800
    r = await _ws(hass_ws_client, hass, type="hasos/spotify/status")
    assert r["result"]["spotify"] and r["result"]["timer"]["rest"] > 0
    async_fire_time_changed(hass, dt_util.utcnow() + timedelta(minutes=31))
    await hass.async_block_till_done()
    client._put.assert_any_await("v1/me/player/pause")
    r = await _ws(hass_ws_client, hass, type="hasos/spotify/status")
    assert r["result"]["timer"]["rest"] == 0


async def test_einschlaf_timer_abbrechen(hass, hass_ws_client):
    client = await _setup(hass)
    await _ws(hass_ws_client, hass, type="hasos/spotify/timer", minuten=10)
    r = await _ws(hass_ws_client, hass, type="hasos/spotify/timer", minuten=0)
    assert r["result"]["rest"] == 0
    async_fire_time_changed(hass, dt_util.utcnow() + timedelta(minutes=11))
    await hass.async_block_till_done()
    client._put.assert_not_awaited()


async def test_bibliothek_ohne_feature_pruefung(hass, hass_ws_client, monkeypatch):
    """Spielt Spotify auf dem Handy, lehnt der media_player das Durchsuchen ab; der Zusatz
    fragt die Spotify-Integration direkt."""
    import sys

    client = await _setup(hass)
    aufrufe = []

    async def browse(hass_, spotify, typ, inhalt_id):
        aufrufe.append((spotify, typ, inhalt_id))
        return SimpleNamespace(as_dict=lambda: {"title": "Playlists", "children": [
            {"title": "Mix", "media_content_id": "spotify:playlist:7"}]})

    monkeypatch.setitem(sys.modules, "homeassistant.components.spotify.browse_media",
                        SimpleNamespace(async_browse_media_internal=browse))
    r = await _ws(hass_ws_client, hass, type="hasos/spotify/bibliothek",
                  media_content_id="current_user_playlists",
                  media_content_type="spotify://current_user_playlists")
    assert r["result"]["children"][0]["title"] == "Mix"
    assert aufrufe == [(client, "spotify://current_user_playlists", "current_user_playlists")]
