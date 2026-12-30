# Block planetaries

## Summary

FRCDesign's simplified planetaries, generated for FRCDesignApp. Each is one Part Studio, whose configuration sets every
parameter:

- `blockMaxPlanetary`: REV's MAXPlanetary.
- `blockPlanetaryX`: WCP's PlanetaryX.

Files: `blockPlanetaries.fs` (the features) and `blockPlanetaryTables.ts` (the options and the input kits' sizes, which
generate `blockPlanetaryTables.gen.fs` and the manifest `blockPlanetaries.gen.json`).

Every size is measured from FRCDesignLib's block document
(https://cad.onshape.com/documents/5e3874e07384706ec3840340/v/02eddefbbbe47c0aa22dae87), tabs Block MAXPlanetary and
Block PlanetaryX. The inputs and options have the same names, without its `Differentiation_Variable`, but
for Motor and Wiring, which are the library's shared choice (`motors/lib/motorInputs.ts`).

Unreleased. It's a part set (`[parts.blockPlanetaries]`, see docs/featurescripts/parts.md), for FRCDesignLib's Block
Models.

## Strings

Its labels, descriptions and messages are in [blockPlanetaries.strings.txt](blockPlanetaries.strings.txt), which `fs gen` writes. Neither feature reports a message.

| Part Studio | Input | Options (the default in bold) |
| --- | --- | --- |
| Block MAXPlanetary | Input Kit | **Standard**, Vortex, X44 & Minion, 775 & 550 |
| | Stages | 1, 2, **3**, 4 |
| | Output | **1/2" Hex Bore**, MAX 90 Degree Gearbox |
| | Motor | **None**, and those its input kit takes |
| | Wiring | **Powerpole board**, Ring terminals: with a Kraken |
| Block PlanetaryX | Input | **Motor**, 1/2" Hex Male, 1/2" Hex Female, 180 Degree Gearbox |
| | Stages | **1**, 2, 3 |
| | Motor | **None**, and any on a 2 in circle: with the Motor and 180 Degree Gearbox inputs |
| | Wiring | **Powerpole board**, Ring terminals: with a Kraken |

The parts are MAXPlanetary (Block), by REV Robotics, and PlanetaryX (Block), by West Coast Products. Each is one black
aluminum solid. Aluminum is the solid block's weight, not the gearbox's.

## How it works

Each planetary's axis is Z, with its output facing down:

1. Its housing is one outline, extruded to the height its stages add up to.
2. Its input's plate, boss or hex, and its output's ears or gearbox, are extruded and joined to it.
3. A seam 0.01 in deep is cut round the housing between its input, stages and output.
4. Its mounting holes are cut, 0.159 in, and marked as #10-32 tapped, with threads (`tapHoles`): those in its sides, its
   output's face, and PlanetaryX's input face. The holes in PlanetaryX's output carrier are its own, so aren't marked.
5. The motor's block motor (`blockMotors/`) is joined to its input, sunk 0.1 mm into it so that they don't only touch.
   PlanetaryX's input face then has no holes, since the motor covers them.

The holes' places and depths are the block document's. REV's drawing of the MAXPlanetary (REV-21-2100-DR) and WCP's page
for the PlanetaryX say they're #10-32. The four in PlanetaryX's input face are assumed to be, from their size.

| Planetary | Its XY plane | Input | Each stage | Output |
| --- | --- | --- | --- | --- |
| MAXPlanetary | Where its input kit meets its stages | 0.75 in; Vortex 0.2756 in | 0.5 in | 0.75 in; gearbox 2.5 in |
| PlanetaryX | Its input face | 0.75 in | 0.75 in | 0.75 in |

MAXPlanetary's bores are circles marked 0.01 in deep, its 1/2" hex included, as the block document draws them.
PlanetaryX's hexes are modeled.

| Mate connector | Where | Z |
| --- | --- | --- |
| `mateConnector` | The output's center, on its mounting face; the 90 degree gearbox's front output | Into the part |
| `inputMateConnector` | The motor's center, on its mounting face | Out of the part |

The 180 degree gearbox's motor mounts under its plate, beside the stages, so its `inputMateConnector` points down.

## Issues found

- Offline, nine configurations covering every input and output match the block document's volumes within 0.3% and its
  bounds within 0.001 in (`fs/tests/featurescript/block-planetaries-geometry.test.ts`).
- The seams and bores are cut 0.01 in deep. The block document splits most of those faces instead, which the offline
  evaluator can't build.
- The holes in PlanetaryX's ends have flat bottoms; the block document's meet rounded ones.
- The holes that the 180 degree gearbox's plate covers are left out.
- The X44 & Minion kit's 0.75 in circle is inferred from the block document's features, not measured.
- None has run in Onshape.
