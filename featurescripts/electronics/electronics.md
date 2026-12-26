# Electronics

## Summary

The electronics FRC robots carry most, generated for FRCDesignApp: `libraryElectronicDevice`, with a Part Studio for each
device. Each device is one simplified part: its housing with its mounting holes, and its connectors, levers and lights
where they stand, each in its own color.

Files:

- `electronics.fs`: the feature.
- `limelightElectronics.fs`, `revElectronics.fs`, `powerElectronics.fs`, `signalElectronics.fs`: a function for each
  device, building it from its dimensions with `elevatorBlocks/blockShapes.fs`.
- `electronicTables.ts`: the devices and their properties. It generates `electronicTables.gen.fs` and FRCDesign's
  manifest (`electronics.gen.json`).
- `vendor/`: the STEP files, drawings and data sheets the dimensions are from. Two of REV's STEP files are too big to
  keep: [REV-11-1850](https://www.revrobotics.com/content/cad/REV-11-1850.STEP) (70 MB) and
  [REV-11-1956](https://www.revrobotics.com/content/cad/REV-11-1956.STEP) (14 MB).

Unreleased. It's a part set (`[parts.electronics]`, see docs/featurescripts/parts.md), with no frontend document yet.

## Strings

Its labels and descriptions are in [electronics.strings.txt](electronics.strings.txt), which `fs gen` writes. It has no
messages of its own.

| Tab | Part's name | Vendor | Part number | Weight | From |
| --- | --- | --- | --- | --- | --- |
| SystemCore | SystemCore | AndyMark | am-6000 | 215 g | Limelight's STEP file |
| Power Distribution Hub | Power Distribution Hub (PDH) | REV | REV-11-1850 | 517 g | REV's STEP file |
| Robot Battery | Robot Battery | MK Battery | ES17-12 | 5.86 kg | MK's data sheet |
| 120A Main Breaker | 120A Main Breaker | AndyMark | am-0282a | 109 g | Bussmann's Series 185 sheet |
| Robot Radio | Robot Radio (VH-109) | WCP | WCP-1538 | 181 g | Vivid-Hosting's drawing |
| Robot Signal Light | Robot Signal Light (RSL) | AndyMark | am-3583 | 49 g | Werma's data sheet |
| SPARK MAX | SPARK MAX Brushless Motor Controller | REV | REV-11-2158 | 113 g | REV's STEP file |
| Mini Power Module | Mini Power Module (MPM) | REV | REV-11-1956 | 57 g, estimated | REV's STEP file |

Names are FRCDesignLib's, and a part's Description is its name, as FRCDesignLib's are. The mass is always an override: a simplified device's volume doesn't give its weight.

## How it works

A Part Studio's one input, the device, is fixed, so it has no configuration and FRCDesign lists each device by its own
name.

A device sits with its mounting face on the XY plane, centered on the origin and up along +Z, with a mate connector
there. The signal light's is its panel's top face, with its stem through the panel.

Each power terminal has a mate connector named for what goes there, such as `batteryPositive`, pointing the way its wire
leaves. The manifest names them, says what each device does in a robot, and gives the room its wires need to bend, for
FRCDesign's assembly checks.

1. The device's builder makes its pieces, one for each color, with `buildPiece` in millimeters.
2. The pieces are united into one part. Each runs into the next rather than only touching it, so the union leaves one
   solid. Two pieces' sides are never flush, as the union would merge them into one face of one color.

What repeats, as levers and fuse slots do, is one sketch and one extrude, to regenerate quickly.

## Issues found

- Not yet tried in Onshape: none of it has regenerated there.
- **The main breaker's mounting holes need measuring.** The sheet is for Series 185, whose housing the 285 shares, and
  gives only its studs' spacing, 1.05 by 2.23 in. The holes are scaled off its drawing. So is its trip button, whose top
  at 1.63 in is over the 1.5 in AndyMark gives.
- **The Mini Power Module's weight is estimated.** REV's page says 18 g, under half what its parts could weigh.
- The SystemCore's weight is from its alpha specification; its shape is the production one's. AndyMark sells it as
  am-6000_2GB and am-6000_4GB, alike but for their memory, so its part number is what they share.
- Housings' materials are assumed to be ABS, but for the battery's and the signal light's.
- The battery's terminals and the recesses they stand in are scaled off MK's drawing, which gives only its size.
- Only MK's battery is here. FRCDesignLib offers five others, which 14% of its inserts choose.
- The radio is the first VH-109. V2 (WCP-2212) has another housing, whose dimensions aren't published.
- **Terminals nobody has labeled:** which of the main breaker's studs is the battery's, the radio's polarity, and which of
  the SystemCore's connectors takes power. Their drawings don't say.
- The room wires need is assumed: 2 in. for the battery's 6 AWG, and 1.5 in. for the rest.
- Left out: breakers and fuses in their slots, the signal light's nut, wires past their first few millimeters, text,
  fillets, and the battery's vents. The SPARK MAX's data port is open, without its plug.
