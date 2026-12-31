# Motors

## Summary

FRCDesign's library motors in full detail, generated for FRCDesignApp: `libraryMotor`, with a Part Studio for each motor.
Each is one part, each piece in its own color, with its connectors or wires modeled and its logos printed on it as decals:
the Kraken X60 and X44, the NEO V1.1, NEO V2.0, NEO Vortex with its SPARK Flex, the NEO 550, the Falcon 500, both its V1/V2
and its V3, the Minion, the Thrifty Pulsar, the 775 RedLine and the CIM.

Every part with a motor shares these, rather than having its own: the swerve modules (`swerves/`) and the gearboxes
(`planetaries/`).

| File | Holds |
| --- | --- |
| `motors.fs` | The feature: its dialog, mate connector and properties |
| `libraryMotor.fs` | `buildLibraryMotor`, `printLibraryMotor` and `motorMass`, by which other parts use any motor |
| `lib/motorInputs.ts` | The choice of motor, then of wiring, that every part with one offers |
| `krakenX60.fs`, `krakenX44.fs` | `buildKrakenX60` and `buildKrakenX44`, which build each from its dimensions, and print its decals |
| `krakenShapes.fs` | What the two share: their shaft, mounting holes, screws and boards' pieces |
| `neo.fs`, `neo20.fs`, `neoVortex.fs`, `neo550.fs` | The same for each NEO |
| `falcon500.fs` | The same for the Falcon 500: its two versions, which share all but the length of their can, their shaft and their screws |
| `minion.fs` | The same for the Minion |
| `cim.fs` | The same for the CIM, which has no decals |
| `motors775.fs` | The same for the motors a 775's size: the Thrifty Pulsar and the 775 RedLine, which have no decals |
| `neoShapes.fs` | What the NEOs share: their boss, keyed shaft and mounting holes |
| `motorShapes.fs` | What every motor shares: its leads, and printing its decals |
| `connectors.fs` | Powerpoles, Molex SL headers and lever wire terminals, for any part that has them |
| `libraryMotorTables.ts` | Each motor's properties, and where its decals go. It generates `libraryMotorTables.gen.fs`, the manifest `motors.gen.json`, and the decals' PNGs |
| `lib/krakenX60Art.ts`, `lib/krakenX44Art.ts`, `lib/neoArt.ts`, `lib/falcon500Art.ts`, `lib/minionArt.ts` | The outlines the PNGs are drawn from |

The dimensions, and the logos' outlines, are read from WCP's own models: `WCP-0940.STEP` and `WCP-1380.step` for the
X60, from <https://wcproducts.com/products/kraken>, and `WCP-0941` and `WCP-1904` for the X44. The logos are WCP's and CTR
Electronics'. The NEOs' dimensions are read from REV's models and drawings, and their logos are REV's. The NEO V2.0's and NEO
Vortex's lettering is drawn from photographs, as their models have none. The Falcon 500 V1/V2's dimensions are read from VEX's own
model, and its V3's from FRCDesignLib's, as VEX's site no longer has one. Their logos are CTR Electronics'. The Minion, Thrifty Pulsar and
775 RedLine are read from FRCDesignLib's models, the Minion's logos with them.

Unreleased. It's a part set (`[parts.motors]`, see docs/featurescripts/parts.md), for FRCDesignLib's Motors & Servos.

## Strings

Its labels, descriptions and messages are in [motors.strings.txt](motors.strings.txt), which `fs gen` writes.

| Motor | Name | Vendor | Part number | Mass |
| --- | --- | --- | --- | --- |
| Kraken X60 | Kraken X60 Brushless Motor | West Coast Products | WCP-0940 | 1.2 lb, and its board's 20 g |
| Kraken X44 | Kraken X44 Brushless Motor | West Coast Products | WCP-0941 | 0.75 lb, and its board's 20 g |
| NEO Vortex, NEO V2.0, NEO V1.1, NEO 550 | Its block motor's | REV Robotics | Its block motor's | Its block motor's |
| Minion | Its block motor's | CTR Electronics | 24-777378 | 0.65 lb |
| Thrifty Pulsar | Its block motor's | The Thrifty Bot | Its block motor's | Its block motor's |
| 775 RedLine | Its block motor's | AndyMark | am-3775a | 0.806 lb |
| CIM | Its block motor's | AndyMark | am-0255 | 2.8 lb |
| Falcon 500 V3, Falcon 500 V1/2 | Its block motor's | VEXpro | Its block motor's | Its block motor's |

A Kraken's Wiring is a Powerpole board, its default, or ring terminals on its own three posts, with the start of each
wire. The other motors have no such choice.

## How it works

The motor sits as its block motor does: its mounting face on the XY plane, its shaft up, its bump toward +X. Its shaft is
the SplineXS profile, a Falcon's its own 14 teeth, and its mounting holes are cut and marked, so screws can be put in them.

Each piece is built and colored by itself, then all are united. Two pieces' faces are never flush, or uniting them would
make one face of the two, in one color: the black Powerpole is inset 0.03 mm from the red one for that.

A decal needs a planar or cylindrical face, and an image. `libraryMotorTables.ts` draws each image from its outlines at 20
pixels to the millimeter, and writes its size and middle for the motor's builder, which finds each face by a point on it. The
image's middle is the decal's coordinate system's origin, so its size alone places it. The logo on +Y is the same image,
turned half way round.

`swerves/` and `planetaries/` build the same motors, `mounted`: without the shafts and holes nobody can see there, which would
run into the plate they're on.

A motor with no detailed model is its block motor wherever another part offers it.

To add a motor, give `libraryMotorTables.ts` its entry, `libraryMotor.fs` its builder, and `lib/` its outlines.

## Assumed

- The board's own color, seen only at its edge, is assumed black.
- The four small screws on the motor's sides, its status lights and its vents' openings aren't modeled.
- The Falcon 500 V3's status lights, and the screws and cover on its back, are its V1's: FRCDesignLib's model leaves them out.
- The CIM has no lettering: AndyMark says what's on it, but no picture shows where. Its holes' depth is FRCDesignLib's CAD's.
- The Thrifty Pulsar and 775 RedLine have no lettering, as their models have none.
- The 775 RedLine's M4 holes are assumed 4 mm deep, and its weight is two of its sellers'.
- Which motor's bolts the Minion's two M4 holes fit isn't known.
- The Falcon 500s have no lettering on their sides, as neither model has any.
