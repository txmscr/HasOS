"""Veeam-Backup-Status: Bericht aufbereiten, Webhook, WebSocket-Befehle."""

import pytest
from homeassistant.setup import async_setup_component
from pytest_homeassistant_custom_component.common import async_capture_events

from custom_components.hasos.backup import BACKUP_EVENT
from custom_components.hasos.backup_data import (
    entry_status,
    job_result,
    normalize_report,
    objects_from_entries,
    parse_size,
    summary_from_entries,
)
from custom_components.hasos.const import DOMAIN

ENTRIES = [
    {"t": "Primary bottleneck: Source", "s": "ESucceeded"},
    {"t": "Job finished with error at 19.12.2026 20:47:41", "s": "EFailed"},
    {"t": "Backed up 12 files and 3 folders (1,5 GB)", "s": "ESucceeded"},
    {"t": "Sending e-mail report\n Details: no valid token", "s": "EWarning"},
    {"t": "Processing \\\\Nas01\\Family", "s": "ESucceeded"},
    {"t": "Processing \\\\Nas01\\Tim Error: Job aborted", "s": "EFailed"},
]
REPORT = {
    "host": "Backup01",
    "sent": "2026-12-19T19:50:00Z",
    "jobs": [
        {
            "name": "NAS Backup",
            "type": "File Backup",
            "result": "Warning",
            "state": "Stopped",
            "start": "2026-12-19T19:45:01Z",
            "end": "2026-12-19T19:47:41Z",
            "entries": ENTRIES,
        }
    ],
    "repositories": [
        {"name": "Backup Storage", "path": "D:\\Backup", "total": 4.0e12, "free": 1.5e12}
    ],
}


def test_parse_size():
    assert parse_size("0 B") == 0
    assert parse_size("1,5 GB") == 1_500_000_000
    assert parse_size("1.5 GB") == 1_500_000_000
    assert parse_size("1,234.5 MB") == 1_234_500_000
    assert parse_size("viel") is None


def test_statuses():
    assert entry_status("EFailed") == "error"
    assert entry_status("EWarning") == "warning"
    assert entry_status("ESucceeded") == "success"
    assert entry_status("EInfo") == "info"
    assert job_result("Success", "Stopped") == "success"
    assert job_result("None", "Working") == "running"
    assert job_result("Failed", "Stopped") == "error"
    assert job_result("???", "Stopped") == "unknown"


def test_objects_and_summary():
    entries = normalize_report(REPORT)["jobs"][0]["entries"]
    assert objects_from_entries(entries) == [
        {"name": "\\\\Nas01\\Family", "status": "success", "message": ""},
        {"name": "\\\\Nas01\\Tim", "status": "error", "message": "Job aborted"},
    ]
    summary = summary_from_entries(entries)
    assert summary == {"files": 12, "folders": 3, "size": 1_500_000_000, "text": "1,5 GB"}
    # Die Details einer Zeile (zweite Zeile des Titels) bleiben erhalten.
    assert entries[3] == {"t": "Sending e-mail report", "d": "no valid token", "s": "warning"}


def test_report_with_a_failed_folder_is_an_error_even_if_veeam_says_warning():
    report = normalize_report(REPORT)
    assert report["status"] == "error"
    job = report["jobs"][0]
    assert job["result"] == "error"
    assert job["duration"] == 160
    assert job["bytes"] == 1_500_000_000
    assert job["end"] == "2026-12-19T19:47:41+00:00"
    assert report["last_run"] == job["end"]
    assert report["repositories"][0]["free"] == 1_500_000_000_000
    assert job["sources"] == ["\\\\Nas01\\Family", "\\\\Nas01\\Tim"]


def test_last_success_is_kept_from_the_previous_report():
    job = {"name": "J", "state": "Stopped"}
    ok = {"jobs": [{**job, "result": "Success", "end": "2026-12-01T10:00:00Z"}]}
    first = normalize_report(ok)
    assert first["jobs"][0]["last_success"] == "2026-12-01T10:00:00+00:00"
    bad = {"jobs": [{**job, "result": "Failed", "end": "2026-12-08T10:00:00Z"}]}
    second = normalize_report(bad, first)
    assert second["jobs"][0]["result"] == "error"
    assert second["jobs"][0]["last_success"] == "2026-12-01T10:00:00+00:00"


def test_running_job_and_worst_status():
    report = normalize_report(
        {
            "jobs": [
                {"name": "A", "result": "Success", "state": "Stopped"},
                {"name": "B", "result": "None", "state": "Working", "progress": 40},
            ]
        }
    )
    assert report["status"] == "running"
    assert report["jobs"][1]["progress"] == 40


def test_garbage_is_refused_and_never_crashes():
    assert normalize_report(None) is None
    assert normalize_report([]) is None
    assert normalize_report({"jobs": "x"}) is None
    report = normalize_report(
        {
            "jobs": [
                1,
                {"name": None, "start": "kein Datum", "end": "0001-01-01T00:00:00", "bytes": -5,
                 "entries": [3, {"t": ""}, {"t": "x" * 5000, "s": None}]},
            ],
            "repositories": ["a", {"total": "viel", "free": True}],
        }
    )
    job = report["jobs"][0]
    assert job["name"] == "Backup"
    assert job["start"] is None
    assert job["end"] is None
    assert job["bytes"] is None
    assert len(job["entries"]) == 1
    assert len(job["entries"][0]["t"]) == 500
    assert report["repositories"] == [
        {"name": "Repository", "path": "", "total": None, "free": None}
    ]


