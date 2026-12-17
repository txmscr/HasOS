import json
from pathlib import Path

from custom_components.hasos import const

MANIFEST = Path(const.__file__).parent / "manifest.json"


def test_version_matches_manifest():
    assert const.VERSION == json.loads(MANIFEST.read_text())["version"]

