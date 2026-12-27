# Elevator blocks

## Summary

FRCDesignLib's elevator blocks, generated for FRCDesignApp: `libraryElevatorBlock`, WCP's, REV's, SDS's and The Thrifty
Bot's bearing blocks, in one Part Studio whose configuration sets every parameter. Each block is one part, in its
vendor's full detail:

- its plates or housing, with their pockets, fillets, countersinks and mounting holes;
- its bearings, with their races and shields, cam followers and pulley;
- its shafts, spacers and washers;
- its bolts and nuts, with their sockets, hexes and nylon inserts.

Files:

- `elevatorBlocks.fs`: the feature.
- `wcpBlocks.fs`, `revBlocks.fs`, `sdsBlocks.fs`, `ttbBlocks.fs`: a function for each block, building it from its
  dimensions.
- `blockShapes.fs`: the shapes they draw with: prisms and turned profiles.
- `blockBearings.fs`: their ball bearings, drawn from the bearings set's section.
- `blockFasteners.fs`: their screws and nuts, which the fasteners set draws, and their shoulder bolts and cam followers.
- `blockTables.ts`: the catalog. It generates the configuration's enums and data (`blockTables.gen.fs`) and
  FRCDesign's manifest (`elevatorBlocks.gen.json`).

Unreleased. It's a part set (`[parts.elevatorBlocks]`, see docs/featurescripts/parts.md), its Part Studio, Elevator
Block, built from its definition's `STUDIOS`, never by hand. It has no frontend document yet.

It holds the blocks in the Elevator Blocks folder of FRCDesignLib's Linear Mechanism Components document.

## Strings

Its labels, descriptions and messages are in [elevatorBlocks.strings.txt](elevatorBlocks.strings.txt), which `fs gen` writes.

| Message | When | Highlights | Closest std error |
| --- | --- | --- | --- |
| Selected vendor does not make this type of block, change the type. | The vendor makes no block of this type | Type | none |
| Selected vendor does not make this block with these options, change them. | No block of this type has the option chosen | The first input not made | none |

The configuration only offers what's made, so these show only in the feature's own dialog.

| Part | Name |
| --- | --- |
| The block | FRCDesignLib's assembly name, with what the configuration changes: `Elevator Bearing Block - Inline (3/4 in Bearings)` |

Its Description is its product page. It has its vendor's short name as its Vendor (WCP, REV, SDS, ThriftyBot) and the
kit's part number. Its color and material are its main body's. Its other pieces keep their own colors on their faces,
from FRCDesignLib's color standards:

| Color | Pieces |
| --- | --- |
| General black | REV's, The Thrifty Bot's, and WCP's Clamping and Inline bodies; black oxide bolts, cam followers and alignment pins; the belt-in-tube block's pulley, spacers and hardstops |
| Light grey | Every other body, aluminum spacers, and the belt-in-tube block's axle |
| Steel & neodymium grey | Bearings' races, dowels, pins and washers |
| Bearing recess | Bearings' shields |
| Zinc-coated steel | Nuts, and REV's Clamping block's M3 screw |
| General white | Nuts' nylon inserts, and the Inline block's printed spacers |

Its mass is always an override, since its pieces are of several materials:

- its vendor's published weight, for the configuration sold (`published` in `blockTables.ts`);
- otherwise what the parts in its vendor's STEP file weigh, each at its material's density (`modeled`).

## How it works

The configuration asks Vendor, then Type, then the inputs in `CHOICES`: Pulley type, Hardstop, Bearing size, Spacer
length, Tube plug, Version and Mounting hardware. `LookupTable` shows each only where more than one of its options is
made with the choices before it. A block without an input has its `NONE` option, which is never shown.

The face of the tube a block rides on, or mounts to, is on the XY plane at the origin, with the block out of it along
+Z.

1. `resolveChoices` finds the block in `ELEVATOR_BLOCKS`, nested by `ELEVATOR_BLOCK_INPUTS`. Its entry has its
   properties, the name of its builder, and the sizes the builder takes, in inches.
2. The builder makes the block's pieces with `buildPiece`, each in one color. It unites the piece's solids, then cuts
   its holes and pockets, in as many stages as it needs. Each solid is a sketch of circles, lines and arcs, extruded or
   turned.
3. The pieces are united into one part. Each runs into the next rather than only touching it, so the union leaves one
   solid: `fs render --check-all` fails a configuration that makes more.
4. Each tapped hole, and each hole a screw holds the block on by, is marked for the assembly tool (`markHoles`). A block held
   on two ways names its second set, such as `sideHoles`. The Thrifty Bot's slots are marked where its CAD has the screws:
   one row on a tube's 1/2 in grid, and the other drilled.
5. A mate connector at the origin points up (`mateConnector`).

The pulleys set draws the belt-in-tube block's toothed pulley. Its smooth one is a turned profile.

## Issues found

- Not yet tried in Onshape: none of it has regenerated there.
- Left out of the models: SDS's six mounting screws and its engraved logo.
- A piece runs 0.001 in into the one it seats on, so the block is one solid.
- FRCDesignLib's Inline block is silver with black spacers. Here it's black with white ones, as WCP's guide pictures it.
- No weight is published for WCP-1458 (the plate block), the TTB V1 block, or an option a kit isn't sold with.
- WCP publishes 0.248 lb (112 g) for WCP-2113, stored for no pulley and custom hardstops. The parts in its STEP file
  weigh 104 g with WCP's hardstops and no pulley, and 114 g with the smooth pulley and none. So its published weight
  probably includes the pulley.
- WCP-0897's weight is its store listing's, 88 g. WCP's Elevator Components table gives 0.157 lb (71 g), less than its
  parts weigh.
- SDS publishes no part number for its block: its store's codes, like 1 BB, name the pack.
- WCP sells one Inline kit, WCP-0199, with 3/4 in bearings, and REV one MAXLift face-mount kit, REV-21-2634, without
  its mounting screws. Their other configurations share that part number, named for what they change.
- FRCDesignLib names every Inline dowel bearing 0.625 in OD. Here they're 1/2, 5/8 or 3/4 in, as Bearing size says.
