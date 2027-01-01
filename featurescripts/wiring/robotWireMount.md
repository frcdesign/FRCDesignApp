# Robot wire mount

## Summary

Marks sketch points on a part as zip tie mounts: a mate connector at each, owned by the part, and a zip tie to pick
it by, which Robot wire routes through and Robot wire mount holes cuts holes for and draws again around the wires
(see `wiring.md`).

## Changelog

Unreleased.

## Strings

Its labels and descriptions are in [robotWireMount.strings.txt](robotWireMount.strings.txt), which `fs gen` writes.

### Errors, warnings, and info

| Message | Kind | When | Highlights | Closest std error |
| --- | --- | --- | --- | --- |
| Select sketch points to place mounts. | error | no points | `locations` | `HOLE_NO_POINTS` |
| Select a part to mount wires on. | error | no part | `part` | none |
| `core/mounting.fs`'s angle reference errors | error | a bad angle reference | `locations`, `angleReference` | none |

## How it works

1. **Body**: for each point, its plane (`selectionPlane`), turned by Angle reference, Flip primary axis, Reorient
   secondary axis and Angle (the manipulator is on the first point). A mate connector there, owned by the part: z out
   of the part, x along the wire. It carries a `WiringMount` attribute with its key. A zip tie there
   (`buildZipTie`, `zipTieLoop` with no wires, under the wall found by `wallDepth`): a black band 2.5 mm wide and
   1 mm thick, named "Zip tie", carrying a `ZipTie` attribute with the mount's key. The part is tagged
   `wiringMountPart`.
2. **Manipulator change function**: `robotWireMountManipulatorChange`.

No `try`s.

## Issues found

- Type has one option, Zip tie, as asked; another kind of mount would add its own holes to Robot wire mount holes.
