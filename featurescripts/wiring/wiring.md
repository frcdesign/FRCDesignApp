# Wiring

Four features that place electronics, mark where wires are tied down, route wires between devices, and cut the zip tie
holes, so that the belly pan's holes come from its wiring. Use them in this order, in the pan's Part Studio:

1. **Robot electronics**, once per device: cuts its mounting holes and marks its ports.
2. **Robot wire mount**: marks sketch points as zip tie mounts.
3. **Robot wire**, once per cable: routes from a device to another through mounts, and builds the cable as one part.
   Pick a device and it takes the closest free port of the wire's type, or pick a port's point to choose it. An end on
   anything else, such as a motor, is a mate connector where its wire leaves.
4. **Robot wire mount holes**, once, after the last wire: cuts each mount's holes, spaced for the wires through it.

The **Robot wires** table lists every wire with its gauge, ends, length, cut length and mass: the cut list.

| File | What it is |
| --- | --- |
| `wiring.fs` | Wire types and their sizes, shared with the assembly files |
| `wireRoute.fs` | The router, shared with the assembly files |
| `wireParts.fs` | The attributes linking the features, zip ties, and the conductors' paths |
| `devices.fs`, `electronicsDevices.fs` | What a device is, and the library's as devices |
| `robotElectronics.fs`, `robotWireMount.fs`, `robotWire.fs`, `robotWireMountHoles.fs` | The features |
| `robotWireTable.fs` | The Robot wires table |

## How the features find each other

Through attributes, which later features read:

| Attribute | On | Set by |
| --- | --- | --- |
| `wiringDevice` | a device's mate connector, and its model | Robot electronics |
| `wiringPort` | a port's point | Robot electronics |
| `wiringMount` | a mount's mate connector | Robot wire mount |
| `wiringZipTie` | a mount's zip tie | Robot wire mount, Robot wire mount holes |
| `wiringMountPart` | the part mounts are on | Robot wire mount |
| `wiringMountedWires` | a mount's mate connector | Robot wire, added to by each |
| `wiringWire` | a wire's part | Robot wire |

A zip tie's width depends on how many wires go through it, which isn't known until the wires after the mount exist. So
mounts cut nothing. Each wire records itself on its mounts, and Robot wire mount holes, last, reads them all.

Robot wire doesn't import the library's electronics, whose pictures would load with every wire: it reads what it needs
from the attributes.

## Bulkheads between documents

A wire that leaves one mechanism's document for another's ends at a bulkhead. In each document, place one with the same
label and connectors where it sits in the robot, and route each document's wires to its side.

## Lengths and mass

- **Length**: along the path, plus both ports' extra lengths.
- **Cut length** (`cutLength`): the length less both devices' own leads.
- **Mass**: the length times the cable's mass per length (`conductorLinearDensity`): its copper and insulation.

## Trying it in Onshape

`npm run fs -- push robotElectronics robotWireMount robotWire robotWireMountHoles robotWireTable` pushes them, with what
they import, to your own document. It calls Onshape, so ask first. Then, in a Part Studio there:

1. **Pan.** Sketch a 20 in. square on Top and extrude it 1/8 in. On its top face, sketch 4 points for devices and 6 for
   ties: a row of 3 beside the PDH, then 3 on the way to the other devices.
2. **Devices.** Add Robot electronics on 4 points: Power Distribution Hub, SystemCore, Pigeon and CANcoder. Each cuts
   its holes, and its model sits on them, its connectors up.
3. **Ties.** Add Robot wire mount on all 6 points, turned so the wires run along the row.
4. **Wires.** Add 10, each through 2 to 4 ties, several sharing them: power from the PDH to each other device, CAN from
   the SystemCore to each, power to 3 mate connectors standing in for motors, and Ethernet from the SystemCore to one.
5. **Holes.** Add Robot wire mount holes last. Each tie gets two holes, either side of its wires.
6. **Table.** Open Robot wires: 10 rows, with lengths.
7. **Move a tie** and see how long it takes to rebuild. Move one too close to the next: the wire is still built, with a
   warning naming the stretch.

Write down how long steps 2 to 5 took a person, the rebuild time (Onshape's Part Studio regeneration times), and any
FeatureScript notice in full: Onshape's API doesn't report them.

## Issues found

- The features run offline but for a wire's sweep (`opFitSpline`, `opSweep`), which only Onshape can try. One Robot wire
  has been built there, by an earlier version.
- Insulated diameters, insulation density, bend ratios, and Ethernet's size and mass are typical values, not from a
  datasheet.
- Connectors add no mass.
- At a To end with terminals, the pair may arrive crossed: only the From end sets which side each conductor is on.
- A zip tie overlaps its wires until Robot wire mount holes draws it again.
