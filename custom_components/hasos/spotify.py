"""Spotify-Zusatz für die Spotify-Karte.

Nutzt die Anmeldung der offiziellen Spotify-Integration von Home Assistant (kein eigenes
Konto, kein eigener Schlüssel) und bietet der Karte über WebSocket, was der media_player
von Spotify nicht kann: Suche, Warteschlange, alle Spotify-Connect-Geräte mit Lautstärke,
Abspielen auf einem bestimmten Gerät (auch ab einem Titel in einer Playlist), Anhängen an
die Warteschlange und einen Einschlaf-Timer.

Die Karte schickt die Entität des Spotify-Players mit (media_player.spotify_…); daraus
wird der passende Eintrag der Spotify-Integration gesucht.
"""

from __future__ import annotations

import asyncio
import json
import logging
from datetime import timedelta
from typing import Any

import voluptuous as vol
from homeassistant.components import websocket_api
from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import CALLBACK_TYPE, HomeAssistant, callback
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.event import async_call_later
from homeassistant.util import dt as dt_util

_LOGGER = logging.getLogger(__name__)

SPOTIFY = "spotify"
STD_TYPEN = ["track", "album", "artist", "playlist"]
SUCH_TYPEN = ["track", "album", "artist", "playlist", "show", "episode"]
# Spotify erlaubt für Apps im Entwicklungsmodus höchstens 10 Treffer je Art.
SUCH_MAX = 10
DATA_TIMER = "hasos_spotify_timer"


class SpotifyFehlt(Exception):
    """Keine geladene Spotify-Integration zur Entität."""


def _eintrag(hass: HomeAssistant, entity_id: str | None):
    """Der Eintrag der Spotify-Integration zur Entität (oder der erste geladene)."""
    eintraege = [
        e for e in hass.config_entries.async_entries(SPOTIFY)
        if e.state is ConfigEntryState.LOADED and getattr(e, "runtime_data", None) is not None
    ]
    if entity_id:
        reg = er.async_get(hass).async_get(entity_id)
        if reg is not None and reg.config_entry_id:
            for e in eintraege:
                if e.entry_id == reg.config_entry_id:
                    return e
    if eintraege:
        return eintraege[0]
    raise SpotifyFehlt("Die Spotify-Integration ist nicht eingerichtet oder nicht geladen")


def _client(eintrag):
    return eintrag.runtime_data.coordinator.client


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
    text = await _client(eintrag)._get(pfad, params=params)
    return json.loads(text) if text else {}


def _auffrischen(hass: HomeAssistant, eintrag) -> None:
    """Den Spotify-Player in HA kurz danach neu laden, damit die Karte sofort stimmt."""

    async def spaeter() -> None:
        await asyncio.sleep(1)
        data = eintrag.runtime_data
        await data.coordinator.async_request_refresh()
        if getattr(data, "devices", None) is not None:
            await data.devices.async_request_refresh()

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


async def bibliothek(hass: HomeAssistant, eintrag, inhalt_id: str, inhalt_typ: str | None) -> dict:
    """Bibliothek wie media_player/browse_media, aber ohne die Feature-Prüfung des Players.

    Spielt Spotify auf einem Gerät mit Einschränkungen (z. B. dem Handy), meldet der
    media_player kein BROWSE_MEDIA mehr und Home Assistant lehnt das Durchsuchen ab.
    Die Spotify-Integration kann es trotzdem; daher ihre eigene Funktion direkt nutzen.
    """
    from homeassistant.components.spotify.browse_media import (  # noqa: PLC0415
        async_browse_media_internal,
    )

    erg = await async_browse_media_internal(hass, _client(eintrag), inhalt_typ, inhalt_id)
    return erg.as_dict()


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
    await _client(eintrag)._put("v1/me/player/play", payload or None, params=params)


async def uebertragen(eintrag, device_id: str, spielen: bool) -> None:
    await _client(eintrag)._put("v1/me/player", {"device_ids": [device_id], "play": spielen})


# ---------------------------------------------------------------- Einschlaf-Timer


def _timer(hass: HomeAssistant) -> dict[str, dict]:
    return hass.data.setdefault(DATA_TIMER, {})


def timer_info(hass: HomeAssistant, eintrag) -> dict:
    t = _timer(hass).get(eintrag.entry_id)
    if not t:
        return {"ende": None, "rest": 0}
    rest = max(0, int((t["ende"] - dt_util.utcnow()).total_seconds()))
    return {"ende": t["ende"].isoformat(), "rest": rest}


def timer_setzen(hass: HomeAssistant, eintrag, minuten: float) -> dict:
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
                await _client(eintrag)._put("v1/me/player/pause")
            except Exception as err:  # noqa: BLE001 – nur protokollieren
                _LOGGER.warning("Einschlaf-Timer: Pause fehlgeschlagen: %s", err)
            _auffrischen(hass, eintrag)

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
    """Ob die Zusatz-Funktionen gehen (Spotify geladen), und der Einschlaf-Timer."""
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
        lambda e: bibliothek(hass, e, msg["media_content_id"], msg.get("media_content_type")),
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
        _auffrischen(hass, e)

    await _ausfuehren(hass, connection, msg, fn)


@websocket_api.websocket_command(
    {vol.Required("type"): "hasos/spotify/anhaengen", vol.Required("uri"): str,
     vol.Optional("device_id"): str, **ENT}
)
@websocket_api.async_response
async def ws_anhaengen(hass: HomeAssistant, connection, msg: dict) -> None:
    async def fn(e):
        await _client(e).add_to_queue(msg["uri"], msg.get("device_id"))

    await _ausfuehren(hass, connection, msg, fn)


@websocket_api.websocket_command(
    {vol.Required("type"): "hasos/spotify/uebertragen", vol.Required("device_id"): str,
     vol.Optional("spielen", default=True): bool, **ENT}
)
@websocket_api.async_response
async def ws_uebertragen(hass: HomeAssistant, connection, msg: dict) -> None:
    async def fn(e):
        await uebertragen(e, msg["device_id"], msg["spielen"])
        _auffrischen(hass, e)

    await _ausfuehren(hass, connection, msg, fn)


@websocket_api.websocket_command(
    {vol.Required("type"): "hasos/spotify/lautstaerke", vol.Required("device_id"): str,
     vol.Required("lautstaerke"): vol.All(int, vol.Range(min=0, max=100)), **ENT}
)
@websocket_api.async_response
async def ws_lautstaerke(hass: HomeAssistant, connection, msg: dict) -> None:
    async def fn(e):
        await _client(e).set_volume(msg["lautstaerke"], msg["device_id"])
        _auffrischen(hass, e)

    await _ausfuehren(hass, connection, msg, fn)


@websocket_api.websocket_command(
    {vol.Required("type"): "hasos/spotify/timer",
     vol.Required("minuten"): vol.All(vol.Coerce(float), vol.Range(min=0, max=600)), **ENT}
)
@websocket_api.async_response
async def ws_timer(hass: HomeAssistant, connection, msg: dict) -> None:
    async def fn(e):
        return timer_setzen(hass, e, msg["minuten"])

    await _ausfuehren(hass, connection, msg, fn)
