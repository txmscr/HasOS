"""Proxmox VE: Anmeldung, Aufbereiten, Sensoren, erlaubte Abfragen und Aktionen."""

from unittest.mock import patch

import pytest
from homeassistant import config_entries
from homeassistant.config_entries import ConfigEntryState
from homeassistant.data_entry_flow import FlowResultType
from homeassistant.helpers import entity_registry as er
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.hasos.const import (
    CONF_PVE_HOST,
    CONF_PVE_INTERVAL,
    CONF_PVE_PORT,
    CONF_PVE_SECRET,
    CONF_PVE_TOKEN_ID,
    CONF_PVE_VERIFY_SSL,
    CONF_TYP,
    DOMAIN,
    TYP_PROXMOX,
    is_parcel,
)
from custom_components.hasos.proxmox import (
    ProxmoxAuthError,
    ProxmoxClient,
    ProxmoxError,
    ProxmoxForbidden,
    base_url,
    clean_host,
    normalize,
)
from custom_components.hasos.proxmox_ws import path_allowed

REQUEST = "custom_components.hasos.proxmox.ProxmoxClient._request"

RESOURCES = [
    {"id": "node/pve1", "type": "node", "node": "pve1", "status": "online", "cpu": 0.25,
     "maxcpu": 8, "mem": 8e9, "maxmem": 32e9, "disk": 10e9, "maxdisk": 100e9, "uptime": 3600},
    {"id": "node/pve2", "type": "node", "node": "pve2", "status": "offline"},
    {"id": "qemu/100", "type": "qemu", "vmid": 100, "name": "haos", "node": "pve1",
     "status": "running", "cpu": 0.1, "maxcpu": 4, "mem": 2e9, "maxmem": 4e9, "uptime": 99,
     "tags": "ha;smart", "template": 0},
    {"id": "qemu/9000", "type": "qemu", "vmid": 9000, "name": "vorlage", "node": "pve1",
     "status": "stopped", "template": 1},
    {"id": "lxc/101", "type": "lxc", "vmid": 101, "name": "dns", "node": "pve1",
     "status": "running", "cpu": 0.01, "maxcpu": 1, "mem": 1e8, "maxmem": 5e8},
    {"id": "storage/pve1/local", "type": "storage", "storage": "local", "node": "pve1",
     "plugintype": "dir", "content": "iso,backup", "status": "available", "disk": 40e9,
     "maxdisk": 100e9, "shared": 0},
    {"id": "storage/pve1/nas", "type": "storage", "storage": "nas", "node": "pve1",
     "plugintype": "nfs", "content": "backup", "status": "available", "disk": 1e12,
     "maxdisk": 4e12, "shared": 1},
    {"id": "pool/lab", "type": "pool", "pool": "lab"},
]
STATUS = [
    {"type": "cluster", "name": "labor", "nodes": 2, "quorate": 1, "version": 3, "id": "cluster"},
    {"type": "node", "name": "pve1", "ip": "10.0.0.1", "online": 1, "local": 1, "id": "node/pve1"},
]
NODE_STATUS = {
    "cpuinfo": {"model": "Test CPU", "sockets": 1, "cores": 4, "cpus": 8, "mhz": "3000"},
    "memory": {"used": 8e9, "total": 32e9},
    "loadavg": ["0.1", "0.2", "0.3"],
    "kversion": "Linux 6.8",
    "pveversion": "pve-manager/8.2.4",
    "wait": 0.01,
    "boot-info": {"mode": "efi", "secureboot": 0},
}
VERSION = {"version": "8.2.4", "release": "8.2"}


async def fake_request(self, method, path, params, data):
    if method == "POST":
        fake_request.posts.append((path, data))
        return "UPID:pve1:0001:0002:0003:qmstart:100:root@pam:"
    table = {
        "cluster/resources": RESOURCES,
        "cluster/status": STATUS,
        "version": VERSION,
        "nodes/pve1/status": NODE_STATUS,
    }
    if path == "nodes/pve1/qemu/100/config":
        raise ProxmoxForbidden("Berechtigung fehlt")
    if path not in table:
        raise ProxmoxError("404 not found")
    return table[path]


