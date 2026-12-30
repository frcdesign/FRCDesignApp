# Motors

## Summary

FRCDesign's library motors in full detail, generated for FRCDesignApp: `libraryMotor`, with a Part Studio for each motor.
Each is one part, each piece in its own color, with its connectors modeled and its logos printed on it as decals. The
Kraken X60 with its Powerpole board is the first.

| File | Holds |
| --- | --- |
| `motors.fs` | The feature: its dialog, mate connector and properties |
| `krakenMotor.fs` | `buildKraken`, which builds the Kraken X60 from its dimensions, and prints its decals |
| `connectors.fs` | Powerpoles, Molex SL headers and lever wire terminals, for any part that has them |
| `libraryMotorTables.ts` | Each motor's properties, and where its decals go. It generates `libraryMotorTables.gen.fs`, the manifest `motors.gen.json`, and the decals' PNGs |
| `lib/krakenArt.ts` | The outlines the PNGs are drawn from |

The dimensions, and the logos' outlines, are read from WCP's own models: `WCP-0940.STEP` and `WCP-1380.step`, from
<https://wcproducts.com/products/kraken>. The logos are WCP's and CTR Electronics'.

Unreleased. It's a part set (`[parts.motors]`, see docs/featurescripts/parts.md), for FRCDesignLib's Motors & Servos.

## Strings

Its labels, descriptions and messages are in [motors.strings.txt](motors.strings.txt), which `fs gen` writes.

| Motor | Name | Vendor | Part number | Mass |
| --- | --- | --- | --- | --- |
| Kraken X60 | Kraken X60 Brushless Motor | West Coast Products | WCP-0940 | 1.2 lb, and its board's 20 g |

## How it works

The motor sits as its block motor does: its mounting face on the XY plane, its shaft up, its bump toward +X. Its shaft is
the SplineXS profile, and its mounting holes are cut and marked, so screws can be put in them.

Each piece is built and colored by itself, then all are united. Two pieces' faces are never flush, or uniting them would
make one face of the two, in one color: the black Powerpole is inset 0.03 mm from the red one for that.

A decal needs a planar or cylindrical face, and an image. `libraryMotorTables.ts` draws each image from its outlines at 20
pixels to the millimeter, and writes its size and middle for `krakenMotor.fs`, which finds each face by a point on it. The
image's middle is the decal's coordinate system's origin, so its size alone places it. The logo on +Y is the same image,
turned half way round.

To add a motor, give `libraryMotorTables.ts` its entry, `motors.fs` its builder, and `lib/` its outlines.

## Assumed

- The board's own color, seen only at its edge, is assumed black.
- The four small screws on the motor's sides, its status lights and its vents' openings aren't modeled.
