# Part sets

A part set is a family of FeatureScript-backed parts, like FRCDesign's fasteners: Part Studios whose only feature is
one of the set's, each configured by a definition so that every configuration is one part. Each is released, with
`fs release SET`, into a frontend document of its own (FRCDesignLib's fasteners and bearings documents, ConfigLib's
for FTC's), where people insert them from FRCDesign, so they're kept apart from the user-facing FeatureScripts in the
frontend document, with their own versions.

Their FeatureScript lives in the backend document like any other, so `fs push`, `fs check`, the language server, the
evaluator, and imports of `core/` all work as usual.

## Declaring one

```toml
[documents.frcdesignlib-fasteners]   # the frontend document it's released into (see docs/featurescripts/fs-cli.md#documents)
role = "frontend"
url = "https://cad.onshape.com/documents/77461d97ef7c9d816f0c7351"

[parts.fasteners]
title = "Fasteners"        # its versions' names: "Fasteners - v1.2.0"
folder = "fasteners"       # in featurescripts/: its FeatureScript and definition
frontend = "frcdesignlib-fasteners"
```

Each set names its own frontend document, as each of FRCDesignLib's and ConfigLib's part families is a document of its
own; a set without one yet (bearings, so far) can be built and released to a library, but not released. Two sets can
share a folder, its Feature Studio and its tables, each configuring its own Part Studios for its own frontend: FRC's
fasteners and FTC's (`ftcFasteners`, released into ConfigLib's fasteners document) build the same features, each
offering its own sizes. A set can also take some of a folder's studios: the retainers (`retainers` and
`ftcRetainers`) are the fasteners' Retention ring studio alone, released into the shafts documents. Each then names its
definition, since a set otherwise takes every definition in its folder:

```toml
[parts.ftcFasteners]
title = "FTC Fasteners"
folder = "fasteners"
definition = "ftcFastenerTables.ts"   # the file in the folder configuring its Part Studios
frontend = "configlib-fasteners"
```

```
npm run fs -- build fasteners                         # build its Part Studios in the backend workspace
npm run fs -- build fasteners --to enterprise         # ...or in another backend, pushing its FeatureScript there first
npm run fs -- build fasteners --diagnose              # find what Onshape refuses in a configuration
npm run fs -- release fasteners --minor               # a soft release to its frontend document (on staging)
npm run fs -- publish fasteners                       # on main: version the frontend for its soft release
npm run fs -- release fasteners --to library          # a test release, to a library (any branch)
npm run fs -- configuration <url>                     # print a Part Studio's configuration as Onshape stores it
npm run fs -- features <url>                          # print its features as Onshape stores them, namespaces and all
```

The folder holds:

- One Feature Studio defining every feature the set's Part Studios use (`fasteners/fasteners.fs`), and whatever it
  imports.
