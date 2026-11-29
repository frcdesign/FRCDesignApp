"""FTC's library retainers, generated for FRCDesignApp's ConfigLib: the e-clips goBILDA's REX shafts take. Run `uv run
fs gen` after editing fastenerTables.py, which holds them.

They're the fasteners' Retainer feature and tables (fasteners.fs, fastenerTables.gen.fs), configured to offer FTC's
alone, as a part set of their own (`[tool.fs.parts.ftcRetainers]`) released into ConfigLib's shafts document: this sets
its studio and writes its manifest for FRCDesign, ftcRetainers.gen.json. See docs/featurescripts/ftc-fasteners.md for where they come
from.
"""

from __future__ import annotations

import json
import pathlib
import runpy

from fs_cli.configured_studios import read_locations

_TABLES = runpy.run_path(str(pathlib.Path(__file__).with_name("fastenerTables.py")))
FTC = _TABLES["FTC"]

STUDIOS = {kind: FTC.studios[kind] for kind in _TABLES["RETAINER_KINDS"]}

# Where each studio was last released: `fs release ftcRetainers` records it beside this file
LOCATIONS = read_locations(pathlib.Path(__file__))

EXPORTS = {
    "ftcRetainers.gen.json": json.dumps(
        _TABLES["retainer_manifest"](FTC, LOCATIONS, pathlib.Path(__file__).name), indent=2
    )
    + "\n"
}
