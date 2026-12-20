"""Offer the four HasOS designs as Home-Assistant themes.

The themes appear in the profile (Theme), in a view's "Design" and in every other theme
picker. The cards read the variable ``--hasos-design`` of the active theme and follow it.
The frontend keeps its themes in ``hass.data["frontend_themes"]``; a "Reload themes" replaces
that dict, so the themes are put back when the frontend announces ``themes_updated``.
"""

from __future__ import annotations

import json
import logging
from pathlib import Path
from typing import Any

from homeassistant.core import Event, HomeAssistant, callback

_LOGGER = logging.getLogger(__name__)

THEMES_FILE = Path(__file__).parent / "themes.json"
DATA_FRONTEND_THEMES = "frontend_themes"
EVENT_THEMES_UPDATED = "themes_updated"


def load_themes() -> dict[str, dict[str, str]]:
    """The themes (name -> variables) written by scripts/themes-export.mjs (blocking)."""
    return json.loads(THEMES_FILE.read_text(encoding="utf-8"))


@callback
def install_themes(hass: HomeAssistant, themes: dict[str, dict[str, str]]) -> bool:
    """Add our themes to the frontend's. True when something was added (clients are told)."""
    known: Any = hass.data.get(DATA_FRONTEND_THEMES)
    if not isinstance(known, dict):
        return False
    added = False
    for name, values in themes.items():
        if name not in known:
            known[name] = values
            added = True
    if added:
        hass.bus.async_fire(EVENT_THEMES_UPDATED)
    return added


async def async_setup_themes(hass: HomeAssistant) -> None:
    """Install the themes now, and again after the frontend or a reload replaced its themes."""
    try:
        themes = await hass.async_add_executor_job(load_themes)
    except (OSError, ValueError) as err:
        _LOGGER.warning("Could not read the HasOS themes (%s)", err)
        return

    @callback
    def _again(_event: Event | None = None) -> None:
        install_themes(hass, themes)

    _again()
    hass.bus.async_listen(EVENT_THEMES_UPDATED, _again)
    hass.bus.async_listen_once("homeassistant_started", _again)
