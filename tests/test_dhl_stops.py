"""DHL live tracking: stops of the driver before the parcel (public lookup, synthetic)."""

import pytest

from custom_components.hasos.carriers.dhl import parse_dhl_public
from custom_components.hasos.models import ParcelStatus, TrackingResult

NUMBER = "00340999999999999902"


def _answer(live, progress=4, text="Die Sendung wurde in das Zustellfahrzeug geladen."):
    details = {
        "sendungsverlauf": {
            "status": text,
            "datumAktuellerStatus": "2026-12-21T08:04:00+01:00",
            "fortschritt": progress,
            "maximalFortschritt": 5,
            "events": [{"datum": "2026-12-21T08:04:00+01:00",
                        "status": text}],
        },
        "istZugestellt": False,
        "zustellung": {"zustellzeitfensterVon": "2026-12-21T09:15:00+01:00",
                       "zustellzeitfensterBis": "2026-12-21T10:45:00+01:00"},
    }
    if live is not None:
        details["liveTracking"] = live
    return {"sendungen": [{"id": NUMBER, "sendungsdetails": details}], "rateLimited": False}


@pytest.mark.parametrize(
    ("live", "stops", "minimum"),
    [
        ({"authorized": True, "countdownTextKey": "CD01"}, 1, False),
        ({"authorized": True, "countdownTextKey": "CD02", "countdown": 7}, 7, False),
        ({"authorized": True, "countdownTextKey": "CD02", "countdown": "4"}, 4, False),
        ({"authorized": True, "countdownTextKey": "CD20"}, 20, True),
        ({"authorized": True, "countdownTextKey": "CD50"}, 50, True),
        ({"authorized": True, "countdownTextKey": "CD03"}, None, False),
        ({"authorized": True, "countdownTextKey": "CD25"}, None, False),
        ({"authorized": True, "countdownTextKey": "CD02"}, None, False),
        ({"authorized": True, "countdownTextKey": "CD02", "countdown": True}, None, False),
        ({"authorized": False}, None, False),
        ("kaputt", None, False),
        (None, None, False),
    ],
)
def test_stops(live, stops, minimum):
    r = parse_dhl_public(_answer(live))
    assert r.status is ParcelStatus.OUT_FOR_DELIVERY
    assert (r.stops_away, r.stops_min) == (stops, minimum)


def test_no_stops_when_not_out_for_delivery():
    answer = _answer({"countdownTextKey": "CD20"}, progress=3, text="Im Paketzentrum bearbeitet.")
    r = parse_dhl_public(answer)
    assert r.stops_away is None


def test_roundtrip():
    r = parse_dhl_public(_answer({"countdownTextKey": "CD20"}))
    back = TrackingResult.from_dict(r.to_dict())
    assert (back.stops_away, back.stops_min) == (20, True)
    old = r.to_dict()
    del old["stops_away"], old["stops_min"]
    assert TrackingResult.from_dict(old).stops_away is None
