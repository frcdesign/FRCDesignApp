# Gears

## Summary

FRCDesign's library gears, generated for FRCDesignApp: `libraryGear`, WCP's 20 DP spur gears, built in one Part Studio
whose configuration sets every parameter. Files: `gears.fs` (the feature) and `gearTables.ts` (the catalog: WCP's
listings, each gear's shape measured from its STEP file into `vendor/wcp-gears.json`, the enums and data in
`gearTables.gen.fs`, the Part Studio's configuration, and FRCDesign's manifest `gears.gen.json`). WCP's drawings are in
`vendor/`.

Unreleased. It's a part set (`[parts.gears]`, see docs/featurescripts/parts.md) with no frontend document yet: build it,
or release it to a library, to try it. Its Part Studio, Gear, is built from its definition's `STUDIOS`, never by hand.

The gears are every one on WCP's seven gear pages: SplineXS, and aluminum and steel 3/8 in. hex, 1/2 in. hex and HXL.
WCP's 10 DP and 32 DP SplineXS pinions (WCP-1005, WCP-1464) are left out: every gear here is 20 DP.

## Strings

| Feature | Name | Description |
| --- | --- | --- |
| `libraryGear` | Gear | A gear from FRCDesign's library, centered on the origin. |

The description ends with the credit.

| Message | When | Highlights | Closest std error |
| --- | --- | --- | --- |
| Selected vendor does not make this bore, change the bore. (error) | The vendor makes no gear with this bore | Bore | none |
| Selected vendor does not make this gear with this bore, change the teeth. (error) | No gear of these teeth has this bore | Teeth | none |
| Selected vendor does not make this gear in this material, change the material. (error) | It isn't made in this material | Material | none |

The configuration only offers what's made, so these show only in the feature's own dialog.

| Part | Name |
| --- | --- |
| Gear | WCP's listing: `40t Aluminum Spur Gear (20 DP, 1/2" Hex Bore)` |

Each has West Coast Products as its Vendor and its part number. Aluminum gears are Aluminum - 7075 (`ALUMINUM_7075`;
WCP's drawings say 7075-T6), medium grey; steel ones Steel (4140), black, as WCP's are.

Engraved on them, as WCP's STEP files have it: `14T`, `16T-CD`, `20DP`, `24T - 20DP` and `WCP`.

## How it works

The configuration asks Vendor (WCP alone, so it's fixed), Bore (SplineXS, 3/8 in. hex, 1/2 in. hex or HXL), Teeth and
Material, each laid out by `LookupTable` as the bearings' are: an input shows only where more than one of its options is
made with the choices before it. A Teeth option names a gear's variant: `40T (Pocketed)`, `52T (Pocketed, MotionX)`,
`14T (16T CD)` (thickened to mesh at a 16T gear's center distance), `16T (Rounded Hex)` (a ThunderHex bore) and `8T (10T
CD, 1/2 in Wide)` (a SplineXS gear with a hub, 1/2 in. wide in all). A variant is named only where WCP's listing names it: its
steel HXL gears are pocketed from 46T and have MotionX holes from 52T, but are listed as plain gears, so they're
`46T` to `84T` beside the aluminum ones.

`gearTables.ts measure` reads each STEP file (`measure`): the teeth's tips, roots and flank offset from an end face's
outline, where a tooth is, the face width, the hub, the hex's size and turn, the notch, the pocket (from its fillets), the MotionX holes (the web's inner loops) and each run of engraved letters (where it is, how tall, how many
letters). `engravingText` names each run by its letters. Everything is built where WCP's model has it, so a gear's teeth,
hex, notch, holes and text are clocked as WCP's are.

The feature looks its gear up in `GEARS` (`resolveChoices`, from bearings.fs), then:

1. `buildGearBody` sketches Robot gear's involute profile (`gearCommon.fs`'s `sketchGearProfile`), with WCP's tips,
   roots and flank offset (`wcpGearForm`: 20 DP, 14.5 degrees, its involutes down to the base circle, and the largest root fillet below them
   that fits) and its first tooth
   at `toothAngle`, and extrudes it the face width about the origin; then extrudes and joins the hub, if it has one.
2. `cutPocket` revolves each side's cross section (`pocketSections`: between the pocket's walls, down to the web, its
   corners filleted) and subtracts it. A one-sided pocket opens up, or down for an HXL gear, its web on the other face.
3. `cutMotionX` sketches the gear's MotionX holes (`MOTION_X_HOLES`) and cuts them through.
4. `cutNotch` cuts the 1/16 in. notch out from the bore: down the hub's end to the teeth's face, or 1/32 in. into an
   HXL gear's face.
5. `engrave` lays each run of text round the circle (core/text.fs's `arcTextFacing`) on its floor (0.001 in. into its
   face, as WCP's are), its letters' tops facing out, read from outside its face, and cuts from there out of the face.
   The evaluator draws no text, so a gear `fs render` builds has none: `engrave` cuts nothing where the text has no
   regions.
6. `cutBores` cuts the bore (`gearBore`): a hex as WCP sizes it (0.377 in. or 0.502 in. across, rounded to 0.543 in. for
   ThunderHex), core/bore.fs's HXL bore (`hxlBore`: 1.1245 in. across, its corners filleted 0.08 in.), turned as
   WCP's is, or a SplineXS spline at a close fit.
7. Mate connectors at the origin, pointing up, and on each end, pointing out; then its properties.

Nothing is tried and caught: a failed operation fails the feature.

## Issues found

- WCP's SplineXS bores are a little larger than core/bore.fs's close fit: their teeth's tips are 0.140 in. out, where
  core's are 0.135 in. The bore is core's, and isn't clocked as WCP's.
- None of the geometry has run in Onshape.
