"""Kalender und Sensoren des Abfallkalenders."""

from __future__ import annotations

from datetime import datetime, timedelta
from typing import Any

from homeassistant.components.calendar import CalendarEntity, CalendarEvent
from homeassistant.components.sensor import SensorDeviceClass, SensorEntity
from homeassistant.config_entries import ConfigEntry
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback
from homeassistant.helpers.update_coordinator import CoordinatorEntity
from homeassistant.util import dt as dt_util

from .abfall import AbfallCoordinator, Abholung, gewaehlte_arten, tage_bis, tage_text


def _event(coordinator: AbfallCoordinator, termin: Abholung) -> CalendarEvent:
    art = coordinator.art(termin.art)
    return CalendarEvent(
        start=termin.tag,
        end=termin.tag + timedelta(days=1),
        summary=art.name,
        description=art.titel,
        location=coordinator.ort,
        uid=f"zaw-{termin.art}-{termin.tag.isoformat()}",
    )


class AbfallCalendar(CoordinatorEntity[AbfallCoordinator], CalendarEntity):
    """calendar.abfall: alle gewählten Abfuhrtermine als ganztägige Termine."""

    _attr_icon = "mdi:trash-can-outline"
    _attr_has_entity_name = True

    def __init__(self, coordinator: AbfallCoordinator) -> None:
        super().__init__(coordinator)
        self._attr_unique_id = f"{coordinator.entry.entry_id}_abfall_calendar"
        self._attr_name = None  # heißt wie das Gerät: calendar.abfall
        self._attr_device_info = coordinator.device_info

    @property
    def event(self) -> CalendarEvent | None:
        heute = dt_util.now().date()
        for termin in self.coordinator.sichtbare_termine():
            if termin.tag >= heute:
                return _event(self.coordinator, termin)
        return None

    async def async_get_events(
        self, hass: Any, start_date: datetime, end_date: datetime
    ) -> list[CalendarEvent]:
        events = [_event(self.coordinator, t) for t in self.coordinator.sichtbare_termine()]
        return [
            e for e in events
            if e.start_datetime_local < end_date and e.end_datetime_local > start_date
        ]


class _AbfallSensor(CoordinatorEntity[AbfallCoordinator], SensorEntity):
    _attr_has_entity_name = True
    _attr_device_class = SensorDeviceClass.DATE

    def __init__(self, coordinator: AbfallCoordinator) -> None:
        super().__init__(coordinator)
        self._attr_device_info = coordinator.device_info

    def _termine(self) -> list[Abholung]:
        heute = dt_util.now().date()
        return [t for t in self.coordinator.sichtbare_termine() if t.tag >= heute]


class AbfallNaechsteSensor(_AbfallSensor):
    """sensor.abfall_nachste_abholung: der nächste Termin, egal welche Tonne."""

    _attr_icon = "mdi:trash-can-outline"

    def __init__(self, coordinator: AbfallCoordinator) -> None:
        super().__init__(coordinator)
        self._attr_unique_id = f"{coordinator.entry.entry_id}_abfall_next"
        self._attr_name = "Nächste Abholung"

    def _naechste(self) -> list[Abholung]:
        termine = self._termine()
        if not termine:
            return []
        return [t for t in termine if t.tag == termine[0].tag]

    @property
    def native_value(self):
        naechste = self._naechste()
        return naechste[0].tag if naechste else None

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        naechste = self._naechste()
        if not naechste:
            return {"arten": [], "tage": None, "text": "Keine Termine"}
        tage = tage_bis(naechste[0].tag)
        arten = [self.coordinator.art(t.art) for t in naechste]
        return {
            "arten": [a.name for a in arten],
            "farben": [a.farbe for a in arten],
            "tage": tage,
            "text": f"{tage_text(tage)}: {', '.join(a.name for a in arten)}",
        }


class AbfallArtSensor(_AbfallSensor):
    """sensor.abfall_<art>: der nächste Termin einer Tonne."""

    def __init__(self, coordinator: AbfallCoordinator, key: str) -> None:
        super().__init__(coordinator)
        self._key = key
        art = coordinator.art(key)
        self._attr_unique_id = f"{coordinator.entry.entry_id}_abfall_{key.lower()}"
        self._attr_name = art.name
        self._attr_icon = art.icon

    def _naechster(self) -> Abholung | None:
        return next((t for t in self._termine() if t.art == self._key), None)

    @property
    def native_value(self):
        termin = self._naechster()
        return termin.tag if termin else None

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        art = self.coordinator.art(self._key)
        termin = self._naechster()
        tage = tage_bis(termin.tag) if termin else None
        folgende = [t.tag.isoformat() for t in self._termine() if t.art == self._key][:5]
        return {
            "art": art.titel,
            "farbe": art.farbe,
            "tage": tage,
            "text": tage_text(tage) if tage is not None else "Kein Termin",
            "termine": folgende,
        }


async def async_setup_calendar(
    entry: ConfigEntry, async_add_entities: AddConfigEntryEntitiesCallback
) -> None:
    async_add_entities([AbfallCalendar(entry.runtime_data)])


async def async_setup_sensors(
    entry: ConfigEntry, async_add_entities: AddConfigEntryEntitiesCallback
) -> None:
    coordinator: AbfallCoordinator = entry.runtime_data
    arten = sorted(gewaehlte_arten(entry, coordinator.data)) if coordinator.data else []
    async_add_entities(
        [AbfallNaechsteSensor(coordinator)]
        + [AbfallArtSensor(coordinator, key) for key in arten]
    )
