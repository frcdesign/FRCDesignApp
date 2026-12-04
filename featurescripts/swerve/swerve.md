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

It also holds WCP's X2 family: the X2 (Center, Left, Right), the X2i and the X2t (Left, Right). Each offers its
corner mount, with either support plate, and its tube mount, and its Molded, Treaded and Colson wheels. The X2c isn't
offered: Onshape fails to export it. Nor are its gear ratios, gear material or encoder, which change no outside
geometry.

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
2. `npx tsx fs/src/cli/export-step.ts <documentId> <versionId> <elementId> vendor/<name>.step [configuration]` exports
   one. Both call Onshape: ask before running them.
3. `npx tsx fs/src/cli/measure-solids.ts vendor/<name>.step` lists its solids. Give it solid indices to measure
   them: each solid's axis, its exact section layers between its flat faces, and its envelope cylinder.

FRCDesignLib's SDS modules are each one united solid, so a plate is read from the layer at its heights.

### WCP

FRCDesign's WCP Swerve X2 assembly, not simplified, is exported in five configurations that between them hold every
style group, mount and wheel: X2 Center, X2 Left with the top support plate and treaded wheel, X2 Right with the tube
mount, X2i with the bottom support plate and Colson wheel, and X2t Left with the tube mount. Its parts are separate
solids, so each plate is measured on its own. A part in every export is in every model; the rest are placed by the
option that brings them.

- Plates and blocks are `layers`. Where one measures more than 3 layers (chamfers and countersinks), the neighbors
  whose merging changes its volume least merge until 3 are left, covering its full height. Each merge keeps the
  section of the thicker. The tube mount's main plate is one layer.
- The fork arm with the axle bosses is two parts: the bosses, and the arm above them, since its layers don't overlap.
- The turret hub, rotation gear, shafts, idlers, motor rings and standoffs are cylinders, from their bounds.
  Standoffs are 0.05 mm thinner and their ends sink 0.25 mm into the plates, motors sink 0.25 mm into their plates, and
  the rotation gear sits 0.25 mm higher: OpenCascade drops bodies that only touch.
- The bearing plate is left out: its bore is the main plate's.
- The wheel is a cylinder on the axle, with a hidden axle through the fork arms that joins it to the module. WCP's 4 in
  swerve wheels aren't in the wheel part set.
- Screws, nuts, bearings inside the wheel and the CANcoder are left out.
- Right hand parts are the Left's mirrored across the module's diagonal, as the X2's Right is its Left's. The X2t's
  Right is built so: it wasn't exported.

## Issues found

- None of it has run in Onshape.
- Offline, OpenCascade sometimes crashes the process building a module (a segmentation fault or illegal instruction),
  and passes when run again.
- Which of the X2i's and X2t's hanging motors steers is a guess: the one beside the steering idler.
- WCP's X2c, X2S, X, X Flipped and XS aren't built. Onshape fails to export the X2c. The X2S export holds two drive
  motors in one place, so its options need more exports to read.
- WCP's bounds are within 0.2 in of the exports: the hanging motors' shaft collars and the CANcoder are left out.
