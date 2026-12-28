# Block elevator blocks

## Summary

FRCDesign's simplified elevator blocks, generated for FRCDesignApp: `blockElevatorBlock`, WCP's elevator bearing blocks
and belt-in-tube block, in one Part Studio whose configuration sets the block's type. They're for block CAD, where many
are placed at once; [elevatorBlocks](../elevatorBlocks/elevatorBlocks.md) has the blocks in full detail.

Files:

- `blockElevatorBlock.fs`: every size, and `buildBlockElevatorBlock`, which builds a block at a coordinate system. It
  imports only std and the generated enum, so other features can use it.
- `blockElevatorBlocks.fs`: the feature, which adds the part's properties, colors and mate connector.
- `blockElevatorBlockTables.ts`: the types. It generates `blockElevatorBlockTables.gen.fs` and the manifest
  `blockElevatorBlocks.gen.json`.

Every size is measured from FRCDesignLib's block document
(https://cad.onshape.com/documents/5e3874e07384706ec3840340/v/02eddefbbbe47c0aa22dae87), tab Block Model Elevator Block
(WCP). The blocks have its origin, axes and Block Type names, so each can replace its own.

It's a part set (`[parts.blockElevatorBlocks]`, see docs/featurescripts/parts.md). It has no frontend, so it can't be
released yet.

## Strings

Its labels and descriptions are in [blockElevatorBlocks.strings.txt](blockElevatorBlocks.strings.txt), which `fs gen`
writes. It reports no messages.

| Block Type (the default in bold) | Part | Product page |
| --- | --- | --- |
| **Corner Bearing Block** | Elevator Corner Bearing Block (Block) | WCP-2072 |
| Corner Bearing Block Tube Plug | Elevator Corner Bearing Block with Tube Plug (Block) | WCP-1810 |
| Corner Bearing Block + BIT Block | Elevator Corner Bearing Block + Belt-in-Tube Block (Block) | None: it's two products |
| Belt-In-Tube Block | Elevator Belt-in-Tube Block (Block) | WCP-2113 |
| Inline Bearing Block | Elevator Inline Bearing Block (Block) | WCP-0199 |

Each is one aluminum solid by West Coast Products. Aluminum is the solid block's weight, not the kit's. Bodies are light
grey, and the inline block's black. The corner block's side rollers and the pulley are black, and the other rollers steel
grey, on their faces.

## How it works

The XY plane is where the block meets its tube, or the belt-in-tube block's top. The origin is the middle of the tube's
end, X runs across its 2 in side, and the rollers face -Y, toward the next stage. The mate connector is there, its Z
pointing up, out of the tube.

1. Each type is one or two of these pieces, which each draw solids, what's cut from them, and what's added after:
   - a bearing block, corner or inline: its outline from the front, its windows and holes, its side rollers, and its
     front rollers on their pin;
   - a tube plug, 1 in into the tube;
   - a belt turn: a 1.5 in housing, a plug 1.25 in into the tube, and the pulley.
2. The solids are joined, everything cut from them at once, and the rollers and pulley joined on.
3. For `buildBlockElevatorBlock`, the block moves to its `location`.

| Type | From Z | To Z | Pieces |
| --- | --- | --- | --- |
| Corner Bearing Block | 0 in | 1 in | Corner bearing block |
| Corner Bearing Block Tube Plug | -1 in | 1 in | Corner bearing block, tube plug |
| Corner Bearing Block + BIT Block | -2.75 in | 1 in | Corner bearing block, belt turn |
| Belt-In-Tube Block | -2.75 in | 0 in | Belt turn, with mounting holes in its top |
| Inline Bearing Block | -1 in | 1 in | Inline bearing block, tube plug without windows |

## Issues found

- Offline, all five match the block document's bounds within 0.001 in, and its volumes within 1%
  (`fs/tests/featurescript/block-elevator-blocks-geometry.test.ts`).
- What differs from the block document, so that no surfaces only just touch, which the offline evaluator can't build:
  - the front rollers' 1/4 in pin is 0.24 in;
  - the belt turn's side slots are 0.385 in tall, not 0.417 in.
- The 0.06 in chamfers at the bottom of the tube plug's windows are left out.
- The holes are plain: they aren't marked as clearance or tapped holes, and have no threads.
- The block document's Hardstops option isn't offered. Its models here have none.
- The part names and the inline block's colors aren't from the block document: they follow the block planetaries' names
  and the full detail block's colors.
- None has run in Onshape.
