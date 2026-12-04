# Motors

## Summary

FRCDesign's library motors, generated for FRCDesignApp: `libraryMotor`, FRC's motors, each one part with its
accessories (back caps, shafts, encoders, controllers, back mounts) built into it, in one Part Studio whose
configuration asks the motor, then that motor's own options. Files: `motorParts.fs` (the feature), `motorPartTables.ts`
(the catalog: the enums and data in `motorPartTables.gen.fs`, the Part Studio's configuration, and FRCDesign's manifest
`motorParts.gen.json`), and `shapes/<motor>.json`, one per motor, which the catalog reads. The folder is `motorParts/`,
apart from Robot motor's `motor/`.

Unreleased, and with no frontend document yet. It's a part set (`[parts.motorParts]`, see docs/featurescripts/parts.md),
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
its housing's, Aluminum - 6061. Its mass override is its vendor's published weight, plus what each accessory chosen
adds (the shape file's `masses`, `motorMass`). Each face is colored as FRCDesignLib's model colors it, in the nearest of FRCDesignLib's color standards (shafts medium grey,
black wires and Powerpoles dark black, RedLine bodies their own). The RS-775's light blue back plates and the Minion's
lime green are their own colors, which the standards don't have. Its tapped holes carry hole attributes and
cosmetic threads, and its clearance holes hole attributes, as std's Hole feature gives them.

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
     normal, and extruded to `to`. A pattern on the XY plane is one sketch: `fs gen` turns its shapes about Z
     (`foldPattern`). On another plane, each instance is sketched and extruded on the plane turned about Z. A
     `profile` shape is drawn from core/boreProfiles.gen.fs: the NEO Vortex's SplineXS shaft.
3. Adds the operations to the part, or cuts them (`cut`): consecutive ones that all add, or all cut, with one boolean
   (`combine`). The first operation is always built, and adds.
4. Deletes the sketches, then names the part, sets its vendor, part number and material (`setMotorProperties`, its
   density the mass over `evVolume`), and colors it the first operation's color.
5. Colors the faces each operation made with that operation's color, in order, so later operations' faces take theirs.
   A cut with a `hole` marks the cylinders it made as holes (`markHoles`, with core/tappedHole.fs's
   `setHoleAttributes`): tapped with its `thread`, or clearing its `clearance` screw. Each opens at its `mouth` and
   runs to the cut's far end, a blind hole that deep.
6. Places the motor's `decals` the choices meet (`placeDecal`): its image, imported from `decals/`, on the planar or
   cylindrical face at its center, with std's `decalUtils.fs`. No motor has one yet.
7. Puts a `mateConnector` at the origin, pointing up the shaft.

Nothing is checked at regeneration: the configuration only offers each motor's own options, and `motorPartTables.ts`
checks each shape file as it loads (every `when` names the motor's inputs and options, and its first operation adds).

## Issues found

- None of the geometry has run in Onshape, only in the offline evaluator (`fs render motorParts/motor`). Neither have
  hole attributes, cosmetic threads or decals.
- No decal has artwork yet: vendors' logos need sourcing and licensing. Whether a decal made from an imported image's
  `BLOB_DATA` renders is unverified (docs/ONSHAPE.md).
- Threads are read from each hole's diameter: 4.04 mm #10-32, 3.46 mm #8-32 (the Falcon's shaft ends, as its drawing
  says), 3.3 mm M4, 2.5 mm M3, 2.26 mm #4-40. The Krakens' back cap holes (2.84 to 2.94 mm, counterbored) are taken
  as #4 clearance holes; the screws they take aren't documented. The Krakens' 3.66 mm terminal holes, the NEO
  Vortex's 5.8 mm holes, and the CIMcoder's 5.08 mm holes match no thread, and aren't marked.
- The Falcon 500 V1/2 and V3 share VEX's part number, 217-6515: VEX sells the V3 as the same product (its user guide,
  "217-6515 Falcon 500 User Guide", lists only new spare shafts, 217-8907 to 217-8909).
- The NEO Vortex's own M3 holes are cut only without a front mount, which covers them.
- The NEO Vortex's SPARK Flex and Solo Adapter are flat in front, as REV's drawing (REV-21-1652 and REV-11-2159) shows,
  with a 32.5 mm recess round the shaft. So with no shaft, nothing stands in front of the mounting face.
- Only the NEO Vortex's SplineXS shaft is drawn as a spline. Its Falcon spline shaft and the Falcons', Krakens' and
  Minion's shafts are round, as FRCDesignLib models them: no Falcon spline profile is in core.
- Some accessories' masses are estimates, as FRCDesignLib gives none: the Kraken X60's standard back cap, the
  CIMcoders, the Vortex's MAXPlanetary coupler and shaft end screw, and the RS-775's vent spacer and Ozzyboard. Each
  shape file's `source` names its own.
- Some configurations FRCDesignLib's data doesn't show are extrapolated: the NEO V1.0 with a cut shaft (its name), and
  a CIM or Mini CIM with both an encoder and a cut shaft (the shaft's length).
- The RS-775's first operation is a core hidden inside it, so both types' part appearance is the 775pro's grey; every
  face shows its own color.
- The Vendor FRCDesignLib offers (WCP or CTRE, REV or AndyMark, VEXpro or AndyMark) isn't: each motor names its
  default vendor.
