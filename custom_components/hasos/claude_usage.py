"""Claude-Nutzung: Verbrauch des Claude-Abos (Sitzung, Woche, Zusatznutzung) als Sensoren.

Ersetzt die Integration „Claude Usage“ (hass_claude_usage) aus HACS. Die Entitäten haben
dieselben Namen und IDs, damit Dashboards und die HasOS-Karte „Claude-Nutzung“ unverändert
weiterlaufen. Anmeldung wie bei Claude Code: Anmelde-Link öffnen, Code einfügen (OAuth mit
PKCE). Die Zugangsdaten bleiben im Eintrag in Home Assistant.

Teile der Auswertung folgen der MIT-lizenzierten Integration von Patrick van Staveren
(siehe LICENSE).
"""

from __future__ import annotations

import base64
import hashlib
import logging
import secrets
import time
from datetime import UTC, datetime, timedelta
from typing import Any
from urllib.parse import urlencode

import aiohttp
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import ConfigEntryAuthFailed
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.helpers.device_registry import DeviceEntryType, DeviceInfo
from homeassistant.helpers.update_coordinator import DataUpdateCoordinator, UpdateFailed
from homeassistant.util import slugify

from .const import CONF_CLAUDE_INTERVAL, DEFAULT_CLAUDE_INTERVAL, DOMAIN

_LOGGER = logging.getLogger(__name__)

# Öffentliche Kennung des Anmelde-Clients (dieselbe wie bei Claude Code), kein Geheimnis.
OAUTH_CLIENT_ID = "9d1c250a-e61b-44d9-88ed-5944d1962f5e"
OAUTH_AUTHORIZE_URL = "https://claude.ai/oauth/authorize"
OAUTH_TOKEN_URL = "https://console.anthropic.com/v1/oauth/token"
OAUTH_REDIRECT_URI = "https://console.anthropic.com/oauth/code/callback"
OAUTH_SCOPES = "user:profile"
USAGE_API_URL = "https://api.anthropic.com/api/oauth/usage"
PROFILE_API_URL = "https://api.anthropic.com/api/oauth/profile"
API_BETA_HEADER = "oauth-2025-04-20"

CONF_ACCESS_TOKEN = "access_token"
CONF_REFRESH_TOKEN = "refresh_token"
CONF_EXPIRES_AT = "expires_at"
CONF_ACCOUNT_ID = "account_id"
CONF_ACCOUNT_NAME = "account_name"
CONF_ACCOUNT_EMAIL = "account_email"
CONF_SUBSCRIPTION_LEVEL = "subscription_level"

OLD_DOMAIN = "hass_claude_usage"
TIMEOUT = aiohttp.ClientTimeout(total=15)

# (Schlüssel, Name, Einheit, Symbol, Geräteklasse). Namen und Schlüssel wie in der
# bisherigen Integration, damit die Entitäts-IDs gleich bleiben.
SENSOR_DEFINITIONS: list[tuple[str, str, str | None, str, str | None]] = [
    ("session_usage_percent", "Session Usage", "%", "mdi:timer-sand", None),
    ("session_reset_time", "Session Reset Time", None, "mdi:timer-refresh", "timestamp"),
    ("week_usage_percent", "Week Usage", "%", "mdi:calendar-week", None),
    ("week_usage_pace", "Week Usage Pace", "%", "mdi:speedometer", None),
    ("week_reset_time", "Weekly Reset Time", None, "mdi:calendar-clock", "timestamp"),
    ("week_sonnet_usage_percent", "Weekly Sonnet Usage", "%", "mdi:calendar-week", None),
    (
        "week_sonnet_reset_time", "Weekly Sonnet Reset Time", None, "mdi:calendar-clock",
        "timestamp",
    ),
    ("extra_usage_enabled", "Extra Usage Enabled", None, "mdi:toggle-switch", None),
    ("extra_usage_percent", "Extra Usage", "%", "mdi:credit-card", None),
    ("extra_usage_credits", "Extra Usage Credits", "credits", "mdi:credit-card-outline", None),
    ("extra_usage_limit", "Extra Usage Limit", "credits", "mdi:credit-card-settings", None),
    ("api_error", "API Error", "errors", "mdi:alert-circle", None),
]


