# Motors

## Summary

FRCDesign's library motors, generated for FRCDesignApp: `libraryMotor`, FRC's motors, each one part with its
accessories (back caps, shafts, encoders, controllers, back mounts) built into it, in one Part Studio whose
configuration asks the motor, then that motor's own options. Files: `motors.fs` (the feature), `motorPartTables.ts`
(the catalog: the enums and data in `motorPartTables.gen.fs`, the Part Studio's configuration, and FRCDesign's manifest
`motors.gen.json`), and `shapes/<motor>.json`, one per motor, which the catalog reads.

Unreleased, and with no frontend document yet. It's a part set (`[parts.motors]`, see docs/featurescripts/parts.md),
its Part Studio, Motor, built from its definition's `STUDIOS`, never by hand.

Each motor is modeled from FRCDesignLib's simplified model of it and of each accessory its options add: their faces'
dimensions, positions and colors, read from FRCDesignLib's Motors & Servos document (`1e490f667f2060acc06d66b0`) and
the documents its assemblies place parts from. Each shape file's `source` says what it was measured from.

## Strings

| Feature | Name | Description |
| --- | --- | --- |
| `libraryMotor` | Motor | A motor from FRCDesign's library, its mounting face at the origin. |

The description ends with the credit.

The configuration's inputs and options are each motor's `inputs` in its shape file. FRCDesignLib's Simplified Model and
Vendor options are left out: the part is already simple, and Vendor only names who sells it.

| Part | Name |
| --- | --- |
| Motor | FRCDesignLib's part name for the motor (`Kraken X60 Brushless Motor`), or a variant's for some choices (`NEO Brushless Motor V1.0`, `CIM Motor (Shaft Cut to 3/8")`, `775 RedLine Motor`) |

Each has its vendor's short name (WCP, REV, VEX, CTRE, AndyMark, ThriftyBot) and its part number. Its material is
Motor, with a density that gives it its vendor's published weight, plus what each accessory chosen adds (the shape
file's `masses`). Each face is colored as
FRCDesignLib's model colors it.

## How it works

The configuration asks Motor, then shows only that motor's inputs (each shown with its motor, and some only with an
option of another: the Kraken X44's Board case with its ReFire back cap, the RS-775's Connector angle with its 775
Connect).

The feature looks the motor up in `MOTORS`, then:

1. Finds where its mounting face is: the origin, or the first of its `origins` the choices meet. The NEO Vortex is
   modeled with its front mount (SPARK Flex or Solo Adapter) at the origin; without one, its own face is 19.7 mm
   lower, so every operation is built that much higher.
2. Builds each of its operations in order, skipping those whose `when` the choices don't meet (`meetsChoices`):
   - a revolve: its profile sketched with the sketch's x the radius and y world Z, revolved a full turn about Z;
   - an extrude: its shapes sketched on its plane (the XY plane unless it names one), moved to `from` along the
     normal, and extruded to `to`; a pattern sketches and extrudes each instance on the plane turned about Z.
3. Adds each to the part, or cuts it (`cut`), with a boolean. The first operation is always built, and adds.
4. Deletes the sketches, then names the part, sets its vendor, part number and material (`setMotorProperties`, its
   density the mass over `evVolume`), and colors it the first operation's color.
5. Colors the faces each operation made with that operation's color, in order, so later operations' faces take theirs.
6. Puts a `mateConnector` at the origin, pointing up the shaft.

Nothing is checked at regeneration: the configuration only offers each motor's own options, and `motorPartTables.ts`
checks each shape file as it loads (every `when` names the motor's inputs and options, and its first operation adds).

## Issues found

- None of the geometry has run in Onshape, only in the offline evaluator (`fs render motors/motor`).
- Some accessories' masses are estimates, as FRCDesignLib gives none: the Kraken X60's standard back cap, the
  CIMcoders, the Vortex's MAXPlanetary coupler and shaft end screw, and the RS-775's vent spacer and Ozzyboard. Each
  shape file's `source` names its own.
- Some configurations FRCDesignLib's data doesn't show are extrapolated: the NEO V1.0 with a cut shaft (its name), and
  a CIM or Mini CIM with both an encoder and a cut shaft (the shaft's length).
- The RS-775's first operation is a core hidden inside it, so both types' part appearance is the 775pro's grey; every
  face shows its own color.
- The Vendor FRCDesignLib offers (WCP or CTRE, REV or AndyMark, VEXpro or AndyMark) isn't: each motor names its
  default vendor.
