# Elevator blocks

## Summary

FRCDesignLib's elevator blocks, generated for FRCDesignApp: `libraryElevatorBlock`, each vendor's bearing blocks, in one
Part Studio whose configuration sets every parameter. Each block is one part that looks like its whole kit: the vendor's
own parts, modeled from its STEP files, with the bearings, screws, spacers and pins in it, each coloured as it is. Files:

- `elevatorBlocks.fs`: the feature, and `buildKit`/`buildBody`, which build a kit from data.
- `blockTables.ts`: the catalog, its configuration and enums, the data in `blockTables.gen.fs`, and FRCDesign's
  manifest `elevatorBlocks.gen.json`.
- `lib/blockGeometry.ts`: the shapes a kit is written in.
- `lib/kitCode.ts`: kits as FeatureScript, written to build in as few operations as make the same part.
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
| The block | FRCDesignLib's assembly name, with what the configuration changes: `Elevator Bearing Block - Inline (3/4 in Bearings)` |

It has its vendor's short name as its Vendor (WCP, REV, SDS, ThriftyBot), the kit's part number, and the block body's
colour. Its faces keep each component's colour.

Its material is its main body's (`Aluminum - 6061`). Its mass override is its vendor's published weight
(`PUBLISHED_WEIGHTS`), for the configuration sold (`SOLD_AS`). Any other configuration's is what its components weigh,
each at its material's density:

- the vendor's parts at theirs (aluminum, steel, Onyx for printed spacers);
- screws and nuts at steel's, pulleys at aluminum's;
- bearings, built as solid rings, at 0.74 of steel's (`BALL_BEARING`): WCP-0212's published 0.022 lb over its ring.

So a configuration that leaves out the pulley, the hardstops or the mounting screws weighs that much less. Before
published weights became overrides, each sold kit's components weighed within 15% of its published weight.

## How it works

The configuration asks Vendor, then Type, then every input any block declares (`Block.choices`), in the order first
declared: Bearing size, Spacer length and so on. `LookupTable` shows each only where more than one of its options is
made with the choices before it. A block without an input has that input's `None` option, which is never shown. The
feature's parameters are the same inputs, declared by the generated `elevatorBlockPredicate`.

The kit sits with the face of the tube it rides on, or mounts to, on the XY plane at the origin, the block out of it
along +Z.

1. `resolveChoices` (the bearings') finds the kit in `ELEVATOR_BLOCKS`, nested by `ELEVATOR_BLOCK_INPUTS`.
2. `buildKit` builds the kit's pieces with `buildBody`. `lib/kitCode.ts` makes a piece of the bodies of one colour
   and material, since they're united anyway: one body with cuts first, then the bodies it adds. Each step is a
   sketch of loops (circles, or lines and three-point arcs) on its plane. It's extruded along the plane's normal or
   revolved about its y axis, then united with the piece or cut from it. Steps in a row that all cut, or all add, on
   one plane and to one depth share a sketch. Steps and pieces are written once, in `ELEVATOR_BLOCK_STEPS` and
   `BODIES`, since options share most of them. Each piece's faces are coloured its colour.
3. It builds each bearing with `libraryBearing` (from the FRC catalog, or the one the kit names), each screw with
   `fastenerScrew`, each nut with `fastenerNut` and each pulley with `libraryPulley`. Each is built once, at the
   origin, and its mate connectors deleted. It's copied onto each placement's coordinate system (`opPattern`,
   `opTransform`), and its faces coloured its use's colour: its kind's or finish's usual one, unless the kit gives
   another. `getProperty` can't read a part's colour in the feature's own context, so the kit carries it.
4. Every part is united into one, unless there's just one. It takes the kit's name, vendor, part number and colour,
   its main body's material, and its mass override. Every part touches another, with no running clearances, so the union
   leaves one solid: `fs render --check-all` fails a configuration that makes more.
5. Each open tapped hole (a `hole` with a `thread`) gets the Hole feature's attributes and a cosmetic thread
   (`setHoleAttributes`), on the sides its step cut. A hole a screw in the kit fills has none.
6. A `mateConnector` at the origin points up.

## Issues found

- A configuration without a published weight leaves out what isn't modeled: WCP-2113's alignment pins, bearings'
  plastic cages and seals.
- No weight is published for WCP-1458 (the plate block), the TTB V1 block (TTB sells only V2), or either option a kit
  isn't sold as (the Belt-in-Tube's pulleys and hardstops, Inline's smaller bearings, the MAXLift face mount's screws).
  SDS publishes no part number for its block: its store's codes, like 1 BB, name the pack.
- WCP-0897's weight is its store listing's, 88 g. WCP's Elevator Components table gives 0.157 lb (71 g), less than its
  dowel pin, bearings and shoulder bolts (53 g, by WCP's own weights) and its 34 g block together.
- WCP-1810's components weigh 14.5% over WCP's 0.273 lb. Its store listing gives 135 g, 5% under them.
- WCP sells one Inline kit, WCP-0199, with 3/4 in bearings, and REV one MAXLift face-mount kit, REV-21-2634, without
  its mounting screws. Their other configurations share that part number, named for what they change.
- None of the geometry has run in Onshape. The kits were built offline with `fs render` and checked against each
  vendor STEP's volumes, before they were merged into pieces and given hole attributes. That version, and
  `elevator-blocks-geometry.test.ts`, haven't run yet.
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
