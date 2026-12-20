"""Proxmox VE: Cluster oder einzelner Host (Knoten, VMs, Container, Storages) per API-Token.

Die Integration liest nur, außer wenn die Karte im Editor Aktionen eingeschaltet hat und ein
Administrator sie auslöst (Start, Stopp, Neustart, Snapshot, Backup). Das Token bleibt im
Eintrag in Home Assistant; der Browser spricht nie selbst mit Proxmox. Für nur lesenden Zugriff
reicht die Rolle ``PVEAuditor``.

Aufbau: Der Koordinator holt ``/cluster/resources`` (eine Anfrage liefert Knoten, VMs,
Container und Storages) und je Knoten ``/nodes/<knoten>/status``. Alles Weitere (Hardware,
Konfiguration, Graphen, Snapshots, Backups, Aufgaben) fragt die Karte bei Bedarf über die
WebSocket-Schnittstelle ab (``proxmox_ws.py``).
"""

from __future__ import annotations

import asyncio
import logging
from datetime import timedelta
from typing import Any

import aiohttp
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import ConfigEntryAuthFailed
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.helpers.device_registry import DeviceEntryType, DeviceInfo
from homeassistant.helpers.update_coordinator import DataUpdateCoordinator, UpdateFailed

from .const import (
    CONF_PVE_HOST,
    CONF_PVE_INTERVAL,
    CONF_PVE_PORT,
    CONF_PVE_SECRET,
    CONF_PVE_TOKEN_ID,
    CONF_PVE_VERIFY_SSL,
    DEFAULT_PVE_INTERVAL,
    DOMAIN,
)

_LOGGER = logging.getLogger(__name__)

TIMEOUT = aiohttp.ClientTimeout(total=20)
DEFAULT_PORT = 8006


class ProxmoxError(Exception):
    """Proxmox nicht erreichbar oder Anfrage abgelehnt."""


class ProxmoxAuthError(ProxmoxError):
    """Das Token wurde abgelehnt (401)."""


class ProxmoxForbidden(ProxmoxError):
    """Dem Token fehlt die Berechtigung für diese Anfrage (403)."""


def clean_host(value: str) -> tuple[str, int | None]:
    """„https://pve.lan:8006/“ oder „pve.lan“ → („pve.lan“, 8006 oder None)."""
    text = (value or "").strip()
    for prefix in ("https://", "http://"):
        if text.lower().startswith(prefix):
            text = text[len(prefix) :]
    text = text.split("/", 1)[0].strip()
    port: int | None = None
    if text.startswith("["):  # IPv6 in eckigen Klammern
        host, _, rest = text[1:].partition("]")
        if rest.startswith(":") and rest[1:].isdigit():
            port = int(rest[1:])
        return host, port
    if text.count(":") == 1:
        host, _, p = text.partition(":")
        if p.isdigit():
            return host, int(p)
        return host, None
    return text, port


def base_url(host: str, port: int) -> str:
    """Adresse der Weboberfläche, z. B. https://pve.lan:8006."""
    shown = f"[{host}]" if ":" in host and not host.startswith("[") else host
    return f"https://{shown}:{port}"


class ProxmoxClient:
    """Dünner Client für ``/api2/json`` mit API-Token."""

    def __init__(
        self,
        hass: HomeAssistant,
        host: str,
        port: int,
        token_id: str,
        secret: str,
        verify_ssl: bool,
    ) -> None:
        self._session = async_get_clientsession(hass, verify_ssl=verify_ssl)
        self.host = host
        self.port = port
        self.base = f"{base_url(host, port)}/api2/json/"
        self._headers = {"Authorization": f"PVEAPIToken={token_id}={secret}"}

    async def _request(
        self, method: str, path: str, params: dict[str, Any] | None, data: dict[str, Any] | None
    ) -> Any:
        try:
            resp = await self._session.request(
                method,
                self.base + path.lstrip("/"),
                headers=self._headers,
                params=params or None,
                data=data or None,
                timeout=TIMEOUT,
            )
            if resp.status == 401:
                raise ProxmoxAuthError("Token abgelehnt")
            if resp.status == 403:
                raise ProxmoxForbidden("Berechtigung fehlt")
            if resp.status >= 400:
                reason = resp.reason or ""
                try:
                    body = await resp.json(content_type=None)
                    errors = body.get("errors") if isinstance(body, dict) else None
                    if errors:
                        reason = "; ".join(f"{k}: {v}" for k, v in errors.items())
                except (aiohttp.ClientError, ValueError):
                    pass
                raise ProxmoxError(f"{resp.status} {reason}".strip())
            body = await resp.json(content_type=None)
        except (aiohttp.ClientError, TimeoutError) as err:
            raise ProxmoxError(f"Proxmox nicht erreichbar: {err}") from err
        if not isinstance(body, dict) or "data" not in body:
            raise ProxmoxError("Unerwartete Antwort")
        return body["data"]

    async def get(self, path: str, params: dict[str, Any] | None = None) -> Any:
        return await self._request("GET", path, params, None)

    async def post(self, path: str, data: dict[str, Any] | None = None) -> Any:
        return await self._request("POST", path, None, data)

    async def try_get(self, path: str, params: dict[str, Any] | None = None) -> tuple[Any, str]:
        """(Daten, Fehler): genau eins von beiden ist leer. Ein Fehler stoppt nichts."""
        try:
            return await self.get(path, params), ""
        except ProxmoxForbidden:
            return None, "forbidden"
        except ProxmoxError as err:
            return None, str(err) or "error"


