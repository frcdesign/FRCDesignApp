# Gears

## Summary

FRCDesign's library gears, generated for FRCDesignApp: `libraryGear`, WCP's, AndyMark's and REV's spur gears, built
in one Part Studio whose configuration sets every parameter. Files:

- `gears.fs`: the feature.
- `turnedGear.fs`: builds every gear but WCP's measured ones, from its kind's dimensions.
- `lib/turned.ts` and `lib/kinds.ts`: measure those dimensions from a gear's layers, and list each kind's gears.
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
  AndyMark doesn't say. WCP's are the standards' WCP aluminum gear color (`WCP_ALUMINUM_GEAR`, #DFD4B6), AndyMark's
  its AndyMark aluminum gear color (`ANDYMARK_ALUMINUM_GEAR`, #A69E96).
- Steel is Steel (4140): black, but AndyMark's, which is zinc plated, medium grey (`MEDIUM_GRAY`).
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

Each gear's part number is its vendor's. Its mass is overridden to the weight its vendor publishes, as published
(`lib/weights.ts`); its material keeps its own density. Published in pounds:

- WCP's, from each product page's CAD table.
- AndyMark's, from the Weight (lbs) column of its Standard 20 DP, 20 DP Pinion and 32 DP Pinion Gears pages.

REV's are published in grams, on its 20DP Gears - 15T Spline and NEO Pinions pages.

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
3. `cutMotionX` cuts the gear's MotionX holes (`MOTION_X_HOLES`) through, as `cutHoles` does a turned gear's. Each
   is a #10 circle, or the hull of two circles. `fitHull` reads them from WCP's outlines, within 3% of each's area.
4. `cutNotch` cuts the 1/16 in. notch out from the bore: down the hub's end to the teeth's face, or 1/32 in. into an
   HXL gear's face.
5. `engrave` lays each run of text round the circle (core/text.fs's `arcTextFacing`) on its floor (0.001 in. into its
   face, as WCP's are), its letters' tops facing out, read from outside its face, and cuts from there out of the face.
6. `cutBores` cuts the bore (`gearBore`): a hex as WCP sizes it (0.377 in. or 0.502 in. across, rounded to 0.543 in.
   for ThunderHex), core/bore.fs's HXL bore (`hxlBore`: 1.1245 in. across, its corners filleted 0.08 in.), turned as
   WCP's is, or a SplineXS spline at a close fit.
7. Mate connectors at the origin, pointing up, and on each end, pointing out; then its properties.

### Turned gears

Every other gear is turned about its axis, from a few dimensions measured once of its vendor's model.
`gearTables.ts sections` cuts each STEP file into layers (`measureSectioned`):

1. It turns the gear's axis to Z: the axis most of its round faces turn about. It centers the gear on that axis, and
   its teeth's faces about the origin.
2. It cuts the gear across its teeth, where they reach furthest out, and measures their outline (`measureTeeth`): the
   tips and roots, and where a tooth is. The pressure angle is the one whose involute the flanks fit best: the nearer
   of 14.5 and 20 degrees. The flank offset is from a standard tooth at that angle.

   Most 20 DP gears are 14.5 degrees, but AndyMark's am-2357, am-4880, am-3538 and am-3718 are 20 degrees: their flanks
   fit 20 degrees a hundred times closer than 14.5. 10 DP and 32 DP gears are 20 degrees.
3. It finds its cones about the axis (`Cone`): bore countersinks, hub chamfers and chamfered teeth.
4. It cuts the gear into layers between the heights of its faces across the axis and its cones' ends. Across the
   teeth, a layer reaches out to `coreRadius`, 0.25 mm inside the roots; beyond them, all the way out.

`gearTables.ts` reads each gear's dimensions off those layers when it generates (`measureTurned`, in
`lib/turned.ts`), all in millimeters:

- each side's hub, its diameter and 45 degree chamfer;
- each side's pocket, its inner and outer radius and its floor, and its floor's fillets (`pocketFillet`, below);
- each side's chamfer on the teeth's tips, along the axis and in from the tips;
- each side's 45 degree countersink;
- the bore: round (with a counterbore and its drill point), hex (rounded for REV's), keyed, Falcon, SplineXS or
  SplineXL, and its turn;
- the notches in its ends, and the holes through its web, each a circle or the hull of two.

A gear's kind (`lib/kinds.ts`) lists its gears and checks each has what the kind's builder expects. It sets how far a
built gear's volume may stray from its vendor's model's. The worst is what `lib/check.ts` measured:

| Kind | Gears | What they have | Volume within | Worst |
| --- | --- | --- | --- | --- |
| `plate` | 88: AndyMark's 20 and 32 DP hex gears, WCP's 10 and 32 DP | A hub each side, a hex, AndyMark's pocketed both sides | 2% | +1.27% (am-3484) |
| `splineXl` | 52: WCP-1082 to WCP-1107 and WCP-1191 to WCP-1216 | A SplineXL bore and its notches; steel ones from 46T pocketed, from 52T holed | 2% | +1.23% (WCP-1098) |
| `revHubbed` | 32: REV's 1/2 in. hex and SplineXS gears | A 45 degree hub each side, the bottom one notched; from 30T a pocket, 72T and 80T holes | 2.5% | −1.82% (REV-21-1926) |
| `revRounded` | 3: REV-21-3361, REV-21-3362 and REV-21-2196 | A rounded hex, no hub, the tips chamfered deep | 1.5% | −0.77% (REV-21-3361) |
| `pinion` | 48: WCP's, AndyMark's and REV's motor pinions | A keyed, Falcon, round or SplineXS bore, hubbed on one side or neither | 3% | +2.47% (WCP-0901) |

A section across the axis doesn't show a pocket's floor's fillets, so a kind gives them (`pocketFillet`):

- WCP's SplineXL gears: 1/8 in., as `Web-Pocketed Gears.PDF` gives; WCP-1088's narrow pocket, 0.1 in.
- WCP's 32 DP 60T to 100T gears (WCP-0747 to WCP-0749): 0.1 in., as its HXL gears'.

WCP-1088's and the 32 DP gears' are fitted to their models' volumes, 2.48 mm to 2.62 mm.

Every turned gear is stored as named dimensions. None is an outline or a stack of layers.

`buildTurnedGear` (turnedGear.fs) revolves the gear's section through its axis (`turnedSection`): its hubs,
pockets, countersinks, round bore and the tips' chamfers, out past the tips. It cuts the notches, the holes
(`cutHoles`) and a bore that isn't round (`cutBores`) from that. Last, it extrudes the teeth (`libraryGearForm`)
end to end and keeps where they meet it. Its ends are its vendor's (`gearEnds`).

Nothing is tried and caught: a failed operation fails the feature.

## Issues found

- WCP's SplineXS bores are a little larger than core/bore.fs's close fit: their teeth's tips are 0.140 in. out, where
  core's are 0.135 in. The bore is core's, and isn't clocked as WCP's.
- A turned gear's bore is core/bore.fs's at the measured size and turn, with no chamfer.
- What a turned gear leaves out of its vendor's model:
  - the pockets' fillets on REV's pocketed 1/2 in. hex gears (30T to 80T): up to 1.8% under;
  - REV's raised lettering on its SplineXS hubs;
  - the slope of WCP-0747 to WCP-0749's pocket walls: they're straight, at the slope's middle.
- Robot gear's roots aren't the vendors': WCP's 12T pinions are 2.5% over.
- REV-21-3361's and REV-21-1998's thickened teeth meet below their tips, so `libraryGearForm` ends them at a land:
  0.06 mm and 0.09 mm short of their diameters.
- Built offline, every turned gear is one solid, its vendor's model's diameter (but those two) and width to 0.05 mm, and its volume
  within its kind's tolerance. `npx tsx featurescripts/gears/lib/check.ts` checks all 223 in about 40 minutes.
  part-sets-geometry.test.ts checks 11: OpenCascade's memory isn't freed between builds, and an 85T gear's teeth take
  6 s to intersect.
- OpenCascade's volume of WCP's STEP files is 11% to 15% short, so a model's volume (`volume`) is its mesh's
  (`meshVolume`).
- WCP-0902, WCP-0903, WCP-0904, WCP-0905, WCP-1234 and WCP-1235 have no engraving: `engravingText` can't tell what
  their letters say (single letters, or runs of 13 and 14).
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
