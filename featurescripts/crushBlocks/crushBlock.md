# Crush block

## Summary

Blocks that fill box tube so its bolts don't crush it, generated for FRCDesignApp: `crushBlock`, any length, in one Part
Studio whose configuration sets every parameter. Files: `crushBlock.fs` (the feature) and `crushBlockTables.ts` (the
configuration, the tubes and enums in `crushBlockTables.gen.fs`, and the manifest `crushBlocks.gen.json`).

Unreleased. It's a part set (`[parts.crushBlocks]`, see docs/featurescripts/parts.md), for FRCDesignLib's Structure, in
place of its Custom Configurable Crush Block.

## Strings

Its labels and descriptions are in [crushBlock.strings.txt](crushBlock.strings.txt), which `fs gen` writes.

| Message | When | Highlights | Closest std error |
| --- | --- | --- | --- |
| Wall fills the tube, make it thinner. | A Custom wall, with the clearance, leaves nothing inside | Wall thickness | none |
| Unknown color, enter a hex code like 4DD188. | Color isn't a hex code or R, G, B (`parseColor`) | Color; the block, in blue | none |

## How it works

A block runs from the origin up along Z, its tube's 2 in side along X, with a `mateConnector` at the origin, and a
`topMateConnector` and `bottomMateConnector` at its ends, pointing out of it.

It's the tube's inside less Clearance, which is taken off the whole width and height, and added to the holes. Its holes
are the usual grid's: #10, every 1/2 in from First hole, one across a 1 in side and three across a 2 in one, both ways
through. One that would break through an end is left out. Those along X come to a point at the top, to print without
support with the block on its side.

MAXTube with hollow corners isn't a rectangle inside. Its Classic profiles and its 2 x 2 are from REV's STEP files
(`frameTables.ts`'s `REV_MAXTUBE` profiles): an arc past each corner, and a channel along the middle of the walls that
are 1 mm. REV's grid pattern MAXTube is plain tube, so it takes the plain sizes.

A block is named for its material and tube, `PLA Crush Block, 2 x 1 in (Custom)`, and is the Custom vendor's.

## Issues found

- Where two holes cross, the one along X stops 0.005 in short of the other's axis on each side, inside it. brepkit, which
  `fs render` builds with, can't cross two cylinders of one size.
- Left out: FRCDesignLib's engraved wall, which is a sketch's text, and its chamfers and infill.

None of the geometry has run in Onshape.
