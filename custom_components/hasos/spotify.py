"""Spotify-Zusatz für die Spotify-Karte.

HasOS meldet sich selbst bei Spotify an (Home Assistant „Application Credentials“, eigener
Eintrag je Konto) und bietet der Karte über WebSocket, was der media_player von Spotify
nicht kann: Suche, Warteschlange, alle Spotify-Connect-Geräte mit Lautstärke, Abspielen auf
einem bestimmten Gerät (auch ab einem Titel in einer Playlist), Anhängen an die
Warteschlange, die Bibliothek und einen Einschlaf-Timer.

Die Karte schickt die Entität des Spotify-Players mit (media_player.spotify_…); daraus
wird das passende Konto gesucht. Die Spotify-Integration selbst wird nicht angefasst.
"""

from __future__ import annotations

import asyncio
import json
import logging
from datetime import timedelta
from typing import Any

import voluptuous as vol
from aiohttp import ClientError
from homeassistant.components import websocket_api
from homeassistant.components.application_credentials import AuthorizationServer
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import CALLBACK_TYPE, HomeAssistant, callback
from homeassistant.exceptions import (
    ConfigEntryAuthFailed,
    ConfigEntryNotReady,
    HomeAssistantError,
)
from homeassistant.helpers import config_entry_oauth2_flow
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.event import async_call_later
from homeassistant.util import dt as dt_util

from .const import DOMAIN, is_spotify

_LOGGER = logging.getLogger(__name__)

API = "https://api.spotify.com/"
AUTHORIZE_URL = "https://accounts.spotify.com/authorize"
TOKEN_URL = "https://accounts.spotify.com/api/token"
SCOPES = (
    "user-read-playback-state",
    "user-modify-playback-state",
    "user-read-playback-position",
    "user-read-recently-played",
    "user-library-read",
    "user-top-read",
    "user-follow-read",
    "playlist-read-private",
    "playlist-read-collaborative",
)
STD_TYPEN = ["track", "album", "artist", "playlist"]
SUCH_TYPEN = ["track", "album", "artist", "playlist", "show", "episode"]
# Spotify erlaubt für Apps im Entwicklungsmodus höchstens 10 Treffer je Art.
SUCH_MAX = 10
DATA_TIMER = "hasos_spotify_timer"


class SpotifyFehlt(Exception):
    """Keine geladene Spotify-Anmeldung in HasOS."""


class SpotifyKonto:
    """Ein in HasOS angemeldetes Spotify-Konto."""

    def __init__(self, session: config_entry_oauth2_flow.OAuth2Session) -> None:
        self.session = session

    async def anfrage(
        self, methode: str, pfad: str, params: dict | None = None, daten: dict | None = None
    ) -> dict:
        antwort = await self.session.async_request(
            methode, API + pfad, params=params, json=daten
        )
        text = await antwort.text()
        if antwort.status >= 400:
            try:
                meldung = json.loads(text)["error"]["message"]
            except (ValueError, KeyError, TypeError):
                meldung = text[:200]
            raise HomeAssistantError(f"Spotify {antwort.status}: {meldung}")
        # Befehle antworten leer oder mit einer reinen Kennung, nur Abfragen liefern JSON.
        if methode != "GET" or not text:
            return {}
        return json.loads(text)


async def async_get_authorization_server(hass: HomeAssistant) -> AuthorizationServer:
    return AuthorizationServer(authorize_url=AUTHORIZE_URL, token_url=TOKEN_URL)


async def async_setup_spotify(hass: HomeAssistant, entry: ConfigEntry) -> None:
    """Anmeldung eines Kontos laden und den Zugriffsschlüssel prüfen."""
    try:
        implementation = (
            await config_entry_oauth2_flow.async_get_config_entry_implementation(hass, entry)
        )
    except (ValueError, config_entry_oauth2_flow.ImplementationUnavailableError) as err:
        raise ConfigEntryNotReady(f"Spotify-Zugangsdaten fehlen: {err}") from err
    session = config_entry_oauth2_flow.OAuth2Session(hass, entry, implementation)
    try:
        await session.async_ensure_token_valid()
    except ClientError as err:
        status = getattr(err, "status", None)
        if status is not None and 400 <= status < 500 and status != 429:
            raise ConfigEntryAuthFailed("Spotify-Anmeldung abgelaufen") from err
        raise ConfigEntryNotReady(f"Spotify nicht erreichbar: {err}") from err
    entry.runtime_data = SpotifyKonto(session)


