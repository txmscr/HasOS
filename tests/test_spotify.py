"""Spotify-Zusatz der Spotify-Karte: eigene Anmeldung von HasOS bei Spotify."""

from datetime import timedelta

import pytest
from homeassistant.components.application_credentials import (
    ClientCredential,
    async_import_client_credential,
)
from homeassistant.config_entries import SOURCE_USER, ConfigEntryState
from homeassistant.data_entry_flow import FlowResultType
from homeassistant.helpers import config_entry_oauth2_flow
from homeassistant.helpers import entity_registry as er
from homeassistant.setup import async_setup_component
from homeassistant.util import dt as dt_util
from pytest_homeassistant_custom_component.common import MockConfigEntry, async_fire_time_changed

from custom_components.hasos.const import DOMAIN, is_parcel
from custom_components.hasos.spotify import (
    API,
    TOKEN_URL,
    async_register_spotify_websocket,
    element,
)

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



def _konto(hass, nutzer="anna", token="zugriff", gueltig=3600):
    entry = MockConfigEntry(
        domain=DOMAIN,
        title=f"Spotify ({nutzer})",
        unique_id=f"spotify_{nutzer}",
        data={
            "typ": "spotify",
            "auth_implementation": "cred",
            "token": {"access_token": token, "refresh_token": "erneuern",
                      "expires_at": dt_util.utcnow().timestamp() + gueltig, "expires_in": gueltig},
        },
    )
    entry.add_to_hass(hass)
    return entry


@pytest.fixture
async def zugang(hass, enable_custom_integrations):
    assert await async_setup_component(hass, "application_credentials", {})
    await async_import_client_credential(hass, DOMAIN, ClientCredential("id", "geheim"), "cred")