fake_request.posts = []


@pytest.fixture(autouse=True)
def _reset():
    fake_request.posts.clear()


def test_clean_host():
    assert clean_host("https://pve.lan:8006/") == ("pve.lan", 8006)
    assert clean_host("192.168.1.5") == ("192.168.1.5", None)
    assert clean_host("pve:9000") == ("pve", 9000)
    assert clean_host("[fe80::1]:8006") == ("fe80::1", 8006)
    assert base_url("fe80::1", 8006) == "https://[fe80::1]:8006"


def test_normalize():
    data = normalize(RESOURCES, STATUS, {"pve1": NODE_STATUS}, VERSION)
    assert data["cluster"]["name"] == "labor" and data["cluster"]["quorate"] is True
    assert data["cluster"]["pve_version"] == "8.2.4"
    assert [n["node"] for n in data["nodes"]] == ["pve1", "pve2"]
    pve1 = data["nodes"][0]
    assert pve1["online"] and pve1["cpu_cores"] == 4 and pve1["load"] == [0.1, 0.2, 0.3]
    assert pve1["ip"] == "10.0.0.1" and pve1["boot_mode"] == "efi"
    assert not data["nodes"][1]["online"]
    haos = next(g for g in data["guests"] if g["vmid"] == 100)
    assert haos["tags"] == ["ha", "smart"] and haos["type"] == "qemu"
    assert next(g for g in data["guests"] if g["vmid"] == 9000)["template"] is True
    assert data["storages"][1]["shared"] and data["storages"][0]["content"] == ["iso", "backup"]
    assert data["pools"] == ["lab"]
    # ein einzelner Host: kein Cluster
    single = normalize(RESOURCES, [STATUS[1]], {}, None)
    assert single["cluster"]["is_cluster"] is False and single["cluster"]["quorate"] is None


def test_allowed_paths():
    for ok in (
        "version",
        "nodes/pve1/status",
        "nodes/pve1/qemu/100/config",
        "nodes/pve1/qemu/100/rrddata",
        "nodes/pve1/lxc/101/interfaces",
        "nodes/pve1/qemu/100/agent/network-get-interfaces",
        "nodes/pve1/storage/local/content",
        "nodes/pve1/disks/smart",
        "nodes/pve1/tasks/UPID:pve1:0001:0002:0003:qmstart:100:root@pam:/status",
    ):
        assert path_allowed(ok), ok
    for bad in (
        "access/users",
        "nodes/pve1/execute",
        "nodes/pve1/qemu/100/agent/exec",
        "nodes/pve1/qemu/100/vncproxy",
        "nodes/pve1/../../access/users",
        "nodes/pve1/qemu/abc/config",
        "nodes/pve1/qemu/100/config/extra",
        "nodes/pve1/lxc/101/status/start",
    ):
        assert not path_allowed(bad), bad


async def test_client_errors():
    class Resp:
        def __init__(self, status):
            self.status = status
            self.reason = "x"

        async def json(self, content_type=None):
            return {"data": 1}

    class Session:
        def __init__(self, status):
            self.status = status

        async def request(self, *a, **k):
            return Resp(self.status)

    async def run(status):
        client = ProxmoxClient.__new__(ProxmoxClient)
        client._session = Session(status)
        client.base = "https://x:8006/api2/json/"
        client._headers = {}
        return await client.get("version")

    assert await run(200) == 1
    with pytest.raises(ProxmoxAuthError):
        await run(401)
    with pytest.raises(ProxmoxForbidden):
        await run(403)
    with pytest.raises(ProxmoxError):
        await run(500)


async def _flow(hass, user_input, request=fake_request):
    result = await hass.config_entries.flow.async_init(
        DOMAIN, context={"source": config_entries.SOURCE_USER}
    )
    result = await hass.config_entries.flow.async_configure(
        result["flow_id"], {"next_step_id": "proxmox"}
    )
    assert result["step_id"] == "proxmox"
    with (
        patch(REQUEST, request),
        patch("custom_components.hasos.async_setup_entry", return_value=True),
    ):
        return await hass.config_entries.flow.async_configure(result["flow_id"], user_input)


