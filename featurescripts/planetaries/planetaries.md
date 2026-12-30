# Planetaries

## Summary

FRCDesign's library planetaries in full detail, generated for FRCDesignApp: `maxPlanetary`, REV's MAXPlanetary with its
standard input and output. Each is one part, each piece in its own color, with each cartridge's label printed on it as a decal.
It sits as its block planetary (`blockPlanetaries/`) does, with the same mate connectors, so one can stand in for the other.

| File | Holds |
| --- | --- |
| `planetaries.fs` | The feature: its dialog |
| `maxPlanetary.fs` | `buildMaxPlanetary`, which builds it from its dimensions |
| `planetaryTables.ts` | Its studio. It generates `planetaryTables.gen.fs`, the manifest `planetaries.gen.json` and the labels' PNGs |
| `lib/maxPlanetaryArt.ts` | The outlines the labels are drawn from |

The dimensions are read from REV's `MAXPlanetary-2-Stage.step`. The labels are drawn from REV's photographs.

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

## Assumed

- REV's photographs show one side's labels. They're put on both.
- REV publishes no model of the NEO Vortex's own input or the NEO 550's spacer, so both motors bolt to the standard input.
- Its weight isn't published, so it's its volume's in aluminum.
- Not tried in Onshape.