def _eintrag(hass: HomeAssistant, entity_id: str | None) -> ConfigEntry:
    """Das HasOS-Konto zum Spotify-Player (oder das erste geladene)."""
    eintraege = [e for e in hass.config_entries.async_loaded_entries(DOMAIN) if is_spotify(e)]
    if not eintraege:
        raise SpotifyFehlt("In HasOS ist noch kein Spotify-Konto angemeldet")
    reg = er.async_get(hass).async_get(entity_id) if entity_id else None
    if reg is not None and reg.platform == "spotify":
        # Der Player der Spotify-Integration trägt die Spotify-Nutzerkennung als unique_id.
        for e in eintraege:
            if e.unique_id == f"spotify_{reg.unique_id}":
                return e
    return eintraege[0]


def _bild(bilder: list | None) -> str | None:
    """Das kleinste Bild ab 160 px (für Listen), sonst das erste."""
    if not bilder:
        return None
    passend = [b for b in bilder if (b.get("width") or 0) >= 160]
    wahl = min(passend, key=lambda b: b.get("width") or 0) if passend else bilder[0]
    return wahl.get("url")


def element(d: dict | None) -> dict | None:
    """Titel, Album, Künstler, Playlist, Podcast oder Folge in eine einheitliche Form bringen."""
    if not d or not d.get("uri"):
        return None
    art = d.get("type") or ""
    kuenstler = ", ".join(a.get("name", "") for a in d.get("artists") or [] if a)
    unter = kuenstler
    bilder = d.get("images")
    if art == "track":
        bilder = (d.get("album") or {}).get("images")
    elif art == "playlist":
        unter = ((d.get("owner") or {}).get("display_name")) or ""
    elif art == "show":
        unter = d.get("publisher") or ""
    elif art == "episode":
        unter = (d.get("show") or {}).get("name") or d.get("release_date") or ""
        bilder = d.get("images") or (d.get("show") or {}).get("images")
    elif art == "artist":
        unter = ""
    return {
        "uri": d["uri"],
        "art": art,
        "name": d.get("name") or "",
        "unter": unter,
        "album": (d.get("album") or {}).get("name") if art == "track" else None,
        "album_uri": (d.get("album") or {}).get("uri") if art == "track" else None,
        "bild": _bild(bilder),
        "dauer": d.get("duration_ms"),
    }


def geraet(d: dict) -> dict:
    return {
        "id": d.get("id"),
        "name": d.get("name") or "",
        "typ": (d.get("type") or "").lower(),
        "aktiv": bool(d.get("is_active")),
        "gesperrt": bool(d.get("is_restricted")),
        "privat": bool(d.get("is_private_session")),
        "lautstaerke": d.get("volume_percent"),
        "kann_lautstaerke": bool(d.get("supports_volume", True)),
    }


async def _get(eintrag, pfad: str, params: dict | None = None) -> dict:
    return await eintrag.runtime_data.anfrage("GET", pfad, params)


async def _senden(eintrag, methode: str, pfad: str, params=None, daten=None) -> None:
    await eintrag.runtime_data.anfrage(methode, pfad, params, daten)


def _auffrischen(hass: HomeAssistant, entity_id: str | None) -> None:
    """Den Spotify-Player in HA kurz danach neu laden, damit die Karte sofort stimmt."""
    if not entity_id or hass.states.get(entity_id) is None:
        return

    async def spaeter() -> None:
        await asyncio.sleep(1)
        await hass.services.async_call(
            "homeassistant", "update_entity", {"entity_id": entity_id}
        )

    hass.async_create_background_task(spaeter(), "hasos_spotify_auffrischen")


# ---------------------------------------------------------------- Abfragen


async def geraete_holen(eintrag) -> list[dict]:
    data = await _get(eintrag, "v1/me/player/devices")
    return [geraet(d) for d in data.get("devices") or []]


async def warteschlange_holen(eintrag) -> dict:
    data = await _get(eintrag, "v1/me/player/queue")
    jetzt = element(data.get("currently_playing"))
    liste = [x for x in (element(d) for d in data.get("queue") or []) if x]
    return {"jetzt": jetzt, "liste": liste[:30]}


async def suchen(eintrag, text: str, typen: list[str], limit: int) -> dict:
    data = await _get(
        eintrag, "v1/search",
        {"q": text, "type": ",".join(typen), "limit": max(1, min(SUCH_MAX, limit))},
    )
    erg: dict[str, list] = {}
    for t in typen:
        items = (data.get(t + "s") or {}).get("items") or []
        erg[t] = [x for x in (element(d) for d in items) if x]
    return erg


