# Releases

**Status: proposed.** Steps 1 to 8 of [Building it](#building-it) are built.
`fs` writes each record to a file and posts it to the app ([fs-cli.md](../featurescripts/fs-cli.md#release-records)).
The app takes a part set's record and places it, lists a FeatureScript's, and serves them all to the seed.
A Preview's push builds a branch's sets in the contributor's document and places them
([What's built](#whats-built)). Emulate Onshape is described in
[environments.md](./environments.md#emulating-onshape). The rest of the rollout is in
[staging-runbook.md](../staging-runbook.md); steps 7 and 8 reach production in
[its step 3](../staging-runbook.md#3-ship-the-rest-to-main). Once the rest is built,
[generated-parts.md](./generated-parts.md),
[featurescripts.md](./featurescripts.md) and
[environments.md](./environments.md) take it in, and this document goes.

## Purpose

How the app learns what `fs` released: a part set's parts, and a
FeatureScript. `fs` sends each release to the app directly. The app never
reads it back from Onshape.

Today `fs release` computes everything the app needs offline, then writes it
into the frontend document:

- a part set's `<set>.parts.json` and `<set>.render.json` tabs;
- the FeatureScripts tab's `featurescripts.json`, and an icon tab per feature.

A load downloads them again, and infers from them what is generated or
released. That round trip is why staging held generated parts without the
release folder their renders need.

Under this design:

- `fs` posts a **release record** to each environment's app.
- The app stores it. A part set's studios are **placed** into the groups of
  its frontend document, beside the parts admins model by hand. A
  FeatureScript is listed in the FeatureScripts tab.
- A load **skips** every tab a release names. It reads from Onshape only the
  parts people make by hand. FeatureScripts have no load at all.
- A contributor tests a branch in a **document of their own**. A Preview's
  Push FeatureScripts writes the branch there, builds its part sets, versions
  it, and places them in a group of the Preview's library.
- The library document and demo mode go. **Emulate Onshape** answers for a
  fake document from recorded data, outside production. See
  [Emulating Onshape](#emulating-onshape).

The released tabs stay in Onshape. Inserting a part and adding a feature need
a version to derive from, and people use ConfigLib's and the FeatureScripts
frontend documents directly.

It is not:

- a change to how FeatureScripts and part sets are written, or to soft and
  hard releases into the frontends;
- a change to rendering, the parts cache or Auto Assembly's sizing, beyond
  where they read a release from;
- a way to edit a release from the app.

## Release records

Each is JSON, built by `fs`. Every record holds:

- `schemaVersion`: `1`. The app refuses a version it doesn't know.
- `kind`: `parts` or `featurescript`.
- `commit`: the git commit the release was made at.
- `releasedAt`: when Onshape made the version `source` names, ISO 8601.
- `track`: `released` for a soft or hard release, or `branch` for a
  contributor's push.
- `version`: `1.2.0`, or a branch push's branch and commit.
- `source`: the document and version a part is inserted from, or a feature
  added from, as `documentId` and `versionId`. See [Where a release points](#where-a-release-points).

### A part set's

- `set`: the set's name in `fs.toml` (`fasteners`).
- `partFiles`: the release's folder in the parts cache, as today.
- `frontend`: the frontend document's id. Every set has one, even before its
  first release, as bearings will.
- `studios`: by key, each studio's:
    - name, feature, and mate connector ids, as the manifest holds them now;
    - `frontendElementId`: its tab in the frontend;
    - `elementId` and `microversionId`: its tab in `source`;
    - `featureId`: its feature's id there, which a fasten mate names its mate
      connector by (`<featureId>.<mateConnector>`);
    - its configuration, as Onshape stores it;
    - its records.
- `catalog`: the manifest less its studios, as today.
- `renderSource`: the render source, inline.

`fs` reads each studio's configuration back from `source` once per release
(one call per studio). The app parses it with the parser a load uses, so a
parameter is the same whichever path made it.

### A FeatureScript's

- `featureType`, `name`, `description`, `sourceUrl`, `autoAssembly`,
  `simplification`: as `featurescripts.json` holds them now.
- `frontendElementId`: its Feature Studio in the frontend, which keys it.
- `elementId` and `microversionId`: its Feature Studio in `source`.
- `icon`: its SVG, inline, or none.
- `example`: its example Part Studio in the frontend, or none: `workspaceId`,
  `elementId` and `microversionId`, and both `thumbnails`, base64, as Onshape
  renders them. Staging's comes from the frontend workspace, and production's
  from the version it adds from. A `branch` record has none.

`fs deprecate` posts the same record with `deprecated: true`, which takes the
feature out of the list.

## Where a release points

Onshape inserts and adds from another document only at a version. A soft
release doesn't version the frontend, since people using it directly would
get it. So each environment points at a different document:

| Release            | Track      | Reaches     | `source`                           |
| ------------------ | ---------- | ----------- | ---------------------------------- |
| Soft, on `staging` | `released` | staging     | the backend's version              |
| Hard, `fs publish` | `released` | production  | the frontend's version             |
| A branch's push    | `branch`   | its Preview | a version of the contributor's own |

**Staging** uses the backend, for part sets and FeatureScripts alike. A soft
release already versions the backend. It also builds the set's studios in the
backend's main workspace first, so that version holds them. The frontend's
Feature Studio only re-exports the backend's version, so a feature added from
it is the same feature. The backend's other Part Studios, its examples and
scratch studios, are never loaded: the app knows only the tabs a record names.

**A Preview** uses the contributor's own document. See
[Contributor documents](#contributor-documents).

The library document, `library` in `fs.toml`, goes. See
[Emulating Onshape](#emulating-onshape).

## Contributor documents

Each contributor tests in a FeatureScript document of their own, in their own
Onshape account. It is the document Push FeatureScripts already writes to, the
`featureScriptDocumentId` set under **Testing** in the settings, on staging
or in a Preview.

- **Making one.** Testing's **Create document** makes an empty
  document in their account, named for them, and chooses it. Choosing an
  existing document stays.
- **Pushing.** A Preview's **Push FeatureScripts** writes what the branch
  changed, as now. Then, for each part set the branch changed, it builds the
  set's studios there, as `fs build` does. It cuts a version, named for the
  branch and commit.
- **Placing.** The push stores a `branch` record of each changed set and
  FeatureScript in its own Preview, with that version as `source`. Each set is
  placed into the contributor document's group, in the library of its
  frontend's group, which the push makes the first time.

The version is in the contributor's document, so a part from the branch can
be inserted anywhere: into the contributor's own robot, say. Their versions
and their version graph are theirs to keep or throw away. Nothing a branch
does writes the backend.

A contributor document's group holds only the studios records name. It is
never loaded from Onshape, so whatever else the contributor keeps in the
document stays out. The released set stays in its own group beside it, to
compare.

`fs` from a branch pushes to the same document. Its git-ignored `.env` names
it as `FS_DOCUMENT`, and `fs push` and `fs build` on a branch write there.
Only the Onshape workflow on `staging` and `main` writes the backend.

### What the Preview builds

The push needs each changed set's record before Onshape is called: records,
configuration, catalog and render source. The Preview's build makes them, as
`fs` would, from the branch alone and offline, and bundles them beside the
FeatureScripts it bundles now. The push fills in the tab ids and `source`.

Sets in one folder, such as the fasteners' four, read the same files. The
bundle holds each file once, in `sourceFiles`. A set's render source lists
its files' paths, and the push rebuilds it whole for the record
(`renderSourceOf` in `featurescript-push/bundle.ts`).

Building studios runs in the Worker, so `fs`'s build code runs there as its
renderer does: no `node:*` imports, files through the `Files` interface.

## Previews and the seed

A Preview is a pull request's own copy of the app, with its own D1 and R2,
started from the seed.

- **The seed** copies production's releases when it is built: each record, and
  each part set's render source. It reads them from production's
  `GET /api/releases`, which needs no Onshape call and no token. The records
  are in the seed's D1. The render sources go to the seed archive under
  `parts/`, and into each new Preview's parts cache. A pull request's Preview
  starts with them, as it starts with the seed's groups.
- **A branch's own changes** reach its Preview through Push FeatureScripts,
  which runs in that Preview. It needs no token.

## Emulating Onshape

The library document, the FRCDesignLib test document, has three jobs today.
Each goes:

- **Test releases** go, replaced by contributor documents.
- **The seed's first group** is replaced by production documents, chosen to
  cover every kind of part the app loads.
- **Demo mode's document** goes with demo mode.

Demo mode opens the panel outside Onshape on a real, public document, and
refuses every write. Emulate Onshape does the same on placeholder ids, whose
every read fails. They become one feature: Emulate Onshape on a fake document,
whose reads and writes are answered from recorded data.

1. Settings' **Testing** section offers **Emulate Onshape**, Part Studio or
   Assembly, on staging, in a Preview and in development, outside Onshape,
   signed in or not. Production never offers it.
2. Choosing one opens the panel as if Onshape had launched it in that tab of
   the emulated document, as it does now on placeholder ids.
3. Every Onshape call passes `OnshapeApi._call` and `OnshapeApi.send`. One
   naming the emulated document is answered by `EmulatedOnshape` there, and
   never sent. A production Worker sets no `EmulatedOnshape`, so nothing is
   answered.
4. `EmulatedOnshape` answers from a model of the emulated document, written in
   TypeScript: a Part Studio of a few configured parts, and an Assembly of
   instances of them. Each endpoint the app calls has a function building
   Onshape's response from that model, typed by the app's own Onshape
   response types. A call none covers is a handled error naming the
   endpoint, so a gap shows.
5. A write, such as an insert or a fasten, answers as Onshape would and
   changes nothing.
6. The model holds a parent and a child document too. Testing's **Add links**
   links them to the emulated one, so the Version Manager has links to show;
   unlinking them shows its welcome page.

Nothing is recorded from Onshape. A new page that calls a new endpoint adds a
function for it, and the model grows with what the pages need. Tests can
answer from the same model.

`refuseReadOnlyWrite`, the `demo-document` store, `DemoDocument` and the demo
strings go. The library document's `fs.toml` entry, its role, its `seed.toml`
group, staging's test group, and the runbook's demo and test-release steps
go with them.

## Storage

**D1** `releases`, one row per kind, name (a set, or a feature's
`frontendElementId`) and track. Each is the last record of that track stored
in this environment, less its studios. Replaced by each record of the same
track. Only a Preview holds `branch` rows. Auto Assembly reads a set's
`released` `catalog` here, in place of `generated_sets`.

**D1** `release_studios`, one row per set, track and studio key: the studio as
the record holds it, configuration and records included. Replaced with its
set's row. Placement reads it, so a group added later gets the set without a
post.

**D1** `groups.is_contributor`: the group of a contributor's document, holding
only `branch` records and never loaded from Onshape. False for every other
group. Only a Preview has one.

**D1** `insertables.part_set` and `insertables.studio_key`: the set and studio a
placed insertable is, null for a hand-made one. They replace
`insertables.is_generated`, which the API still sends, as
`part_set !== null`. Unique per group.

A placed insertable's `document_id`, `version_id`, `element_id` and
`microversion_id` are its studio's in `source`. Its records, metadata and
parameters are stored as any indexed insertable's are.

**D1** `featurescripts`: written by a record, but for the owner's
`is_visible`. Its example is the record's; a `branch` record keeps the row's.
Its category and place come from `categories.ts`, in source.
`featurescripts_document` holds the example's workspace. In a Preview, a
`branch` FeatureScript shows in place of its released one.

**R2** `PARTS` `<release>/source.json`: the render source, written with its
record rather than copied by a load. A branch push's folder is
`branch/<set>/<branch>-<commit>`.

**R2** `featurescript-icons/<hash>.svg`: a feature's icon, and
`thumbnails/default/…`: its example's thumbnails, each written with the record
that brings it. The `releases` row leaves the thumbnails out, and
`GET /api/releases` puts them back.

**Onshape**: nothing the app reads is written by `fs` any more. The
`*.parts.json`, `*.render.json`, `featurescripts.json` and icon tabs go.

## Flows

### Releasing

1. `fs release`, `fs publish` or `fs deprecate` does its work in Onshape, as
   today, less the tabs above. A soft release also builds a part set's
   studios in the backend's main workspace before versioning it.
2. For a part set, it reads each studio's configuration back from `source`.
3. It posts the record to `POST /api/releases`, with the app's
   `RELEASE_TOKEN`. `[apps]` in `fs.toml` names each app's origin, and
   `RELEASE_TOKEN_STAGING` or `RELEASE_TOKEN_PRODUCTION` holds its token.
4. The app checks the token and the record, then writes its rows, and the
   render source, or the icon and example thumbnails. It refuses a record older than the one it holds of
   that set or feature.
5. A part set's post starts a placement load of each group whose document is
   the record's `frontend`, in every library. A FeatureScript's bumps the
   FeatureScripts cache version and pushes `featurescripts` with it.

The Onshape workflow posts to staging after each soft release, and to
production after `fs publish`. `fs publish` posts each feature's record to
staging again too, with its example as modeled since the soft release. It
holds both tokens.

`fs post NAME --to <app>` posts a release again, rebuilt from its version:
for a post that failed, or an environment that missed one. `fs post --all
--to <app>` posts every release the app has, as the first posts did. It
skips a FeatureScript whose Feature Studio the frontend's workspace no
longer has under that release's name, such as a feature renamed or deleted
since. Production's skips it too, though the version it was released at
holds it.

### Pushing from a Preview

1. Push FeatureScripts writes the branch's changed FeatureScripts to the
   contributor's document, as now.
2. For each part set the branch changed, it builds the set's studios there,
   from the bundled records, as `fs build` does.
3. It cuts a version of the document, named for the branch and commit.
4. It reads back each studio's configuration, and completes each bundled
   record with the version and tab ids.
5. It stores them as `branch` records, makes or updates the contributor
   document's group, and starts a placement load of it.

Building a part set takes many calls, so steps 2 to 5 run in a Workflow. Step
1 stays in the request.

### Placing a part set

A placement load runs the load workflow for one group, in a mode that only
places. It calls Onshape for nothing.

1. Read the `release_studios` rows the group shows. An ordinary group shows
   every `released` set whose `frontend` is its document. A contributor
   document's group shows every `branch` set.
2. For each, upsert the insertable by group, set and studio key. Its id stays
   across releases, so favorites, recents and analytics carry over.
3. Store its configuration, records, vendors, metadata and fasten info, as a
   load stores a generated tab's today.
4. Copy the parts cache's files for it, and queue the Container for what's
   missing (`cachePartFilesSteps`, as today).
5. Delete the group's placed insertables whose studio no release names.

Every ordinary load of a group ends with these steps too.

### Loading a group

As today, but its tab list leaves out every tab a stored release names, as
`frontendElementId` or `elementId`. A contributor document's group is never
loaded.

### The FeatureScripts tab

Nothing loads it. Each record carries the feature's example, and
`categories.ts` arranges the list
([featurescripts.md](./featurescripts.md#storing-a-release--post-apireleases)).

## Invariants

- A load never reads, probes or writes a tab a release names. Only a record
  and placement write what a release describes.
- Everything a placed insertable describes comes from one record: its tab,
  version, configuration, records and part files.
- Each environment holds one record per set or feature and track: the
  newest. A record older than the one stored is refused.
- Production's records point at frontend versions, and only `fs publish`
  posts there. Staging's point at backend versions.
- Only the Onshape workflow on `staging` and `main` writes the backend. A
  branch writes only its contributor's document.
- `fs` never merges a workspace, in any document.
- The app calls Onshape for nothing about a release. A part's renders come
  from its render source, as today.
- `POST /api/releases` accepts only the environment's `RELEASE_TOKEN`, which
  grants nothing else.
- A `released` part set appears in every group of its frontend document, and in
  no other. A `branch` set appears only in its contributor document's group.
- The backend, and a contributor's document, are never loaded as a group. The
  app knows only the tabs a record names.
- Production never offers Emulate Onshape, and never answers a call from
  the emulated document. An emulated call never reaches Onshape.

## Failure and recovery

| What goes wrong                    | What it looks like                       | What puts it right          |
| ---------------------------------- | ---------------------------------------- | --------------------------- |
| A post fails after the release     | The app shows the previous release       | `fs post NAME --to <app>`   |
| No group of the frontend document  | The set is stored, shown nowhere         | Adding the group places it  |
| Invalid record                     | The post answers 400, and stores nothing | Fix `fs`, then `fs post`    |
| A post of an older release         | The post answers 409, and stores nothing | Nothing: the newer stays    |
| A placement load fails             | That group keeps its previous studios    | Reload the group            |
| An example edited in Onshape       | The old thumbnail shows                  | Release again, or `fs post` |
| A push's build fails part way      | The group keeps the last push's studios  | Push FeatureScripts again   |
| The contributor can't edit the doc | Push FeatureScripts offers the settings  | Choose or create another    |
| No document is chosen              | Push FeatureScripts offers the settings  | Create or choose one        |

## Decisions

**A post, not a load.** A record is everything the app needs, computed by `fs`
before it touches the frontend. Reading it back from Onshape costs calls in
every environment, and can only lag `fs`.

**What people make by hand stays in Onshape.** Hand-made parts and examples
are modeled in Onshape, where people browse them too. `fs` reads an example
at each release, and posts it in the record. The FeatureScripts tab's
categories are in source, as Onshape's API can't arrange tabs.

**A FeatureScript's text from its source.** Its description is its
`"Feature Type Description"`, released like the rest of it. A tweak is a
commit and a release, not an edit in the frontend workspace.

**The backend for staging.** A soft release can't version the frontend, and
already versions the backend. Building a set's studios there before that
version gives staging something to insert, with no other document.

**Contributors test in their own documents.** Inserting into another document
needs a version, and a version can't be deleted. In the contributor's own
document, their versions trouble nobody, and their parts insert anywhere.
Branches stop writing the backend, so they no longer collide there.

**No merging, and no workspace per branch.** A merge in Onshape would restore
what was deleted on purpose, and tangle the version graph. Git carries every
change to `staging`, and the Onshape workflow pushes it from there.

**A group for the contributor's document.** Browsing, configuring and inserting
all hang off a group. A group of its own keeps the released set beside it, and
holds only what records name, never the rest of the document.

**Placement by frontend document, not by configuration.** Every group pairs a
set with the hand-made parts of its document. Naming groups in `fs.toml` would
repeat that, and drift from what admins arrange.

**A token, not an admin session.** Posts come from CI and from `fs`, which hold
no browser session. A record is recoverable data, so one token per
environment is enough. A Preview needs none: its pushes run inside it.

**The newest record wins.** A renamed feature keeps its Feature Studio, so
its old name's release has the same key as its new one. Refusing the older
record keeps a stray post from putting an old release back.

**The seed copies production.** The seed stands for production. Copying its
records through its API spends no Onshape calls, and needs no token.

**Emulation over demo mode.** Demo mode depends on a public document someone
keeps, and only shows its reads. A generated document needs no document in
Onshape, shows writes too, and changes with the code: a new endpoint or field
is a function, not a recording to make again with the owner's calls. Production is for people's own documents,
so it emulates nothing.

**No analytics event.** Posting a release isn't something a person does in the
app. Uses of placed parts, and adds of features, are recorded as now.

## What's built

Steps 2 to 5's code (step 6's is listed below):

| Path                                                  | Role                                                                                           |
| ----------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `fs/src/cli/records.ts`                               | `writeRecords`, `postRecord`: a release's records, written and posted                          |
| `src/backend/features/releases/routes.ts`             | `POST /api/releases`: the token, the record, the placement loads; `GET`: every released record |
| `src/backend/features/releases/store.ts`              | `storePartSet`, `releasedStudiosOf`, `branchStudiosOf`, `releasedTabsOf`, `releasedRecords`    |
| `src/backend/features/releases/copy.ts`               | `copyReleases`: another environment's records, for the seed                                    |
| `src/backend/features/releases/place.ts`              | `placeReleasedSets`, `planPlacement`: placing a group's released sets                          |
| `src/backend/features/load/workflows.ts`              | `placeOnly`: a placement load                                                                  |
| `src/backend/features/load/load-group.ts`             | `isPlaced`: the rows a load leaves to placement                                                |
| `src/backend/features/featurescripts/release.ts`      | `storeFeatureScript`, `releasedValues`: a FeatureScript's record as its row                    |
| `src/backend/features/featurescripts/categories.ts`   | `CATEGORIES`, `placementOf`: the FeatureScripts tab's categories and order                     |
| `scripts/branch-records.ts`                           | A branch's changed sets and features, built offline for the Preview's bundle                   |
| `src/backend/features/featurescript-push/bundle.ts`   | `FeatureScriptBundle`, `branchPartFiles`: what the Preview bundles                             |
| `src/backend/features/featurescript-push/workflow.ts` | `PushBranchWorkflow`: a push's build, version, records and placement                           |
| `src/backend/features/featurescript-push/fs-api.ts`   | `FsApi`: the app's Onshape client as `fs`'s `Api`                                              |
| `src/backend/features/releases/contributor.ts`        | `ensureContributorGroups`: the contributor document's group in each library                    |
| `fs/src/cli/branches.ts`                              | `branchDocument`: `FS_DOCUMENT` on a branch                                                    |
| `src/__test_utils__/release-fixtures.ts`              | `partSetRecord`, `featureScriptRecord`: a fasteners and a Multi extrude record                 |

What it does beyond the design above:

- `GET /api/releases` answers every `released` record as it was posted, its
  studios, render source, icon and example thumbnails put back, deprecated
  features too. It leaves out a part set whose render source is gone, and an
  example whose thumbnails are. It needs no token.
- `fs` posts after writing the file. A failed post, or an unset token, prints
  the `fs post` that sends it again, and the release still succeeds.
  `fs post` itself fails without one.
- `fs post --all` reads the backend's versions for staging, and each frontend's
  for production. It posts each feature's latest release, and goes on past one
  that fails.
- A part set's record is built from the checkout. A release whose version names
  another commit than HEAD isn't posted: `--all` prints the `git checkout` and
  `fs post` for each, by commit. A release from before records names none, and
  is built from HEAD.
- The seed archive holds the released sets' render sources, and a Preview's
  restore copies them in before the thumbnails.
- Building the seed copies no records when production answers 404, from a
  deploy before it served them. Any other failure fails the build.

- The endpoint takes only `released` records. It answers 400 to a `branch`
  one, and 503 where `RELEASE_TOKEN` is unset. A FeatureScript's answers 503
  where `FEATURESCRIPTS_DOCUMENT_ID` is unset.
- It checks each studio's records as a load reads them, and answers 400 to
  ones it can't read.
- A placement load places every studio again, since a record posted again can
  change one at the same version. An ordinary load places only a studio whose
  row differs from its release: its version, tab or microversion, or a failed
  load.
- A placed studio's `version_created_at` is its record's `releasedAt`.
- Placement keeps the id of the group's row of the studio's set and key. A
  row of a released set that no release names is deleted, as is any other row
  on a released frontend tab.
- A new placed studio takes its frontend tab's place and folder when a load
  read the document's tabs. A placement load puts it after the rest.
- Fasten detection reads released studios' features
  (`releasedStudioFeatures`).
- `insertables.is_generated` and `generated_sets` are gone. A load reads no
  `*.parts.json` manifest: a set with no stored release isn't placed, and its
  tabs load as hand-made ones.
- `fs release` writes no `*.parts.json`, `*.render.json`, `featurescripts.json`
  or icon tab. It deletes them where the frontend has them, as `fs deprecate`
  does a feature's. The fs `Remote` reads and writes no file tab.

For Emulate Onshape, step 6 ([environments.md](./environments.md#emulating-onshape)):

- `src/backend/lib/onshape/emulated/` holds `EmulatedOnshape`, its model of
  the document, and a function for each endpoint the guarded pages call.
- Every Onshape call passes through `OnshapeApi`, which hands one naming an
  emulated id to the emulator. Production sets none.
- Demo mode is gone: `demo.ts`, `read-only.ts` and the demo strings.

For removing the old path, step 7:

- The library document is gone: its `fs.toml` entry, the `library` role and
  its `seed.toml` group. The seed's other groups cover the part sets; no
  production document replaces the hand-made parts it covered.
- Staging's group of it is deleted by hand, in
  [step 3](../staging-runbook.md#3-ship-the-rest-to-main).

For contributor documents:

- `PUSH_BRANCH_WORKFLOW` is bound only in a Preview, by
  `withPreviewWorkflows`. Staging and production push as before.
- The push starts the Workflow only when the document isn't the backend, the
  push wrote with no conflicts, and the bundle holds a set or a feature. Its
  answer carries the run's id, and `GET /api/featurescripts/push-branch/:id`
  answers its state. The panel follows it in a toast.
- The bundle holds no sets or features on `staging` or `main`. A set with no
  frontend, such as bearings, is left out: no group shows it.
- Each studio is built in a tab named `<tab> (<set's title>)`, as sets share
  the document. A tab is reused on the next push.
- The version is named `<branch> <commit>`, with ` (2)` and on added when the
  name is taken. Its description holds the run's id, so a retried step finds
  it rather than cutting another.
- A studio's `frontendElementId` is its released studio's, or its own tab when
  the set has no release. A FeatureScript's is the released feature's of the
  same type, or its tab.
- One contributor group is made in each library holding a group of a changed
  set's frontend, placed after that group. It is named and pinned to the
  document and its latest pushed version.
- A failed build stores nothing, and the group keeps its last push's studios.
- An ordinary reload of a contributor group only places it.
- `fs push` on a branch pushes the FeatureScripts it changed. With
  `FS_DOCUMENT` unset, `fs push` and `fs build` refuse, as does `--to` the
  backend. fs knows the branch from git, or `FS_BRANCH` in CI.

For FeatureScripts ([featurescripts.md](./featurescripts.md)):

- A record writes the feature's `featurescripts` row whole, but for its id
  and the owner's `is_visible`.
- A feature `categories.ts` doesn't list goes last, under **Other**, with
  `NO_CATEGORY`. Posting calls Onshape for nothing.
- Each row holds the version it is added from (`source_*`), so
  `featurescripts_document` holds only the example's workspace and the cache
  version.
- The list is only records, and a feature with no record isn't listed.
- The FeatureScripts webhook is gone. `0021_remove_old_path` deletes its
  `onshape_webhooks` row, so Onshape deactivates it at its next delivery.
- The FeatureScripts load is gone, with its Workflow, claim, status and
  **Reload**. `0022_featurescript-records` drops the columns it wrote.
- Icons are stored under their SVG's hash, and example thumbnails under their
  element and microversion, from the record.

## Building it

Each step is a pull request, and leaves every environment working.

1. **`fs` writes records.** `fs release`, `fs publish` and `fs deprecate` also
   write each record to a file. A part set's soft release also builds into
   the backend's main workspace before versioning it. `fs post` exists,
   writing to a file only. The tabs are still written.
2. **The endpoint, and part sets.** `releases`, `release_studios`,
   `RELEASE_TOKEN`, `POST /api/releases` for part sets, and placement loads. A
   load skips released tabs only for sets with a stored release, and keeps
   reading manifests for the rest. Placement adopts an existing generated
   insertable on the group's `frontendElementId`, keeping its id.
3. **FeatureScripts.** The endpoint takes FeatureScript records, and the tab
   reads them. Its load keeps reading `featurescripts.json` for a feature with
   no stored release.
4. **Posting.** The Onshape workflow posts after each soft release and
   publish. Run `fs post` for every released set and feature, against staging
   and production. The seed copies production's releases.
5. **Contributor documents.** **Create document**, the Preview's build bundling
   records, `fs`'s build running in the Worker, the push's Workflow, `branch`
   records and the contributor document's group. `fs` on a branch pushes to
   `FS_DOCUMENT`.
6. **Emulating Onshape.** `EmulatedOnshape`, its model, and a function for
   each endpoint the guarded pages call. Emulate Onshape outside production only. Demo mode
   goes. Independent of the steps before it.
7. **Removing the old path.** Merge it only once the step 4 rollout's backfill
   has given every set and feature a record, on staging and production. A set
   released before soft releases built into the backend has no studios there,
   so it needs a new release first. The loads' manifest branches, `generated_sets`,
   the FeatureScripts webhook and the adoption go.
   `fs` stops writing the tabs, and deletes them at each release. Test
   releases to a library go, and the library document with them: its
   `fs.toml` entry and role, its `seed.toml` group, staging's test group and
   the runbook's test-release steps.
8. **No FeatureScripts load.** A FeatureScript's record carries its example,
   and `categories.ts` arranges the tab. The load, its Workflow, claim, status
   and **Reload** go. Production's records are posted again once it's there
   ([the runbook's step 3](../staging-runbook.md#3-ship-the-rest-to-main)).