# ----- Anmeldung (OAuth mit PKCE) -----


def generate_pkce() -> tuple[str, str]:
    """Prüfwert und Herausforderung für PKCE (S256)."""
    verifier = secrets.token_urlsafe(64)
    digest = hashlib.sha256(verifier.encode()).digest()
    return verifier, base64.urlsafe_b64encode(digest).rstrip(b"=").decode()


def authorize_url(challenge: str, state: str) -> str:
    """Der Anmelde-Link bei Claude."""
    params = urlencode(
        {
            "code": "true",
            "client_id": OAUTH_CLIENT_ID,
            "response_type": "code",
            "redirect_uri": OAUTH_REDIRECT_URI,
            "scope": OAUTH_SCOPES,
            "code_challenge": challenge,
            "code_challenge_method": "S256",
            "state": state,
        }
    )
    return f"{OAUTH_AUTHORIZE_URL}?{params}"


async def exchange_code(
    hass: HomeAssistant, code: str, verifier: str, expected_state: str | None
) -> dict[str, Any] | None:
    """Den eingefügten Code gegen Tokens tauschen; None bei Fehler.

    Der Code von Claude hat die Form ``code#state``.
    """
    parts = code.strip().split("#")
    auth_code = parts[0]
    state = parts[1] if len(parts) > 1 else ""
    if state and expected_state and state != expected_state:
        _LOGGER.error("Claude-Anmeldung: state passt nicht")
        return None
    payload = {
        "grant_type": "authorization_code",
        "code": auth_code,
        "state": state,
        "client_id": OAUTH_CLIENT_ID,
        "redirect_uri": OAUTH_REDIRECT_URI,
        "code_verifier": verifier,
    }
    try:
        resp = await async_get_clientsession(hass).post(
            OAUTH_TOKEN_URL, json=payload, timeout=TIMEOUT
        )
        if not resp.ok:
            _LOGGER.error("Claude-Anmeldung: Tausch abgelehnt (%s)", resp.status)
            return None
        data = await resp.json()
    except (aiohttp.ClientError, TimeoutError):
        _LOGGER.error("Claude-Anmeldung: Server nicht erreichbar")
        return None
    return data if isinstance(data, dict) and data.get("access_token") else None


async def fetch_account(
    hass: HomeAssistant, access_token: str
) -> tuple[str | None, str | None, str | None, str | None]:
    """Konto-Kennung, Name, E-Mail und Abo (Max/Pro) aus dem Profil."""
    try:
        resp = await async_get_clientsession(hass).get(
            PROFILE_API_URL,
            headers={"Authorization": f"Bearer {access_token}", "anthropic-beta": API_BETA_HEADER},
            timeout=TIMEOUT,
        )
        if not resp.ok:
            return None, None, None, None
        account = (await resp.json()).get("account") or {}
    except (aiohttp.ClientError, TimeoutError, ValueError):
        return None, None, None, None
    email = account.get("email")
    account_id = account.get("uuid") or account.get("id") or email
    name = account.get("display_name") or account.get("full_name") or email
    level = None
    if account.get("has_claude_max"):
        level = "Max"
    elif account.get("has_claude_pro"):
        level = "Pro"
    return account_id, name, email, level


def account_title(name: str | None, level: str | None) -> str:
    """„Claude Usage (Name - Max)“: Gerätename, damit die Entitäts-IDs gleich bleiben."""
    if not name:
        return "Claude Usage"
    return f"Claude Usage ({name} - {level})" if level else f"Claude Usage ({name})"


def token_data(tokens: dict[str, Any], old_refresh: str = "") -> dict[str, Any]:
    """Die Token-Felder für den Eintrag."""
    return {
        CONF_ACCESS_TOKEN: tokens["access_token"],
        CONF_REFRESH_TOKEN: tokens.get("refresh_token", old_refresh),
        CONF_EXPIRES_AT: time.time() + tokens.get("expires_in", 3600),
    }


# ----- Daten -----


