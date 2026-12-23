# Elevator blocks

## Summary

FRCDesignLib's elevator blocks, generated for FRCDesignApp: `libraryElevatorBlock`, WCP's, REV's, SDS's and The Thrifty
Bot's bearing blocks, in one Part Studio whose configuration sets every parameter. Each block is one simplified part:

- its plates or housing, with their outline and mounting holes;
- its bearings, rollers and pulley, as plain cylinders where they stand;
- the bolt heads and nuts that stick out, as plain cylinders.

Files:

- `elevatorBlocks.fs`: the feature.
- `wcpBlocks.fs`, `revBlocks.fs`, `sdsBlocks.fs`, `ttbBlocks.fs`: a function for each block, building it from its
  dimensions.
- `blockShapes.fs`: the shapes they draw with.
- `blockTables.ts`: the catalog. It generates the configuration's enums and data (`blockTables.gen.fs`) and
  FRCDesign's manifest (`elevatorBlocks.gen.json`).

Unreleased. It's a part set (`[parts.elevatorBlocks]`, see docs/featurescripts/parts.md), its Part Studio, Elevator
Block, built from its definition's `STUDIOS`, never by hand. It has no frontend document yet.

It holds the blocks in the Elevator Blocks folder of FRCDesignLib's Linear Mechanism Components document.

## Strings

| Feature | Name | Description |
| --- | --- | --- |
| `libraryElevatorBlock` | Elevator block | An elevator block from FRCDesign's library, on the face of its tube at the origin. |

The description ends with the credit.

| Message | When | Highlights | Closest std error |
| --- | --- | --- | --- |
| Selected vendor does not make this type of block, change the type. (error) | The vendor makes no block of this type | Type | none |
| Selected vendor does not make this block with these options, change them. (error) | No block of this type has the option chosen | The first input not made | none |

The configuration only offers what's made, so these show only in the feature's own dialog.

| Part | Name |
| --- | --- |
| The block | FRCDesignLib's assembly name, with what the configuration changes: `Elevator Bearing Block - Inline (3/4 in Bearings)` |

It has its vendor's short name as its Vendor (WCP, REV, SDS, ThriftyBot) and the kit's part number. Its color and
material are its main body's. Its bearings, bolts and pulley keep their own colors on their faces.

Its mass is always an override, since a simplified block's volume doesn't give its weight:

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
2. The builder makes the block's pieces, one for each color, with `buildPiece`. It extrudes and unites the piece's
   solids, then cuts its holes and pockets. Each solid is a sketch of circles, and loops of lines and arcs.
3. The pieces are united into one part. Each runs into the next rather than only touching it, so the union leaves one
   solid: `fs render --check-all` fails a configuration that makes more.
4. Each tapped hole gets the Hole feature's attributes and a cosmetic thread (`markTappedHoles`).
5. A mate connector at the origin points up (`mateConnector`).

The belt-in-tube block's pulley is a cylinder with two flanges, at its belt's size. It doesn't use the pulleys set.

## Issues found

- Not yet tried in Onshape: none of it has regenerated there.
- Left out of the models: SDS's six mounting screws, lightening pockets, countersinks and counterbores, axle slots, zip tie holes, small fillets,
  hex and nut shapes, and screws inside a block. Washers and shims are one shoulder with what they're beside.
- Clearances inside a block aren't modeled: a bearing runs into its shoulder, so the block is one solid.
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
