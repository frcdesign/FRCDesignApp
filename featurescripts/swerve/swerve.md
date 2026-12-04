# Swerve modules

## Summary

FRCDesign's library swerve modules, generated for FRCDesignApp: `librarySwerveModule`, each module one part, in one
Part Studio whose configuration sets every parameter. Files:

- `swerve.fs`: the feature.
- `swerveParts.fs`: the part builders.
- `swerveTables.ts`: the configuration and FRCDesign's manifest, `swerve.gen.json`.
- `lib/parts.ts`: the kinds of part.
- `models/<vendor>-<model>.json`: each model's options and placements.
- `parts/<vendor>.json`: each vendor's parts.

Unreleased. It's a part set (`[parts.swerve]`, see docs/featurescripts/parts.md) with no frontend document yet.

It holds SDS's MK5n, MK5i, MK4 and MK4i:

| Model | Options |
| --- | --- |
| MK5n | Layout A or B; drive motor Kraken X60, NEO Vortex, NEO or none; steering motor Kraken X44 or none; molded spike grip or billet with neoprene wheel; lift kit; L plate below the frame, below with lowering blocks, above or none; corner blocks below, above, both or none |
| MK5i | As the MK5n, with one layout, and a steering motor of Kraken X60, Kraken X44, NEO Vortex, NEO or none |
| MK4 | Drive and steering motors Kraken X60, NEO Vortex, NEO, Falcon 500 (V1/2), Falcon 500 (V3) or none; billet with nitrile or Colson wheel |
| MK4i | As the MK4, with an L plate below the frame, lowered, above or none, and corner blocks below the frame or none |

The MK4's Griplock wheel and the NEO V1.0 are left out. The Griplock's STEP didn't measure. The NEO V1.0 is the same
motor part set option as the NEO.

## Strings

| Feature | Name | Description |
| --- | --- | --- |
| `librarySwerveModule` | Swerve module | A swerve module from FRCDesign's library, in the corner of a frame at the origin. |

The description ends with the credit.

| Message | When | Highlights | Closest std error |
| --- | --- | --- | --- |
| Selected vendor does not make this model, change the model. (error) | The vendor makes no such model | Model | none |
| Selected model does not offer this option, change it. (error) | The model has no such layout, motor, wheel, lift kit, L plate, corner blocks or mount | That option | none |
| Module's parts don't make one part. (error) | A model's parts for these options don't all touch | none | none |

The configuration only offers what each model has, so the first two show only in the feature's own dialog.

| Part | Name |
| --- | --- |
| Module | The model's name, and its layout where it has more than one: `MK5n Swerve Module (A)` |

Its vendor is the module's vendor's full name. It has no material: its parts are of several.

## How it works

A module is built from parts, each a kind `lib/parts.ts` describes and `buildSwervePart` builds:

- `layers`: a plate or block, its exact section between each two heights.
- `cylinder`: a gear, pulley, bearing or standoff.
- `belt`: the band round two pulleys.
- `revolve`: a turned profile.
- `wheel`: one of the library's wheels (`buildWheel`).
- `motor`: the module's chosen drive or steering motor, from the motor part set (`buildMotor`).

Each part but a wheel or motor has its color, set on its faces so it survives the union.

Gears, pulleys and belts are simplified to cylinders and bands. Plates and blocks keep their outline, pockets and holes.

SDS's modules simplify more:

- Each plate, housing or block is one `layers` part of at most 3 layers. A housing taller than that is split at its
  flat faces into parts stacked on each other.
- The turret's fork is its sections across Z: its legs are each a `layers` part, its rounded edges stepped.
- Wheels are revolves of their measured profile, spokes filled. The wheel part set has none of SDS's wheels.
- Screw heads and the MK5's bevel pinion shaft are left out: they touch nothing else firmly enough to unite.
- The MK5 bearing's outer race is its own part, placed with and without the lift kit. The lift kit's turret has none.
- The MK4i's encoder bracket legs are 1 mm longer at each end, and its above-frame L plate's standoff reaches the
  bottom plate. Their exports leave out what joins them.

Offline, OpenCascade's union can lose bodies where faces coincide. The evaluator's union treats faces within 0.01 mm
as coincident, and the measured parts are nudged apart:

- Each cylinder is 0.02 mm thinner, and 0.5 mm longer at each end.
- A ring standing on a plate whose hole matches its bore has its bore filled.
- A boss whose outline runs within 0.1 mm of a plate's hole is 0.15 mm smaller.
- The MK4's motor plates start at its top plate's top, which they sink into.
- The MK5's lifted turret disc is 0.05 mm inside the MK5i housing's bore.
- A model lists its parts so each touches one before it, motors last: the feature unites them one at a time.

A model places its vendor's parts, each with a rigid transform: rows of `[R | t]`, `t` in inches, from the part's frame
into the feature's. That frame has the frame's outer corner at the origin, the frame's top at z = 0 and the module in
+X +Y. A placement with `when` is built only with the options it names, as the motor part set's operations are. So a
layout, a lift kit or an L plate is a set of placements, not code. The frame's face and the floor are heights with
`when` too: the first that meets the options holds.

The feature resolves each hidden option to the one the model offers (`resolveOption`), then:

1. Builds each placement its options meet, places it, and unites it with all built before it.
2. Fails unless that makes one part.
3. Adds mate connectors: where the frame meets the module, at the frame's outer corner, pointing up, and on the floor
   under the steering axis, pointing down.

## Measuring

Nothing here reads a STEP file. A vendor's parts are measured once, while writing `parts/<vendor>.json`:

1. `npx tsx fs/src/cli/export-step.ts list <documentId> <versionId>` lists a version's Part Studios and Assemblies.
2. `npx tsx fs/src/cli/export-step.ts <documentId> <versionId> <elementId> <name>.step [configuration]` exports
   one. Both call Onshape: ask before running them.
3. `npx tsx fs/src/cli/measure-solids.ts <name>.step` lists its solids. Give it solid indices to measure
   them: each solid's axis, its exact section layers between its flat faces, and its envelope cylinder.

The exports aren't kept: each model's `source` names the document and version they came from.

SDS's MK5 parts are FRCDesignLib's Part Studios, each one united solid, so a plate is read from the layer at its
heights. They're placed as FRCDesign's Swerve assembly places them, its 45 degree steering undone. The MK4 and MK4i are
that assembly's, exported with a solid per part, so each solid's flat runs are a `layers` part and its round faces
cylinders.

Built, each default has the measured module's box to within 5 mm. Its volume, without motors:

| Model | Measured (cm³) | Built (cm³) |
| --- | --- | --- |
VOLUMES

`fs/tests/featurescript/swerve-geometry.test.ts` checks these, and that a few variants make one part.

## Issues found

- None of it has run in Onshape.
- Offline, building a module can crash Node (a segmentation fault, an illegal instruction, or "Fatal error:
  unreachable code"), and passes when run again. Running Node with `--max-opt=1` makes it rarer.