def device_info(entry: ConfigEntry) -> DeviceInfo:
    """Das Gerät eines Kontos; alle Sensoren hängen daran."""
    return DeviceInfo(
        identifiers={(DOMAIN, f"claude_{entry.entry_id}")},
        name=account_title(
            entry.data.get(CONF_ACCOUNT_NAME), entry.data.get(CONF_SUBSCRIPTION_LEVEL)
        ),
        entry_type=DeviceEntryType.SERVICE,
    )


class ClaudeUsageCoordinator(DataUpdateCoordinator[dict[str, Any]]):
    """Holt den Verbrauch regelmäßig von Claude."""

    def __init__(self, hass: HomeAssistant, entry: ConfigEntry) -> None:
        interval = entry.options.get(CONF_CLAUDE_INTERVAL, DEFAULT_CLAUDE_INTERVAL)
        super().__init__(
            hass,
            _LOGGER,
            name=f"{DOMAIN}_claude",
            update_interval=timedelta(seconds=interval),
            config_entry=entry,
            always_update=False,
        )

    async def _async_update_data(self) -> dict[str, Any]:
        await self._ensure_valid_token()
        headers = {
            "Authorization": f"Bearer {self.config_entry.data[CONF_ACCESS_TOKEN]}",
            "anthropic-beta": API_BETA_HEADER,
        }
        try:
            resp = await async_get_clientsession(self.hass).get(
                USAGE_API_URL, headers=headers, timeout=TIMEOUT
            )
            if resp.status == 401:
                raise ConfigEntryAuthFailed("Anmeldung bei Claude abgelaufen")
            resp.raise_for_status()
            raw = await resp.json()
        except (aiohttp.ClientError, TimeoutError) as err:
            raise UpdateFailed(f"Claude nicht erreichbar: {err}") from err
        return parse_usage(raw)

    async def _ensure_valid_token(self) -> None:
        """Den Zugangs-Token erneuern, wenn er (fast) abgelaufen ist."""
        entry = self.config_entry
        if time.time() < entry.data.get(CONF_EXPIRES_AT, 0) - 60:
            return
        refresh = entry.data.get(CONF_REFRESH_TOKEN)
        if not refresh:
            raise ConfigEntryAuthFailed("Kein Erneuerungs-Token vorhanden")
        try:
            resp = await async_get_clientsession(self.hass).post(
                OAUTH_TOKEN_URL,
                json={
                    "grant_type": "refresh_token",
                    "refresh_token": refresh,
                    "client_id": OAUTH_CLIENT_ID,
                },
                timeout=TIMEOUT,
            )
            if resp.status in (400, 401, 403):
                raise ConfigEntryAuthFailed(f"Token-Erneuerung abgelehnt ({resp.status})")
            if not resp.ok:
                raise UpdateFailed(f"Token-Erneuerung fehlgeschlagen ({resp.status})")
            tokens = await resp.json()
        except (aiohttp.ClientError, TimeoutError) as err:
            raise UpdateFailed(f"Token-Erneuerung: Claude nicht erreichbar: {err}") from err
        if "access_token" not in tokens:
            raise ConfigEntryAuthFailed("Antwort ohne Zugangs-Token")
        self.hass.config_entries.async_update_entry(
            entry, data={**entry.data, **token_data(tokens, refresh)}
        )


