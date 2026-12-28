# Block electronics

## Summary

FRCDesign's block electronics, generated for FRCDesignApp: `blockElectronic`, each device as a few plain shapes with its
mounting holes, for block CAD. It's one Part Studio, Block Electrical Component, whose configuration sets the device.

| File | Holds |
| --- | --- |
| `blockElectronic.fs` | `buildBlockElectronic`, which builds a device at a coordinate system. It imports only std and the table, so other features can use it |
| `blockElectronics.fs` | The feature: its dialog, marked holes, mate connector and properties |
| `blockElectronicTables.ts` | Each device's size, shapes, holes and properties. It generates `blockElectronicTables.gen.fs` and the manifest `blockElectronics.gen.json` |

Every outside size and hole is measured from FRCDesignLib's block document
(https://cad.onshape.com/documents/5e3874e07384706ec3840340/v/02eddefbbbe47c0aa22dae87), tab Block Electrical Component.
The input and its options have the same names, and each part has the same origin and axes, so it can take that one's
place. Its parts are plain boxes, where these have each device's basic shape inside the same box. The `electronics` set has
some of these devices in more detail, with their connectors, but with its own origins.

It's a part set (`[parts.blockElectronics]`, see docs/featurescripts/parts.md). It has no frontend, so it can't be
released yet.

## Strings

Its labels and descriptions are in [blockElectronics.strings.txt](blockElectronics.strings.txt), which `fs gen` writes. It
has no messages.

| Device | Size (X, Y, Z), in | Holes | Vendor | Part number | Weight |
| --- | --- | --- | --- | --- | --- |
| Power Distribution Hub (PDH) | 8.875 × 4.375 × 1.5625 | 4, #10, 5 mm | REV Robotics | REV-11-1850 | 517 g, REV's page |
| Power Distribution Panel (PDP) 2.0 | 9.25 × 4.12 × 1.44 | 4, 0.196 in | West Coast Products | WCP-1690 | 1.2 lb without breakers, CTRE's page |
| AndyMark Power Distribution (AMPD) | 9.271 × 4.021 × 1.57 | 4, #10, 0.196 in | AndyMark | am-5754 | 1.25 lb, AndyMark's page |
| Mini Power Module (MPM) | 3.375 × 1.875 × 1.161 | 4, #10, 5 mm | REV Robotics | REV-11-1956 | 57 g, **estimated**, as in `electronics` |
| Main Breaker | 1.9 × 2.89 × 1.74 | 2, 0.26 in | AndyMark | am-0282a | 0.24 lb, AndyMark's page |
| RoboRio 1.0/2.0 | 5.637 × 5.754 × 1.3665 | 4, #4-40 tapped, 0.157 in deep | AndyMark | am-3000a (Discontinued) | 335 g, NI's roboRIO 2.0 specifications |
| SystemCore | 2.815 × 5.3347 × 1.1 | 4, 4.5 mm | AndyMark | am-6000 | 215 g, Limelight's alpha specification |
| Robot Radio (VH-109 V2) 2.0 | 2.126 × 1.181 × 4.525 | none | AndyMark | am-5583b | 194 g, **estimated**: AndyMark's shipping weight |
| Robot Radio (VH-109) 1.0 | 2.05 × 1.26 × 4.69 | none | West Coast Products | WCP-1538 | 0.4 lb, Vivid-Hosting's drawing |
| Pigeon 2.0 | 1.77 × 1.77 × 0.5 | 2, #4, 0.1285 in | West Coast Products | WCP-1521 | 30.4 g with its wires, CTRE's guide |
| CANandGyro | 1.4567 × 1.3937 × 0.7047 | 2, 0.1695 in | Redux Robotics | boron-canandgyro | 17 g, [Redux's documentation](https://docs.reduxrobotics.com/canandgyro/electrical-specs) |
| CANivore | 2.2548 × 1.55 × 0.75 | 4, 0.1285 in | West Coast Products | WCP-1522 | 32.9 g without cables, [CTRE's guide](https://ctre.download/files/user-manual/CANivore%20User's%20Guide.pdf) |
| SparkMax | 2.7264 × 1.3583 × 0.9823 | none | REV Robotics | REV-11-2158 | 113 g, REV's page |
| Talon FXS | 4.5 × 1.43 × 1.025 | 2, #10, 0.21 in | West Coast Products | WCP-1692 | 0.3 lb with its mounting plate, [CTRE's guide](https://ctre.download/files/user-manual/Talon%20FXS%20User's%20Guide.pdf) |
| Nova | 2.1792 × 2.147 × 0.7607 | 2, 0.1065 in | The Thrifty Bot | TTB-0100 | 0.21 lb, The Thrifty Bot's page |

A screw is named only where the device's maker names it. The mass is always an override, as a solid block's volume doesn't
give its weight. Each is black, but for the white SPARK MAX, as in `electronics`. The materials are ABS, assumed, but for
the Pigeon's polycarbonate and the Talon FXS's aluminum, which CTRE gives.

## Shapes

Each is a few extrudes, with no small fillets, text, pins or wires. Where its real size isn't the box's, its shape is fitted
to the box.

| Device | Shows | From |
| --- | --- | --- |
| Power Distribution Hub (PDH) | Base, notched body, four rows of outputs, breakers' slots, CAN terminals, battery terminals and levers | `electronics` |
| Power Distribution Panel (PDP) 2.0 | Base, notched body, two rows of outputs, breakers' slots, battery studs | CTRE's pictures; positions and heights are **estimated** |
| AndyMark Power Distribution (AMPD) | Base, notched body, two rows of outputs, breakers' slots, battery terminals and levers | AndyMark's pictures; positions and heights are **estimated** |
| Mini Power Module (MPM) | Base, body, outputs, fuses' slots, battery terminals and levers | `electronics` |
| Main Breaker | Base, body, studs and what's between them, reset lever, trip button | `electronics`, taller to fit the box |
| RoboRio 1.0/2.0 | Body, USB and Ethernet housing, power connector, buttons, DIO, PWM, MXP, relay, analog and SPI headers | NI's roboRIO 2.0 user manual; the headers' sizes are **estimated** |
| SystemCore | Body, USB, Ethernet, CAN, Smart I/O, I2C and power ports, display | `electronics` |
| Robot Radio (VH-109 V2) 2.0 | Rounded body, Ethernet and power ports, mounting notches | `electronics`' 1.0, which AndyMark's pictures show the same shape as |
| Robot Radio (VH-109) 1.0 | The same | `electronics`, which is from Vivid-Hosting's drawing |
| Pigeon 2.0 | Rounded body, its label sunk 1/16 in to show | `electronics` |
| CANandGyro | Body, cut down round its mounting holes, and its connector's opening | Redux's pictures; depths are **estimated** |
| CANivore | Rounded body, CAN connector, its label sunk 1/16 in to show | CTRE's guide |
| SparkMax | Body with its waisted ends, zip ties' notches, data, USB and encoder ports | `electronics` |
| Talon FXS | Mounting plate, body, raised cover, motor and power terminals | CTRE's guide |
| Nova | Round body, both connectors in their pockets, data port | The Thrifty Bot's pictures; positions and depths are **estimated** |

## How it works

Every device's top is centered on the origin, with its body below, along -Z. `mateConnector` is there, pointing up, out
of the part. The radios stand on end.

1. A device's `steps` are shapes extruded between two heights above its bottom. Those that add are joined, then those that
   cut are cut out. The radios' are drawn lying down, then stood on end.
2. The mounting holes are cut with them: up into the roboRIO's bottom, and through the rest.
3. The holes are marked with their size, as the Hole feature marks them, and the roboRIO's with threads (`markHolesAt`).

## Issues found

- Built offline, each device is one solid within 0.001 in of the block document's bounds, with its holes open
  (`fs/tests/featurescript/block-electronics-geometry.test.ts`).
- The block document's own part names and colors weren't in what was measured, so the names are its options' and the
  colors are `electronics`'.
- The block document's CANivore has four holes, where CTRE's drawing has two, at opposite corners. All four are kept, so two are in its label.
- The counterbores of the Pigeon's and CANivore's holes are left out.
- None has run in Onshape.