# Bereich der Bibliothek: (Titel, Pfad, Parameter, Schlüssel der Liste, Schlüssel im Eintrag)
_BEREICHE = {
    "current_user_playlists": ("Playlists", "v1/me/playlists", {"limit": 50}, None, None),
    "current_user_saved_tracks": ("Lieblingssongs", "v1/me/tracks", {"limit": 50}, None, "track"),
    "current_user_saved_albums": ("Alben", "v1/me/albums", {"limit": 50}, None, "album"),
    "current_user_followed_artists": (
        "Künstler", "v1/me/following", {"type": "artist", "limit": 50}, "artists", None,
    ),
    "current_user_saved_shows": ("Podcasts", "v1/me/shows", {"limit": 50}, None, "show"),
    "current_user_recently_played": (
        "Zuletzt gehört", "v1/me/player/recently-played", {"limit": 50}, None, "track",
    ),
    "current_user_top_tracks": ("Top-Titel", "v1/me/top/tracks", {"limit": 50}, None, None),
    "current_user_top_artists": ("Top-Künstler", "v1/me/top/artists", {"limit": 50}, None, None),
}
_SPIELBAR = ("track", "album", "artist", "playlist", "show", "episode")


def _zeile(e: dict) -> dict:
    """Ein element() in der Form von media_player/browse_media (so liest es die Karte)."""
    return {
        "title": e["name"],
        "media_content_id": e["uri"],
        "media_content_type": f"spotify://{e['art']}",
        "thumbnail": e["bild"],
        "can_play": e["art"] in _SPIELBAR,
        "can_expand": e["art"] not in ("track", "episode"),
    }


def _ordner(titel: str, cid: str, art: str, roh: list, bild: str | None = None) -> dict:
    kinder = [_zeile(e) for e in (element(d) for d in roh) if e]
    return {
        "title": titel,
        "media_content_id": cid,
        "media_content_type": f"spotify://{art}",
        "thumbnail": bild,
        "can_play": art in _SPIELBAR or art == "current_user_saved_tracks",
        "can_expand": True,
        "children": kinder,
    }


async def bibliothek(eintrag, inhalt_id: str, inhalt_typ: str | None) -> dict:
    """Bibliothek wie media_player/browse_media, auch wenn der Player das gerade nicht kann."""
    art = (inhalt_typ or "").removeprefix("spotify://")
    if inhalt_id in _BEREICHE:
        titel, pfad, params, liste, feld = _BEREICHE[inhalt_id]
        data = await _get(eintrag, pfad, params)
        if liste:
            data = data.get(liste) or {}
        roh = [(x or {}).get(feld) if feld else x for x in data.get("items") or []]
        return _ordner(titel, inhalt_id, inhalt_id, roh)

    teile = inhalt_id.split(":")
    if len(teile) == 3 and teile[0] == "spotify" and teile[2].isalnum():
        art, kennung = teile[1], teile[2]
    else:
        raise HomeAssistantError(f"Unbekannter Inhalt: {inhalt_id}")

    if art == "playlist":
        kopf = await _get(eintrag, f"v1/playlists/{kennung}")
        data = await _get(eintrag, f"v1/playlists/{kennung}/items", {"limit": 50})
        roh = [(x or {}).get("item") or (x or {}).get("track") for x in data.get("items") or []]
    elif art == "album":
        kopf = await _get(eintrag, f"v1/albums/{kennung}")
        # Titel eines Albums haben kein eigenes Bild und keinen Album-Verweis.
        album = {k: kopf.get(k) for k in ("name", "uri", "images")}
        roh = [{**t, "album": album} for t in (kopf.get("tracks") or {}).get("items") or [] if t]
    elif art == "artist":
        kopf = await _get(eintrag, f"v1/artists/{kennung}")
        data = await _get(eintrag, f"v1/artists/{kennung}/albums", {"limit": 10})
        roh = data.get("items") or []
    elif art == "show":
        kopf = await _get(eintrag, f"v1/shows/{kennung}")
        data = await _get(eintrag, f"v1/shows/{kennung}/episodes", {"limit": 50})
        roh = data.get("items") or []
    else:
        raise HomeAssistantError(f"Unbekannter Inhalt: {inhalt_id}")
    return _ordner(
        kopf.get("name") or "", inhalt_id, art, roh, _bild(kopf.get("images"))
    )


# ---------------------------------------------------------------- Befehle


