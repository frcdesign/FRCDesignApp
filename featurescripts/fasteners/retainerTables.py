"""FRC's library retainers, generated for FRCDesignApp's FRCDesignLib: e-clips and retaining rings. Run `uv run fs gen`
after editing fastenerTables.py, which holds them.

They're the fasteners' Retainer feature and tables (fasteners.fs, fastenerTables.gen.fs), as a part set of their own
(`[tool.fs.parts.retainers]`) released into FRCDesignLib's shafts document, beside the shafts they go on: this sets its
studio and writes its manifest for FRCDesign, retainers.gen.json.
"""

from __future__ import annotations

import json
import pathlib
import runpy

from fs_cli.configured_studios import read_locations

_TABLES = runpy.run_path(str(pathlib.Path(__file__).with_name("fastenerTables.py")))
FRC = _TABLES["FRC"]

STUDIOS = {kind: FRC.studios[kind] for kind in _TABLES["RETAINER_KINDS"]}

# Where each studio was last released: `fs release retainers` records it beside this file
LOCATIONS = read_locations(pathlib.Path(__file__))

EXPORTS = {
    "retainers.gen.json": json.dumps(
        _TABLES["retainer_manifest"](FRC, LOCATIONS, pathlib.Path(__file__).name), indent=2
    )
    + "\n"
}
