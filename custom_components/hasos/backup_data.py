"""Veeam-Backup-Status: eine Meldung des Backup-Rechners prüfen und aufbereiten.

Reine Funktionen ohne Home Assistant (leicht zu testen). Der Backup-Rechner schickt per
PowerShell-Skript einen JSON-Bericht an den Webhook (siehe ``backup.py``); hier wird alles
geprüft, gekürzt und in die Form gebracht, die die Server-Karte anzeigt.
"""

from __future__ import annotations

import re
from datetime import UTC, datetime
from typing import Any

MAX_JOBS = 20
MAX_ENTRIES = 200
MAX_HISTORY = 10
MAX_HISTORY_ENTRIES = 100
MAX_REPOS = 10
MAX_TEXT = 500
MAX_TASKS = 50
MAX_TASK_ENTRIES = 100

# Ergebnis-Stufen, schlechteste zuerst (für den Gesamtstatus).
RANK = ("error", "warning", "running", "success", "unknown")

_RESULT = {
    "success": "success",
    "succeeded": "success",
    "warning": "warning",
    "failed": "error",
    "failure": "error",
    "error": "error",
}
_RUNNING = {"working", "starting", "postprocessing", "running", "resuming", "stopping"}
_ENTRY = {
    "esucceeded": "success",
    "succeeded": "success",
    "success": "success",
    "ewarning": "warning",
    "warning": "warning",
    "efailed": "error",
    "failed": "error",
    "error": "error",
}
_UNITS = {"B": 1, "KB": 1e3, "MB": 1e6, "GB": 1e9, "TB": 1e12, "PB": 1e15}
_SUMMARY = re.compile(
    r"Backed up\s+([\d.,]+)\s+files?\s+and\s+([\d.,]+)\s+folders?\s+\(([^)]+)\)", re.I
)
_SIZE = re.compile(r"^\s*([\d.,]+)\s*([KMGTP]?B)\s*$", re.I)


def _text(value: Any, limit: int = MAX_TEXT) -> str:
    if value is None:
        return ""
    return str(value).strip()[:limit]


def _time(value: Any) -> str | None:
    """Ein Zeitpunkt als UTC-ISO-Text; ohne Zeitzone gilt UTC; Unlesbares ergibt None."""
    if not isinstance(value, str) or not value.strip():
        return None
    try:
        parsed = datetime.fromisoformat(value.strip())
    except ValueError:
        return None
    if parsed.tzinfo is None:
        parsed = parsed.replace(tzinfo=UTC)
    if parsed.year < 2000:  # „01.01.0001“ = nie
        return None
    return parsed.astimezone(UTC).isoformat()


def _number(value: Any) -> float | None:
    if isinstance(value, bool) or not isinstance(value, int | float):
        return None
    return float(value) if value >= 0 else None


def _to_int(text: str) -> int:
    digits = re.sub(r"[.,]", "", text)
    return int(digits) if digits.isdigit() else 0


def parse_size(text: str) -> int | None:
    """„1,5 GB“ oder „700 MB“ in Bytes (Komma oder Punkt als Dezimalzeichen)."""
    match = _SIZE.match(text or "")
    if not match:
        return None
    number, unit = match.groups()
    if "," in number and "." in number:
        number = number.replace(",", "") if number.rfind(".") > number.rfind(",") else (
            number.replace(".", "").replace(",", ".")
        )
    else:
        number = number.replace(",", ".")
    try:
        return int(float(number) * _UNITS[unit.upper()])
    except (ValueError, KeyError):
        return None


def entry_status(value: Any) -> str:
    return _ENTRY.get(_text(value, 40).lower(), "info")


def job_result(result: Any, state: Any) -> str:
    """success | warning | error | running | unknown."""
    if _text(state, 40).lower() in _RUNNING:
        return "running"
    return _RESULT.get(_text(result, 40).lower(), "unknown")


