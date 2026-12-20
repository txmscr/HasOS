"""Sensoren und Binärsensoren zu Proxmox VE (für Automationen und den Verlauf).

Die Karte braucht sie nicht, sie holt ihre Daten selbst. Neue Knoten, Gäste und Storages
kommen automatisch dazu; verschwundene bleiben als „nicht verfügbar“ stehen.
"""

from __future__ import annotations

from typing import Any

from homeassistant.components.binary_sensor import (
    BinarySensorDeviceClass,
    BinarySensorEntity,
)
from homeassistant.components.sensor import SensorEntity, SensorStateClass
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import PERCENTAGE
from homeassistant.core import callback
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback
from homeassistant.helpers.update_coordinator import CoordinatorEntity

from .proxmox import ProxmoxCoordinator, device_info


def storage_key(item: dict[str, Any]) -> str:
    """Gemeinsame Storages (shared) gibt es einmal, alle anderen je Knoten."""
    return item["storage"] if item.get("shared") else f"{item['node']}_{item['storage']}"


def _percent(used: float | None, total: float | None) -> float | None:
    if used is None or not total:
        return None
    return round(used / total * 100, 1)


def _find(items: list[dict[str, Any]], **match: Any) -> dict[str, Any] | None:
    return next((i for i in items if all(i.get(k) == v for k, v in match.items())), None)


async def async_setup_sensors(
    entry: ConfigEntry, async_add_entities: AddConfigEntryEntitiesCallback
) -> None:
    coordinator: ProxmoxCoordinator = entry.runtime_data
    async_add_entities(
        [
            SummarySensor(coordinator, entry, "nodes_online", "Knoten online", "mdi:server"),
            SummarySensor(coordinator, entry, "vms_running", "VMs laufend", "mdi:monitor"),
            SummarySensor(
                coordinator, entry, "containers_running", "Container laufend", "mdi:cube-outline"
            ),
            SummarySensor(
                coordinator, entry, "storage_max", "Fülligster Speicher", "mdi:harddisk", True
            ),
        ]
    )
    known: set[str] = set()

    @callback
    def _sync() -> None:
        data = coordinator.data or {}
        new: list[SensorEntity] = []
        for node in data.get("nodes", []):
            for metric in ("cpu", "ram"):
                key = f"{node['node']}_{metric}"
                if key not in known:
                    known.add(key)
                    new.append(NodeSensor(coordinator, entry, node["node"], metric))
        for item in data.get("storages", []):
            key = f"s_{storage_key(item)}"
            if key not in known:
                known.add(key)
                new.append(StorageSensor(coordinator, entry, item))
        if new:
            async_add_entities(new)

    _sync()
    entry.async_on_unload(coordinator.async_add_listener(_sync))


async def async_setup_binary_sensors(
    entry: ConfigEntry, async_add_entities: AddConfigEntryEntitiesCallback
) -> None:
    coordinator: ProxmoxCoordinator = entry.runtime_data
    known: set[str] = set()

    @callback
    def _sync() -> None:
        data = coordinator.data or {}
        new: list[BinarySensorEntity] = []
        for node in data.get("nodes", []):
            key = f"n_{node['node']}"
            if key not in known:
                known.add(key)
                new.append(NodeOnline(coordinator, entry, node["node"]))
        for guest in data.get("guests", []):
            key = f"g_{guest['vmid']}"
            if key not in known and not guest.get("template"):
                known.add(key)
                new.append(GuestRunning(coordinator, entry, guest["vmid"]))
        if new:
            async_add_entities(new)

    _sync()
    entry.async_on_unload(coordinator.async_add_listener(_sync))


class _Base(CoordinatorEntity[ProxmoxCoordinator]):
    _attr_has_entity_name = True

    def __init__(self, coordinator: ProxmoxCoordinator, entry: ConfigEntry) -> None:
        super().__init__(coordinator)
        self._entry_id = entry.entry_id
        self._attr_device_info = device_info(entry)

    @property
    def _data(self) -> dict[str, Any]:
        return self.coordinator.data or {}


class SummarySensor(_Base, SensorEntity):
    """Zahlen über das ganze System."""

    def __init__(
        self,
        coordinator: ProxmoxCoordinator,
        entry: ConfigEntry,
        key: str,
        name: str,
        icon: str,
        percent: bool = False,
    ) -> None:
        super().__init__(coordinator, entry)
        self._key = key
        self._attr_unique_id = f"{entry.entry_id}_{key}"
        self._attr_name = name
        self._attr_icon = icon
        self._attr_state_class = SensorStateClass.MEASUREMENT
        if percent:
            self._attr_native_unit_of_measurement = PERCENTAGE

    @property
    def native_value(self) -> float | int | None:
        data = self._data
        if self._key == "nodes_online":
            return sum(1 for n in data.get("nodes", []) if n["online"])
        if self._key in ("vms_running", "containers_running"):
            kind = "qemu" if self._key == "vms_running" else "lxc"
            return sum(
                1
                for g in data.get("guests", [])
                if g["type"] == kind and g["status"] == "running" and not g["template"]
            )
        values = [_percent(s["used"], s["total"]) for s in data.get("storages", [])]
        values = [v for v in values if v is not None]
        return max(values) if values else None


