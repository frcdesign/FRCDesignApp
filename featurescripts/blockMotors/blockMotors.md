# Block motors

## Summary

FRCDesign's library block motors, generated for FRCDesignApp: `blockMotor`, low-detail models of FRC's motors for block
CAD, built in one Part Studio whose configuration sets every parameter.

| File | Holds |
| --- | --- |
| `blockMotor.fs` | `buildBlockMotor`, which builds a motor. The block planetaries and swerves build theirs with it |
| `blockMotors.fs` | The feature: its dialog, mate connector and properties |
| `blockMotorTables.ts` | Each motor's dimensions, name, vendor, part number and mass, and the Part Studio's configuration. It generates `blockMotorTables.gen.fs` and the manifest `blockMotors.gen.json` |

The dimensions are read from FRCDesignLib's Block Motor (document `5e3874e07384706ec3840340`, version
`02eddefbbbe47c0aa22dae87`).

It's a part set (`[parts.blockMotors]`, see docs/featurescripts/parts.md). It has no `frontend` yet, so it can't be
released.

## Strings

Its labels, descriptions and messages are in [blockMotors.strings.txt](blockMotors.strings.txt), which `fs gen` writes.

| Message | When | Highlights | Closest std error |
| --- | --- | --- | --- |
| Pinion is past the end of the shaft, reduce its offset. | The pinion starts past the shaft's end, so would be a part of its own | Pinion offset | none |

| Motor | Name | Vendor | Part number | Mass |
| --- | --- | --- | --- | --- |
| Kraken X60 | Kraken X60 Brushless Motor | West Coast Products | WCP-0940 | 1.2 lb |
| Kraken X44 | Kraken X44 Brushless Motor | West Coast Products | WCP-0941 | 0.75 lb |
| NEO Vortex | NEO Vortex Brushless Motor | REV Robotics | REV-21-1652 | 444.5 g |
| NEO V2.0 | NEO 2.0 Brushless Motor | REV Robotics | REV-21-1653 | 364 g |
| Thrifty Pulsar | Thrifty Pulsar 775 Brushless Motor | The Thrifty Bot | TTB-0350 | 0.65 lb |
| Falcon 500 V1/2 | Falcon 500 Brushless Motor (V1/2) | VEXpro | 217-6515 | 1.1 lb |
| Falcon 500 V3 | Falcon 500 Brushless Motor (V3) | VEXpro | 217-6515 | 1.25 lb |
| NEO V1.1 | NEO Brushless Motor V1.1 | REV Robotics | REV-21-1650 | 425 g |
| NEO V1.0 | NEO Brushless Motor V1.0 | REV Robotics | REV-21-1650 | 425 g |
| NEO 550 | NEO 550 Brushless Motor | REV Robotics | REV-21-1651 | 142 g |

Each is black, in Aluminum - 6061 (`ALUMINUM`), with its mass overridden. The Krakens' and the Falcon V3's masses are
FRCDesignLib's; the rest are from vendors' stores. A powerpole board adds its own: 20 g on an X60, 18.6 g on an X44.

## How it works

The configuration asks:

1. Motor.
2. Powerpole board, shown for the Krakens. Other motors ignore it.
3. Spacer: 0.499 in across, over the shaft from its boss to its end, with a screw's head on the end.
4. Pinion, then its offset from the mounting face, effective teeth and length. These always show, as Onshape can't hide
   a value typed in.

Every motor is in one frame. Its mounting face is on the XY plane, centered on the origin, its shaft points up and its
body is below. A Kraken's bump is on +X. `mateConnector` is at the origin, along the shaft.

`buildBlockMotor` makes one body:

1. The front is its outline, extruded back from the mounting face: a circle, with a Kraken's bump or its flats.
2. A Kraken's back is cut on a slant, on -X.
3. The narrower back, and the boss with the shaft or spacer, are each a section revolved about the axis.
4. A powerpole board is a plate, a powerpole and three Molex connectors, extruded from a Kraken's back.
5. The tapped holes in its mounting face are cut and marked, with threads (`mountingHoles`). The block swerves leave
   them out of theirs, which are bolted on already.
6. The pinion is a cylinder as wide as its teeth's addendum circle at 20 DP: 12 teeth are 0.7 in across.

A pinion with no length is left out.

## Mounting holes

Angles are from +X, seen from in front of the mounting face.

| Motor | Holes | Circle | Angles | Depth | Source |
| --- | --- | --- | --- | --- | --- |
| Kraken X60 | 11 #10-32 | 2 in | Every 30°, but for the bump's, 0° | 0.25 in | WCP's docs, Mounting Kraken X60 |
| Kraken X44 | 11 #10-32 | 1.375 in | Every 30°, but for the bump's, 0° | 0.25 in | WCP's docs, Mounting Kraken X44 |
| NEO Vortex | 6 #10-32 | 2 in | 0, 45, 135, 180, 225, 315° | 6.3 mm | REV-21-1652's drawing |
| NEO V2.0 | 6 #10-32 | 2 in | 0, 45, 135, 180, 225, 315° | 9.5 mm | REV-21-1653-DR |
| NEO V1.0, V1.1 | 4 #10-32 | 2 in | Every 90° | 5.5 mm | REV-21-1650-DR |
| NEO 550 | 4 M3 | 25 mm | Every 90° | 4.75 mm | REV-21-1651-DR |
| Thrifty Pulsar | 4 #10-32 | 1.375 in | 45, 135, 225, 315° | 0.25 in | TTB-0350-DR |
| | 4 M4 | 29 mm | Every 90° | 4.5 mm | TTB-0350-DR |
| Falcon 500s | 6 #10-32 | 2 in | Every 60° | 0.25 in, assumed | Robot motor's table (`motorTables.ts`) |

The Falcon's depth is assumed from a search result's account of WCP's manual, which says a screw must not go in more
than 0.25 in; the manual itself wasn't read. The NEO 550's 6 M3 holes in its back, and the hole in a shaft's end, which
the pinion's screw takes, are left out.

## Issues found

- Each motor's volume, built offline, is within 0.01% of Block Motor's in Onshape once its mounting holes, which Block
  Motor doesn't have, are filled in, as are the Krakens' with their
  powerpole boards (`fs/tests/featurescript/block-motors.test.ts`).
- None has run in Onshape.
- Block Motor's NEO V1.0 and V1.1 are the same shape.
- Block Motor's Vortex has no boss, though Robot motor gives it a 1.25 in pilot. Its other bosses are 0.75 in, where
  Robot motor's pilots are 19.1 mm for the NEO and 19 mm for the NEO 2.0 and Pulsar.