def _entries(raw: Any) -> list[dict[str, str]]:
    out: list[dict[str, str]] = []
    if not isinstance(raw, list):
        return out
    for item in raw[:MAX_ENTRIES]:
        if not isinstance(item, dict):
            continue
        title = _text(item.get("t"), 2000)
        if not title:
            continue
        first, _, rest = title.partition("\n")
        detail = _text(item.get("d") or rest.replace("Details:", ""), MAX_TEXT)
        out.append({"t": first.strip()[:MAX_TEXT], "d": detail, "s": entry_status(item.get("s"))})
    return out


def objects_from_entries(entries: list[dict[str, str]]) -> list[dict[str, str]]:
    """Was gesichert wurde: die Zeilen „Processing <Quelle> [Error: <Grund>]“ des Protokolls."""
    objects = []
    for entry in entries:
        title = entry["t"]
        if not title.startswith("Processing "):
            continue
        name, sep, message = title[len("Processing "):].partition(" Error:")
        objects.append(
            {
                "name": name.strip(),
                "status": entry["s"],
                "message": (message.strip() if sep else "") or entry["d"],
            }
        )
    return objects


def _add_tasks(objects: list[dict[str, Any]], raw: Any) -> list[dict[str, Any]]:
    """Die Detailzeilen je Ordner/VM an die gesicherten Quellen hängen."""
    if not isinstance(raw, list):
        return objects
    by_name = {o["name"].casefold(): o for o in objects}
    for task in raw[:MAX_TASKS]:
        if not isinstance(task, dict) or not (name := _text(task.get("name"), 300)):
            continue
        lines = []
        for item in (task.get("entries") or [])[: MAX_TASK_ENTRIES * 2]:
            if not isinstance(item, dict) or not (title := _text(item.get("t"), 2000)):
                continue
            seconds = _number(item.get("sek"))
            lines.append(
                {
                    "t": title[:MAX_TEXT],
                    "s": entry_status(item.get("s")),
                    "time": _time(item.get("z")),
                    "duration": int(seconds) if seconds else None,
                }
            )
        obj = by_name.get(name.casefold())
        if obj is None:
            obj = {"name": name, "status": entry_status(task.get("status")), "message": ""}
            objects.append(obj)
        bad = [line for line in lines if line["s"] in ("error", "warning")]
        if not obj["message"] and bad:
            # Am genauesten ist eine Zeile ohne Dauer („Unable to backup …“), nicht die
            # Summen- oder Schlusszeile. Fehler gehen vor Warnungen.
            obj["message"] = min(
                bad,
                key=lambda b: (
                    b["s"] != "error",
                    b["t"].startswith("Processing finished"),
                    b["duration"] is not None,
                ),
            )["t"]
        start, end = _time(task.get("start")), _time(task.get("end"))
        obj["start"], obj["end"] = start, end
        obj["duration"] = None
        if start and end:
            seconds = (datetime.fromisoformat(end) - datetime.fromisoformat(start)).total_seconds()
            obj["duration"] = int(seconds) if seconds >= 0 else None
        # Lange Protokolle kürzen, Warnungen und Fehler bleiben
        obj["entries"] = [
            line
            for i, line in enumerate(lines)
            if i < MAX_TASK_ENTRIES or line["s"] in ("error", "warning")
        ]
    return objects


def summary_from_entries(entries: list[dict[str, str]]) -> dict[str, Any] | None:
    """„Backed up 12 files and 3 folders (1,5 GB)“ als Zahlen."""
    for entry in entries:
        match = _SUMMARY.search(entry["t"])
        if match:
            return {
                "files": _to_int(match.group(1)),
                "folders": _to_int(match.group(2)),
                "size": parse_size(match.group(3)),
                "text": match.group(3).strip(),
            }
    return None


