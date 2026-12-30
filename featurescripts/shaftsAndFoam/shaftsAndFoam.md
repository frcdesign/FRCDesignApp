# Output shafts and bumper foam

## Summary

WCP's 1/2 in rounded hex output shafts and live axle inserts, and The Thrifty Bot's and WCP's bumper foam cut to length, generated for
FRCDesignApp. Files: `shaftsAndFoam.fs` (the features) and `shaftsAndFoamTables.ts` (the catalog: the enums and data in
`shaftsAndFoamTables.gen.fs`, the Part Studios' configurations, and FRCDesign's manifest `shaftsAndFoam.gen.json`).

Unreleased. It's a part set (`[parts.shaftsAndFoam]`, see docs/featurescripts/parts.md), for FRCDesignLib's Extrusions & Shafts.

| Studio | Feature | Inputs after Vendor |
| --- | --- | --- |
| `outputShaft` | `libraryOutputShaft` | End, Length |
| `liveAxleInsert` | `libraryLiveAxleInsert` | Length |
| `bumperFoam` | `libraryBumperFoam` | Length |

## Strings

Its labels, descriptions and messages are in [shaftsAndFoam.strings.txt](shaftsAndFoam.strings.txt), which `fs gen` writes.

| Message | When | Highlights | Closest std error |
| --- | --- | --- | --- |
| Selected vendor does not sell this combination, change the highlighted input. | The vendor sells no such part | The first input nothing is sold with | none |

The configurations only offer what's sold, so this shows only in the features' own dialogs.

## How it works

Each runs from the origin up along Z, with a `mateConnector` at the origin, and a `topMateConnector` and
`bottomMateConnector` at its ends.

An output shaft is WCP-1367, 1368 or 1369, hex to its snap ring groove, or WCP-1504, 1505 or 1506, whose last 7/16 in is 1/2
in round. Its turned end is on top, drilled 1/4 in for 5/8 in. A #10-32 tap drill runs through the rest, marked from the
bottom. Its dimensions are its STEP file's, and the tests check its volume to 0.5%.

A live axle insert is WCP-1397 or WCP-1396, for the end of a tube roller: its flange's underside is at the origin, with its nose
below, tapped 5/16-18. The short one is tapped right through, with a groove for a snap ring. The tests check their STEP files' volumes to 0.5%.

Foam's thickness is along X and its height along Y. It's sold 36 in long, and its name and part number are that piece's. It
weighs what The Thrifty Bot says its does, 0.8 lb a piece.

## Issues found

- WCP's foam is at The Thrifty Bot's density, as both are 3 lb cross-linked polyethylene.
- WCP's foam with chamfered corners, WCP-2498, is left out: its chamfers' size wasn't found.
- The Thrifty Bot sells its foam in packs of 4 (TTB-0326), and it's one piece here.

None of the geometry has run in Onshape.
