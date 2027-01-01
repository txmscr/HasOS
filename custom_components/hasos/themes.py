"""Die vier HasOS-Designs als Home-Assistant-Themes in /config/themes/hasos.yaml.

HasOS schreibt eine eigene Datei. Sie erscheint in der Theme-Auswahl, wenn die
configuration.yaml die Zeile ``frontend: themes: !include_dir_merge_named themes`` enthält
(bei neueren Installationen Standard). Beim Entfernen von HasOS wird sie gelöscht.
"""

from __future__ import annotations

import logging
from pathlib import Path

from homeassistant.core import HomeAssistant

_LOGGER = logging.getLogger(__name__)

THEMES_FILE = Path(__file__).parent / "themes.json"
MARKE = "# Von HasOS erzeugt und beim Entfernen gelöscht. Nicht von Hand ändern.\n"


def load_themes() -> str:
    """Inhalt der Theme-Datei (JSON ist gültiges YAML; blockierend)."""
    return MARKE + THEMES_FILE.read_text(encoding="utf-8")


def _ziel(hass: HomeAssistant) -> Path:
    return Path(hass.config.path("themes", "hasos.yaml"))


def _schreiben(ziel: Path) -> bool:
    inhalt = load_themes()
    if ziel.is_file() and ziel.read_text(encoding="utf-8") == inhalt:
        return False
    ziel.parent.mkdir(exist_ok=True)
    ziel.write_text(inhalt, encoding="utf-8")
    return True


def _loeschen(ziel: Path) -> bool:
    # Nur die eigene Datei: eine gleichnamige von Hand angelegte bleibt.
    if not ziel.is_file() or not ziel.read_text(encoding="utf-8").startswith(MARKE):
        return False
    ziel.unlink()
    return True


async def _neu_laden(hass: HomeAssistant) -> None:
    if hass.services.has_service("frontend", "reload_themes"):
        await hass.services.async_call("frontend", "reload_themes")


async def async_setup_themes(hass: HomeAssistant) -> None:
    """Theme-Datei anlegen oder aktualisieren."""
    ziel = _ziel(hass)
    try:
        # Eine fremde hasos.yaml nicht überschreiben.
        if await hass.async_add_executor_job(_fremd, ziel):
            _LOGGER.warning("%s gehört nicht HasOS und bleibt unverändert", ziel)
            return
        geschrieben = await hass.async_add_executor_job(_schreiben, ziel)
    except (OSError, ValueError) as err:
        _LOGGER.warning("Could not write the HasOS themes (%s)", err)
        return
    if geschrieben:
        await _neu_laden(hass)


def _fremd(ziel: Path) -> bool:
    return ziel.is_file() and not ziel.read_text(encoding="utf-8").startswith(MARKE)


async def async_remove_themes(hass: HomeAssistant) -> None:
    """Theme-Datei löschen, wenn HasOS entfernt wird."""
    try:
        geloescht = await hass.async_add_executor_job(_loeschen, _ziel(hass))
    except (OSError, ValueError) as err:
        _LOGGER.warning("Could not remove the HasOS themes (%s)", err)
        return
    if geloescht:
        await _neu_laden(hass)
