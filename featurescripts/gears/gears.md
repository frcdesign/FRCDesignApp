# Gears

## Summary

FRCDesign's library gears, generated for FRCDesignApp: `libraryGear`, WCP's, AndyMark's and REV's spur gears, built
in one Part Studio whose configuration sets every parameter. Files:

- `gears.fs`: the feature.
- `gearTables.ts`: the catalog. It holds each vendor's listings, the enums and data in `gearTables.gen.fs`, the Part
  Studio's configuration, and FRCDesign's manifest `gears.gen.json`.
- `vendor/`: WCP's drawings, and what's measured of every gear's STEP file (`wcp-gears.json`, `gear-sections.json`).

Unreleased. It's a part set (`[parts.gears]`, see docs/featurescripts/parts.md) with no frontend document yet: build it,
or release it to a library, to try it. Its Part Studio, Gear, is built from its definition's `STUDIOS`, never by hand.

The gears are every spur gear FRCDesignLib's Gears document has of WCP, AndyMark and REV:

- WCP: its eight 20 DP gear pages (SplineXS, aluminum and steel 3/8 in. hex, 1/2 in. hex and HXL, and aluminum
  pocketed 1/2 in. hex), its SplineXL gears, its 20 DP motor gears (CIM/NEO, Falcon, 550/775 and BAG pinions), and its
  10 DP and 32 DP gears.
- AndyMark: its Standard 20 DP and 32 DP Gears, and its 20 DP and 32 DP Pinion Gears.
- REV: its 20DP Gears - 1/2in Hex, 20DP Gear - 15T Spline, NEO Pinions, and its brass 32 DP 550 pinion.

The pocketed aluminum WCP gears' part numbers are from `Web-Pocketed Gears.PDF`; their names follow WCP's steel pocketed
gears', as `40t Pocketed Aluminum Spur Gear (20 DP, 1/2" Hex Bore)`. WCP's aluminum SplineXL page lists only some of
them now; all of WCP-1191 to WCP-1216 are here, as in FRCDesignLib.

## Strings

| Feature | Name | Description |
| --- | --- | --- |
| `libraryGear` | Gear | A gear from FRCDesign's library, centered on the origin. |

The description ends with the credit.

| Message | When | Highlights | Closest std error |
| --- | --- | --- | --- |
| Selected vendor does not make this gear in this pitch, change the pitch. (error) | The vendor makes no gear of this pitch | Pitch | none |
| Selected vendor does not make this gear with this bore, change the bore. (error) | The vendor makes no gear of this pitch with this bore | Bore | none |
| Selected vendor does not make this gear with these teeth, change the teeth. (error) | No gear of these teeth has this bore | Teeth | none |

The configuration only offers what's made, so these show only in the feature's own dialog.

| Part | Name |
| --- | --- |
| Gear (WCP) | WCP's listing: `40t Aluminum Spur Gear (20 DP, 1/2" Hex Bore)` |
| Gear (AndyMark) | AndyMark's: `40 Tooth 20 DP 0.5 in. Hex Bore Steel Pocketed Gear` |
| Gear (REV) | REV's: `20DP Gear - 1/2in Hex - 18T`, `20DP Gear - 8mm Keyed - 10T (12T C-C)` |

Each has its vendor (West Coast Products, AndyMark or REV Robotics), its part number, and where it's sold as its
Description (`gearUrl`: WCP's page for it, or a search of AndyMark's or REV's site for its part number). Its material
and color (`gearMaterial`), set with the other part sets' `setPartProperties`:

- WCP's aluminum is Aluminum - 7075 (`ALUMINUM_7075`; WCP's drawings say 7075-T6), AndyMark's Aluminum - 6061, as
  AndyMark doesn't say. Every aluminum gear is #DED3B5.
- Steel is Steel (4140): black, but AndyMark's, which is zinc plated (`ZINC_COATED_STEEL`).
- REV's 32 DP 550 pinion is Brass, `BRASS_YELLOW`.

