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
- `vendor/`: the STEP exports they're measured from.

Unreleased. It's a part set (`[parts.swerve]`, see docs/featurescripts/parts.md) with no frontend document yet.

So far it holds a pilot of SDS's MK5i: its main plate as measured, a turret, its wheel as a cylinder, and its motors.
And REV's MAXSwerve, in all 48 of the configurations FRCDesign's studio offers: layout A or B, a NEO Vortex, Kraken X60,
NEO or Falcon 500 driving, a NEO 550 steering, the spiky, treaded or molded wheel, and the motor controller bracket or
not.

## Strings

| Feature | Name | Description |
| --- | --- | --- |
| `librarySwerveModule` | Swerve module | A swerve module from FRCDesign's library, in the corner of a frame at the origin. |

The description ends with the credit.

| Message | When | Highlights | Closest std error |
| --- | --- | --- | --- |
| Selected vendor does not make this model, change the model. (error) | The vendor makes no such model | Model | none |
| Selected model does not offer this option, change it. (error) | The model has no such layout, motor, wheel, lift kit, L plate, corner blocks, mount or motor controller bracket | That option | none |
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

A model places its vendor's parts, each with a rigid transform: rows of `[R | t]`, `t` in inches, from the part's frame
into the feature's. That frame has the frame's outer corner at the origin, the frame's top at z = 0 and the module in
+X +Y. A placement with `when` is built only with the options it names, as the motor part set's operations are. So a
layout, a lift kit or an L plate is a set of placements, not code. The frame's face and the floor are heights with
`when` too: the first that meets the options holds.

Where the vendor makes one model, the feature takes it, whatever Model holds: the configuration hides Model there, and
can only fix a hidden input to one value. It resolves each hidden option to the one the model offers (`resolveOption`),
then:

1. Builds each placement its options meet, places it, and unites it with all built before it.
2. Fails unless that makes one part.
3. Adds mate connectors: where the frame meets the module, at the frame's outer corner, pointing up, and on the floor
   under the steering axis, pointing down.

## Measuring

Nothing here reads a STEP file. A vendor's parts are measured once, while writing `parts/<vendor>.json`:

1. `npx tsx fs/src/cli/export-step.ts list <documentId> <versionId>` lists a version's Part Studios and Assemblies.
2. `npx tsx fs/src/cli/export-step.ts <documentId> <versionId> <elementId> vendor/<name>.step [configuration]` exports
   one. Both call Onshape: ask before running them.
3. `npx tsx fs/src/cli/measure-solids.ts vendor/<name>.step` lists its solids. Give it solid indices to measure
   them: each solid's axis, its exact section layers between its flat faces, and its envelope cylinder.

FRCDesignLib's SDS modules are each one united solid, so a plate is read from the layer at its heights.

### REV's MAXSwerve

Measured from FRCDesign's Swerve document's REV MAXSwerve (Full Detail) assembly (`698e922b5304f1d6a2b06339`, version
`e2be45d7a7b04de7af674d87`, element `4dcccc6d387b373282509c0c`), whose STEP export has each part as its own solid. Its
frame turns -90° about Z into the feature's. Its default configuration is layout A, a NEO Vortex, the spiky wheel and
the bracket.

- Its two L plates, its fork's two sides, the cover under the top plate, the bracket and its SPARK MAX are `layers`.
  Each solid's measured layers are folded into at most three, each run taking one of its sections: the one nearest the
  run's area, or for the fork's sides and the bracket the largest, so their pieces stay joined.
- Standoffs, gears, bearings and the steering gearbox are cylinders, with a bore where every layer has one round the
  axis.
- The wheel is a 3 in cylinder on the hub, as wide as each wheel's tread, read from the Swerve document's REV MAXSwerve
  (Simplified) Part Studio: the library has no MAXSwerve wheel. Its axle runs along the module's diagonal, as the
  assembly has it.
- The drive motor stands on the top plate over the steering axis, the NEO Vortex with its MAXSwerve shaft. The NEO 550
  stands on its gearbox. Both are the motor part set's, their bodies up.
- Layout B is layout A mirrored across the module's diagonal. A part that isn't symmetric across it has a mirrored copy,
  `<part>-b`, placed in B.

Screws, nuts and what's hidden inside the fork and wheel (bearings, the bevel gears, the drive shaft) are left out.

## Issues found

- None of it has run in Onshape.
- The MAXSwerve's bracket is about a quarter heavier than REV's: its folded layers keep its largest sections.
- Offline, OpenCascade sometimes crashes the process building a module (a segmentation fault or illegal instruction),
  and passes when run again. Node's `--liftoff-only` makes it far rarer: V8's optimized WebAssembly is what crashes.
