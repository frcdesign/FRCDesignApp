# Elevator blocks

## Summary

FRCDesignLib's elevator blocks, generated for FRCDesignApp: `libraryElevatorBlock`, each vendor's bearing blocks, in one
Part Studio whose configuration sets every parameter. Each block is one part that looks like its whole kit: the vendor's
own parts, modeled from its STEP files, with the bearings, screws, spacers and pins in it, each coloured as it is. Files:

- `elevatorBlocks.fs`: the feature, and `buildKit`/`buildBody`, which build a kit from data.
- `blockTables.ts`: the catalog, its configuration and enums, the data in `blockTables.gen.fs`, and FRCDesign's
  manifest `elevatorBlocks.gen.json`.
- `lib/blockGeometry.ts`: the shapes a kit is written in, and their FeatureScript.
- `lib/block.ts` and `lib/kits/`: each FRCDesignLib tab's blocks, a file each, listed in `lib/kits/index.ts`.

Unreleased. It's a part set (`[parts.elevatorBlocks]`, see docs/featurescripts/parts.md) with no frontend document yet:
build it, or release it to a library, to try it. Its Part Studio, Elevator Block, is built from its definition's
`STUDIOS`, never by hand.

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
| The block | FRCDesignLib's assembly name: `Elevator Bearing Block - Inline` |

It has its vendor's short name as its Vendor (WCP, REV, SDS, ThriftyBot), the kit's part number, and the block body's
colour. Its faces keep each component's colour. Its mass is the kit's weight as its vendor publishes it
(`publishedMass`), through an Elevator block material of that density. WCP publishes no weight for its plate
bearing block, which takes its block body's material.

## How it works

The configuration asks Vendor, then Type, then every input any block declares (`Block.choices`), in the order first
declared: Bearing size, Spacer length and so on. `LookupTable` shows each only where more than one of its options is
made with the choices before it. A block without an input has that input's `None` option, which is never shown. The
feature's parameters are the same inputs, declared by the generated `elevatorBlockPredicate`.

The kit sits with the face of the tube it rides on, or mounts to, on the XY plane at the origin, the block out of it
along +Z.

1. `resolveChoices` (the bearings') finds the kit in `ELEVATOR_BLOCKS`, nested by `ELEVATOR_BLOCK_INPUTS`. Its bodies
   are written once, in `BODIES`, since options share most of them.
2. `buildKit` builds the vendor's parts and turned COTS parts with `buildBody`: each part's steps in order, each a
   sketch of loops (circles, or lines and three-point arcs) on its plane. A step is extruded along the plane's normal
   or revolved about its y axis, then united with the part or cut from it. Each part gets its name, vendor, part
   number, material and appearance.
   Each part's faces are coloured its colour.
3. It builds each bearing with `libraryBearing` (from the FRC catalog, or the one the kit names), each screw with
   `fastenerScrew`, each nut with `fastenerNut` and each pulley with `libraryPulley`, once per placement, at the origin. Their own mate connectors are
   deleted, each is moved onto its placement's coordinate system (`opTransform`), and its faces are coloured its use's
   colour: its kind's or finish's usual one, unless the kit gives another. `getProperty` can't read a part's colour
   in the feature's own context, so the kit carries it.
4. Every part is united into one, which takes the kit's name and part number and the first body's vendor,
   material and colour. Where the kit has a published mass, its material's density is that mass over `evVolume`. Every part touches another, with no running clearances, so the union leaves one solid:
   `fs render --check-all` fails a configuration that makes more.
5. A `mateConnector` at the origin points up.

## Issues found

- WCP's plate bearing block weighs its volume at aluminum's density, bearings and screws included: WCP publishes no
  weight for it.
- Each published weight is for the kit as sold, so options that leave parts out (no pulley, no hardstops, no
  mounting hardware) weigh the same.
- None of the geometry has run in Onshape: it's built offline with `fs render`, and checked against each vendor
  STEP's volumes.
- Each vendor body is within 2% of its STEP's volume, but SDS's: SDS publishes only Parasolid, so its body is checked
  by its bounds and kit weight alone.
- REV's MAXLift blocks use 604ZZ and 624ZZ bearings (4 mm bore), which no bearing catalog has. They're bodies shaped
  as bearings until the bearings set adds them.
- Where FRCDesignLib and the vendor disagree, the kits follow the vendor:
  - The Inline (WCP) dowel bearings are 1/2, 5/8 or 3/4 in OD, as the Bearing size names. FRCDesignLib's are named
    0.625 in OD in every option.
  - The Belt-in-Tube's needle bearing is WCP-2114, 0.3125 in ID x 0.5 in OD. FRCDesignLib names a 0.75 in ID one,
    which can't fit its axle.
- The Corner (WCP) body is WCP's model sliced into layers, so it's most of `blockTables.gen.fs`.