FORM = {
    CONF_PVE_HOST: "https://pve1.lan:8006/",
    CONF_PVE_PORT: 8006,
    CONF_PVE_TOKEN_ID: "root@pam!hasos",
    CONF_PVE_SECRET: "geheim",
    CONF_PVE_VERIFY_SSL: False,
}


async def test_flow_creates_entry(hass):
    result = await _flow(hass, FORM)
    assert result["type"] is FlowResultType.CREATE_ENTRY
    assert result["title"] == "Proxmox labor"
    assert result["data"][CONF_TYP] == TYP_PROXMOX
    assert result["data"][CONF_PVE_HOST] == "pve1.lan"
    assert result["options"][CONF_PVE_INTERVAL] == 15
    assert not is_parcel(result["result"])


async def test_flow_errors(hass):
    async def auth(self, *a):
        raise ProxmoxAuthError("x")

    async def down(self, *a):
        raise ProxmoxError("Proxmox nicht erreichbar: weg")

    async def ssl(self, *a):
        raise ProxmoxError("Proxmox nicht erreichbar: certificate verify failed")

    for request, key in ((auth, "proxmox_invalid_auth"), (down, "proxmox_cannot_connect"),
                         (ssl, "proxmox_ssl")):
        result = await _flow(hass, FORM, request)
        assert result["type"] is FlowResultType.FORM
        assert result["errors"] == {"base": key}
    bad = await _flow(hass, {**FORM, CONF_PVE_TOKEN_ID: "ohne-name"})
    assert bad["errors"] == {CONF_PVE_TOKEN_ID: "proxmox_invalid_auth"}


async def _set_up(hass):
    entry = MockConfigEntry(
        domain=DOMAIN,
        title="Proxmox labor",
        data={
            CONF_TYP: TYP_PROXMOX, CONF_PVE_HOST: "pve1.lan", CONF_PVE_PORT: 8006,
            CONF_PVE_TOKEN_ID: "root@pam!hasos", CONF_PVE_SECRET: "geheim",
            CONF_PVE_VERIFY_SSL: False,
        },
        options={CONF_PVE_INTERVAL: 15},
        unique_id="proxmox_pve1.lan:8006",
    )
    entry.add_to_hass(hass)
    with patch(REQUEST, fake_request):
        assert await hass.config_entries.async_setup(entry.entry_id)
        await hass.async_block_till_done()
    return entry


async def test_entities(hass):
    entry = await _set_up(hass)
    assert entry.state is ConfigEntryState.LOADED
    reg = er.async_get(hass)
    ids = {e.unique_id: e.entity_id for e in er.async_entries_for_config_entry(reg, entry.entry_id)}
    for suffix in ("nodes_online", "vms_running", "containers_running", "storage_max",
                   "node_pve1_cpu", "node_pve1_ram", "node_pve1_online", "node_pve2_online",
                   "guest_100", "guest_101", "storage_nas", "storage_pve1_local"):
        assert f"{entry.entry_id}_{suffix}" in ids, suffix
    assert f"{entry.entry_id}_guest_9000" not in ids  # Vorlagen bekommen keinen Sensor
    state = lambda suffix: hass.states.get(ids[f"{entry.entry_id}_{suffix}"])  # noqa: E731
    assert state("nodes_online").state == "1"
    assert state("vms_running").state == "1"
    assert state("containers_running").state == "1"
    assert state("storage_max").state == "40.0"
    assert state("node_pve1_cpu").state == "25.0"
    assert state("node_pve1_ram").state == "25.0"
    assert state("node_pve1_online").state == "on"
    assert state("node_pve2_online").state == "off"
    assert state("guest_100").state == "on"
    assert state("guest_100").attributes["vmid"] == 100
    assert state("guest_100").name.endswith("VM haos")
    assert await hass.config_entries.async_unload(entry.entry_id)


async def _client(hass, hass_ws_client, admin=True):
    if admin:
        return await hass_ws_client(hass)
    user = await hass.auth.async_create_user("Gast", group_ids=["system-users"])
    refresh = await hass.auth.async_create_refresh_token(user, "https://x", )
    return await hass_ws_client(hass, access_token=hass.auth.async_create_access_token(refresh))