- A definition (`fasteners/fastenerTables.ts`, see [fs-cli.md](fs-cli.md#generated-files)), or one per set
  sharing the folder (`fasteners/ftcFastenerTables.ts`, which configures FTC's studios from `fastenerTables.ts`'s
  tables and writes no Feature Studio of its own), whose `STUDIOS`
  holds a `ConfiguredStudio` per Part Studio (see [Configured Part Studios](fs-cli.md#configured-part-studios)): its
  tab's name, its feature, and its configuration's inputs. Its `EXPORTS` write what reads the set outside Onshape
  (FRCDesignApp's manifest, `fasteners.gen.json`), including where each Part Studio was last released.

A definition builds these from `fs/src/cli/part-sets.ts`:

- `nested`, `fsMap` and `fsFields` write its tables as FeatureScript maps.
- `listInput` makes an enum's input, for its `LookupTable` to narrow.
- `partManifest`, `studiosManifest` and `vendorsManifest` write its manifest.

Its vendor enum comes from `vendorEnum` in `fs/src/cli/vendors.ts` (see
[featurescript-style.md](featurescript-style.md#vendor-goes-first)). The feature resolves its hidden inputs with
`resolveChoices`, in `core/choices.fs`.

`fs audit` on the set's Feature Studio, and VS Code's feature preview of it, show its Part Studios' configurations as
Onshape will, choices and all, rather than the feature's own dialog (see [fs-cli.md](fs-cli.md)'s `fs audit`): no API
calls, so it's the first place to look at a change.

## Part number and weight

Every part a set builds has its vendor's part number (`PropertyType.PART_NUMBER`). Its material is its real one, at
its real density. Where its vendor publishes its weight, that weight is its mass override
(`PropertyType.MASS_OVERRIDE`), exactly as published. `setPartProperties` (`core/libraryPart.fs`) sets both from a
table entry's `partNumber` and `mass`.

## Kits as one part

A product sold as a kit, like an elevator block, is still one part per configuration. The elevator blocks
(`elevatorBlocks/`) build the vendor's own parts from data, sketched and extruded or revolved (`lib/blockGeometry.ts`).
They take the bearings, screws, nuts and pulleys from those sets' features, placed and coloured. Then they unite
everything into one part, each component keeping its colour on its faces. So every component touches another with a
shared face: pins at their bores' nominal size, with no running clearance. A kit that leaves two solids fails
`fs render --check-all`.

Where the vendor publishes the kit's weight, that is its mass override. Where it doesn't, the part weighs what its
components do, each at its own material's density, as a mass override. Its open tapped holes get hole attributes and cosmetic threads
(`core/tappedHole.fs`), as the Hole feature's do.

## Parts measured from FRCDesignLib's models

The motors (`motorParts/`) are each a shape file of operations: revolves and extrudes, each added or cut, colored,
and built only with the choices its `when` names (see `motorPartTables.ts`'s `MotorShape`). They're measured from
FRCDesignLib's simplified models, accessories and all, so each configuration is one part colored as FRCDesignLib's is,
in the nearest of its color standards.
A cut can mark its holes (`hole`): tapped, with cosmetic threads, or clearance, as std's Hole feature marks them. A
motor's `decals` place its vendor's artwork on its faces. `fs/tests/featurescript/motor-parts.test.ts` checks each
motor's face against Robot motor's (`motor/motorTables.ts`): its tapped holes' screws, bolt circles and angles, and its
pilot.
## Parts built from vendors' models

Most sets model each part from its dimensions. Where a family's parts differ in ways no table holds, as wheels' spokes
do, `fs/src/cli/reduce-model.ts` reduces each vendor's STEP file to data a FeatureScript builds from:

- its outline, revolved about its axis;
- layers along the axis of what to cut from that, and what to add beyond it;
- faces repeated round the axis, given once with how many times a turn they repeat;
- rollers, where its rollers are solids of their own, as an omni or mecanum wheel's are: each kind reduced the same way
  about its own axis, with its frame in the model and how many copies are spaced round the model's axis
  (`reduceWithRollers`).

`core/lib/sections.ts` writes the sections as sketch data and finds the points that pick each face's sketch
regions, and core/sketchData.fs's `skSection` draws them. The wheels' definition's `measure` script runs each model in
a process of its own, since OpenCascade's WebAssembly crashes now and then after many booleans, and writes what it
reads to `vendor/models/`.

A wheel is built from its reduction only until its kind has a builder of its own, which takes a few dimensions
measured off its model (see `featurescripts/wheels/wheels.md`, "Kinds").

## Measuring a vendor's model

A part built from named dimensions is measured once, from its vendor's STEP file, and nothing in the app reads it:

1. `npx tsx fs/src/cli/export-step.ts list <documentId> <versionId>` lists a version's Part Studios and Assemblies.
2. `npx tsx fs/src/cli/export-step.ts <documentId> <versionId> <elementId> <name>.step [configuration]` exports
   one. Both call Onshape: ask before running them. A vendor's own STEP file, from its site, needs no export.
3. `npx tsx fs/src/cli/measure-solids.ts <name>.step` lists its solids. Give it solid indices to measure them: each
   solid's axis, its exact section layers between its flat faces, and its envelope cylinder. An index may name the
   axis to measure along, `<index>@x,y,z`. A turned solid's index with `~`, `<index>~`, gives its exact profile
   through its axis instead, and the share of its area that isn't turned about it (`unturned`): 0 means the profile,
   revolved, is the solid.

The STEP files aren't kept: the part set's writeup names where each came from.

## Trying a change

Push it, then build the set's test Part Studios in the backend document:

```
npm run fs -- push featurescripts/fasteners
npm run fs -- build fasteners
```

On the main branch they're built in the backend's main workspace, and on any other in the contributor's own
document (see [Branches](fs-cli.md#branches)), so the last build is what's there. Each Part Studio is built as `<tab> (TEST)`, e.g.
`Screw (TEST)`, from the Feature Studio as pushed: its tab found by
name or created, the feature a build inserted before deleted, its configuration written, and its feature inserted from
the Feature Studio as it is now and configured. Before any of it, the set's configurations are checked offline against
their rules (see [Configured Part Studios](fs-cli.md#configured-part-studios)). It refuses while the set's FeatureScripts
aren't in sync with the backend document, and first writes any import versions Onshape changed since into the local
files, as `fs pull` does: Onshape has refused to configure a feature from a Feature Studio whose local file lagged. It prints each one's url, to check in Onshape. A feature that fails to regenerate in its default
configuration stops the build. Nothing is versioned or recorded, so try as often as needed.

`fs build fasteners --to enterprise` builds them in another backend instead: it pushes the set's FeatureScript, with
what it imports, there first, as `fs push --to` does (see [Pushing to another backend](fs-cli.md#pushing-to-another-backend)),
and builds from that copy. The backend's copy needn't be in sync.

When Onshape refuses a configuration, `npm run fs -- build fasteners --diagnose` finds which part (`--to DOC` there too). It writes each studio's
configuration in stages to a scratch `<tab> (DIAGNOSE)` Part Studio: none, the inputs with no conditions, then each
input's conditions in turn, all its option rules together, since one alone could hide its default, which Onshape
refuses. It prints each stage Onshape accepted,
the first it refused with Onshape's error, and the features in the studio's `(TEST)` tab, stopping at the first refusal:
a call per stage, about ten for the screw. Delete the scratch tabs after.

## Releasing

```
npm run fs -- release fasteners --minor --dry-run    # the plan; a few read calls
npm run fs -- release fasteners --minor -d "Added zinc screws"
```

A release, as `fs release` makes a FeatureScript's (see [Releasing](fs-cli.md#releasing)):

1. Pushes the set's Feature Studio, and what it imports, as it is in the repo over Onshape's, deleting nothing.
2. Builds each Part Studio in the backend's main workspace, named for the set too (`Screw (Fasteners)`, as sets share the
   backend), in the tab recorded for it there, else the one of that name. Staging inserts from the backend's version
   (see [Release records](fs-cli.md#release-records)), so the version holds them.
3. Creates a version named e.g. `Fasteners - v1.2.0` in the backend document.
4. Points its frontend document's Feature Studio of the same name (`fasteners.fs`) at that version, creating it if
   needed: a small generated studio re-exporting the backend's, as the FeatureScripts' frontend's are.
5. Builds each Part Studio in the frontend document, from that studio as just pushed. Beside them it writes the
   set's render source, `fasteners.render.json` (see [rendering.md](rendering.md#rendering-for-frcdesignapp)), then
   its manifest as a file tab, `fasteners.parts.json`: the definition's manifest export with each studio's tab there (`elementId`) in place of where it was last released. The manifest names the release's folder in FRCDesignApp's parts
   cache (`partFiles`: `fasteners/v1.2.0`, or a test release's `test/fasteners/<branch>-<commit>`) and its render
   source's tab (`renderSource`). A studio whose feature makes a mate
   connector names the id it gives it (`mateConnector`, from `ConfiguredStudio.mateConnector`), and others on its
   top and bottom where it has them (`topMateConnector` and `bottomMateConnector`, from the studio's fields of the same
   names). A record naming one of these stands for its own configuration where it differs (a radial
   bearing's `topMateConnector` is `mateConnector`, its top being where it seats). A fasten mate names a connector
   `<featureId>.<id>`, and Onshape's API shows no mate connector a feature makes, so this is how FRCDesignApp fastens
   to one, in that studio or any Part Studio using the feature. FRCDesignApp reads it when it loads
   the document's version, so the records it indexes are always those of the version it loads.

   Each studio is built in the tab it was released in before, found by the studio's key (`"screw"`): where
   `<definition>.studios.json` records it for that document, else the `elementId` in the manifest released there (one
   more read). A tab whose name isn't the studio's `tabName` keeps its name, and the release says so: the manifest
   names each studio (`name`), which FRCDesignApp shows in place of the tab's, so renaming a studio needs nothing done
   in Onshape. A studio found neither way gets a new tab. The key is what ties the code to the tab, so never
   change a released studio's key, as with its option ids. For now a release also takes a tab by its name, for tabs
   released before manifests named them (`TEMP:` in `fs/src/cli/parts.ts`). `fs build`'s `(TEST)` tabs are always found by
   name, since nothing records them.
6. Records where the Part Studios are in `<definition>.studios.json` beside the definition (the frontend document and
   each tab, and under `backend`, the backend's), and writes the definition's `EXPORTS` again.
7. Writes staging's release record (see [Release records](fs-cli.md#release-records)).
A release on `staging` is soft and stops there (see [Soft and hard releases](fs-cli.md#soft-and-hard-releases)): check
the Part Studios in the frontend. Once it reaches `main`, `fs publish` creates the version in the frontend document
(`Fasteners - v1.2.0`).
FRCDesignApp loads the frontend's version (or holds it for approval). Releases are numbered by the backend document's
versions.

Every other studio in the set's folder must be pushed and in sync first. Versions can't be deleted, so it asks for
confirmation (`-y` skips it). A feature that fails to regenerate stops the release before anything is recorded: in the
backend, before it's versioned, or in the frontend, where the backend version stays, so the next try takes the next
version number.

A release runs on the main branch only. Ask for one in a release file (`name = "fasteners"`; see
[Release files](fs-cli.md#release-files)), which the Onshape workflow makes once its branch is merged, committing the
recorded locations and exports; run by hand, commit them yourself. FRCDesignApp's library reads the released manifest
itself, and Auto Assembly reads the catalog the library stored from it, so a release needs no change there.

### Test releases

`--to DOC` makes a test release, to a library document instead (see [Documents](fs-cli.md#documents)), from any
branch: to load a set into a local FRCDesignApp, say, before releasing it. It does steps 1 and 3 to 5 there, then always
versions it, so FRCDesignApp
can load it; the versions are named for the branch and commit (`Fasteners test - my-branch 1a2b3c4`), not numbered, and
nothing is recorded or marked released: the frontend document and the next release's number are untouched.
Versions can't be deleted, so each try leaves one in the backend document and one in the library.

`fs release` refuses a part set's FeatureScript by name (`fs release fasteners.fs`): name the part set, which releases
it with its Part Studios.
