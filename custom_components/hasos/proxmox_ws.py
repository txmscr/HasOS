"""WebSocket-Befehle der Proxmox-Karte.

* ``hasos/proxmox_overview``: die Daten des Koordinators (jeder angemeldete Benutzer).
* ``hasos/proxmox_query``: Einzelheiten bei Bedarf (nur Administratoren), nur erlaubte
  Lese-Pfade und Parameter.
* ``hasos/proxmox_action``: Start, Stopp, Neustart, Snapshot, Backup (nur Administratoren).
  Ob die Karte die Knöpfe zeigt, entscheidet der Editor; Proxmox prüft zusätzlich die Rechte
  des Tokens (nötig: PVEVMAdmin bzw. PVEVMUser und PVEDatastoreUser für Backups).
"""

from __future__ import annotations

import asyncio
import re
from datetime import datetime
from typing import Any

import voluptuous as vol
from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant, callback

from .const import DOMAIN, is_proxmox
from .proxmox import ProxmoxCoordinator, ProxmoxError, ProxmoxForbidden

_NODE = r"[A-Za-z0-9][A-Za-z0-9-]*"
_STORE = r"[A-Za-z0-9][A-Za-z0-9._-]*"
_VMID = r"[0-9]{1,9}"
# Erlaubte Lese-Pfade (vollständiger Treffer). Alles andere wird abgelehnt.
ALLOWED_GET = tuple(
    re.compile(p)
    for p in (
        r"version",
        r"cluster/status",
        r"cluster/resources",
        r"cluster/tasks",
        r"cluster/backup",
        r"cluster/backup-info/not-backed-up",
        r"cluster/ha/status/current",
        rf"storage/{_STORE}",
        rf"nodes/{_NODE}/(status|version|time|subscription|network|services|apt/update|tasks"
        rf"|rrddata|disks/list|disks/smart|disks/zfs|hardware/pci|hardware/usb)",
        rf"nodes/{_NODE}/(qemu|lxc)/{_VMID}/(status/current|config|snapshot|rrddata|pending)",
        rf"nodes/{_NODE}/qemu/{_VMID}/agent/(network-get-interfaces|get-osinfo|get-fsinfo)",
        rf"nodes/{_NODE}/lxc/{_VMID}/interfaces",
        rf"nodes/{_NODE}/storage/{_STORE}/(status|content|rrddata)",
        rf"nodes/{_NODE}/tasks/UPID[^/]+/status",
        rf"nodes/{_NODE}/tasks/UPID[^/]+/log",
    )
)
# Erlaubte Parameter mit ihren Werten.
ALLOWED_PARAMS: dict[str, re.Pattern[str]] = {
    "timeframe": re.compile(r"hour|day|week|month|year"),
    "cf": re.compile(r"AVERAGE|MAX"),
    "content": re.compile(r"[a-z]+"),
    "vmid": re.compile(_VMID),
    "limit": re.compile(r"[0-9]{1,4}"),
    "start": re.compile(r"[0-9]{1,6}"),
    "disk": re.compile(r"/dev/[A-Za-z0-9/_-]{1,40}"),
    "since": re.compile(r"[0-9]{1,12}"),
    "errors": re.compile(r"[01]"),
    "source": re.compile(r"all|active|archive"),
}
MAX_REQUESTS = 12

_SNAP = re.compile(r"[A-Za-z][A-Za-z0-9_-]{0,39}")
GUEST_ACTIONS: dict[str, set[str]] = {
    "qemu": {"start", "stop", "shutdown", "reboot", "reset", "suspend", "resume"},
    "lxc": {"start", "stop", "shutdown", "reboot"},
}


def _coordinator(hass: HomeAssistant, entry_id: str | None) -> ProxmoxCoordinator | None:
    entries = [e for e in hass.config_entries.async_loaded_entries(DOMAIN) if is_proxmox(e)]
    if entry_id:
        entries = [e for e in entries if e.entry_id == entry_id]
    return entries[0].runtime_data if entries else None


def _clean_params(params: Any) -> dict[str, str] | None:
    """Nur bekannte Parameter mit erlaubten Werten; None bei etwas Unzulässigem."""
    clean: dict[str, str] = {}
    for key, value in (params or {}).items():
        pattern = ALLOWED_PARAMS.get(key)
        text = str(value)
        if pattern is None or not pattern.fullmatch(text):
            return None
        clean[key] = text
    return clean


def path_allowed(path: str) -> bool:
    return ".." not in path and any(p.fullmatch(path) for p in ALLOWED_GET)


@callback
def async_register_proxmox_websocket(hass: HomeAssistant) -> None:
    websocket_api.async_register_command(hass, ws_overview)
    websocket_api.async_register_command(hass, ws_query)
    websocket_api.async_register_command(hass, ws_action)


