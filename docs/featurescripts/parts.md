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
own: the group its parts belong in. See [Choosing its group](#choosing-its-group). Two sets can
share a folder, its Feature Studio and its tables, each configuring its own Part Studios for its own frontend: FRC's
fasteners and FTC's (`ftcFasteners`, released into ConfigLib's fasteners document) build the same features, each
offering its own sizes. A set can also take some of a folder's studios: the retainers (`retainers` and
`ftcRetainers`) are the fasteners' Retention ring studio alone, released into the shafts documents, and `camFollowers` the hardware's Cam
follower studio alone, released into the bearings document. `electronics` and `sensors` split one folder's devices
between two documents. Each then names its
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
npm run fs -- configuration <url>                     # print a Part Studio's configuration as Onshape stores it
npm run fs -- features <url>                          # print its features as Onshape stores them, namespaces and all
```

### Choosing its group

Every part set names a `frontend` from the start, before it's ever released: naming one releases nothing, and a test
fails without it. It also lets a Preview build the set. `fs.toml` lists every group of FRCDesignLib (`frcdesignlib-*`)
and ConfigLib (`configlib-*`), between two markers.

1. Find the parts it replaces, or the nearest ones, in the library. `npm run fs -- cots 'shaft collar'` (with
   `--library config` for FTC's) prints each part's group in brackets.
2. Name that group's document. FTC's sets go in ConfigLib, and the rest in FRCDesignLib. Block models go in Block Models,
   whatever they're of.
3. Match the library even where that splits a family: where its parts belong in different groups, make a set for each,
   sharing the folder, as the shaft hardware does (`shaftHardware`, `rollerHardware` and `shaftSpacers`). A feature can
   have a studio in each set, offering only that set's parts. If the set has been released, see
   [Moving parts between sets](#moving-parts-between-sets).

If no group fits, ask. If the library has a new group that `fs.toml` doesn't, list them again:

```
npm run fs -- libraries            # list the groups in fs.toml again
npm run fs -- libraries --dry-run  # only say what's new
```

It reads FRCDesign's public API, never Onshape (see [Researching COTS parts](cots-research.md#frcdesigns-api)). A
document keeps the name it has in `fs.toml`, even when its group is renamed. It stops, changing nothing, if a set's document
is no longer a group.

The folder holds:

- One Feature Studio defining every feature the set's Part Studios use (`fasteners/fasteners.fs`), and whatever it
  imports.
- A definition (`fasteners/fastenerTables.ts`, see [fs-cli.md](fs-cli.md#generated-files)), or one per set
  sharing the folder (`fasteners/ftcFastenerTables.ts`, which configures FTC's studios from `fastenerTables.ts`'s
  tables and writes no Feature Studio of its own), whose `STUDIOS`
  holds a `ConfiguredStudio` per Part Studio (see [Configured Part Studios](fs-cli.md#configured-part-studios)): its
  tab's name, its feature, and its configuration's inputs. Its `EXPORTS` write what reads the set outside Onshape
  (FRCDesignApp's manifest, `fasteners.gen.json`), including where each Part Studio was last released.

Its configuration offers only what's made, so it needs no errors written for users: one error for a choice that isn't
made is enough, and `fs check` and the strings file leave out its messages.

`fs audit` on the set's Feature Studio shows its parts as people will meet them: in FRCDesignApp's insert menu, which
builds whatever is chosen in it, and as Onshape's configuration panels, rather than the feature's own dialog (see
[fs-cli.md](fs-cli.md)'s `fs audit`). VS Code's feature preview shows the panels. Neither makes API calls, so it's the first place to
look at a change. Its page is titled a part audit (`Bearing hat part audit`), apart
from the FeatureScripts' (`Robot bearing retention audit`).

## Detailed models

Parts in full detail follow these, beside what's above:

- **Decals wherever the real part has markings**: its logos, labels, port names and part numbers. Draw them as outlines in
  `lib/` (`fs/src/cli/decal-art.ts`), from the maker's model or, failing that, its photographs.
- **Reuse a model, never copy it.** A part with a motor offers `motors/lib/motorInputs.ts`'s choice and builds it with
  `motors/libraryMotor.fs`, so a Kraken has the same options everywhere. Connectors are `motors/connectors.fs`'s.
- **Offer every motor that fits**, not only the usual one.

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
5. Builds each Part Studio in the frontend document, from that studio as just pushed, and deletes the files
   FRCDesignApp read before release records, `fasteners.render.json` and `fasteners.parts.json`, where the document
   has them. The record carries what they held (see [Release records](fs-cli.md#release-records)): each studio's
   tab, the release's folder in FRCDesignApp's parts cache (`partFiles`: `fasteners/v1.2.0`) and its render source
   (see [rendering.md](rendering.md#rendering-for-frcdesignapp)). A studio whose feature makes a mate
   connector names the id it gives it (`mateConnector`, from `ConfiguredStudio.mateConnector`), and others on its
   top and bottom where it has them (`topMateConnector` and `bottomMateConnector`, from the studio's fields of the same
   names). A record naming one of these stands for its own configuration where it differs (a radial
   bearing's `topMateConnector` is `mateConnector`, its top being where it seats). A fasten mate names a connector
   `<featureId>.<id>`, and Onshape's API shows no mate connector a feature makes, so this is how FRCDesignApp fastens
   to one, in that studio or any Part Studio using the feature.

   Each studio is built in the tab it was released in before, found by the studio's key (`"screw"`) where
   `<definition>.studios.json` records it for that document. A tab whose name isn't the studio's `tabName` keeps its
   name, and the release says so: the record names each studio (`name`), which FRCDesignApp shows in place of the
   tab's, so renaming a studio needs nothing done in Onshape. A studio not recorded gets a new tab. The key is what
   ties the code to the tab, so never change a released studio's key, as with its option ids. For now a release also
   takes a tab by its name, for tabs released before they were recorded (`TEMP:` in `fs/src/cli/parts.ts`). `fs build`'s `(TEST)` tabs are always found by
   name, since nothing records them.
6. Takes out the tabs the set no longer uses (see [Moving parts between sets](#moving-parts-between-sets)).
7. Records where the Part Studios are in `<definition>.studios.json` beside the definition (the frontend document and
   each tab, and under `backend`, the backend's), and writes the definition's `EXPORTS` again.
8. Writes staging's release record (see [Release records](fs-cli.md#release-records)).

A release on `staging` is soft and stops there (see [Soft and hard releases](fs-cli.md#soft-and-hard-releases)): check
the Part Studios in the frontend. Once it reaches `main`, `fs publish` creates the version in the frontend document
(`Fasteners - v1.2.0`).
Releases are numbered by the backend document's versions.

Every other studio in the set's folder must be pushed and in sync first. Versions can't be deleted, so it asks for
confirmation (`-y` skips it). A feature that fails to regenerate stops the release before anything is recorded: in the
backend, before it's versioned, or in the frontend, where the backend version stays, so the next try takes the next
version number.

A release runs on the main branch only. Ask for one in a release file (`name = "fasteners"`; see
[Release files](fs-cli.md#release-files)), which the Onshape workflow makes once its branch is merged, committing the
recorded locations and exports; run by hand, commit them yourself. FRCDesignApp places a set from its release record,
and Auto Assembly reads the record's catalog, so a release needs no change there.

`fs release` refuses a part set's FeatureScript by name (`fs release fasteners.fs`): name the part set, which releases
it with its Part Studios.

## Replacing released parts

A release updates parts in place: documents using them get the change when they update. One that would break mates, such as
renaming what a face is made from, goes to new tabs instead. Raise the set's `edition` in `fs.toml`, and ask for a release:

```toml
[parts.fasteners]
edition = 2
```

- The release renames the set's tabs in its frontend `DEPRECATED <tab>`, its Feature Studio too, and changes nothing else in
  them, so documents using them keep their parts as they were, and keep updating. It builds every Part Studio again in new tabs.
- `<definition>.studios.json` records the edition, and the old tabs under `former`. Never delete them: FRCDesignApp knows
  by them that a part someone placed before is the same one, so Auto Assembly and Edit parts still work on it.
- In FRCDesignApp each part stays the same part. People's saved parts and its usage go with it, and it's inserted from its
  new tab once published.
- A set is replaced whole, as its Part Studios share a Feature Studio. Nobody's document moves to the new parts by itself.

## Moving parts between sets

When a set changes its `frontend`, or drops a studio (as when it's split), its next release cleans up after it:

- **In a frontend**, it deletes a tab no version of the document holds. It renames one a version holds
  `DEPRECATED <tab>`, as documents using it would break once they updated. FRCDesignApp's loads skip those. The set's
  Feature Studio goes with its last Part Studio there.
- **In the backend**, it deletes the tab, versioned or not. Only staging inserts from the backend, and its versions keep
  theirs.

It finds them by `<definition>.studios.json`, so never edit or delete that file to move a set. Then:

1. Ask for a release of every set that lost or gained studios, in `releases/`. A test fails while a released set would
   leave tabs behind and no release of it is asked for.
2. If a studio goes to another set in the same document, move its entries to that definition's `.studios.json`, so it
   keeps its tab.
3. If the release renamed tabs in a document the set moved out of, version that document by hand once it's published.
   The release says so. FRCDesignApp loads the old tabs until then.

An unreleased set has no tabs, so it can be split or moved freely. A contributor's own document keeps the tabs a Preview
built in it: delete those by hand.
