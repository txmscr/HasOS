"""Veeam-Backup-Status für die Server-Karte.

Der Backup-Rechner ist oft aus. Deshalb fragt Home Assistant ihn nicht ab: Ein
PowerShell-Skript auf dem Veeam-Rechner schickt den Stand per POST an einen Webhook, und
HasOS speichert den letzten Bericht dauerhaft. Die Karte zeigt ihn auch dann, wenn der
Rechner wieder aus ist.

* Webhook ``/api/webhook/<id>``: nur aus dem Heimnetz (``local_only``), die Kennung ist
  zufällig und bleibt in HA.
* ``hasos/backup_overview``: letzter Bericht (jeder angemeldete Benutzer).
* ``hasos/backup_setup``: Webhook-Kennung (nur Administratoren).
* Ereignis ``hasos_backup_report`` bei jedem Bericht (für Automationen, z. B. bei Fehlern).
"""

from __future__ import annotations

import logging
from typing import Any

import voluptuous as vol
from aiohttp import web
from homeassistant.components import webhook, websocket_api
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util

from .backup_data import normalize_report
from .const import BACKUP_STORAGE_KEY, DOMAIN

_LOGGER = logging.getLogger(__name__)

BACKUP_EVENT = "hasos_backup_report"
MAX_BODY = 1_500_000
SAVE_DELAY = 5


class BackupState:
    """Der gespeicherte letzte Bericht und die Webhook-Kennung."""

    def __init__(self, hass: HomeAssistant) -> None:
        self._store: Store[dict[str, Any]] = Store(hass, 1, BACKUP_STORAGE_KEY)
        self.webhook_id: str = ""
        self.report: dict[str, Any] | None = None
        self.received: str | None = None

    async def async_load(self, hass: HomeAssistant) -> None:
        data = await self._store.async_load() or {}
        self.webhook_id = data.get("webhook_id") or ""
        self.report = data.get("report")
        self.received = data.get("received")
        if not self.webhook_id:
            self.webhook_id = webhook.async_generate_id()
            await self._store.async_save(self._data())

    def _data(self) -> dict[str, Any]:
        return {"webhook_id": self.webhook_id, "report": self.report, "received": self.received}

    @callback
    def save_later(self) -> None:
        self._store.async_delay_save(self._data, SAVE_DELAY)

    def overview(self) -> dict[str, Any]:
        return {"report": self.report, "received": self.received}


async def _handle_webhook(
    hass: HomeAssistant, webhook_id: str, request: web.Request
) -> web.Response:
    state: BackupState = hass.data[DOMAIN]["backup"]
    if request.content_length is not None and request.content_length > MAX_BODY:
        return web.json_response({"ok": False, "error": "too_large"}, status=413)
    try:
        payload = await request.json()
    except ValueError:
        return web.json_response({"ok": False, "error": "invalid_json"}, status=400)
    report = normalize_report(payload, state.report)
    if report is None:
        return web.json_response({"ok": False, "error": "invalid_report"}, status=400)
    state.report = report
    state.received = dt_util.utcnow().isoformat()
    state.save_later()
    hass.bus.async_fire(
        BACKUP_EVENT,
        {
            "status": report["status"],
            "last_run": report["last_run"],
            "jobs": [{"name": j["name"], "result": j["result"]} for j in report["jobs"]],
        },
    )
    return web.json_response({"ok": True})


async def async_setup_backup(hass: HomeAssistant) -> None:
    """Webhook und WebSocket-Befehle anmelden (einmal, beim Start der Integration)."""
    state = BackupState(hass)
    await state.async_load(hass)
    hass.data.setdefault(DOMAIN, {})["backup"] = state
    webhook.async_register(
        hass,
        DOMAIN,
        "HasOS Backup",
        state.webhook_id,
        _handle_webhook,
        local_only=True,
        allowed_methods=["POST"],
    )
    websocket_api.async_register_command(hass, ws_backup_overview)
    websocket_api.async_register_command(hass, ws_backup_setup)


@websocket_api.websocket_command({vol.Required("type"): "hasos/backup_overview"})
@callback
def ws_backup_overview(hass: HomeAssistant, connection, msg: dict) -> None:
    state: BackupState = hass.data[DOMAIN]["backup"]
    connection.send_result(msg["id"], state.overview())


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "hasos/backup_setup"})
@callback
def ws_backup_setup(hass: HomeAssistant, connection, msg: dict) -> None:
    state: BackupState = hass.data[DOMAIN]["backup"]
    connection.send_result(msg["id"], {"webhook_id": state.webhook_id})
