# Tensioners

## Summary

Chain tensioners, generated for FRCDesignApp: `libraryTensioner`, WCP's Spartan chain tensioners and cam, and WCP's, REV's
and The Thrifty Bot's chain turnbuckles, each one part, built from a few dimensions measured off its vendor's STEP file.
Files: `tensioners.fs` (the feature), `tensionerTables.ts` (the catalog and its dimensions: the enums and data in
`tensionerTables.gen.fs`, the Part Studio's configuration, and FRCDesign's manifest `tensioners.gen.json`).

Unreleased. It's a part set (`[parts.tensioners]`, see docs/featurescripts/parts.md), for FRCDesignLib's
Sprockets & Chain Accessories.

## Strings

Its labels and descriptions are in [tensioners.strings.txt](tensioners.strings.txt), which `fs gen` writes.

Its configuration only offers what's made, so its errors shouldn't show.

| Part | Name | Part number | Published weight |
| --- | --- | --- | --- |
| WCP #25 Spartan | #25 Spartan Chain Tensioner | WCP-0051 | 18 g |
| WCP #35 Spartan | #35 Spartan Chain Tensioner | WCP-0052 | 38 g |
| WCP #25 Turnbuckle | #25 Chain Turnbuckle | WCP-0247 | 15 g |
| WCP #25 Mini Turnbuckle | #25 Chain Mini Turnbuckle | WCP-2027 | none (12 g estimated) |
| WCP #35 Turnbuckle | #35 Chain Turnbuckle V2 | WCP-0963 | 29 g |
| WCP Cam | WCP Cam | WCP-0882 | none (6 g from its volume) |
| REV #25 Turnbuckle | #25 Chain Turnbuckle | REV-21-2617 | 14 g |
| REV #35 Turnbuckle | #35 Chain Turnbuckle | REV-21-3705 | 33 g |
| The Thrifty Bot #25 Turnbuckle | #25 Chain Tensioner | ELEV-DRIVE-007 | 45 g |

Each part's Vendor is its company's full name, and its Description its product page. Its material is its main part's,
at its real density: aluminum (Aluminum - 6061) for the Spartans' blocks and the aluminum-bodied turnbuckles, steel for
REV's #35 and The Thrifty Bot's.

Its colors are on its faces, so they survive the union, as the vendors' photos show them. A turnbuckle's body, rod and
tabs are black (anodized and black oxide); its jam nuts are zinc, but REV's, which are black. A Spartan's blocks and
screws are black, its nuts zinc.

Its mass override is its weight as its vendor publishes it (`grams` in the table): WCP's and The Thrifty Bot's store
listings, and REV's product pages' specifications. WCP-2027's listing gives 5 g, the store's placeholder, which its
parts outweigh. Its 12 g is estimated from its volume: its body aluminum, its rods and nuts steel.

## How it works

The configuration asks Vendor, then Tensioner, which lists what that vendor sells (`LookupTable`). The Thrifty Bot sells
only its #25 turnbuckle, and its Tensioner is hidden, as every part set's one-option inputs are.

The chain runs along X in the XY plane, its pins along Z. A `mateConnector` at the origin points up, with X along the
chain.

Every piece is a plain extrusion (`prism`). `libraryTensioner` unites them into one part, and `setPartProperties`
(`core/libraryPart.fs`) sets its properties.

A Spartan tensioner (`buildSpartan`) is two blocks either side of the YZ plane, pulled together along the chain, their
bases `gap` apart. Each block (`buildBlock`) is:

1. A plate, its corners rounded, out from the gap, cut down to its base between its two low end tabs.
2. A tooth up its middle, which goes in the chain, split by a slot on the #35.

Two screws run through both blocks: each a shank, a round head on the +X block's base and a hex nut on the -X one's.
A shank ends inside its head and its nut. The screws' and nuts' sizes are the fasteners part set's.

A turnbuckle (`buildTurnbuckle`) lies along X, centered on the origin:

1. Its hex body.
2. A jam nut each side, or only on +X for REV's. Each is turned 30 degrees from the body, as flats in one plane would
   merge in the union and take one color.
3. One rod, right through the body and nuts, to both tabs.
4. A tab on each end, with a round end and a pin hole through Z, which takes a chain link's place (`buildTab`).

A cam (`buildCam`) turns about Z on the thread through it, its face on the XY plane and its hex on top. Its edge is 25
notches and 25 teeth, each arc running into the next, out from 0.27 in to 0.62 in, and a straight run back. The Chain
feature doesn't offer it, as it takes none of the chain's place.

These details are left out, as too fine to matter in a robot model:

- The step in a Spartan's tooth, 0.3 to 0.4 mm a side, and the clearance round its screws.
- The screws' hex sockets, and the domes of the nylock nuts.
- The turnbuckles' turned body corners, and the 0.8 mm necks between their rods and tabs.
- Threads, and the bores of bodies and nuts.

## Measuring

Each tensioner's dimensions were measured from its vendor's STEP file. The files aren't kept:

- WCP: `https://wcproducts.info/files/frc/cad/<part number>.step` (`WCP-2027.STEP` for the mini turnbuckle).
- REV: `https://www.revrobotics.com/content/cad/<part number>.STEP`.
- The Thrifty Bot: the STEP file its #25 Chain Tensioner page links, on Google Drive.

Built, each is its STEP file's length to 0.3 mm, and a Spartan its height across both blocks too. Its volume, against its
STEP file's solids summed:

| Tensioner | Measured (mm³) | Built (mm³) |
| --- | --- | --- |
| WCP #25 Spartan | 4580 | 5079 |
| WCP #35 Spartan | 10215 | 10853 |
| WCP #25 Turnbuckle | 3219 | 3226 |
| WCP #25 Mini Turnbuckle | 2090 | 2190 |
| WCP #35 Turnbuckle | 6549 | 6528 |
| WCP Cam | 2255 | 2255 |
| REV #25 Turnbuckle | 3116 | 3168 |
| REV #35 Turnbuckle | 4251 | 4024 |
| The Thrifty Bot #25 Turnbuckle | 3210 | 2873 |

The STEP files' rods overlap their bodies where they thread in, so their sums run high; The Thrifty Bot's lists each nut
twice, counted once here. `fs/tests/featurescript/tensioners-geometry.test.ts` checks each to 12%.

## Issues found

- The Thrifty Bot sells no #35 turnbuckle: its catalog has only the #25 (ELEV-DRIVE-007).
- WCP's #35 Chain TurnBuckle v1 (for 3/8 in hex) is no longer sold, so it isn't here.
- A Spartan is built at the gap its STEP file has: 0.375 in for the #25, 0.625 in for the #35. FRCDesignLib's lets you
  set it; this doesn't.
- A turnbuckle is built at its STEP file's length. FRCDesignLib's offers extended and retracted positions; this doesn't.
- WCP publishes no weight for its Mini Turnbuckle (WCP-2027), and its #35 Turnbuckle's 29 g is less than its STEP
  file's parts weigh in aluminum and steel (about 35 g).
- The cam's material isn't published: aluminum here, black (`TODO: assumed`).
- No vendor publishes the Spartan blocks' material. They're aluminum here, as WCP's listed weights suggest.
- A tab's round end is assumed on REV's #35 and
  WCP's #35, whose STEP files weren't read across it.
- None of the geometry has run in Onshape.