async def test_ws_overview_and_query(hass, hass_ws_client):
    entry = await _set_up(hass)
    with patch(REQUEST, fake_request):
        client = await _client(hass, hass_ws_client)
        await client.send_json({"id": 1, "type": "hasos/proxmox_overview"})
        reply = (await client.receive_json())["result"]
        assert reply["entry_id"] == entry.entry_id and reply["admin"] is True
        assert reply["web_url"] == "https://pve1.lan:8006"
        assert reply["data"]["guests"][0]["name"] == "haos"
        await client.send_json({
            "id": 2, "type": "hasos/proxmox_query",
            "requests": [
                {"key": "a", "path": "nodes/pve1/status"},
                {"key": "b", "path": "nodes/pve1/qemu/100/config"},
                {"key": "c", "path": "access/users"},
                {"key": "d", "path": "nodes/pve1/status", "params": {"bogus": "1"}},
                {"key": "e", "path": "nodes/pve1/nichts"},
            ],
        })
        result = (await client.receive_json())["result"]
    assert result["a"]["ok"] and result["a"]["data"]["kversion"] == "Linux 6.8"
    assert result["b"] == {"ok": False, "error": "forbidden"}
    assert result["c"] == {"ok": False, "error": "not_allowed"}
    assert result["d"] == {"ok": False, "error": "not_allowed"}
    assert result["e"]["ok"] is False
    assert entry.state is ConfigEntryState.LOADED


async def test_ws_non_admin(hass, hass_ws_client):
    await _set_up(hass)
    with patch(REQUEST, fake_request):
        client = await _client(hass, hass_ws_client, admin=False)
        await client.send_json({"id": 1, "type": "hasos/proxmox_overview"})
        reply = (await client.receive_json())["result"]
        assert reply["admin"] is False and reply["web_url"] is None and reply["data"]
        await client.send_json({"id": 2, "type": "hasos/proxmox_query", "requests": []})
        assert (await client.receive_json())["error"]["code"] == "not_allowed"
        await client.send_json({
            "id": 3, "type": "hasos/proxmox_action", "node": "pve1", "kind": "qemu",
            "vmid": 100, "action": "stop",
        })
        assert (await client.receive_json())["error"]["code"] == "not_allowed"
    assert fake_request.posts == []


async def test_ws_actions(hass, hass_ws_client):
    await _set_up(hass)
    base = {"type": "hasos/proxmox_action", "node": "pve1", "kind": "qemu", "vmid": 100}
    with patch(REQUEST, fake_request):
        client = await _client(hass, hass_ws_client)
        await client.send_json({"id": 1, **base, "action": "shutdown"})
        assert (await client.receive_json())["result"]["upid"].startswith("UPID:")
        await client.send_json({"id": 2, **base, "action": "snapshot", "snapname": "vor-update",
                                "description": "Test"})
        assert (await client.receive_json())["success"]
        await client.send_json({"id": 3, **base, "action": "snapshot", "snapname": "1 schlecht"})
        assert (await client.receive_json())["error"]["code"] == "invalid"
        await client.send_json({"id": 4, **base, "kind": "lxc", "vmid": 101, "action": "reset"})
        assert (await client.receive_json())["error"]["code"] == "invalid"
        await client.send_json({"id": 5, **base, "action": "backup", "storage": "nas",
                                "mode": "snapshot"})
        assert (await client.receive_json())["success"]
        await client.send_json({"id": 6, **base, "node": "../x", "action": "stop"})
        assert (await client.receive_json())["success"] is False
    assert fake_request.posts[0] == ("nodes/pve1/qemu/100/status/shutdown", None)
    assert fake_request.posts[1] == (
        "nodes/pve1/qemu/100/snapshot", {"snapname": "vor-update", "description": "Test"}
    )
    assert fake_request.posts[2] == (
        "nodes/pve1/vzdump", {"vmid": "100", "mode": "snapshot", "storage": "nas"}
    )
    assert len(fake_request.posts) == 3
