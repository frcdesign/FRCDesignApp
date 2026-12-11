# Tensioners

## Summary

Chain tensioners, generated for FRCDesignApp: `libraryTensioner`, WCP's Spartan chain tensioners and WCP's, REV's and
The Thrifty Bot's chain turnbuckles, each one part, built from a few dimensions measured off its vendor's STEP file.
Files: `tensioners.fs` (the feature), `tensionerTables.ts` (the catalog and its dimensions: the enums and data in
`tensionerTables.gen.fs`, the Part Studio's configuration, and FRCDesign's manifest `tensioners.gen.json`).

Unreleased. It's a part set (`[parts.tensioners]`, see docs/featurescripts/parts.md), with no frontend document yet.

## Strings

| Feature | Name | Description |
| --- | --- | --- |
| `libraryTensioner` | Chain tensioner | A chain tensioner from FRCDesign's library, centered on the origin. |

The description ends with the credit.

| Message | When | Highlights | Closest std error |
| --- | --- | --- | --- |
| Selected vendor does not sell this tensioner, change the tensioner. (error) | The vendor sells none of this type | Tensioner | none |

The configuration only offers what's sold, so this shows only in the feature's own dialog.

| Part | Name | Part number | Published weight |
| --- | --- | --- | --- |
| WCP #25 Spartan | #25 Spartan Chain Tensioner | WCP-0051 | 18 g |
| WCP #35 Spartan | #35 Spartan Chain Tensioner | WCP-0052 | 38 g |
| WCP #25 Turnbuckle | #25 Chain Turnbuckle | WCP-0247 | 15 g |
| WCP #25 Mini Turnbuckle | #25 Chain Mini Turnbuckle | WCP-2027 | none |
| WCP #35 Turnbuckle | #35 Chain Turnbuckle V2 | WCP-0963 | 29 g |
| REV #25 Turnbuckle | #25 Chain Turnbuckle | REV-21-2617 | 14 g |
| REV #35 Turnbuckle | #35 Chain Turnbuckle | REV-21-3705 | 33 g |
| The Thrifty Bot #25 Turnbuckle | #25 Chain Tensioner | ELEV-DRIVE-007 | 45 g |

Each part's Vendor is its company's full name, and its Description its product page. Its material is its main part's,
at its real density: aluminum (Aluminum - 6061) for the Spartans' blocks and the aluminum-bodied turnbuckles, steel for
REV's #35 and The Thrifty Bot's.

Its colors are on its faces, so they survive the union, as the vendors' photos show them. A turnbuckle's body, rods and
tabs are black (anodized and black oxide); its jam nuts are zinc, but REV's, which are black. A Spartan's blocks and screws are black, its nylock nuts
zinc. Each nut has a flat toward each end of the block, as in WCP's model.

Its mass override is its weight as its vendor publishes it (`PUBLISHED_GRAMS`): WCP's and The Thrifty Bot's store
listings, and REV's product pages' specifications. WCP-2027's listing gives 5 g, the store's placeholder, which its
parts outweigh. So it weighs what its pieces do: its body aluminum, its rods and nuts steel.

## How it works

The configuration asks Vendor, then Tensioner, which lists what that vendor sells (`LookupTable`). The Thrifty Bot sells
only its #25 turnbuckle, and its Tensioner shows that one option (`alwaysShown`).

The chain runs along X in the XY plane, its pins along Z. A `mateConnector` at the origin points up, with X along the
chain.

A Spartan tensioner (`buildSpartan`) is two blocks either side of the XZ plane, their bases `gap` apart. Each block
(`buildBlock`) is:

1. A base plate, its corners rounded, out from the gap.
2. A low tab at each end, the base's outline from `tabStart` out.
3. A tooth up its middle: a lower step, and an upper one, split by a slot on the #35.
4. Its two screw holes, cut through its base.

Then the fasteners part set's screws and nuts are placed: a WCP socket head screw through both blocks, its head on the +Y
block's base, and a McMaster-Carr nylock nut on the -Y block's (`placeFastener`).

A turnbuckle (`buildTurnbuckle`) lies along X, centered on the origin:

1. Its hex body, turned round at its corners where `turnedDiameter` is set.
2. A jam nut each side, or only on +X for REV's.
3. Each side's rod, from the origin to its neck: a round neck, cut to the tab's thickness where it's thinner (WCP's
   #25s), then a tab with a round end, which takes a chain link's place.
4. Each tab's pin hole, through Z.

Every piece is united into one part, and `setPartProperties` (`core/libraryPart.fs`) sets its properties. Nothing in
it uses `try`.

## Measuring

Each tensioner's dimensions were read once from its vendor's STEP file with `fs/src/cli/measure-solids.ts` (see
`docs/featurescripts/parts.md`, "Measuring a vendor's model"). The files aren't kept:

- WCP: `https://wcproducts.info/files/frc/cad/<part number>.step` (`WCP-2027.STEP` for the mini turnbuckle).
- REV: `https://www.revrobotics.com/content/cad/<part number>.STEP`.
- The Thrifty Bot: the STEP file its #25 Chain Tensioner page links, on Google Drive.

Built, each is its STEP file's length to 0.3 mm, and a Spartan its height across both blocks too. Its volume, against its
STEP file's solids summed:

| Tensioner | Measured (mm³) | Built (mm³) |
| --- | --- | --- |
| WCP #25 Spartan | 4580 | 4810 |
| WCP #35 Spartan | 10215 | 10595 |
| WCP #25 Turnbuckle | 3219 | 3217 |
| WCP #25 Mini Turnbuckle | 2090 | 2205 |
| WCP #35 Turnbuckle | 6549 | 6552 |
| REV #25 Turnbuckle | 3116 | 3107 |
| REV #35 Turnbuckle | 4251 | 3957 |
| The Thrifty Bot #25 Turnbuckle | 3210 | 2924 |

The STEP files' rods overlap their bodies where they thread in, so their sums run high; The Thrifty Bot's lists each nut
twice, counted once here. `fs/tests/featurescript/tensioners-geometry.test.ts` checks each to 10%.

## Issues found

- The Thrifty Bot sells no #35 turnbuckle: its catalog has only the #25 (ELEV-DRIVE-007).
- WCP's #35 Chain TurnBuckle v1 (for 3/8 in hex) is no longer sold, so it isn't here.
- A Spartan is built at the gap its STEP file has: 0.375 in for the #25, 0.625 in for the #35. FRCDesignLib's lets you
  set it; this doesn't.
- A turnbuckle is built at its STEP file's length. FRCDesignLib's offers extended and retracted positions; this doesn't.
- WCP publishes no weight for its Mini Turnbuckle (WCP-2027), and its #35 Turnbuckle's 29 g is less than its STEP
  file's parts weigh in aluminum and steel (about 35 g).
- No vendor publishes the Spartan blocks' material. They're aluminum here, as WCP's listed weights suggest.
- A turnbuckle's threads, and its body's and nuts' bores, aren't modeled. A tab's round end is assumed on REV's #35 and
  WCP's #35, whose STEP files weren't read across it.
- None of the geometry has run in Onshape.
