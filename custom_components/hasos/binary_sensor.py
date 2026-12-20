"""Binärsensoren (Proxmox: Knoten online, VM/Container läuft)."""

from __future__ import annotations

from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from .const import is_proxmox
from .proxmox_entities import async_setup_binary_sensors


async def async_setup_entry(
    hass: HomeAssistant,
    entry: ConfigEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    if is_proxmox(entry):
        await async_setup_binary_sensors(entry, async_add_entities)
