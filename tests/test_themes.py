"""The four HasOS designs as a theme file of its own in /config/themes."""

import json

from pytest_homeassistant_custom_component.common import async_mock_service

from custom_components.hasos.themes import (
    async_remove_themes,
    async_setup_themes,
    load_themes,
)

NAMES = {"HasOS Modern", "HasOS IOS", "HasOS Tec", "HasOS Silence", "HasOS Signal"}


def _themes():
    return json.loads(load_themes().split("\n", 1)[1])


def test_themes_file_has_the_designs():
    themes = _themes()
    assert set(themes) == NAMES
    assert themes["HasOS Tec"]["hasos-design"] == "tec"
    assert all(isinstance(v, str) for values in themes.values() for v in values.values())


async def test_written_once_and_removed(hass, tmp_path):
    hass.config.config_dir = str(tmp_path)
    reloads = async_mock_service(hass, "frontend", "reload_themes")
    ziel = tmp_path / "themes" / "hasos.yaml"

    await async_setup_themes(hass)
    assert ziel.read_text(encoding="utf-8") == load_themes()
    await async_setup_themes(hass)  # unchanged: no second reload
    await hass.async_block_till_done()
    assert len(reloads) == 1

    await async_remove_themes(hass)
    await hass.async_block_till_done()
    assert not ziel.exists() and len(reloads) == 2


async def test_foreign_file_is_left_alone(hass, tmp_path):
    hass.config.config_dir = str(tmp_path)
    ziel = tmp_path / "themes" / "hasos.yaml"
    ziel.parent.mkdir()
    ziel.write_text("mein: {}\n", encoding="utf-8")

    await async_setup_themes(hass)
    await async_remove_themes(hass)
    assert ziel.read_text(encoding="utf-8") == "mein: {}\n"