@websocket_api.websocket_command(
    {
        vol.Required("type"): "hasos/proxmox_overview",
        vol.Optional("entry_id"): str,
        vol.Optional("refresh", default=False): bool,
    }
)
@websocket_api.async_response
async def ws_overview(hass: HomeAssistant, connection, msg: dict) -> None:
    """Alles, was die Kachel braucht, plus die Liste der Proxmox-Einträge."""
    entries = [
        {"entry_id": e.entry_id, "title": e.title}
        for e in hass.config_entries.async_loaded_entries(DOMAIN)
        if is_proxmox(e)
    ]
    coordinator = _coordinator(hass, msg.get("entry_id"))
    if coordinator is None:
        connection.send_result(msg["id"], {"entries": entries, "data": None})
        return
    if msg["refresh"]:
        await coordinator.async_request_refresh()
    admin = bool(connection.user and connection.user.is_admin)
    connection.send_result(
        msg["id"],
        {
            "entries": entries,
            "entry_id": coordinator.config_entry.entry_id,
            "title": coordinator.config_entry.title,
            "ok": coordinator.last_update_success,
            "admin": admin,
            "web_url": coordinator.web_url if admin else None,
            "data": coordinator.data,
        },
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"): "hasos/proxmox_query",
        vol.Optional("entry_id"): str,
        vol.Required("requests"): [
            {
                vol.Required("key"): str,
                vol.Required("path"): str,
                vol.Optional("params"): dict,
            }
        ],
    }
)
@websocket_api.async_response
async def ws_query(hass: HomeAssistant, connection, msg: dict) -> None:
    """Mehrere Lese-Anfragen auf einmal; jeder Fehler steht nur bei seiner Anfrage."""
    if connection.user is None or not connection.user.is_admin:
        connection.send_error(msg["id"], "not_allowed", "Nur für Administratoren")
        return
    coordinator = _coordinator(hass, msg.get("entry_id"))
    if coordinator is None:
        connection.send_error(msg["id"], "not_found", "Kein Proxmox-Eintrag")
        return
    requests = msg["requests"][:MAX_REQUESTS]

    async def one(req: dict[str, Any]) -> tuple[str, dict[str, Any]]:
        path = str(req["path"]).strip("/")
        params = _clean_params(req.get("params"))
        if not path_allowed(path) or params is None:
            return req["key"], {"ok": False, "error": "not_allowed"}
        data, error = await coordinator.client.try_get(path, params)
        if error:
            return req["key"], {"ok": False, "error": error}
        return req["key"], {"ok": True, "data": data}

    results = await asyncio.gather(*(one(r) for r in requests))
    connection.send_result(msg["id"], dict(results))


@websocket_api.websocket_command(
    {
        vol.Required("type"): "hasos/proxmox_action",
        vol.Optional("entry_id"): str,
        vol.Required("node"): vol.Match(rf"^{_NODE}$"),
        vol.Required("kind"): vol.In(["qemu", "lxc"]),
        vol.Required("vmid"): vol.All(vol.Coerce(int), vol.Range(min=1, max=999999999)),
        vol.Required("action"): vol.In(
            [*sorted(set().union(*GUEST_ACTIONS.values())), "snapshot", "backup"]
        ),
        vol.Optional("snapname"): str,
        vol.Optional("description"): vol.All(str, vol.Length(max=200)),
        vol.Optional("storage"): vol.Match(rf"^{_STORE}$"),
        vol.Optional("mode"): vol.In(["snapshot", "suspend", "stop"]),
    }
)
@websocket_api.async_response
async def ws_action(hass: HomeAssistant, connection, msg: dict) -> None:
    """Eine Aktion an einer VM oder einem Container auslösen; Antwort: die Aufgaben-ID."""
    if connection.user is None or not connection.user.is_admin:
        connection.send_error(msg["id"], "not_allowed", "Nur für Administratoren")
        return
    coordinator = _coordinator(hass, msg.get("entry_id"))
    if coordinator is None:
        connection.send_error(msg["id"], "not_found", "Kein Proxmox-Eintrag")
        return
    kind, node, vmid, action = msg["kind"], msg["node"], msg["vmid"], msg["action"]
    base = f"nodes/{node}/{kind}/{vmid}"
    data: dict[str, Any] | None = None
    if action == "snapshot":
        name = msg.get("snapname") or datetime.now().strftime("hasos-%Y%m%d-%H%M")
        if not _SNAP.fullmatch(name):
            connection.send_error(msg["id"], "invalid", "Ungültiger Snapshot-Name")
            return
        path = f"{base}/snapshot"
        data = {"snapname": name}
        if msg.get("description"):
            data["description"] = msg["description"]
    elif action == "backup":
        path = f"nodes/{node}/vzdump"
        data = {"vmid": str(vmid), "mode": msg.get("mode", "snapshot")}
        if msg.get("storage"):
            data["storage"] = msg["storage"]
    elif action in GUEST_ACTIONS[kind]:
        path = f"{base}/status/{action}"
    else:
        connection.send_error(msg["id"], "invalid", "Aktion hier nicht möglich")
        return
    try:
        upid = await coordinator.client.post(path, data)
    except ProxmoxForbidden:
        connection.send_error(msg["id"], "forbidden", "Dem Token fehlt die Berechtigung")
        return
    except ProxmoxError as err:
        connection.send_error(msg["id"], "failed", str(err))
        return
    hass.async_create_task(coordinator.async_request_refresh())
    connection.send_result(msg["id"], {"upid": upid if isinstance(upid, str) else None})