class NodeSensor(_Base, SensorEntity):
    """CPU- oder RAM-Auslastung eines Knotens in Prozent."""

    _attr_native_unit_of_measurement = PERCENTAGE
    _attr_state_class = SensorStateClass.MEASUREMENT

    def __init__(
        self, coordinator: ProxmoxCoordinator, entry: ConfigEntry, node: str, metric: str
    ) -> None:
        super().__init__(coordinator, entry)
        self._node = node
        self._metric = metric
        self._attr_unique_id = f"{entry.entry_id}_node_{node}_{metric}"
        self._attr_name = f"{node} {'CPU' if metric == 'cpu' else 'RAM'}"
        self._attr_icon = "mdi:cpu-64-bit" if metric == "cpu" else "mdi:memory"

    def _item(self) -> dict[str, Any] | None:
        return _find(self._data.get("nodes", []), node=self._node)

    @property
    def available(self) -> bool:
        item = self._item()
        return super().available and item is not None and item["online"]

    @property
    def native_value(self) -> float | None:
        item = self._item()
        if item is None:
            return None
        if self._metric == "cpu":
            return None if item["cpu"] is None else round(item["cpu"] * 100, 1)
        return _percent(item["mem"], item["maxmem"])


class StorageSensor(_Base, SensorEntity):
    """Belegung eines Storages in Prozent, Größen als Attribute."""

    _attr_native_unit_of_measurement = PERCENTAGE
    _attr_state_class = SensorStateClass.MEASUREMENT
    _attr_icon = "mdi:harddisk"

    def __init__(
        self, coordinator: ProxmoxCoordinator, entry: ConfigEntry, item: dict[str, Any]
    ) -> None:
        super().__init__(coordinator, entry)
        self._key = storage_key(item)
        self._attr_unique_id = f"{entry.entry_id}_storage_{self._key}"
        shared = item.get("shared")
        suffix = "" if shared else f" {item['node']}"
        self._attr_name = f"Speicher {item['storage']}{suffix}"

    def _item(self) -> dict[str, Any] | None:
        return next(
            (s for s in self._data.get("storages", []) if storage_key(s) == self._key), None
        )

    @property
    def available(self) -> bool:
        item = self._item()
        return super().available and item is not None and item["total"] is not None

    @property
    def native_value(self) -> float | None:
        item = self._item()
        return None if item is None else _percent(item["used"], item["total"])

    @property
    def extra_state_attributes(self) -> dict[str, Any] | None:
        item = self._item()
        if item is None:
            return None
        used, total = item["used"], item["total"]
        free = None if used is None or total is None else total - used
        return {
            "storage": item["storage"],
            "type": item["type"],
            "status": item["status"],
            "used_bytes": item["used"],
            "total_bytes": item["total"],
            "free_bytes": free,
            "content": item["content"],
        }


class NodeOnline(_Base, BinarySensorEntity):
    """Ob ein Knoten erreichbar ist."""

    _attr_device_class = BinarySensorDeviceClass.CONNECTIVITY

    def __init__(self, coordinator: ProxmoxCoordinator, entry: ConfigEntry, node: str) -> None:
        super().__init__(coordinator, entry)
        self._node = node
        self._attr_unique_id = f"{entry.entry_id}_node_{node}_online"
        self._attr_name = f"{node} online"

    @property
    def is_on(self) -> bool | None:
        item = _find(self._data.get("nodes", []), node=self._node)
        return None if item is None else item["online"]

    @property
    def extra_state_attributes(self) -> dict[str, Any] | None:
        item = _find(self._data.get("nodes", []), node=self._node)
        if item is None:
            return None
        return {"uptime": item["uptime"], "ip": item["ip"], "pve_version": item.get("pve_version")}


class GuestRunning(_Base, BinarySensorEntity):
    """Ob eine VM oder ein Container läuft; Werte als Attribute."""

    _attr_device_class = BinarySensorDeviceClass.RUNNING

    def __init__(self, coordinator: ProxmoxCoordinator, entry: ConfigEntry, vmid: int) -> None:
        super().__init__(coordinator, entry)
        self._vmid = vmid
        self._attr_unique_id = f"{entry.entry_id}_guest_{vmid}"

    def _item(self) -> dict[str, Any] | None:
        return _find(self._data.get("guests", []), vmid=self._vmid)

    @property
    def name(self) -> str | None:
        item = self._item()
        if item is None:
            return f"Gast {self._vmid}"
        return f"{'VM' if item['type'] == 'qemu' else 'CT'} {item['name']}"

    @property
    def icon(self) -> str:
        item = self._item()
        return "mdi:cube-outline" if item and item["type"] == "lxc" else "mdi:monitor"

    @property
    def available(self) -> bool:
        return super().available and self._item() is not None

    @property
    def is_on(self) -> bool | None:
        item = self._item()
        return None if item is None else item["status"] == "running"

    @property
    def extra_state_attributes(self) -> dict[str, Any] | None:
        item = self._item()
        if item is None:
            return None
        return {
            "vmid": item["vmid"],
            "typ": item["type"],
            "node": item["node"],
            "status": item["status"],
            "cpu_percent": None if item["cpu"] is None else round(item["cpu"] * 100, 1),
            "ram_percent": _percent(item["mem"], item["maxmem"]),
            "uptime": item["uptime"],
            "tags": item["tags"],
        }