Engraved on WCP's, as its STEP files have it: `14T`, `16T-CD`, `20DP`, `24T - 20DP` and `WCP`. AndyMark's and REV's
gears have no engraving.

## How it works

The configuration asks Vendor (WCP, AndyMark or REV), Pitch (10, 20 or 32 DP), Bore and Teeth, each laid out by
`LookupTable` as the bearings' are: an input shows only where more than one of its options is made with the choices
before it. The bores are SplineXS, 1/2 in hex, HXL, 3/8 in hex, SplineXL, Falcon spline, 8 mm keyed (CIM and NEO),
8 mm round, 550 motor, 550/775 motor, 775 motor and BAG motor, labeled and ordered as every part set's are
(`core/lib/bores.ts`). REV's 15T spline is SplineXS: its 15 teeth are WCP's within 0.03 mm.

A Teeth option names a gear's material and variant: `40T Steel (Pocketed)`, `52T Steel (Pocketed, MotionX)`, `14T
Aluminum (16T CD)` (thickened to mesh at a 16T gear's center distance), `16T Steel (Rounded Hex)` (a ThunderHex bore)
and `8T Steel (10T CD, 1/2 in Wide)` (a SplineXS gear with a hub, 1/2 in. wide in all). A variant is named only where
its vendor's listing names it: WCP's steel HXL gears are pocketed from 46T and have MotionX holes from 52T, but are
listed as plain gears, so they're `46T Steel` to `84T Steel`.

### Measured gears

WCP's 20 DP SplineXS, hex and HXL gears are built from what's measured of them (`isMeasured`). `gearTables.ts measure`
reads each STEP file (`measure`):

- from an end face's outline: the teeth's tips, roots and flank offset, and where a tooth is;
- the face width, the hub, the hex's size and turn, and the notch;
- the pocket (from its fillets) and the MotionX holes (the web's inner loops);
- each run of engraved letters: where it is, how tall, how many letters.

`engravingText` names each run by its letters. Everything is built where WCP's model has it, so a gear's teeth, hex,
notch, holes and text are clocked as WCP's are.

The feature looks its gear up in `GEARS` (`resolveChoices`, from bearings.fs), then:

1. `buildGearBody` sketches Robot gear's involute profile (`gearCommon.fs`'s `sketchGearProfile`), with its tips, roots
   and flank offset (`libraryGearForm`: its pitch and pressure angle, its involutes down to the base circle, and the
   largest root fillet below them that fits) and its first tooth at `toothAngle`. It extrudes it the face width about
   the origin, then extrudes and joins the hub, if it has one.
2. `cutPocket` revolves each side's cross section (`pocketSections`: between the pocket's walls, down to the web, its
   corners filleted) and subtracts it. A one-sided pocket opens up, or down for an HXL gear, its web on the other face.
3. `cutMotionX` sketches the gear's MotionX holes (`MOTION_X_HOLES`) and cuts them through.
4. `cutNotch` cuts the 1/16 in. notch out from the bore: down the hub's end to the teeth's face, or 1/32 in. into an
   HXL gear's face.
5. `engrave` lays each run of text round the circle (core/text.fs's `arcTextFacing`) on its floor (0.001 in. into its
   face, as WCP's are), its letters' tops facing out, read from outside its face, and cuts from there out of the face.
6. `cutBores` cuts the bore (`gearBore`): a hex as WCP sizes it (0.377 in. or 0.502 in. across, rounded to 0.543 in.
   for ThunderHex), core/bore.fs's HXL bore (`hxlBore`: 1.1245 in. across, its corners filleted 0.08 in.), turned as
   WCP's is, or a SplineXS spline at a close fit.
7. Mate connectors at the origin, pointing up, and on each end, pointing out; then its properties.

### Sectioned gears

Every other gear is its teeth round its vendor's own model. `gearTables.ts sections` measures each STEP file
(`measureSectioned`):

1. It turns the gear's axis to Z: the axis most of its round faces turn about. It centers the gear on that axis, and
   its teeth's faces about the origin.
2. It cuts the gear across its teeth, where they reach furthest out, and measures their outline (`measureTeeth`): the
   tips and roots, and where a tooth is. The pressure angle is the one whose involute the flanks fit best: the nearer
   of 14.5 and 20 degrees. The flank offset is from a standard tooth at that angle.

   Most 20 DP gears are 14.5 degrees, but AndyMark's am-2357, am-4880, am-3538 and am-3718 are 20 degrees: their flanks
   fit 20 degrees a hundred times closer than 14.5. 10 DP and 32 DP gears are 20 degrees.
3. It finds its cones about the axis (`Cone`): bore countersinks, hub chamfers and chamfered teeth. Where each ends
   is a height too.
4. It cuts the gear into layers between the heights of its faces across the axis and its cones' ends, as the
   pulleys' molded cores are (pulleyTables.ts). A layer is cut at its middle, or where a cone is in it, at the
   cone's fuller end (`cutAt`): just inside a chamfer's wide end, and just past a countersink's narrow one. Past it
   is the bore beyond, which a bore's splines may meet the countersink short of, so the two layers are alike and
   join. A layer alike to the one below to 0.01 mm joins it. Across the teeth, a layer reaches out to `coreRadius`, 0.25 mm inside the roots; beyond them, all
   the way out. A layer under 0.05 mm thick joins the one below it: WCP's engraving, made by `engrave` instead.

`buildSectionedBody` extrudes the teeth (`libraryGearForm`) and cuts away all inside `coreRadius`. It extrudes each
layer's sketch (`LAYERS`: shared by layers drawn alike, as many gears share a hub, web or bore) and joins them. Its
hub, web, pockets, holes, notch and bore are its vendor's, as are its ends (`gearEnds`). Then `cutCone` revolves
each cone's ring (`coneSection`: between its fuller end's radius and the cone) and subtracts it, so a chamfer is
smooth, not a layer's step. A chamfer's ring reaches 0.5 mm past its wide end, so it leaves no sliver of a tooth's
tip. A chamfer on the teeth is cut from them before the layers join them, the rest after.

Nothing is tried and caught: a failed operation fails the feature.

## Issues found

- WCP's SplineXS bores are a little larger than core/bore.fs's close fit: their teeth's tips are 0.140 in. out, where
  core's are 0.135 in. The bore is core's, and isn't clocked as WCP's.
- A sectioned gear's bore is its vendor's model, not core/bore.fs's: it has no fit or chamfer to choose.
- A layer is a section, straight through: a slope between two heights that isn't a cone about the axis is a step.
  In the vendors' STEP files, these are:
  - the pockets' fillets, tori about the axis: REV's pocketed 1/2 in. hex gears (30T to 80T), and WCP's steel
    SplineXL gears from 46T;
  - cones off the axis: WCP-0489, WCP-0904, WCP-1150, WCP-1151, am-0034 and am-4147;
  - sloped spline faces: WCP's 32 DP 60T to 100T gears (WCP-0747 to WCP-0749).
- Built offline, every configuration is one solid. A sectioned gear's volume is within 0.5% of its vendor's
  model's for half of them, and within 3.5% for nine in ten. Those over 4% are the stepped slopes above: WCP-0747
  and WCP-0748 (5.4% and 4.4% under), WCP's steel SplineXL gears from 48T to 72T (4% to 5% under), and WCP-0489
  (4% over). Robot gear's roots aren't the vendors': WCP's 12T pinions are 2.5% over. part-sets-geometry.test.ts
  checks a sample to 4%.
- OpenCascade's volume of WCP's STEP files is 11% to 15% short, so a model's volume (`volume`) is its mesh's
  (`meshVolume`).
- WCP-0902, WCP-0903, WCP-0904, WCP-0905, WCP-1234 and WCP-1235 have no engraving: `engravingText` can't tell what
  their letters say (single letters, or runs of 13 and 14).
- None of the geometry has run in Onshape.