async def _client_and_id(hass, hass_client_no_auth):
    assert await async_setup_component(hass, DOMAIN, {})
    await hass.async_block_till_done()
    webhook_id = hass.data[DOMAIN]["backup"].webhook_id
    return await hass_client_no_auth(), webhook_id


async def test_webhook_stores_the_report_and_fires_an_event(hass, hass_client_no_auth):
    client, webhook_id = await _client_and_id(hass, hass_client_no_auth)
    events = async_capture_events(hass, BACKUP_EVENT)
    resp = await client.post(f"/api/webhook/{webhook_id}", json=REPORT)
    assert resp.status == 200
    assert await resp.json() == {"ok": True}
    await hass.async_block_till_done()
    state = hass.data[DOMAIN]["backup"]
    assert state.report["status"] == "error"
    assert state.received
    assert events[0].data["status"] == "error"
    assert events[0].data["jobs"] == [{"name": "NAS Backup", "result": "error"}]


@pytest.mark.parametrize("body", ['{"jobs": "x"}', "kein json"])
async def test_webhook_refuses_bad_bodies(hass, hass_client_no_auth, body):
    client, webhook_id = await _client_and_id(hass, hass_client_no_auth)
    resp = await client.post(
        f"/api/webhook/{webhook_id}", data=body, headers={"Content-Type": "application/json"}
    )
    assert resp.status == 400
    assert hass.data[DOMAIN]["backup"].report is None


async def test_webhook_id_is_kept(hass):
    assert await async_setup_component(hass, DOMAIN, {})
    await hass.async_block_till_done()
    first = hass.data[DOMAIN]["backup"].webhook_id
    assert len(first) >= 20


async def test_ws_overview_for_everybody_and_setup_for_admins(hass, hass_ws_client):
    assert await async_setup_component(hass, DOMAIN, {})
    await hass.async_block_till_done()
    state = hass.data[DOMAIN]["backup"]
    state.report = normalize_report(REPORT)
    state.received = "2026-12-19T19:50:00+00:00"

    admin = await hass_ws_client(hass)
    await admin.send_json({"id": 1, "type": "hasos/backup_overview"})
    msg = await admin.receive_json()
    assert msg["success"] and msg["result"]["report"]["status"] == "error"
    assert "webhook_id" not in msg["result"]
    await admin.send_json({"id": 2, "type": "hasos/backup_setup"})
    msg = await admin.receive_json()
    assert msg["result"] == {"webhook_id": state.webhook_id}

    user = await hass.auth.async_create_user("Gast", group_ids=["system-users"])
    refresh = await hass.auth.async_create_refresh_token(user, "https://example.test")
    guest = await hass_ws_client(hass, access_token=hass.auth.async_create_access_token(refresh))
    await guest.send_json({"id": 1, "type": "hasos/backup_overview"})
    assert (await guest.receive_json())["success"]
    await guest.send_json({"id": 2, "type": "hasos/backup_setup"})
    msg = await guest.receive_json()
    assert not msg["success"] and msg["error"]["code"] == "unauthorized"


def test_history_runs_keep_their_log_for_the_detail_view():
    runs = [
        {
            "start": "2026-12-18T19:45:01Z",
            "end": "2026-12-18T19:47:41Z",
            "result": "Warning",
            "state": "Stopped",
            "entries": ENTRIES,
        },
        {"start": "2026-12-11T19:45:01Z", "end": "2026-12-11T19:46:01Z", "result": "Success"},
    ] + [{"result": "Success"}] * 12
    report = normalize_report({"jobs": [{"name": "J", "history": runs}]})
    history = report["jobs"][0]["history"]
    assert len(history) == 10
    first = history[0]
    assert first["result"] == "error"  # ein Ordner schlug fehl
    assert first["duration"] == 160
    assert first["summary"]["files"] == 12
    assert [o["status"] for o in first["objects"]] == ["success", "error"]
    assert len(first["entries"]) == len(ENTRIES)
    # Ein älterer Bericht ohne Protokoll bleibt lesbar.
    assert history[1]["entries"] == [] and history[1]["result"] == "success"


def test_task_details_show_the_real_warning():
    share = "\\\\nas\\daten"
    report = normalize_report(
        {
            "jobs": [
                {
                    "name": "NAS",
                    "result": "Warning",
                    "entries": [{"t": f"Processing {share}", "s": "EWarning"}],
                    "tasks": [
                        {
                            "name": share,
                            "status": "Warning",
                            "start": "2026-01-01T20:00:00Z",
                            "end": "2026-01-01T21:00:00Z",
                            "entries": [
                                {"t": "5 files transferred", "s": "EWarning", "sek": 90},
                                {"t": "Unable to backup x.exe: file is infected", "s": "EWarning"},
                                {"t": "Processing finished with warnings", "s": "EWarning"},
                            ],
                        }
                    ],
                }
            ]
        }
    )
    obj = report["jobs"][0]["objects"][0]
    assert obj["message"] == "Unable to backup x.exe: file is infected"
    assert obj["duration"] == 3600
    assert obj["entries"][0]["duration"] == 90
