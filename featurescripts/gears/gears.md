# Gears

## Summary

FRCDesign's library gears, generated for FRCDesignApp: `libraryGear`, WCP's, AndyMark's and REV's spur gears, built
in one Part Studio whose configuration sets every parameter. Files:

- `gears.fs`: the feature, which builds every gear.
- `gearTables.ts`: the catalog. It holds each vendor's listings, the enums and data in `gearTables.gen.fs`, the Part
  Studio's configuration, and FRCDesign's manifest `gears.gen.json`.
- `lib/weights.ts`: the weights vendors publish.
- `vendor/gear-dimensions.json`: each gear's named dimensions, in inches and degrees, measured once off its vendor's
  model. WCP's drawings are beside it.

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

Its labels, descriptions and messages are in [gears.strings.txt](gears.strings.txt), which `fs gen` writes.

| Message | When | Highlights | Closest std error |
| --- | --- | --- | --- |
| Selected vendor does not make this gear in this pitch, change the pitch. | The vendor makes no gear of this pitch | Pitch | none |
| Selected vendor does not make this gear with this bore, change the bore. | The vendor makes no gear of this pitch with this bore | Bore | none |
| Selected vendor does not make this gear with these teeth, change the teeth. | No gear of these teeth has this bore | Teeth | none |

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
  AndyMark doesn't say. WCP's are the standards' WCP aluminum gear color (`WCP_ALUMINUM_GEAR`, #DFD4B6), AndyMark's
  its AndyMark aluminum gear color (`ANDYMARK_ALUMINUM_GEAR`, #A69E96).
- Steel is Steel (4140): black, but AndyMark's, which is zinc plated, medium grey (`MEDIUM_GRAY`).
- REV's 32 DP 550 pinion is Brass, `BRASS_YELLOW`.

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

Each gear's part number is its vendor's. Its mass is overridden to the weight its vendor publishes, as published
(`lib/weights.ts`); its material keeps its own density. Published in pounds:

- WCP's, from each product page's CAD table.
- AndyMark's, from the Weight (lbs) column of its Standard 20 DP, 20 DP Pinion and 32 DP Pinion Gears pages.

REV's are published in grams, on its 20DP Gears - 15T Spline and NEO Pinions pages.

### Dimensions

`Dimensions` in `gearTables.ts` names what a gear is built from:

- its teeth: their pressure angle, tips, roots, flank offset, face width, and where a tooth is;
- each side's hub: its diameter, its end, and REV's 45 degree chamfer;
- each side's pocket: its walls and its floor;
- its bore's sizes and turn;
- its pattern of holes through the web (`GEAR_HOLES`), each a circle or a slot. Gears drilled alike share one.

Most 20 DP gears are cut at 14.5 degrees. AndyMark's am-2357, am-4880, am-3538 and am-3718, and every 10 DP and 32 DP
gear, are 20 degrees.

### Building one

The feature looks its gear up in `GEARS` (`resolveChoices`, from core/choices.fs), then:

1. `buildTeeth` sketches each tooth as four arcs (`toothProfile`): its two flanks, its tip and the root beside it. A
   flank is one arc through its involute's middle and tip. The involute is Robot gear's (`libraryGearForm`).
2. `buildCenter` revolves the hubs, and the web between the pockets, from one section through the axis (`centerSide`).
3. The bore (`gearBore`) and the holes are cut through.
4. The teeth and the center are joined, and the holes marked as a #10 screw's clearance, which all are (`markWebHoles`):
   a slot is two holes run together, so each of its ends is marked.
5. Mate connectors go at the origin, pointing up, and on each end, pointing out; then its properties are set.

A pocketed gear's teeth are a rim in to its pockets' outer wall, and the web reaches 0.03 in. into it. So is a large
gear's without pockets, 0.1 in. inside its roots (`rimRadius`). Its center is cut before the rim is joined, so one
boolean touches the teeth's many faces. A small gear's teeth are solid to the axis, and are cut last.

Bores:

- a hex as its vendor sizes it, its corners rounded for ThunderHex;
- HXL, SplineXS at a close fit, and SplineXL from core/bore.fs;
- keyed, Falcon spline and round motor bores, as measured. WCP's 550/775 bore is counterbored.

## Issues found

- Left out, as too fine for a robot model:
  - engraving, notches, countersinks and small chamfers on tips and hubs;
  - fillets at the teeth's roots and in the pockets' corners;
  - the taper on some MotionX holes, up to 0.05 in. long.
- Without the pockets' fillets, WCP's pocketed SplineXL and 32 DP gears are 3% to 6% under their models' volumes. Their
  published weights override their mass.
- Against their vendors' models, the 223 gears whose volumes were measured are all within 6%.
- am-4324's, REV-21-1920's and REV-21-4008's hubs are wider than their roots. They're built just inside them, up to
  0.04 in. smaller in radius.
- REV-21-3361's and REV-21-1998's thickened teeth meet below their tips, so `libraryGearForm` ends them at a land.
- WCP's SplineXS bores are a little larger than core/bore.fs's close fit: their teeth's tips are 0.140 in. out, where
  core's are 0.135 in. The bore is core's, and isn't clocked as WCP's.
- 57 gears have no published weight, so their mass is their material's:
  - WCP's aluminum SplineXL gears: WCP-1191 to WCP-1193, WCP-1195 to WCP-1198, WCP-1200 to WCP-1203 and WCP-1216.
    Their CAD tables list no weight.
  - AndyMark's Standard 32 DP Gears: am-4324 to am-4328, am-4330 to am-4335, am-3694 and am-3533. The page has
    no weight column.
  - REV's 1/2 in. hex and rounded hex gears: REV-21-1920 to REV-21-1945, REV-21-1947, REV-21-1951, REV-21-3361,
    REV-21-3362 and REV-21-2196. Their page lists none.
  - REV-41-1660, REV's 550 motor pinion. Its page lists none.
- AndyMark publishes its weights to 0.01 lb: am-5156 is 0.01 lb, am-4733 0.02 lb.
- None of the geometry has run in Onshape.
