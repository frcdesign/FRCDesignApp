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

It's the tube's inside less Clearance, which is taken off the whole width and height: 0.02 in, or 0.01 in a side, since
a block that's small still works, and one that's too big has to be made again. Its holes are on the usual grid, every
1/2 in from First hole, one across a 1 in side and three across a 2 in one, both ways through. They're 1/4 in for #10
screws, whatever the Clearance, as the tube's own holes place the screws. One that would break through an end is left out. It prints on its side, with the holes one way upright. The
others come to a point at the top, to print without support.

**Slot** is for a block in the middle of a tube. It opens the first holes one way to the end at the origin. With one
screw through the tube, the block slides in with that end first until it catches on the screw, and its other holes line
up with the tube's: a slot ends where its screw then sits in the middle of a hole. Slots both ways would leave nothing between the walls beside that screw, so it's one way or the
other: Through height for a screw along Y, through a 2 x 1 in tube's wide sides, and Through width for one along X. The
slots print upright, so Through width turns the points to the holes along Y. The holes that would cross the slots are
left out, since no screw could pass the one in the slot.

MAXTube with hollow corners isn't a rectangle inside. Its Classic profiles and its 2 x 2 are from REV's STEP files
(`frameTables.ts`'s `REV_MAXTUBE` profiles): an arc past each corner, and a channel along the middle of the walls that
are 1 mm. REV's grid pattern MAXTube is plain tube, so it takes the plain sizes.

A block is named for its material and tube, `PLA Crush Block, 2 x 1 in (Custom)`, and is the Custom vendor's.

## Issues found

- Where two holes cross, the one that isn't upright stops 0.005 in short of the other's axis on each side, inside it. brepkit, which
  `fs render` builds with, can't cross two cylinders of one size.
- Left out: FRCDesignLib's engraved wall, which is a sketch's text, and its chamfers and infill.

None of the geometry has run in Onshape.