async def abspielen(
    eintrag,
    device_id: str | None = None,
    context_uri: str | None = None,
    uris: list[str] | None = None,
    offset_uri: str | None = None,
) -> None:
    """Abspielen; ein Titel mit Playlist/Album spielt in dieser weiter (offset)."""
    payload: dict[str, Any] = {}
    if context_uri:
        payload["context_uri"] = context_uri
        if offset_uri:
            payload["offset"] = {"uri": offset_uri}
    elif uris:
        payload["uris"] = uris
    params = {"device_id": device_id} if device_id else None
    await _senden(eintrag, "PUT", "v1/me/player/play", params, payload or None)


async def uebertragen(eintrag, device_id: str, spielen: bool) -> None:
    await _senden(
        eintrag, "PUT", "v1/me/player", daten={"device_ids": [device_id], "play": spielen}
    )


# ---------------------------------------------------------------- Einschlaf-Timer


def _timer(hass: HomeAssistant) -> dict[str, dict]:
    return hass.data.setdefault(DATA_TIMER, {})


def timer_info(hass: HomeAssistant, eintrag) -> dict:
    t = _timer(hass).get(eintrag.entry_id)
    if not t:
        return {"ende": None, "rest": 0}
    rest = max(0, int((t["ende"] - dt_util.utcnow()).total_seconds()))
    return {"ende": t["ende"].isoformat(), "rest": rest}


def timer_setzen(
    hass: HomeAssistant, eintrag, minuten: float, entity_id: str | None = None
) -> dict:
    timer = _timer(hass)
    alt = timer.pop(eintrag.entry_id, None)
    if alt:
        alt["abbruch"]()
    if minuten <= 0:
        return timer_info(hass, eintrag)

    @callback
    def ablauf(_jetzt) -> None:
        timer.pop(eintrag.entry_id, None)

        async def pause() -> None:
            try:
                await _senden(eintrag, "PUT", "v1/me/player/pause")
            except Exception as err:  # noqa: BLE001 – nur protokollieren
                _LOGGER.warning("Einschlaf-Timer: Pause fehlgeschlagen: %s", err)
            _auffrischen(hass, entity_id)

        hass.async_create_task(pause(), "hasos_spotify_timer")

    abbruch: CALLBACK_TYPE = async_call_later(hass, timedelta(minutes=minuten), ablauf)
    ende = dt_util.utcnow() + timedelta(minutes=minuten)
    timer[eintrag.entry_id] = {"ende": ende, "abbruch": abbruch}
    return timer_info(hass, eintrag)


# ---------------------------------------------------------------- WebSocket


@callback
def async_register_spotify_websocket(hass: HomeAssistant) -> None:
    for befehl in (ws_status, ws_bibliothek, ws_geraete, ws_warteschlange, ws_suche, ws_abspielen,
                   ws_anhaengen, ws_uebertragen, ws_lautstaerke, ws_timer):
        websocket_api.async_register_command(hass, befehl)


async def _ausfuehren(hass, connection, msg, fn) -> None:
    """Eintrag suchen, fn(eintrag) ausführen, Fehler als WebSocket-Fehler melden."""
    try:
        eintrag = _eintrag(hass, msg.get("entity_id"))
    except SpotifyFehlt as err:
        connection.send_error(msg["id"], "not_found", str(err))
        return
    try:
        erg = await fn(eintrag)
    except Exception as err:  # noqa: BLE001 – Spotify-Fehler an die Karte weitergeben
        _LOGGER.debug("Spotify: %s fehlgeschlagen: %s", msg["type"], err)
        connection.send_error(msg["id"], "spotify_error", str(err) or type(err).__name__)
        return
    connection.send_result(msg["id"], erg if erg is not None else {"ok": True})


ENT = {vol.Optional("entity_id"): str}


@websocket_api.websocket_command({vol.Required("type"): "hasos/spotify/status", **ENT})
@websocket_api.async_response
async def ws_status(hass: HomeAssistant, connection, msg: dict) -> None:
    """Ob die Zusatz-Funktionen gehen (Konto angemeldet), und der Einschlaf-Timer."""
    try:
        eintrag = _eintrag(hass, msg.get("entity_id"))
    except SpotifyFehlt:
        connection.send_result(msg["id"], {"spotify": False, "timer": None})
        return
    connection.send_result(msg["id"], {"spotify": True, "timer": timer_info(hass, eintrag)})


@websocket_api.websocket_command(
    {vol.Required("type"): "hasos/spotify/bibliothek", vol.Required("media_content_id"): str,
     vol.Optional("media_content_type"): vol.Any(str, None), **ENT}
)
@websocket_api.async_response
async def ws_bibliothek(hass: HomeAssistant, connection, msg: dict) -> None:
    await _ausfuehren(
        hass, connection, msg,
        lambda e: bibliothek(e, msg["media_content_id"], msg.get("media_content_type")),
    )


