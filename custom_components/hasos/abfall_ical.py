"""Abfuhrtermine aus einer iCal-Adresse (.ics), für jeden Entsorger mit Kalender-Export.

Bewusst klein gehalten: Abfuhrkalender bestehen aus ganztägigen Terminen, meist einzeln
aufgeführt, manchmal als einfache Wiederholung (RRULE mit FREQ, INTERVAL, COUNT, UNTIL).
Ausgenommene Tage (EXDATE) werden beachtet.
"""

from __future__ import annotations

import re
from datetime import date, timedelta

_MAX_TERMINE = 2000


def _unfold(text: str) -> list[str]:
    lines: list[str] = []
    for raw in text.replace("\r\n", "\n").replace("\r", "\n").split("\n"):
        if raw[:1] in (" ", "\t") and lines:
            lines[-1] += raw[1:]
        else:
            lines.append(raw)
    return lines


def _unescape(value: str) -> str:
    return (
        value.replace("\\n", " ").replace("\\N", " ").replace("\\,", ",")
        .replace("\\;", ";").replace("\\\\", "\\").strip()
    )


def _datum(value: str) -> date | None:
    """Das Datum eines DTSTART/EXDATE/UNTIL-Werts (Uhrzeit wird ignoriert)."""
    m = re.match(r"(\d{4})(\d{2})(\d{2})", value.strip())
    if not m:
        return None
    try:
        return date(int(m[1]), int(m[2]), int(m[3]))
    except ValueError:
        return None


def _add_months(tag: date, months: int) -> date | None:
    month = tag.month - 1 + months
    year = tag.year + month // 12
    try:
        return tag.replace(year=year, month=month % 12 + 1)
    except ValueError:
        return None  # z. B. der 31. in einem kürzeren Monat: wie RFC 5545 übersprungen


def _wiederholungen(start: date, rule: str, bis: date) -> list[date]:
    teile = dict(
        part.split("=", 1) for part in rule.upper().split(";") if "=" in part
    )
    freq = teile.get("FREQ")
    try:
        interval = max(1, int(teile.get("INTERVAL", "1")))
        count = int(teile["COUNT"]) if "COUNT" in teile else None
    except ValueError:
        return [start]
    until = _datum(teile["UNTIL"]) if "UNTIL" in teile else None
    ende = min(bis, until) if until else bis
    tage: list[date] = []
    n = 0
    while len(tage) < _MAX_TERMINE:
        if freq == "DAILY":
            tag: date | None = start + timedelta(days=n * interval)
        elif freq == "WEEKLY":
            tag = start + timedelta(weeks=n * interval)
        elif freq == "MONTHLY":
            tag = _add_months(start, n * interval)
        elif freq == "YEARLY":
            tag = _add_months(start, 12 * n * interval)
        else:
            return [start]
        n += 1
        if tag is None:
            if n > 5000:
                break
            continue
        if tag > ende or (count is not None and n > count):
            break
        tage.append(tag)
    return tage


def parse_ical(text: str, bis: date) -> list[tuple[date, str]]:
    """(Tag, Titel) aller Termine bis ``bis``; Wiederholungen werden ausgerollt."""
    if "BEGIN:VCALENDAR" not in text.upper():
        raise ValueError("keine iCal-Datei")
    termine: set[tuple[date, str]] = set()
    event: dict[str, list[str]] | None = None
    for line in _unfold(text):
        if not line:
            continue
        upper = line.upper()
        if upper.startswith("BEGIN:VEVENT"):
            event = {}
            continue
        if upper.startswith("END:VEVENT"):
            if event is not None:
                termine.update(_event_termine(event, bis))
            event = None
            continue
        if event is None or ":" not in line:
            continue
        name_params, value = line.split(":", 1)
        name = name_params.split(";", 1)[0].upper()
        event.setdefault(name, []).append(value)
    return sorted(termine)


def _event_termine(event: dict[str, list[str]], bis: date) -> list[tuple[date, str]]:
    summary = _unescape((event.get("SUMMARY") or [""])[0])
    if (event.get("STATUS") or [""])[0].upper() == "CANCELLED" or not summary:
        return []
    start = _datum((event.get("DTSTART") or [""])[0])
    if start is None:
        return []
    if rule := (event.get("RRULE") or [""])[0]:
        tage = _wiederholungen(start, rule, bis)
    else:
        tage = [start] if start <= bis else []
    ausnahmen = {
        d for wert in event.get("EXDATE", []) for teil in wert.split(",") if (d := _datum(teil))
    }
    return [(tag, summary) for tag in tage if tag not in ausnahmen]


def webcal_zu_https(url: str) -> str:
    url = url.strip()
    if url.lower().startswith("webcal://"):
        return "https://" + url[len("webcal://"):]
    return url

