# Planetaries

## Summary

FRCDesign's library planetaries in full detail, generated for FRCDesignApp: `maxPlanetary`, REV's MAXPlanetary with its
standard input and output. Each is one part, each piece in its own color, with each cartridge's label printed on it as a decal.
It also has `max90Gearbox`, REV's MAX 90 Degree Gearbox (REV-21-2120), which takes no inputs. A MAXPlanetary sits as its block planetary (`blockPlanetaries/`) does, with the same mate connectors, so one can stand in for the other.

| File | Holds |
| --- | --- |
| `planetaries.fs` | The features: their dialogs |
| `maxPlanetary.fs` | `buildMaxPlanetary`, which builds it from its dimensions |
| `max90Gearbox.fs` | `buildMax90Gearbox`, which builds REV's MAX 90 Degree Gearbox |
| `planetaryTables.ts` | Their studios. It generates `planetaryTables.gen.fs`, the manifest `planetaries.gen.json` and the labels' PNGs |
| `lib/maxPlanetaryArt.ts`, `lib/max90Art.ts` | The outlines the labels are drawn from |

The dimensions are read from REV's `MAXPlanetary-2-Stage.step` and REV-21-2120's. The labels are drawn from REV's photographs.

Unreleased. It's a part set (`[parts.planetaries]`, see docs/featurescripts/parts.md), for FRCDesignLib's Gearboxes.

## Strings

Its labels, descriptions and messages are in [planetaries.strings.txt](planetaries.strings.txt), which `fs gen` writes.

Each stage takes its own cartridge, from the motor to the output: 5:1, 4:1, 3:1 and 3:1 by default, as the least torque is
nearest the motor. The part's name has the ratio they make, as in MAXPlanetary (60:1).

## How it works

The motor is `motors/`' own, by its shared choice: any that bolts on a 2 in circle, a Kraken X44 on its own plate, or a NEO
550. Each is turned for its holes to meet the input's screws.

Every piece runs a little into the next, or stops a little short of flush with it: faces that only touch can't be united
offline, and flush ones would become one face in one color.

The MAX 90 Degree Gearbox's input runs up Z from its face at the origin, and its output along Y, 1.25 in up, with an
`outputMateConnector` at its face. Its weight is REV's. Its pieces are united one at a time, as brepkit can't unite them
all at once.

## Assumed

- REV's photographs show one side's labels. They're put on both.
- REV publishes no model of the NEO Vortex's own input or the NEO 550's spacer, so both motors bolt to the standard input.
- The MAXPlanetary's weight isn't published, so it's its volume's in aluminum.
- The MAX 90 Degree Gearbox's bevel teeth are straight-sided, and the small chamfers and rounds on its plates are left out.
  Its label leaves out the batch number.
- Not tried in Onshape.
