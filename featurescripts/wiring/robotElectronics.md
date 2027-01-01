# Robot electronics

## Summary

Places an electronics device at a sketch point: cuts its mounting holes into the part, and adds a mate connector for
the device and a point at each of its ports, which Robot wire routes between. A bulkhead's connectors are listed in the
dialog instead: each gets a hole through the part and a port on each side, so wires in two documents can meet at it.

| File | What it is |
| --- | --- |
| `robotElectronics.fs` | The feature |
| `electronicsDevices.fs` | The library's devices as wiring devices |
| `devices.fs` | What a device, its ports and a placed device are |
| `../electronics/electronicTables.ts` | The library's devices: their holes and terminals |

## Changelog

Unreleased.

## Strings

Its labels and descriptions are in [robotElectronics.strings.txt](robotElectronics.strings.txt), which `fs gen` writes.

| Part or point | Name |
| --- | --- |
| The device's mate connector | `<device>` or `<device> (<label>)` |
| Each port's point | `<device name> <port>`; a bulkhead's are `<connector> front` and `<connector> back` |

### Errors, warnings, and info

| Message | Kind | When | Highlights | Closest std error |
| --- | --- | --- | --- | --- |
| Add connectors to the bulkhead. | error | a bulkhead with no connectors | `connectors` | none |
| Select a sketch point, circle, or mate connector to use. | error | no location | `location` | none |
| No mounting holes are listed for the `<device>`, so none were cut. | info | a device whose holes aren't in the library's tables, with a part to cut | | none |
| The parts to cut aren't behind the sketch point. Flip the primary axis. | error | no part of the merge scope behind the point | `oppositeDirection`, `scope` | none |
| Failed to cut the mounting holes. | error | the boolean fails | `scope`, the holes | `HOLE_CUT_FAIL` |

## How it works

1. **Editing logic** (`robotElectronicsEditLogic`): `mountingEditLogic`, as Robot motor's.
2. **Body**:
   1. The plane: the sketch point's, turned by the orientation options. Its normal points out of the part into the device.
   2. How deep the merge scope goes behind the plane (`scopeDepth`), then the device: `deviceSpec`, or `bulkheadSpec`
      from the dialog's connectors, with its back ports that deep.
   3. With a merge scope, the holes (`cutDeviceHoles`), at Fit for the device's screw, or the device's own hole size
      where its table names no screw. The part nearest the plane (`nearestPartBehind`) owns the mate connector.
   4. The device's mate connector, carrying a `WiringDevice` attribute, and a point per port, carrying its `PortEnd`.
   5. With Include device model, the library's model (`libraryElectronicDevice`), moved into place (`placeDeviceModel`).
3. **Manipulator change function**: `robotElectronicsManipulatorChange`.

`deviceSpec` makes the ports from the table's terminals, by their ids (`terminalPorts`): two named for one connector's
conductors (`channel0Positive`, `channel0Negative`) are one port, and a sensor's `wires` is a power port and a CAN port
in the same place. A terminal whose id says nothing of what plugs in, such as a USB port, makes none.

Any other failure is "Failed `<step>`: `<error>`", naming the step it was on.

## Issues found

- The battery, main breaker and lugs have no ports: each of their terminals takes one conductor, and Robot wire only
  makes pairs.
- The CANs and power of the CANnect and terminal block, and motor phases, have no ports.