def parse_usage(raw: dict[str, Any]) -> dict[str, Any]:
    """Die Antwort in flache Sensorwerte umsetzen."""
    data: dict[str, Any] = {}

    five = raw.get("five_hour")
    if five:
        data["session_usage_percent"] = five.get("utilization")
        data["session_reset_time"] = five.get("resets_at")

    seven = raw.get("seven_day")
    if seven:
        used = seven.get("utilization")
        reset = seven.get("resets_at")
        data["week_usage_percent"] = used
        data["week_reset_time"] = reset
        if used is not None and reset:
            try:
                week = 7 * 24 * 3600
                left = (datetime.fromisoformat(reset) - datetime.now(UTC)).total_seconds()
                data["week_usage_pace"] = round(used - (week - left) / week * 100, 1)
            except (ValueError, TypeError):
                pass

    sonnet = raw.get("seven_day_sonnet")
    if sonnet:
        data["week_sonnet_usage_percent"] = sonnet.get("utilization")
        data["week_sonnet_reset_time"] = sonnet.get("resets_at")

    # Zusatznutzung: älter unter "extra_usage" (Cent), neuer unter "spend" (Geldobjekte).
    extra = raw.get("extra_usage")
    spend = raw.get("spend")
    if extra and extra.get("is_enabled"):
        div = 10 ** extra.get("decimal_places", 2)
        used, limit = extra.get("used_credits"), extra.get("monthly_limit")
        data["extra_usage_enabled"] = True
        data["extra_usage_percent"] = extra.get("utilization")
        data["extra_usage_credits"] = used / div if used is not None else None
        data["extra_usage_limit"] = limit / div if limit is not None else None
    elif spend and spend.get("enabled"):
        used, limit = spend.get("used") or {}, spend.get("limit") or {}
        amount, cap = used.get("amount_minor"), limit.get("amount_minor")
        data["extra_usage_enabled"] = True
        data["extra_usage_percent"] = spend.get("percent")
        data["extra_usage_credits"] = (
            amount / 10 ** used.get("exponent", 2) if amount is not None else None
        )
        data["extra_usage_limit"] = (
            cap / 10 ** limit.get("exponent", 2) if cap is not None else None
        )
    elif extra is not None or spend is not None:
        data["extra_usage_enabled"] = False

    data["limits"] = parse_limits(raw.get("limits"))
    data["promo_credits"] = parse_promo_credits(raw.get("promo_credits"))
    return data


def parse_promo_credits(promos: list[dict[str, Any]] | None) -> dict[str, dict[str, Any]]:
    """Aktionsguthaben, je Programm ein Eintrag."""
    parsed: dict[str, dict[str, Any]] = {}
    for entry in promos or []:
        if not isinstance(entry, dict) or not entry.get("program_id"):
            continue
        key = slugify(str(entry["program_id"]))
        if key in parsed:
            continue
        ends = [
            p["ends_at"]
            for p in entry.get("periods") or []
            if isinstance(p, dict) and p.get("ends_at")
        ]
        parsed[key] = {
            "label": entry.get("label") or str(entry["program_id"]),
            "used_dollars": entry.get("used_dollars"),
            "limit_dollars": entry.get("limit_dollars"),
            "utilization": entry.get("utilization"),
            "resets_at": entry.get("resets_at"),
            "program_id": entry["program_id"],
            "ends_at": max(ends, default=None),
            "terms_line": entry.get("terms_line"),
        }
    return parsed


def parse_limits(limits: list[dict[str, Any]] | None) -> dict[str, dict[str, Any]]:
    """Die Grenzen (Sitzung, Woche, je Modell/Oberfläche), Schlüssel aus Art+Modell+Oberfläche."""
    parsed: dict[str, dict[str, Any]] = {}
    for entry in limits or []:
        if not isinstance(entry, dict) or not entry.get("kind"):
            continue
        kind = entry["kind"]
        scope = entry.get("scope") or {}
        model = (scope.get("model") or {}).get("display_name")
        surface = scope.get("surface")

        key_parts = [str(kind)]
        label: list[str] = []
        if kind == "session":
            label.append("Session Limit")
        elif kind == "weekly_all":
            label.append("Weekly All Models Limit")
        elif kind == "weekly_scoped":
            label.append("Weekly")
        else:
            label.append(str(kind).replace("_", " ").title())
        if model:
            key_parts.append(slugify(model))
            label.append(f"{model} Limit" if kind == "weekly_scoped" else model)
        elif kind == "weekly_scoped":
            label.append("Scoped Limit")
        if surface:
            key_parts.append(slugify(str(surface)))
            label.append(f"({surface})")

        key = "_".join(key_parts)
        if key in parsed:
            continue
        parsed[key] = {
            "label": " ".join(label),
            "percent": entry.get("percent"),
            "resets_at": entry.get("resets_at"),
            "severity": entry.get("severity"),
            "is_active": entry.get("is_active"),
            "kind": kind,
            "group": entry.get("group"),
            "model": model,
            "surface": surface,
        }
    return parsed
