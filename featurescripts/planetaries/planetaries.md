# Planetaries

## Summary

FRCDesign's library planetaries in full detail, generated for FRCDesignApp: `maxPlanetary`, REV's MAXPlanetary with its
standard input and output. Each is one part, each piece in its own color, with each cartridge's label printed on it as a decal.
It also has `max90Gearbox`, REV's MAX 90 Degree Gearbox (REV-21-2120), which takes no inputs, and `sportGearbox`, AndyMark's Sport
Gearbox (am-3972). REV's other three are `max180Gearbox` (REV-25-2741), `throughBoreGearbox`, its Through Bore Gearbox for two
motors (REV-21-2099), and `ultraPlanetary`. The rest are `planetaryX`, WCP's PlanetaryX, and `thriftyCycloidal`, The Thrifty
Bot's 23:1 cycloidal gearbox. A MAXPlanetary sits as its block planetary (`blockPlanetaries/`) does, with the same mate connectors, so one can stand in for the other.

| File | Holds |
| --- | --- |
| `planetaries.fs` | The features: their dialogs |
| `maxPlanetary.fs` | `buildMaxPlanetary`, which builds it from its dimensions |
| `max90Gearbox.fs` | `buildMax90Gearbox`, which builds REV's MAX 90 Degree Gearbox |
| `sportGearbox.fs` | `buildSportGearbox`, which builds AndyMark's Sport Gearbox |
| `plateGearboxes.fs` | `buildMax180Gearbox` and `buildThroughBoreGearbox`, which build REV's gearboxes of two plates round a MAXSpline output |
| `ultraPlanetary.fs` | `buildUltraPlanetary`, which builds REV's UltraPlanetary |
| `planetaryX.fs` | `buildPlanetaryX`, which builds WCP's PlanetaryX |
| `cycloidal.fs` | `buildThriftyCycloidal`, which builds The Thrifty Bot's cycloidal gearbox, its motor plate and its output adapter |
| `planetaryTables.ts` | Their studios. It generates `planetaryTables.gen.fs`, the manifest `planetaries.gen.json` and the labels' PNGs |
| `lib/maxPlanetaryArt.ts`, `lib/max90Art.ts` | The outlines the labels are drawn from |

The dimensions are read from REV's `MAXPlanetary-2-Stage.step` and REV-21-2120's. The labels are drawn from REV's photographs.

Unreleased. It's a part set (`[parts.planetaries]`, see docs/featurescripts/parts.md), for FRCDesignLib's Gearboxes.

## Strings

Its labels, descriptions and messages are in [planetaries.strings.txt](planetaries.strings.txt), which `fs gen` writes.

Each stage takes its own cartridge, from the motor to the output: 5:1, 4:1, 3:1 and 3:1 by default, as the least torque is
nearest the motor. The part's name has the ratio they make, as in MAXPlanetary (60:1).

## How it works

The motor is `motors/`' own, by its shared choice: any that bolts on a 2 in circle, a Kraken X44 on its own plate, or a NEO
550. Each is turned for its holes to meet the input's screws.

Every piece runs a little into the next, or stops a little short of flush with it: faces that only touch can't be united
offline, and flush ones would become one face in one color.

The MAX 90 Degree Gearbox's input runs up Z from its face at the origin, and its output along Y, 1.25 in up, with an
`outputMateConnector` at its face. Its weight is REV's. Its pieces are united one at a time, as brepkit can't unite them
all at once.

The Sport Gearbox stands on the XY plane, its output under it. Its `mateConnector` is at the face of its output's boss, and
`inputMateConnector` and `shaftMateConnector` are at its motor and its shaft's end. It's read from FRCDesignLib's CAD at 4:1 and
16:1, with the block that takes a CIM, a NEO or a Kraken. With no motor, its block and part number are the CIM and NEO's.

The MAX 180 Degree Gearbox and the Through Bore Gearbox stand on the XY plane, their output's axis Z. `mateConnector` and
`topMateConnector` are at its two ends, and `inputMateConnector`, and `inputMateConnector2` for a second motor, are where their
motors go. The MAX 180's pulleys are `pulleys/`' own. With a motor, its screws alone join it to its plate, 0.02 mm off it, as
brepkit can't unite a motor's face with a plate's cutouts. With none, the adapters are open for a motor's shaft.

The UltraPlanetary's output's mounting face is on the XY plane, with `shaftMateConnector` at its shaft's face and
`inputMateConnector` at its motor plate. It's named by what its cartridges are sold as, as REV does: 5:1 is really 5.23:1.
`ULTRA_CARTRIDGES` has what each really is. Its output is REV's 1/2 in hex shaft (REV-41-1620) by default, or its own 5 mm hex
bore.

The PlanetaryX sits as its block planetary does. The cycloidal gearbox stands on the XY plane, `mateConnector` on its output's
face, with `shaftMateConnector` at what it turns with: that face, or the adapter's under it. A motor comes with its motor plate.
Both are read from FRCDesignLib's CAD.

## Assumed

- REV's photographs show one side's labels. They're put on both.
- REV publishes no model of the NEO Vortex's own input or the NEO 550's spacer, so both motors bolt to the standard input.
- The MAXPlanetary's weight isn't published, so it's its volume's in aluminum.
- The MAX 90 Degree Gearbox's bevel teeth are straight-sided, and the small chamfers and rounds on its plates are left out.
  Its label leaves out the batch number.
- The Sport Gearbox's 12:1 and 20:1 are taken to be as long as 16:1, which also has two stages. 16:1's weight is am-3754's, with
  another motor block, and 4:1's is less what an add-on stage weighs.
- Left out of the Sport Gearbox, as their sizes aren't known: 1:1, its heavy duty and three-stage ratios, its hex socket, 3/8 in
  shaft and ratchet, and its inputs for a Kraken X44, a Minion and 775 and 550 motors.
- The MAX 180 and Through Bore Gearbox's lightening is drawn close to REV's, not exactly. The Through Bore Gearbox is read from
  its STEP file at 1:1. Its other ratios' gears are by REV's tooth counts, and its weight, the same at every ratio, is estimated
  from its volume by the MAX 180's. Its gears' teeth are straight-sided and a little thin, so meshing ones don't touch. With no
  motor, a thin web holds each motor's gear, which nothing else touches. The spline in the output isn't shown.
- REV's assembly guide has a NEO on the MAX 180. The other motors are those that bolt to its holes.
- The UltraPlanetary's lettering is the MAXPlanetary's, and only the ratio: REV's is molded in, in black. Its cartridges are
  taken to weigh what the 3:1 does, and its output and motor plate what REV's kit lists.
- Left out of the UltraPlanetary: the HD Hex Motor.
- The PlanetaryX's weight, and those of the cycloidal's motor plate, output adapter and the UltraPlanetary's hex shaft, aren't
  published for the part alone, so they're estimated. The cycloidal gearbox's own is The Thrifty Bot's.
- The cycloidal's motor plate is drawn for a Kraken X60 or X44, whose shafts end inside it. Its adapter's tapped holes are
  #10-32, on 2 in and 1.875 in circles.
- Not tried in Onshape.
