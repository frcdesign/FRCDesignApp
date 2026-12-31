# Gussets

## Summary

Flat gussets that join box tubes, motor plates, MAXSpline brackets and corner brackets, generated for FRCDesignApp from what WCP, REV and The
Thrifty Bot sell, each one part. Files: `gussets.fs` (the features), `gussetTables.ts` (the catalog: the enums and data in
`gussetTables.gen.fs`, the Part Studios' configurations, and FRCDesign's manifest `gussets.gen.json`).

Unreleased. It's a part set (`[parts.gussets]`, see docs/featurescripts/parts.md), for FRCDesignLib's Structure. The
Thrifty Bot's elevator kit gussets are the `elevatorPlates` set's (`featurescripts/elevatorHardware/`).

| Studio | Feature | Inputs after Vendor |
| --- | --- | --- |
| `gusset` | `libraryGusset` | Shape, Screw |
| `motorPlate` | `libraryMotorPlate` | Type |
| `bracket` | `libraryBracket` | Type, Screw |
| `maxPatternPlate` | `libraryMaxPatternPlate` | Positions |
| `splineBracket` | `librarySplineBracket` | Type |

## Strings

Its labels, descriptions and messages are in [gussets.strings.txt](gussets.strings.txt), which `fs gen` writes.

| Message | When | Highlights | Closest std error |
| --- | --- | --- | --- |
| Selected vendor does not sell this combination, change the highlighted input. | The vendor sells no such part | The first input nothing is sold with | none |

The configurations only offer what's sold, so this shows only in the features' own dialogs.

## Parts

Gussets are all 2.5 mm thick, with holes 1/2 in apart:

| Shape | WCP | REV | The Thrifty Bot |
| --- | --- | --- | --- |
| 90 degree | WCP-1061 | REV-21-2296 | |
| 90 degree, sharp corner | WCP-1060 | REV-21-2295 | TTB-0082, TTB-0007 for #8 |
| 90 degree, elevator corner | WCP-1409 | | TTB-0041, for #8 |
| Large 90 degree | | | TTB-0088 |
| T | WCP-1070 | REV-21-2329 | |
| T, sharp corners | WCP-1069 | REV-21-2328 | TTB-0083, TTB-0012 for #8 |
| Large T | WCP-1562 | | TTB-0089 |
| Plus | WCP-1071 | | |
| Straight | WCP-1072 | REV-21-2302 | |
| Joiner | WCP-1256 | | TTB-0086 |
| 30, 45, 60 degree | WCP-1057 to 1059 | REV-21-2291 to 2293 | TTB-0084, 45 degree |
| 120, 135, 150 degree | WCP-1062 to 1064 | REV-21-2298 to 2300 | TTB-0085, 135 degree |
| Internal 3-4-5 | WCP-1065, WCP-1066 | REV-21-2316, REV-21-2317 | |
| External 3-4-5 | WCP-1067, WCP-1068 | REV-21-2320, REV-21-2319 | |

WCP's motor plate is WCP-1410, 2.5 x 3.5 in and 3 mm thick, for motors with a 2 in, 1.5 in, 32 mm, 29 mm or 25 mm bolt
circle. WCP sells it in packs of 2, and it's one here.

REV's is its Universal Motor Bracket for #10 screws, REV-21-2804. The Thrifty Bot's, 4 mm thick, are its Motor Megaplate,
TTB-0035, its Bearing Megaplate, TTB-0042, and its 2 in Vertical Mount Plate, TTB-0102, which holds two bearings 2 in apart.

MAX Pattern plates are REV-21-2860, 2861, 2862, 2866, 2870 and 2874: 1, 2, 3, 7, 11 and 15 positions, 0.118 in thick.

MAXSpline brackets are REV's: REV-21-2350 (Stacked), 2353 (T), 2351 (Offset mount), 2352 (Parallel top mount), 2360 (Flat
motor mount), 2361 (Bent motor mount), 2859 (Double mount adapter) and 2750 (Pillow block), whose lettering is a decal
(`lib/pillowBlockArt.ts`), drawn from REV's photographs.

Corner brackets: WCP-0697 and WCP-0340, 3/4 in wide, for #10 and #8; TTB-0019, 1 in wide, for #8; and REV-21-1203, REV's 1
in inside corner bracket. WCP-1576, WCP's cone bumper mount, is a 6 in long angle with a row of eleven #10 holes in one leg and
three 0.56 in holes for the bumpers' pegs in the other. WCP sells it in packs of 4, and it's one here.

## How it works

A gusset lies on its tubes' faces, up along Z from the origin, which is the hole at its corner. One leg runs along X, and
any other is counterclockwise of it. A bracket's outer corner is at the origin, one leg along X and the other up Z. Each
has a `mateConnector` at the origin, and its holes are marked with their sizes (`markHoles`).

The motor plate lies the same way, its motor's axis on Z, with two rows of #10 holes toward -Y for the tube it's on.

A gusset's outline is its corners, each with its radius, and its holes are rows from the corner hole. Both are its
STEP file's. The tests compare each part's volume with its STEP file's: within 0.2% for a gusset, motor plate or MAX Pattern plate, 1% for a
bracket, and 1.5% for a MAXSpline bracket, as REV cuts its thicker ones a little looser than its shaft.

A 30 degree gusset's second hole is a slot, as its two legs' would run together. The slot isn't marked.

## Issues found

- FRCDesignLib names WCP-1067 the steep external 3-4-5 gusset and WCP-1068 the shallow one. WCP's store and STEP files
  have them the other way round, as here.
- The motor plate's two holes for a 25 mm bolt circle open into its center hole, so they aren't marked. The small rounds
  where they meet are left out.
- The cone bumper mount's peg holes aren't marked, as they take no screw.
- WCP doesn't give its brackets' material: Aluminum - 5052, as its gussets are (`TODO: assumed` in the source).
- REV-21-1203's web has two round cuts across each other, for the inner screws' heads. They're one slot here
  (`cutHeadRoom`), since brepkit can't cut the two. The small grooves in its legs are left out.

- TTB-0035's STEP file and drawing still have #8 holes for its tube. Its page says they're #10 since January 2025, as here, taken
  as 0.201 in like its gussets'.
- REV-21-2804's 0.25 mm chamfers and small rounds are left out.

Left out: REV's V1 brackets and its lap joint brackets, AndyMark's gussets, which FRCDesignLib doesn't have, and VEX's, which
are discontinued. 80/20's brackets are the `tslotBrackets` set's.

None of the geometry has run in Onshape.
