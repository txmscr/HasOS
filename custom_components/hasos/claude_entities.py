"""Sensoren der Claude-Nutzung (Namen und IDs wie in der bisherigen Integration)."""

from __future__ import annotations

import logging
from datetime import datetime
from typing import Any

from homeassistant.components.sensor import SensorDeviceClass, SensorEntity, SensorStateClass
from homeassistant.config_entries import ConfigEntry
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback
from homeassistant.helpers.update_coordinator import CoordinatorEntity

from .claude_usage import SENSOR_DEFINITIONS, ClaudeUsageCoordinator, device_info

_LOGGER = logging.getLogger(__name__)


async def async_setup_sensors(
    entry: ConfigEntry, async_add_entities: AddConfigEntryEntitiesCallback
) -> None:
    coordinator: ClaudeUsageCoordinator = entry.runtime_data
    async_add_entities(
        ClaudeUsageSensor(coordinator, entry, *definition) for definition in SENSOR_DEFINITIONS
    )

    # Grenzen und Aktionsguthaben können jederzeit dazukommen (neues Modell, Tarifwechsel):
    # bei jeder Aktualisierung neue Schlüssel ergänzen. Verschwundene bleiben als „nicht
    # verfügbar“ stehen, ihr Verlauf bleibt erhalten.
    known_limits: set[str] = set()
    known_promos: set[str] = set()

    def _sync() -> None:
        data = coordinator.data or {}
        new: list[SensorEntity] = [
            ClaudeLimitSensor(coordinator, entry, key, meta["label"])
            for key, meta in (data.get("limits") or {}).items()
            if key not in known_limits
        ]
        known_limits.update(e.limit_key for e in new if isinstance(e, ClaudeLimitSensor))
        promos = [
            ClaudePromoSensor(coordinator, entry, key, meta["label"])
            for key, meta in (data.get("promo_credits") or {}).items()
            if key not in known_promos
        ]
        known_promos.update(e.promo_key for e in promos)
        if new or promos:
            async_add_entities([*new, *promos])

    _sync()
    entry.async_on_unload(coordinator.async_add_listener(_sync))


class ClaudeUsageSensor(CoordinatorEntity[ClaudeUsageCoordinator], SensorEntity):
    """Ein Messwert des Verbrauchs."""

    _attr_has_entity_name = True

    def __init__(
        self,
        coordinator: ClaudeUsageCoordinator,
        entry: ConfigEntry,
        key: str,
        name: str,
        unit: str | None,
        icon: str,
        device_class: str | None,
    ) -> None:
        super().__init__(coordinator)
        self._key = key
        self._is_timestamp = device_class == "timestamp"
        self._attr_unique_id = f"{entry.entry_id}_{key}"
        self._attr_name = name
        self._attr_native_unit_of_measurement = unit
        self._attr_icon = icon
        if self._is_timestamp:
            self._attr_device_class = SensorDeviceClass.TIMESTAMP
        elif unit is not None:
            self._attr_state_class = SensorStateClass.MEASUREMENT
        self._attr_device_info = device_info(entry)

    @property
    def available(self) -> bool:
        if self._key == "api_error":
            return True
        return super().available and self._key in (self.coordinator.data or {})

    @property
    def native_value(self) -> Any:
        if self._key == "api_error":
            return 0 if self.coordinator.last_update_success else 1
        value = (self.coordinator.data or {}).get(self._key)
        if value is not None and self._is_timestamp:
            try:
                return datetime.fromisoformat(value)
            except (ValueError, TypeError):
                _LOGGER.warning("Ungültiger Zeitpunkt für %s", self._key)
                return None
        return value


class ClaudeLimitSensor(CoordinatorEntity[ClaudeUsageCoordinator], SensorEntity):
    """Eine Grenze (Sitzung, Woche, je Modell): Zustand in %, Reset und Rest als Attribute."""

    _attr_has_entity_name = True
    _attr_native_unit_of_measurement = "%"
    _attr_state_class = SensorStateClass.MEASUREMENT
    _attr_icon = "mdi:gauge"

    def __init__(
        self, coordinator: ClaudeUsageCoordinator, entry: ConfigEntry, key: str, label: str
    ) -> None:
        super().__init__(coordinator)
        self.limit_key = key
        self._attr_unique_id = f"{entry.entry_id}_limit_{key}"
        self._attr_name = f"{label} Usage"
        self._attr_device_info = device_info(entry)

    def _bucket(self) -> dict[str, Any] | None:
        return ((self.coordinator.data or {}).get("limits") or {}).get(self.limit_key)

    @property
    def available(self) -> bool:
        return super().available and self._bucket() is not None

    @property
    def native_value(self) -> Any:
        bucket = self._bucket()
        return None if bucket is None else bucket.get("percent")

    @property
    def extra_state_attributes(self) -> dict[str, Any] | None:
        bucket = self._bucket()
        if bucket is None:
            return None
        return {
            key: bucket.get(key)
            for key in ("resets_at", "severity", "is_active", "kind", "group", "model", "surface")
        }


class ClaudePromoSensor(CoordinatorEntity[ClaudeUsageCoordinator], SensorEntity):
    """Ein Aktionsguthaben: verbrauchte Dollar, Rest als Attribute."""

    _attr_has_entity_name = True
    _attr_device_class = SensorDeviceClass.MONETARY
    _attr_state_class = SensorStateClass.TOTAL
    _attr_native_unit_of_measurement = "USD"
    _attr_icon = "mdi:gift-outline"

    def __init__(
        self, coordinator: ClaudeUsageCoordinator, entry: ConfigEntry, key: str, label: str
    ) -> None:
        super().__init__(coordinator)
        self.promo_key = key
        self._attr_unique_id = f"{entry.entry_id}_promo_{key}"
        self._attr_name = f"{label} Promo Credits"
        self._attr_device_info = device_info(entry)

    def _promo(self) -> dict[str, Any] | None:
        return ((self.coordinator.data or {}).get("promo_credits") or {}).get(self.promo_key)

    @property
    def available(self) -> bool:
        return super().available and self._promo() is not None

    @property
    def native_value(self) -> Any:
        promo = self._promo()
        return None if promo is None else promo.get("used_dollars")

    @property
    def extra_state_attributes(self) -> dict[str, Any] | None:
        promo = self._promo()
        if promo is None:
            return None
        return {
            key: promo.get(key)
            for key in (
                "limit_dollars", "utilization", "resets_at", "ends_at", "program_id", "terms_line",
            )
        }
