# Gear racks

## Summary

WCP's gear racks, generated for FRCDesignApp: `libraryGearRack`, whole or cut to length. Files: `gearRacks.fs` (the
feature) and `gearRackTables.ts` (the racks and their sizes: the enums and data in `gearRackTables.gen.fs`, the Part Studio's
configuration, and FRCDesign's manifest `gearRacks.gen.json`).

Unreleased. It's a part set (see docs/featurescripts/parts.md) for FRCDesignLib's Gears document.

Robot gear cuts a rack's teeth into a part of your own; this is the one WCP sells.

| Part number | Pitch | Teeth | Pressure angle |
| --- | --- | --- | --- |
| WCP-0291 | 20 DP | 226 | 14.5 degrees |
| WCP-0543 | 10 DP | 113 | 20 degrees |

Both are 35.5 in long and 1/8 in thick, with a hole for a #10 screw every inch, the first 0.5 in from its end and the last
1 in from the other. An uncut end is half a tooth's gap, so racks butt together.

## Strings

Its labels, descriptions and messages are in [gearRacks.strings.txt](gearRacks.strings.txt), which `fs gen` writes.

| Message | When | Highlights | Closest std error |
| --- | --- | --- | --- |
| Selected vendor does not sell this combination, change the highlighted input. | The vendor sells no such part | The first input nothing is sold with | none |

The configuration only offers what's sold, so this shows only in the feature's own dialog.

## How it works

The rack runs along X from the origin, its pitch line on X, its teeth toward Y and its back on the XY plane. It's one
sketch extruded. Cut to length, its far end is cut square, wherever that falls in a tooth or a hole, and only whole holes
are marked. It keeps the part number of the rack it's cut from.

`mateConnector` and `bottomMateConnector` are on its back at the origin, and `topMateConnector` on its front.

## Sources

Their STEP files and drawings, on WCP's gear racks page, which gives the material. Its roots' fillets, 0.01 and 0.02 in,
are left out.