def client_for_entry(hass: HomeAssistant, entry: ConfigEntry) -> ProxmoxClient:
    data = entry.data
    return ProxmoxClient(
        hass,
        data[CONF_PVE_HOST],
        int(data.get(CONF_PVE_PORT, DEFAULT_PORT)),
        data[CONF_PVE_TOKEN_ID],
        data[CONF_PVE_SECRET],
        bool(data.get(CONF_PVE_VERIFY_SSL, False)),
    )


# ----- Aufbereiten -----


def _num(value: Any) -> float | None:
    try:
        return float(value)
    except (TypeError, ValueError):
        return None


def _int(value: Any) -> int | None:
    number = _num(value)
    return None if number is None else int(number)


def _tags(value: Any) -> list[str]:
    if isinstance(value, list):
        return [str(t) for t in value]
    return [t for t in str(value or "").replace(",", ";").split(";") if t]


def _node_details(raw: dict[str, Any] | None) -> dict[str, Any]:
    """Aus ``/nodes/<knoten>/status`` das, was die Karte zeigt."""
    if not isinstance(raw, dict):
        return {}
    cpu = raw.get("cpuinfo") or {}
    mem = raw.get("memory") or {}
    swap = raw.get("swap") or {}
    root = raw.get("rootfs") or {}
    boot = raw.get("boot-info") or {}
    kernel = raw.get("current-kernel") or {}
    load = [_num(x) for x in (raw.get("loadavg") or [])]
    return {
        "cpu_model": cpu.get("model"),
        "cpu_sockets": _int(cpu.get("sockets")),
        "cpu_cores": _int(cpu.get("cores")),
        "cpu_threads": _int(cpu.get("cpus")),
        "cpu_mhz": _num(cpu.get("mhz")),
        "mem_used": _num(mem.get("used")),
        "mem_total": _num(mem.get("total")),
        "swap_used": _num(swap.get("used")),
        "swap_total": _num(swap.get("total")),
        "root_used": _num(root.get("used")),
        "root_total": _num(root.get("total")),
        "load": load if len(load) == 3 else None,
        "iowait": _num(raw.get("wait")),
        "kernel": raw.get("kversion") or kernel.get("release"),
        "pve_version": raw.get("pveversion"),
        "boot_mode": boot.get("mode"),
        "secure_boot": boot.get("secureboot"),
    }


