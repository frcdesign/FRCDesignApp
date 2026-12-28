# Block electronics

## Summary

FRCDesign's block electronics, generated for FRCDesignApp: `blockElectronic`, each device as a few plain shapes with its
mounting holes, for block CAD, the size and color of its full-detail part. It's one Part Studio, Block Electrical
Component, whose configuration sets the device.

| File | Holds |
| --- | --- |
| `blockElectronic.fs` | `buildBlockElectronic`, which builds a device at a coordinate system, and `colorBlockElectronic`, which colors it. It imports only std and the table, so other features can use it |
| `blockElectronics.fs` | The feature: its dialog, marked holes, mate connector and properties |
| `blockElectronicTables.ts` | Each device's shapes, colors, holes and properties. It generates `blockElectronicTables.gen.fs` and the manifest `blockElectronics.gen.json` |

The input and its options have the same names as in FRCDesignLib's block document
(https://cad.onshape.com/documents/5e3874e07384706ec3840340/v/02eddefbbbe47c0aa22dae87), tab Block Electrical Component,
and each part has the same origin and axes, so it can take that one's place. Its sizes don't come from there: that
document's boxes are up to 0.2 in off the devices.

Unreleased. It's a part set (`[parts.blockElectronics]`, see docs/featurescripts/parts.md), for FRCDesignLib's Block
Models.

## Strings

Its labels and descriptions are in [blockElectronics.strings.txt](blockElectronics.strings.txt), which `fs gen` writes. It
has no messages.

## Sizes

X and Y are from the origin, the middle of the device's top. The bounds aren't always centered, as levers and connectors
stick out.

| Device | X, in | Y, in | Height, in | Mounting holes | From |
| --- | --- | --- | --- | --- | --- |
| Power Distribution Hub (PDH) | -4.504 to 4.437 | ±2.203 | 1.564 | 4, #10, 5 mm | `electronics` |
| Power Distribution Panel (PDP) 2.0 | -4.646 to 4.625 | ±2.101 | 1.44 | 4, 0.196 in | FRCDesignLib, with its breakers |
| AndyMark Power Distribution (AMPD) | -4.790 to 4.636 | ±2.011 | 1.571 | 4, #10, 0.201 in | FRCDesignLib, with its breakers |
| Mini Power Module (MPM) | -1.703 to 1.687 | ±0.937 | 1.161 | 4, #10, 5 mm | `electronics` |
| Main Breaker | ±0.95 | ±1.445 | 1.74 | 2, 0.26 in | FRCDesignLib and Bussmann's sheet |
| RoboRio 1.0/2.0 | ±2.819 | ±2.880 | 1.367 | 4, #4-40 tapped, 0.157 in deep | FRCDesignLib; the holes' depth is from NI's user manual |
| SystemCore | ±1.408 | ±2.667 | 1.127 | 4, 4.5 mm | `electronics` |
| Robot Radio (VH-109 V2) 2.0 | ±1.063 | -0.591 to 0.593 | 4.612 | none | `electronics`' 1.0: FRCDesignLib has one model for both |
| Robot Radio (VH-109) 1.0 | ±1.063 | -0.591 to 0.593 | 4.612 | none | `electronics` |
| Pigeon 2.0 | -0.969 to 0.885 | ±0.885 | 0.51 | 2, #4, 0.1285 in | `sensors` |
| CANandGyro | -0.750 to 0.697 | ±0.728 | 0.705 | 2, 0.1695 in | FRCDesignLib |
| CANivore | -1.085 to 1.170 | ±0.775 | 0.760 | 2, 0.1285 in | FRCDesignLib |
| SparkMax | ±1.363 | ±0.679 | 0.984 | none | `electronics`, without its wires |
| Talon FXS | ±2.25 | ±0.715 | 1.069 | 2, #10, 0.21 in | FRCDesignLib, without its optional top cover |
| Nova | -1.124 to 1.057 | ±1.074 | 0.858 | 2, 0.1065 in | FRCDesignLib, without its wires |

FRCDesignLib's are its full-detail parts, measured in Onshape in its documents Control System, AMPD's and PDP 2.0's own, and
Sensors & Cameras. `electronics` has the main breaker too, but with heights scaled off a drawing, so it isn't used.

Wires, small ports, text, threads and the rounding of edges are left out. A step is drawn only where the full-detail part
has one. A label or terminal that's level with what's round it stands 0.001 in above it, so its face stays its own when
they're joined.

A screw is named only where the device's maker names it.

## Colors

The device is colored as a whole, then the faces of its terminals, levers, labels, buttons and connectors. All are
FRCDesignLib's color standards, from `color/colorTables.ts`.

| Color | On |
| --- | --- |
| Lighter Black | Housings, but for those below |
| General White | The SPARK MAX's top and the CANandGyro; the CANivore's connector; buttons and lights |
| Dark Grey | The roboRIO |
| Medium Grey | The CANivore, metal terminals, studs and the SystemCore's Ethernet port |
| Light Grey | The Talon FXS's cover, and the CANandGyro's connector |
| Red, Dark Black | Positive and negative terminals; Dark Black is also labels, displays and headers |
| General Black | Breakers, and the PDP's battery terminals' covers |
| REV Orange | Levers |
| Dark Red, Dark Yellow | The main breaker's trip button and its reset lever |
| CAN High, CAN Low | CAN terminals and labels; CAN Low is also the radio's lights |
| Slightly Yellowed Plastic | The Nova's connectors and button |

Three have no good match there. The roboRIO's buttons are blue, and are General White, as the standards have buttons. The
radios' lights are a brighter green than CAN Low. The CANivore's housing is a light gray plastic, and the standards have
only metals in gray. `electronics` has housings in General Black, where the standards have Lighter Black.

## Properties

| Device | Vendor and product page | Weight |
| --- | --- | --- |
| Power Distribution Hub (PDH) | [REV Robotics](https://www.revrobotics.com/rev-11-1850/) | 517 g, REV's page |
| Power Distribution Panel (PDP) 2.0 | [West Coast Products](https://wcproducts.com/products/wcp-1690) | 1.2 lb without breakers, CTRE's page |
| AndyMark Power Distribution (AMPD) | [AndyMark](https://andymark.com/products/ampd-andymark-power-distribution) | 1.25 lb, AndyMark's page |
| Mini Power Module (MPM) | [REV Robotics](https://www.revrobotics.com/rev-11-1956/) | 57 g, **estimated**, as in `electronics` |
| Main Breaker | [AndyMark](https://andymark.com/products/surface-mount-120-amp-breaker-by-eaton-bussmann) | 0.24 lb, AndyMark's page |
| RoboRio 1.0/2.0 | [AndyMark](https://andymark.com/products/ni-roborio-2-0) | 335 g, NI's roboRIO 2.0 specifications |
| SystemCore | [AndyMark](https://andymark.com/products/limelight-systemcore) | 215 g, Limelight's alpha specification |
| Robot Radio (VH-109 V2) 2.0 | [AndyMark](https://andymark.com/products/vivid-hosting-vh-109-frc-radio-v2) | 194 g, **estimated**: AndyMark's shipping weight |
| Robot Radio (VH-109) 1.0 | [West Coast Products](https://wcproducts.com/products/frc-radio) | 0.4 lb, Vivid-Hosting's drawing |
| Pigeon 2.0 | [West Coast Products](https://wcproducts.com/products/wcp-1521) | 30.4 g with its wires, CTRE's guide |
| CANandGyro | [Redux Robotics](https://shop.reduxrobotics.com/products/boron-canandgyro) | 17 g, [Redux's documentation](https://docs.reduxrobotics.com/canandgyro/electrical-specs) |
| CANivore | [West Coast Products](https://wcproducts.com/products/wcp-1522) | 32.9 g without cables, [CTRE's guide](https://ctre.download/files/user-manual/CANivore%20User's%20Guide.pdf) |
| SparkMax | [REV Robotics](https://www.revrobotics.com/rev-11-2158/) | 113 g, REV's page |
| Talon FXS | [West Coast Products](https://wcproducts.com/products/wcp-1692) | 0.3 lb with its mounting plate, [CTRE's guide](https://ctre.download/files/user-manual/Talon%20FXS%20User's%20Guide.pdf) |
| Nova | [The Thrifty Bot](https://www.thethriftybot.com/products/thrifty-nova) | 0.21 lb, The Thrifty Bot's page |

Each part's name is its device's and "(Block)". It has no part number: the full-detail part has that, and looking a number
up has to find one part.

The mass is always an override, as a solid block's volume doesn't give its weight. The materials are ABS, assumed, but for
the Pigeon's polycarbonate and the Talon FXS's aluminum, which CTRE gives.

## How it works

Every device's top is centered on the origin, with its body below, along -Z. `mateConnector` is there, pointing up, out
of the part. The radios stand on end.

1. A device's `steps` are shapes extruded along one axis, in order. Those in a row that add are joined at once, and those
   that cut are cut out at once. The radios' are drawn lying down, then stood on end.
2. The mounting holes are cut last: up into the roboRIO's bottom, and through the rest.
3. `colorBlockElectronic` colors the body, then the faces each colored step made. It takes the `id` the device was just
   built at.
4. The holes are marked with their size, as the Hole feature marks them, and the roboRIO's with threads (`markHolesAt`).

## Issues found

- Built offline, each device is one solid within 0.01 in of its full-detail part's bounds, with its holes in the same
  places and every color on a face (`fs/tests/featurescript/block-electronics-geometry.test.ts`, which builds the
  `electronics` and `sensors` parts to compare).
- The block document's CANivore has four holes, where the device has two, at opposite corners. Its CANandGyro has X and Y
  swapped.
- Some steps' order and overlaps in the PDP 2.0 are there because brepkit can't join faces that only just touch.
- The PDH, AMPD and SystemCore take 0.5 to 1 s to build offline, for their many slots and terminals.