def _run(raw: dict[str, Any], max_entries: int = MAX_ENTRIES) -> dict[str, Any]:
    """Ein Lauf (Session) mit Zeiten, Ergebnis und Protokoll: der letzte Lauf eines Jobs
    oder einer der früheren."""
    entries = _entries(raw.get("entries"))[:max_entries]
    result = job_result(raw.get("result"), raw.get("state"))
    # Ein Fehler im Protokoll (z. B. ein Ordner wurde nicht gesichert) zählt als Fehler, auch
    # wenn Veeam das Ergebnis des Auftrags nur als Warnung meldet.
    if result in ("success", "warning") and any(e["s"] == "error" for e in entries):
        result = "error"
    start, end = _time(raw.get("start")), _time(raw.get("end"))
    summary = summary_from_entries(entries)
    size = _number(raw.get("bytes"))
    if not size and summary and summary["size"]:
        size = float(summary["size"])
    duration = None
    if start and end:
        seconds = (datetime.fromisoformat(end) - datetime.fromisoformat(start)).total_seconds()
        duration = int(seconds) if seconds >= 0 else None
    progress = _number(raw.get("progress"))
    return {
        "result": result,
        "start": start,
        "end": end,
        "duration": duration,
        "progress": min(100, int(progress)) if progress is not None else None,
        "bytes": int(size) if size else None,
        "summary": summary,
        "objects": _add_tasks(objects_from_entries(entries), raw.get("tasks")),
        "entries": entries,
    }


def _history(raw: Any) -> list[dict[str, Any]]:
    """Die letzten Läufe eines Jobs (bis zu MAX_HISTORY), je mit Protokoll."""
    out = []
    if isinstance(raw, list):
        for item in raw[:MAX_HISTORY]:
            if isinstance(item, dict):
                out.append(_run(item, MAX_HISTORY_ENTRIES))
    return out


def _job(raw: dict[str, Any], previous: dict[str, Any] | None) -> dict[str, Any]:
    run = _run(raw)
    last_success = _time(raw.get("last_success"))
    if last_success is None and run["result"] == "success":
        last_success = run["end"]
    if last_success is None and previous:
        last_success = previous.get("last_success")
    sources = [
        _text(s, 300) for s in (raw.get("sources") or []) if isinstance(s, str) and s.strip()
    ][:50]
    if not sources:
        sources = [o["name"] for o in run["objects"]]
    return {
        "name": _text(raw.get("name"), 120) or "Backup",
        "type": _text(raw.get("type"), 60),
        **run,
        "sources": sources,
        "history": _history(raw.get("history")),
        "last_success": last_success,
        "next_run": _time(raw.get("next_run")),
    }


def _repo(raw: dict[str, Any]) -> dict[str, Any]:
    total, free = _number(raw.get("total")), _number(raw.get("free"))
    return {
        "name": _text(raw.get("name"), 120) or "Repository",
        "path": _text(raw.get("path"), 200),
        "total": int(total) if total else None,
        "free": int(free) if free is not None else None,
    }


def worst(results: list[str]) -> str:
    for level in RANK:
        if level in results:
            return level
    return "unknown"


def normalize_report(payload: Any, previous: dict[str, Any] | None = None) -> dict[str, Any] | None:
    """Der Bericht des Backup-Rechners in Kartenform; None, wenn er unbrauchbar ist."""
    if not isinstance(payload, dict) or not isinstance(payload.get("jobs"), list):
        return None
    old = {j["name"]: j for j in (previous or {}).get("jobs", [])}
    jobs = []
    for raw in payload["jobs"][:MAX_JOBS]:
        if isinstance(raw, dict):
            name = _text(raw.get("name"), 120) or "Backup"
            jobs.append(_job(raw, old.get(name)))
    repos = [
        _repo(r) for r in (payload.get("repositories") or [])[:MAX_REPOS] if isinstance(r, dict)
    ]
    ends = [j["end"] or j["start"] for j in jobs if j["end"] or j["start"]]
    return {
        "host": _text(payload.get("host"), 120),
        "sent": _time(payload.get("sent")),
        "status": worst([j["result"] for j in jobs]),
        "last_run": max(ends) if ends else None,
        "jobs": jobs,
        "repositories": repos,
    }