@websocket_api.websocket_command({vol.Required("type"): "hasos/spotify/geraete", **ENT})
@websocket_api.async_response
async def ws_geraete(hass: HomeAssistant, connection, msg: dict) -> None:
    await _ausfuehren(hass, connection, msg, lambda e: _liste(geraete_holen(e)))


async def _liste(coro) -> dict:
    return {"geraete": await coro}


@websocket_api.websocket_command({vol.Required("type"): "hasos/spotify/warteschlange", **ENT})
@websocket_api.async_response
async def ws_warteschlange(hass: HomeAssistant, connection, msg: dict) -> None:
    await _ausfuehren(hass, connection, msg, warteschlange_holen)


@websocket_api.websocket_command(
    {
        vol.Required("type"): "hasos/spotify/suche",
        vol.Required("text"): vol.All(str, vol.Length(min=1, max=200)),
        vol.Optional("typen", default=STD_TYPEN): [vol.In(SUCH_TYPEN)],
        vol.Optional("limit", default=SUCH_MAX): vol.All(int, vol.Range(min=1, max=50)),
        **ENT,
    }
)
@websocket_api.async_response
async def ws_suche(hass: HomeAssistant, connection, msg: dict) -> None:
    await _ausfuehren(
        hass, connection, msg,
        lambda e: suchen(e, msg["text"], msg["typen"] or ["track"], msg["limit"]),
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"): "hasos/spotify/abspielen",
        vol.Optional("device_id"): str,
        vol.Optional("context_uri"): str,
        vol.Optional("uris"): [str],
        vol.Optional("offset_uri"): str,
        **ENT,
    }
)
@websocket_api.async_response
async def ws_abspielen(hass: HomeAssistant, connection, msg: dict) -> None:
    async def fn(e):
        await abspielen(e, msg.get("device_id"), msg.get("context_uri"), msg.get("uris"),
                        msg.get("offset_uri"))
        _auffrischen(hass, msg.get("entity_id"))

    await _ausfuehren(hass, connection, msg, fn)


@websocket_api.websocket_command(
    {vol.Required("type"): "hasos/spotify/anhaengen", vol.Required("uri"): str,
     vol.Optional("device_id"): str, **ENT}
)
@websocket_api.async_response
async def ws_anhaengen(hass: HomeAssistant, connection, msg: dict) -> None:
    async def fn(e):
        params = {"uri": msg["uri"]}
        if msg.get("device_id"):
            params["device_id"] = msg["device_id"]
        await _senden(e, "POST", "v1/me/player/queue", params)

    await _ausfuehren(hass, connection, msg, fn)


@websocket_api.websocket_command(
    {vol.Required("type"): "hasos/spotify/uebertragen", vol.Required("device_id"): str,
     vol.Optional("spielen", default=True): bool, **ENT}
)
@websocket_api.async_response
async def ws_uebertragen(hass: HomeAssistant, connection, msg: dict) -> None:
    async def fn(e):
        await uebertragen(e, msg["device_id"], msg["spielen"])
        _auffrischen(hass, msg.get("entity_id"))

    await _ausfuehren(hass, connection, msg, fn)


@websocket_api.websocket_command(
    {vol.Required("type"): "hasos/spotify/lautstaerke", vol.Required("device_id"): str,
     vol.Required("lautstaerke"): vol.All(int, vol.Range(min=0, max=100)), **ENT}
)
@websocket_api.async_response
async def ws_lautstaerke(hass: HomeAssistant, connection, msg: dict) -> None:
    async def fn(e):
        await _senden(e, "PUT", "v1/me/player/volume", {
            "volume_percent": msg["lautstaerke"], "device_id": msg["device_id"],
        })
        _auffrischen(hass, msg.get("entity_id"))

    await _ausfuehren(hass, connection, msg, fn)


@websocket_api.websocket_command(
    {vol.Required("type"): "hasos/spotify/timer",
     vol.Required("minuten"): vol.All(vol.Coerce(float), vol.Range(min=0, max=600)), **ENT}
)
@websocket_api.async_response
async def ws_timer(hass: HomeAssistant, connection, msg: dict) -> None:
    async def fn(e):
        return timer_setzen(hass, e, msg["minuten"], msg.get("entity_id"))

    await _ausfuehren(hass, connection, msg, fn)
