"""The four HasOS designs as Home-Assistant themes."""

from custom_components.hasos.themes import install_themes, load_themes

NAMES = {"HasOS Modern", "HasOS IOS", "HasOS Tec", "HasOS Silence", "HasOS Signal"}


def test_themes_file_has_the_four_designs():
    themes = load_themes()
    assert set(themes) == NAMES
    assert themes["HasOS Tec"]["hasos-design"] == "tec"
    assert all(isinstance(v, str) for values in themes.values() for v in values.values())


async def test_install_adds_missing_themes_once(hass):
    hass.data["frontend_themes"] = {"mein_theme": {"primary-color": "red"}}
    events = []
    hass.bus.async_listen("themes_updated", events.append)
    themes = load_themes()

    assert install_themes(hass, themes) is True
    await hass.async_block_till_done()
    known = hass.data["frontend_themes"]
    assert NAMES <= set(known)
    assert "mein_theme" in known
    assert len(events) == 1

    assert install_themes(hass, themes) is False  # nothing new: no event, no loop
    await hass.async_block_till_done()
    assert len(events) == 1


async def test_install_without_frontend_does_nothing(hass):
    assert install_themes(hass, load_themes()) is False