async def _setup(hass, aioclient_mock, mit_konto=True):
    assert await async_setup_component(hass, "websocket_api", {})
    assert await async_setup_component(hass, "homeassistant", {})
    async_register_spotify_websocket(hass)
    aioclient_mock.get(f"{API}v1/me/player/devices", json=GERAETE)
    aioclient_mock.get(f"{API}v1/me/player/queue",
                       json={"currently_playing": TITEL, "queue": [TITEL, TITEL]})
    aioclient_mock.get(f"{API}v1/search", json=SUCHE)
    if not mit_konto:
        return None
    entry = _konto(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    assert entry.state is ConfigEntryState.LOADED
    return entry


async def _ws(hass_ws_client, hass, **msg):
    ws = await hass_ws_client(hass)
    await ws.send_json({"id": 1, **msg})
    return await ws.receive_json()


def _letzter(aioclient_mock):
    methode, url, daten, kopf = aioclient_mock.mock_calls[-1]
    return methode.upper(), url, daten, kopf


def test_element_titel():
    e = element(TITEL)
    assert e["unter"] == "A, B"
    assert e["bild"] == "mittel"
    assert e["album_uri"] == "spotify:album:9"
    assert element(None) is None


async def test_anmeldung(
    hass, zugang, aioclient_mock, hass_client_no_auth, current_request_with_host
):
    assert await async_setup_component(hass, "http", {})
    assert await async_setup_component(hass, DOMAIN, {})
    r = await hass.config_entries.flow.async_init(DOMAIN, context={"source": SOURCE_USER})
    assert "spotify" in r["menu_options"]
    r = await hass.config_entries.flow.async_configure(r["flow_id"], {"next_step_id": "spotify"})
    assert r["type"] is FlowResultType.EXTERNAL_STEP
    assert "user-modify-playback-state" in r["url"]
    state = config_entry_oauth2_flow._encode_jwt(
        hass, {"flow_id": r["flow_id"], "redirect_uri": "https://example.com/auth/external/callback"}
    )
    client = await hass_client_no_auth()
    await client.get(f"/auth/external/callback?code=abc&state={state}")
    aioclient_mock.post(TOKEN_URL, json={
        "access_token": "zugriff", "refresh_token": "erneuern", "expires_in": 3600})
    aioclient_mock.get(f"{API}v1/me", json={"id": "anna", "display_name": "Anna"})
    r = await hass.config_entries.flow.async_configure(r["flow_id"])
    await hass.async_block_till_done()
    assert r["type"] is FlowResultType.CREATE_ENTRY
    assert r["title"] == "Spotify (Anna)"
    entry = r["result"]
    assert entry.unique_id == "spotify_anna" and not is_parcel(entry)
    assert entry.state is ConfigEntryState.LOADED
    assert await hass.config_entries.async_unload(entry.entry_id)


async def test_token_wird_erneuert(hass, zugang, aioclient_mock, hass_ws_client):
    await _setup(hass, aioclient_mock, mit_konto=False)
    aioclient_mock.post(TOKEN_URL, json={"access_token": "neu", "expires_in": 3600})
    entry = _konto(hass, token="alt", gueltig=-10)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await _ws(hass_ws_client, hass, type="hasos/spotify/geraete")
    assert _letzter(aioclient_mock)[3]["authorization"] == "Bearer neu"


async def test_abgelaufene_anmeldung_fragt_neu(hass, zugang, aioclient_mock):
    aioclient_mock.post(TOKEN_URL, status=400, json={"error": "invalid_grant"})
    entry = _konto(hass, gueltig=-10)
    await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    assert entry.state is ConfigEntryState.SETUP_ERROR
    assert [f["context"]["source"] for f in hass.config_entries.flow.async_progress()] == ["reauth"]


async def test_ohne_spotify(hass, zugang, aioclient_mock, hass_ws_client):
    await _setup(hass, aioclient_mock, mit_konto=False)
    r = await _ws(hass_ws_client, hass, type="hasos/spotify/status")
    assert r["result"] == {"spotify": False, "timer": None}
    r = await _ws(hass_ws_client, hass, type="hasos/spotify/geraete")
    assert not r["success"] and r["error"]["code"] == "not_found"


async def test_konto_passend_zum_player(hass, zugang, aioclient_mock, hass_ws_client):
    await _setup(hass, aioclient_mock)
    zweites = _konto(hass, "ben", token="ben-token")
    assert await hass.config_entries.async_setup(zweites.entry_id)
    player = er.async_get(hass).async_get_or_create("media_player", "spotify", "ben")
    await _ws(hass_ws_client, hass, type="hasos/spotify/geraete", entity_id=player.entity_id)
    assert _letzter(aioclient_mock)[3]["authorization"] == "Bearer ben-token"


async def test_geraete_und_warteschlange(hass, zugang, aioclient_mock, hass_ws_client):
    await _setup(hass, aioclient_mock)
    r = await _ws(hass_ws_client, hass, type="hasos/spotify/geraete")
    g = r["result"]["geraete"]
    assert [x["name"] for x in g] == ["Wohnzimmer", "Handy"]
    assert g[0]["aktiv"] and g[0]["typ"] == "avr" and g[0]["lautstaerke"] == 40
    r = await _ws(hass_ws_client, hass, type="hasos/spotify/warteschlange")
    assert r["result"]["jetzt"]["name"] == "Lied"
    assert len(r["result"]["liste"]) == 2


async def test_suche(hass, zugang, aioclient_mock, hass_ws_client):
    await _setup(hass, aioclient_mock)
    r = await _ws(hass_ws_client, hass, type="hasos/spotify/suche", text="mix",
                  typen=["track", "playlist"], limit=30)
    assert r["result"]["track"][0]["uri"] == "spotify:track:1"
    assert r["result"]["playlist"] == [
        {"uri": "spotify:playlist:7", "art": "playlist", "name": "Mix", "unter": "Tim",
         "album": None, "album_uri": None, "bild": "pl", "dauer": None}]
    query = _letzter(aioclient_mock)[1].query
    assert query["limit"] == "10" and query["type"] == "track,playlist"


async def test_befehle(hass, zugang, aioclient_mock, hass_ws_client):
    await _setup(hass, aioclient_mock)
    # Spotify antwortet auf Befehle leer oder mit einer Kennung, die kein JSON ist.
    aioclient_mock.put(f"{API}v1/me/player/play", status=204)
    aioclient_mock.put(f"{API}v1/me/player", status=200, text="AbC123")
    aioclient_mock.put(f"{API}v1/me/player/volume", status=204)
    aioclient_mock.post(f"{API}v1/me/player/queue", status=200, text="xyz")

    r = await _ws(hass_ws_client, hass, type="hasos/spotify/abspielen", device_id="b2",
                  context_uri="spotify:playlist:7", offset_uri="spotify:track:1")
    assert r["success"]
    _, url, daten, _ = _letzter(aioclient_mock)
    assert url.query["device_id"] == "b2"
    assert daten == {"context_uri": "spotify:playlist:7", "offset": {"uri": "spotify:track:1"}}

    r = await _ws(hass_ws_client, hass, type="hasos/spotify/uebertragen", device_id="b2")
    assert r["success"]
    assert _letzter(aioclient_mock)[2] == {"device_ids": ["b2"], "play": True}

    r = await _ws(hass_ws_client, hass, type="hasos/spotify/anhaengen", uri="spotify:track:1")
    assert r["success"]
    assert dict(_letzter(aioclient_mock)[1].query) == {"uri": "spotify:track:1"}

    r = await _ws(hass_ws_client, hass, type="hasos/spotify/lautstaerke", device_id="a1",
                  lautstaerke=55)
    assert r["success"]
    assert dict(_letzter(aioclient_mock)[1].query) == {"volume_percent": "55", "device_id": "a1"}


async def test_fehler_von_spotify(hass, zugang, aioclient_mock, hass_ws_client):
    await _setup(hass, aioclient_mock)
    aioclient_mock.put(f"{API}v1/me/player", status=403,
                       json={"error": {"message": "Restriction violated"}})
    r = await _ws(hass_ws_client, hass, type="hasos/spotify/uebertragen", device_id="b2")
    assert not r["success"]
    assert r["error"]["code"] == "spotify_error"
    assert "Restriction" in r["error"]["message"]


async def test_einschlaf_timer(hass, zugang, aioclient_mock, hass_ws_client):
    await _setup(hass, aioclient_mock)
    aioclient_mock.put(f"{API}v1/me/player/pause", status=204)
    r = await _ws(hass_ws_client, hass, type="hasos/spotify/timer", minuten=30)
    assert 1790 <= r["result"]["rest"] <= 1800
    r = await _ws(hass_ws_client, hass, type="hasos/spotify/status")
    assert r["result"]["spotify"] and r["result"]["timer"]["rest"] > 0
    async_fire_time_changed(hass, dt_util.utcnow() + timedelta(minutes=31))
    await hass.async_block_till_done()
    assert _letzter(aioclient_mock)[1].path == "/v1/me/player/pause"
    r = await _ws(hass_ws_client, hass, type="hasos/spotify/status")
    assert r["result"]["timer"]["rest"] == 0


async def test_einschlaf_timer_abbrechen(hass, zugang, aioclient_mock, hass_ws_client):
    await _setup(hass, aioclient_mock)
    await _ws(hass_ws_client, hass, type="hasos/spotify/timer", minuten=10)
    r = await _ws(hass_ws_client, hass, type="hasos/spotify/timer", minuten=0)
    assert r["result"]["rest"] == 0
    async_fire_time_changed(hass, dt_util.utcnow() + timedelta(minutes=11))
    await hass.async_block_till_done()
    assert not aioclient_mock.mock_calls


async def test_bibliothek(hass, zugang, aioclient_mock, hass_ws_client):
    await _setup(hass, aioclient_mock)
    mix = {"uri": "spotify:playlist:7", "type": "playlist", "name": "Mix", "images": []}
    aioclient_mock.get(f"{API}v1/me/playlists", json={"items": [mix, None]})
    aioclient_mock.get(f"{API}v1/me/following",
                       json={"artists": {"items": [
                           {"uri": "spotify:artist:3", "type": "artist", "name": "A"}]}})
    aioclient_mock.get(f"{API}v1/playlists/7", json=mix)
    aioclient_mock.get(f"{API}v1/playlists/7/items",
                       json={"items": [{"item": TITEL}, {"track": TITEL}, {"item": None}]})
    aioclient_mock.get(f"{API}v1/albums/9", json={
        "uri": "spotify:album:9", "name": "Album", "images": [{"url": "a", "width": 300}],
        "tracks": {"items": [{"uri": "spotify:track:2", "type": "track", "name": "Zwei"}]}})

    async def hole(cid, typ=None):
        r = await _ws(hass_ws_client, hass, type="hasos/spotify/bibliothek",
                      media_content_id=cid, media_content_type=typ or f"spotify://{cid}")
        assert r["success"], r
        return r["result"]

    erg = await hole("current_user_playlists")
    assert [k["title"] for k in erg["children"]] == ["Mix"]
    assert erg["children"][0]["media_content_type"] == "spotify://playlist"
    assert erg["children"][0]["can_expand"] and erg["children"][0]["can_play"]
    assert (await hole("current_user_followed_artists"))["children"][0]["title"] == "A"
    erg = await hole("spotify:playlist:7", "spotify://playlist")
    assert erg["title"] == "Mix" and len(erg["children"]) == 2
    assert not erg["children"][0]["can_expand"]
    erg = await hole("spotify:album:9", "spotify://album")
    assert erg["children"][0]["thumbnail"] == "a"


async def test_bibliothek_unbekannt(hass, zugang, aioclient_mock, hass_ws_client):
    await _setup(hass, aioclient_mock)
    r = await _ws(hass_ws_client, hass, type="hasos/spotify/bibliothek",
                  media_content_id="spotify:playlist:../me")
    assert not r["success"]
    assert not aioclient_mock.mock_calls
