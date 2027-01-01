"""Claude-Nutzung: Anmeldung, Übernahme der alten Integration, Sensoren und IDs."""

import time
from unittest.mock import patch

from homeassistant import config_entries
from homeassistant.config_entries import ConfigEntryState
from homeassistant.data_entry_flow import FlowResultType
from homeassistant.helpers import entity_registry as er
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.hasos.claude_usage import generate_pkce, parse_usage
from custom_components.hasos.const import CONF_CLAUDE_INTERVAL, CONF_TYP, DOMAIN, TYP_CLAUDE

EXCHANGE = "custom_components.hasos.config_flow.exchange_code"
ACCOUNT = "custom_components.hasos.config_flow.fetch_account"
FETCH = "aiohttp.ClientSession.get"

RAW = {
    "five_hour": {"utilization": 42.0, "resets_at": "2026-12-20T18:00:00+00:00"},
    "seven_day": {"utilization": 10.0, "resets_at": "2099-01-01T00:00:00+00:00"},
    "limits": [
        {"kind": "session", "percent": 42, "resets_at": "2026-12-20T18:00:00+00:00"},
        {"kind": "weekly_all", "percent": 10},
        {"kind": "weekly_scoped", "percent": 5, "scope": {"model": {"display_name": "Fable"}}},
    ],
    "promo_credits": [],
}
TOKENS = {"access_token": "AT", "refresh_token": "RT", "expires_in": 3600}
ME = ("acc-1", "Tim", "tim@example.com", "Max")


def test_pkce():
    verifier, challenge = generate_pkce()
    assert len(verifier) >= 43 and "=" not in challenge


def test_parse_usage():
    data = parse_usage(RAW)
    assert data["session_usage_percent"] == 42.0
    assert data["week_usage_percent"] == 10.0
    assert "week_usage_pace" in data
    assert set(data["limits"]) == {"session", "weekly_all", "weekly_scoped_fable"}
    assert data["limits"]["weekly_scoped_fable"]["label"] == "Weekly Fable Limit"
    spend = parse_usage(
        {"spend": {"enabled": True, "percent": 20, "used": {"amount_minor": 500}, "limit": None}}
    )
    assert spend["extra_usage_credits"] == 5 and spend["extra_usage_limit"] is None
    assert parse_usage({"extra_usage": {"is_enabled": False}})["extra_usage_enabled"] is False


async def test_login_creates_entry(hass):
    result = await hass.config_entries.flow.async_init(
        DOMAIN, context={"source": config_entries.SOURCE_USER}
    )
    result = await hass.config_entries.flow.async_configure(
        result["flow_id"], {"next_step_id": "claude"}
    )
    assert result["step_id"] == "claude_login"
    assert "claude.ai/oauth/authorize" in result["description_placeholders"]["url"]
    with patch(EXCHANGE, return_value=None):
        result = await hass.config_entries.flow.async_configure(
            result["flow_id"], {"auth_code": "bad"}
        )
    assert result["errors"] == {"auth_code": "claude_code_invalid"}
    with (
        patch(EXCHANGE, return_value=TOKENS),
        patch(ACCOUNT, return_value=ME),
        patch("custom_components.hasos.async_setup_entry", return_value=True),
    ):
        result = await hass.config_entries.flow.async_configure(
            result["flow_id"], {"auth_code": "code#state"}
        )
    assert result["type"] is FlowResultType.CREATE_ENTRY
    assert result["title"] == "Claude Usage (Tim - Max)"
    assert result["data"][CONF_TYP] == TYP_CLAUDE
    assert result["options"][CONF_CLAUDE_INTERVAL] == 300


async def _set_up_entry(hass, name="Tim"):
    entry = MockConfigEntry(
        domain=DOMAIN,
        data={
            CONF_TYP: TYP_CLAUDE, "access_token": "AT", "refresh_token": "RT",
            "expires_at": time.time() + 3600, "account_id": "acc-1", "account_name": name,
            "subscription_level": "Max",
        },
        unique_id="claude_acc-1",
    )
    entry.add_to_hass(hass)
    with patch(
        "custom_components.hasos.claude_usage.ClaudeUsageCoordinator._async_update_data",
        return_value=parse_usage(RAW),
    ):
        assert await hass.config_entries.async_setup(entry.entry_id)
        await hass.async_block_till_done()
    return entry


async def test_entities_keep_the_old_ids(hass):
    """Gleicher Gerätename + gleiche Entitätsnamen = gleiche IDs wie bei „Claude Usage“."""
    entry = await _set_up_entry(hass)
    assert entry.state is ConfigEntryState.LOADED
    for entity_id, state in (
        ("sensor.claude_usage_tim_max_session_usage", "42.0"),
        ("sensor.claude_usage_tim_max_week_usage", "10.0"),
        ("sensor.claude_usage_tim_max_session_limit_usage", "42"),
        ("sensor.claude_usage_tim_max_weekly_all_models_limit_usage", "10"),
        ("sensor.claude_usage_tim_max_weekly_fable_limit_usage", "5"),
        ("sensor.claude_usage_tim_max_api_error", "0"),
    ):
        assert hass.states.get(entity_id).state == state, entity_id
    reg = er.async_get(hass)
    assert reg.async_get("sensor.claude_usage_tim_max_session_usage").unique_id == (
        f"{entry.entry_id}_session_usage_percent"
    )
    assert await hass.config_entries.async_unload(entry.entry_id)


async def test_other_integration_is_left_alone(hass):
    """Eine installierte „Claude Usage“ wird weder gelesen noch angeboten."""
    old = MockConfigEntry(domain="hass_claude_usage", data={"access_token": "fremd"})
    old.add_to_hass(hass)
    quelle = {"source": config_entries.SOURCE_USER}
    result = await hass.config_entries.flow.async_init(DOMAIN, context=quelle)
    result = await hass.config_entries.flow.async_configure(
        result["flow_id"], {"next_step_id": "claude"}
    )
    assert result["step_id"] == "claude_login"
    assert hass.config_entries.async_get_entry(old.entry_id) is old


async def test_options_interval(hass):
    entry = await _set_up_entry(hass)
    result = await hass.config_entries.options.async_init(entry.entry_id)
    assert result["step_id"] == "claude_intervall"
    result = await hass.config_entries.options.async_configure(
        result["flow_id"], {CONF_CLAUDE_INTERVAL: 600}
    )
    assert result["type"] is FlowResultType.CREATE_ENTRY
    assert entry.options[CONF_CLAUDE_INTERVAL] == 600
