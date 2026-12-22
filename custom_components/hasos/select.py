"""The select "HasOS Design": which look all HasOS cards (and other cards) use."""

from __future__ import annotations

from homeassistant.components.select import SelectEntity
from homeassistant.const import EntityCategory
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback
from homeassistant.helpers.restore_state import RestoreEntity

from . import ParcelConfigEntry

DESIGNS = ["HasOS Modern", "HasOS IOS", "HasOS Tec", "HasOS Silence", "HasOS Signal"]


async def async_setup_entry(
    hass: HomeAssistant,
    entry: ParcelConfigEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    async_add_entities([DesignSelect(entry.entry_id)])


class DesignSelect(SelectEntity, RestoreEntity):
    """The cards read this entity (attribute ``hasos_design``) and change their look."""

    _attr_translation_key = "design"
    _attr_has_entity_name = False
    _attr_icon = "mdi:palette-swatch-variant"
    _attr_entity_category = EntityCategory.CONFIG
    _attr_options = DESIGNS
    _attr_extra_state_attributes = {"hasos_design": True}

    def __init__(self, entry_id: str) -> None:
        self._attr_unique_id = f"{entry_id}_design"
        self.entity_id = "select.hasos_design"
        self._attr_name = "HasOS Design"
        self._attr_current_option = DESIGNS[0]

    async def async_added_to_hass(self) -> None:
        await super().async_added_to_hass()
        last = await self.async_get_last_state()
        if last is not None and last.state in DESIGNS:
            self._attr_current_option = last.state

    async def async_select_option(self, option: str) -> None:
        self._attr_current_option = option
        self.async_write_ha_state()