def normalize(
    resources: list[dict[str, Any]],
    cluster_status: list[dict[str, Any]] | None,
    node_status: dict[str, dict[str, Any]],
    version: dict[str, Any] | None,
) -> dict[str, Any]:
    """Die rohen Antworten in das Format der Karte umsetzen."""
    cluster_info: dict[str, Any] = {}
    node_info: dict[str, dict[str, Any]] = {}
    for item in cluster_status or []:
        if not isinstance(item, dict):
            continue
        if item.get("type") == "cluster":
            cluster_info = item
        elif item.get("type") == "node" and item.get("name"):
            node_info[item["name"]] = item

    nodes: list[dict[str, Any]] = []
    guests: list[dict[str, Any]] = []
    storages: list[dict[str, Any]] = []
    pools: list[str] = []
    for item in resources or []:
        if not isinstance(item, dict):
            continue
        kind = item.get("type")
        if kind == "node" and item.get("node"):
            name = item["node"]
            info = node_info.get(name, {})
            nodes.append(
                {
                    "node": name,
                    "online": item.get("status") == "online",
                    "cpu": _num(item.get("cpu")),
                    "cpus": _int(item.get("maxcpu")),
                    "mem": _num(item.get("mem")),
                    "maxmem": _num(item.get("maxmem")),
                    "disk": _num(item.get("disk")),
                    "maxdisk": _num(item.get("maxdisk")),
                    "uptime": _int(item.get("uptime")),
                    "ip": info.get("ip"),
                    "local": bool(info.get("local")),
                    **_node_details(node_status.get(name)),
                }
            )
        elif kind in ("qemu", "lxc") and item.get("vmid") is not None:
            guests.append(
                {
                    "type": kind,
                    "vmid": _int(item.get("vmid")),
                    "name": item.get("name") or f"{kind}-{item.get('vmid')}",
                    "node": item.get("node"),
                    "status": item.get("status") or "unknown",
                    "template": bool(_int(item.get("template"))),
                    "tags": _tags(item.get("tags")),
                    "cpu": _num(item.get("cpu")),
                    "cpus": _num(item.get("maxcpu")),
                    "mem": _num(item.get("mem")),
                    "maxmem": _num(item.get("maxmem")),
                    "disk": _num(item.get("disk")),
                    "maxdisk": _num(item.get("maxdisk")),
                    "netin": _num(item.get("netin")),
                    "netout": _num(item.get("netout")),
                    "diskread": _num(item.get("diskread")),
                    "diskwrite": _num(item.get("diskwrite")),
                    "uptime": _int(item.get("uptime")),
                    "lock": item.get("lock"),
                    "ha": item.get("hastate"),
                    "pool": item.get("pool"),
                }
            )
        elif kind == "storage" and item.get("storage"):
            storages.append(
                {
                    "storage": item["storage"],
                    "node": item.get("node"),
                    "type": item.get("plugintype"),
                    "content": [c for c in str(item.get("content") or "").split(",") if c],
                    "shared": bool(_int(item.get("shared"))),
                    "status": item.get("status") or "unknown",
                    "used": _num(item.get("disk")),
                    "total": _num(item.get("maxdisk")),
                }
            )
        elif kind == "pool" and item.get("pool"):
            pools.append(item["pool"])

    nodes.sort(key=lambda n: n["node"])
    guests.sort(key=lambda g: g["vmid"] or 0)
    storages.sort(key=lambda s: (s["storage"], s["node"] or ""))
    version = version if isinstance(version, dict) else {}
    return {
        "cluster": {
            "name": cluster_info.get("name"),
            "is_cluster": bool(cluster_info),
            "quorate": bool(_int(cluster_info.get("quorate"))) if cluster_info else None,
            "nodes": len(nodes),
            "version": _int(cluster_info.get("version")) if cluster_info else None,
            "pve_version": version.get("version"),
            "release": version.get("release"),
        },
        "nodes": nodes,
        "guests": guests,
        "storages": storages,
        "pools": sorted(set(pools)),
    }


def device_info(entry: ConfigEntry, name: str | None = None) -> DeviceInfo:
    return DeviceInfo(
        identifiers={(DOMAIN, f"proxmox_{entry.entry_id}")},
        name=name or entry.title,
        manufacturer="Proxmox",
        model="Proxmox VE",
        entry_type=DeviceEntryType.SERVICE,
    )


class ProxmoxCoordinator(DataUpdateCoordinator[dict[str, Any]]):
    """Holt Knoten, Gäste und Storages regelmäßig von Proxmox."""

    def __init__(self, hass: HomeAssistant, entry: ConfigEntry) -> None:
        interval = entry.options.get(CONF_PVE_INTERVAL, DEFAULT_PVE_INTERVAL)
        super().__init__(
            hass,
            _LOGGER,
            name=f"{DOMAIN}_proxmox",
            update_interval=timedelta(seconds=interval),
            config_entry=entry,
            always_update=False,
        )
        self.client = client_for_entry(hass, entry)
        self._version: dict[str, Any] | None = None

    @property
    def web_url(self) -> str:
        return base_url(self.client.host, self.client.port)

    async def _async_update_data(self) -> dict[str, Any]:
        try:
            resources = await self.client.get("cluster/resources")
        except ProxmoxAuthError as err:
            raise ConfigEntryAuthFailed("Proxmox hat das Token abgelehnt") from err
        except ProxmoxForbidden as err:
            raise UpdateFailed("Dem Token fehlt die Berechtigung (Rolle PVEAuditor)") from err
        except ProxmoxError as err:
            raise UpdateFailed(str(err)) from err
        if not isinstance(resources, list):
            raise UpdateFailed("Unerwartete Antwort von cluster/resources")

        online = [
            r["node"] for r in resources if r.get("type") == "node" and r.get("status") == "online"
        ]
        status_task = self.client.try_get("cluster/status")
        version_task = (
            self.client.try_get("version") if self._version is None else asyncio.sleep(0)
        )
        node_tasks = [self.client.try_get(f"nodes/{n}/status") for n in online]
        results = await asyncio.gather(status_task, version_task, *node_tasks)
        cluster_status = results[0][0]
        if self._version is None and isinstance(results[1], tuple) and results[1][0]:
            self._version = results[1][0]
        node_status = {n: r[0] for n, r in zip(online, results[2:], strict=True) if r[0]}
        return normalize(resources, cluster_status, node_status, self._version)
