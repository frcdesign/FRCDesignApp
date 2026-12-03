# Releases

**Status: proposed.** Nothing here is built. Once it is,
[generated-parts.md](./generated-parts.md) and
[featurescripts.md](./featurescripts.md) take it in, and this document goes.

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
- A load **skips** every tab a release names. It reads from Onshape only what
  people make by hand: hand-made parts, and FeatureScripts' examples and
  folders.

The released tabs stay in Onshape. Inserting a part and adding a feature need
a version to derive from, and people use ConfigLib's and the FeatureScripts
frontend documents directly.

Alongside, each git branch gets its own workspace in the backend document,
so Onshape mirrors GitHub. A branch is tested there, without making a
version. See [Branch workspaces](#branch-workspaces).

It is not:

- a change to how FeatureScripts and part sets are written or built, or to
  soft and hard releases into the frontends;
- a change to rendering, the parts cache or Auto Assembly's sizing, beyond
  where they read a release from;
- a way to edit a release from the app.

## Release records

Each is JSON, built by `fs` and posted to `POST /api/releases` with the
environment's `RELEASE_TOKEN`. Every record holds:

- `kind`: `parts` or `featurescript`.
- `version`: `1.2.0`, or a branch build's or draft's commit.
- `source`: the document, and the version or workspace, a part is inserted
  from, or a feature added from. See [Where a release points](#where-a-release-points). A
  [draft](#drafts) has none.

### A part set's

- `set`: the set's name in `fs.toml` (`fasteners`).
- `partFiles`: the release's folder in the parts cache, as today.
- `frontend`: the frontend document's id. Every set posted has one, even
  before its first release, as bearings will.
- `studios`: by key, each studio's:
    - name, feature, and mate connector ids, as the manifest holds them now;
    - `frontendElementId`: its tab in the frontend;
    - `elementId` and `microversionId`: its tab in `source`;
    - its configuration, as Onshape stores it;
    - its records.
- `catalog`: the manifest less its studios, as today.
- `renderSource`: the render source, inline.

`fs` reads each studio's configuration back from `source` once per release or
build (one call per studio). The app parses it with the parser a load uses, so a
parameter is the same whichever path made it.

### A FeatureScript's

- `featureType`, `name`, `description`, `sourceUrl`: as `featurescripts.json`
  holds them now.
- `frontendElementId`: its Feature Studio in the frontend, which keys it.
- `elementId` and `microversionId`: its Feature Studio in `source`.
- `icon`: its SVG, inline, or none.

`fs deprecate` posts the same record with `deprecated: true`, which takes the
feature out of the list.

## Where a release points

Inserting and adding from another document need an Onshape version. A soft
release doesn't version the frontend, since people using it directly would get
it. So each environment points at a different document:

| Release              | Posts to    | A part set's `source`          | A FeatureScript's `source`     |
| -------------------- | ----------- | ------------------------------ | ------------------------------ |
| Soft, on `staging`   | staging     | the library's version          | the backend's version          |
| Hard, `fs publish`   | production  | the frontend's version         | the frontend's version         |
| Build, from a branch | its Preview | the branch's backend workspace | the branch's backend workspace |
| Draft, a Preview     | it          | none                           | none                           |

**Part sets on staging** use the library, `library` in `fs.toml`. A soft
release builds the studios there too, and versions it. Every set, FRC's and
FTC's, shares it. `fs` finds a studio's tab there by the location its
definition records for that document, never by name: FRC's and FTC's sets
both have a `Screw`. The library's own hand-made parts, for demo mode and the
seed, stay.

**FeatureScripts on staging** use the backend. Every release already versions
it, and the frontend's Feature Studio only re-exports that version's, so
adding from it adds the same feature, at no extra cost.

**A branch build** names a workspace, not a version, unless it is asked for
one. Onshape inserts from another document only at a version, so an
unversioned build's parts and features can only be inserted or added in that
same workspace. See [Branch workspaces](#branch-workspaces).

**Builds and drafts get a group of their own.** A released record is placed
into the groups of its `frontend`. A build or draft is a **branch record**,
placed into a group made for it in the Preview, beside the released set. That
group is browsed, configured and inserted from like any other.

## Branch workspaces

Every git branch but `staging` and `main` works in a workspace of its own, in
the backend document. `fs` makes it the first time the branch needs it, named
for the branch, from the main workspace as it is then. `staging` and `main`
keep the main workspace, as now. The library has no branch workspaces.

A branch is tested inside its workspace, so nothing it does makes a version.
A reference within one document names no version: a Part Studio uses a Feature
Studio in its own workspace as it is now. So:

1. `fs push` writes the branch's FeatureScript to its workspace.
2. `fs build SET` builds the set's Part Studios there, as `<Part> (TEST)`.
3. `fs build SET --post <preview>` also posts a record whose `source` is that
   workspace.
4. The Preview shows the set in a group of its own,
   `<Title> (<branch>)`: its thumbnails, configurations and metadata.
5. In Onshape, open an Assembly or Part Studio in the same workspace and
   launch the Preview there. It inserts the branch's parts, and adds its
   features, from that workspace. Anywhere else, insert and add are hidden.
6. When the pull request closes, the workspace is deleted, and nothing is
   left behind.

Inserting into another document, such as a real robot, needs a version.
`fs build SET --post <preview> --version` cuts one in the branch's workspace,
named for the branch and commit, and posts it as `source`. That version
outlives the workspace and the branch, so it is asked for, never made by
default.

Push FeatureScripts in a Preview writes the branch's workspace when its target
is the backend document.

That the API the app inserts with takes a Part Studio from the same
workspace, with no version, is _unverified_. Onshape's own insert dialog does
it. Check it from the testbench, and record it in
[ONSHAPE.md](../ONSHAPE.md), before building this.

Nothing is ever merged in Onshape. Git is the source of truth, and a branch's
workspace is a copy of the branch, thrown away when it's done. What reaches
`staging` reaches the main workspace as now: the Onshape workflow pushes it
from git.

A branch's workspace is its own, so a push makes it match the branch. It sends
every file that differs, not only those the branch changed since its
merge-base, so files `staging` changed and the branch merged in arrive too.
The one conflict left is a studio edited by hand in that workspace, which
`fs push` asks about, as now.

What a branch's push writes into the repo stays out of git:

- A tab the branch created exists only in its workspace. Its id isn't written
  to `fs-studios.json`. `fs` finds it by its push record, which names the
  file's path as well as the branch.
- Import versions a branch push writes are the workspace's. The Onshape
  workflow's push on `staging` replaces them, as it does today.

`fs prune` deletes the workspaces of branches with no open pull request. The
Preview closed workflow runs it, so a branch's workspace goes with its
Preview.

The backend holds other Part Studios too: examples, and scratch studios for
trying FeatureScripts. A branch record's group holds only the studios the
record names; it is never loaded from Onshape. Adding the backend document as
an ordinary group is refused.

## Previews and the seed

A Preview is a pull request's own copy of the app, with its own D1 and R2,
started from the seed. Nothing posts to it unless someone does so on purpose.

- **The seed** copies production's releases when it is built: each record, and
  each part set's render source. It reads them from production's
  `GET /api/releases`, which needs no Onshape call and no token. A pull
  request's Preview starts with them, as it starts with the seed's groups.
- **A Preview's token** is made for it at deploy, as its
  `RENDER_TICKET_SECRET` is, and shown in its run's summary. With it, the
  owner posts a branch build to that Preview, to insert a change that isn't
  merged.
- **A pull request's own changes** reach its Preview as drafts, posted by its
  deploy. See [Drafts](#drafts).

### Drafts

A draft is a record `fs` builds offline, from the branch alone. Everything in
a record comes from the repo but `source` and the ids of tabs in it:

- a part set's records and catalog, from its definition;
- its configuration, from `ConfiguredStudio.configurationBody`;
- its render source, from the branch's FeatureScript and `fs/std`;
- a FeatureScript's name, description and icon.

`fs draft --changed` writes a draft of every part set and FeatureScript the
branch changed since staging. It calls Onshape for nothing. A Preview's deploy
posts them to that Preview, after the seed's releases are restored.

A draft is a branch record, placed in a group of its own, beside the released
set. So the Preview shows the branch's parts: thumbnails rendered in the browser,
metadata, STEP files and configuration options. It shows the branch's
FeatureScripts' names, descriptions and icons.

With no `source`, nothing in a draft can be inserted or added: the app hides
both, as standalone mode does. A draft's studios have no tab, so their files
are named by set, studio key and commit in place of a tab and microversion.

To insert a part from the branch, post a branch build over the draft. To add a
feature, use Push FeatureScripts, as now.

## Storage

**D1** `releases`, one row per kind, name (a set, or a feature's
`frontendElementId`) and track: `released` for a soft or hard release,
`branch` for a build or draft. Each is the last record of that track posted to
this environment, less its studios. Replaced by each post of the same track.
Only a Preview holds `branch` rows. Auto Assembly reads a set's `catalog` here,
in place of `generated_sets`.

**D1** `release_studios`, one row per set and studio key: the studio as the
record holds it, configuration and records included. Replaced with its set's
row. Placement reads it, so a group added later gets the set without a post.

**D1** `groups.branch_set`: the set a branch record's group shows, null for
every other group. Such a group's `document_id` and `version_id` are its
record's `source`. The unique document per library holds only where it is
null.

**D1** `insertables.part_set` and `insertables.studio_key`: the set and studio a
placed insertable is, null for a hand-made one. They replace
`insertables.is_generated`, which the API still sends, as
`part_set !== null`. Unique per group.

A placed insertable's `document_id`, `version_id`, `element_id` and
`microversion_id` are its studio's in `source`. Its records, metadata and
parameters are stored as any indexed insertable's are.

**D1** `featurescripts`: written by a post, except what a load still reads from
the frontend workspace: `example_element_id`, `example_microversion_id`,
`thumbnail_urls`, `category` and `sort_order`. `icon_element_id` and
`icon_microversion_id` become an icon hash. `featurescripts_document` keeps
only the workspace a load reads.

**R2** `PARTS` `<release>/source.json`: the render source, written by the
post rather than copied by a load.

**R2** `featurescript-icons/<hash>.svg`: a feature's icon, written by the post
that brings it.

**Onshape**: nothing the app reads is written by `fs` any more. The
`*.parts.json`, `*.render.json`, `featurescripts.json` and icon tabs go.

## Flows

### Releasing

1. `fs release`, `fs publish` or `fs deprecate` does its work in Onshape, as
   today, less the tabs above. A branch build builds in the branch's
   workspace.
2. For a part set, it reads each studio's configuration back from `source`.
3. It posts the record, with the app's `RELEASE_TOKEN`.
4. The app checks the token and the record, then writes its rows, and the
   render source or icon.
5. A released part set's post starts a placement load of each group whose
   document is the record's `frontend`, in every library. A branch record's
   post makes or updates its own group first, in the library of its
   `frontend`'s group, then places into it. A FeatureScript's bumps the
   FeatureScripts cache version and pushes `featurescripts-changed`.

The Onshape workflow posts to staging after each soft release, and to
production after `fs publish`. It holds both tokens.

`fs post NAME --to <app>` posts a release again, rebuilt from its version:
for a post that failed, or an environment that missed one.

### Placing a part set

A placement load runs the load workflow for one group, in a mode that only
places. It calls Onshape for nothing.

1. Read the `release_studios` rows the group shows: for an ordinary group,
   every `released` set whose `frontend` is its document; for a branch
   record's group, its set's `branch` record.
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
`frontendElementId` or `elementId`. That covers a frontend's released tabs, and
the library's tabs that staging's releases built.

### Loading the FeatureScripts tab

The owner's **Reload** reads the frontend workspace, for what is made by hand:
each feature's example and its thumbnail, its category (its folder) and its
place. It reads no manifest and no icon. Steps 2, 5 and the icon half of 8 of
today's load go. Nothing loads on a new frontend version: `fs publish` posts.

## Invariants

- A load never reads, probes or writes a tab a release names. Only a post
  and placement write what a release describes.
- Everything a placed insertable describes comes from one record: its tab,
  version, configuration, records and part files.
- Each environment holds one release per set and per feature: the last
  posted.
- Production's records point at frontend versions, and only `fs publish`
  posts there.
- The app calls Onshape for nothing about a release. A part's renders come
  from its render source, as today.
- `POST /api/releases` accepts only the environment's `RELEASE_TOKEN`, which
  grants nothing else.
- A released part set appears in every group of its frontend document, and in
  no other. A branch record appears only in its own group.
- `fs` never merges a workspace. A branch writes only its own workspace;
  `staging` and `main` write only the main one. Nothing a branch does makes a
  version.
- What an unversioned branch build names is inserted or added only in its own
  workspace.
- The backend is never loaded as a group. The app knows only the backend tabs
  a record names.
- What has no `source` can't be inserted or added. Only a Preview holds a
  draft, and staging and production never do.

## Failure and recovery

| What goes wrong                   | What it looks like                       | What puts it right         |
| --------------------------------- | ---------------------------------------- | -------------------------- |
| A post fails after the release    | The app shows the previous release       | `fs post NAME --to <app>`  |
| No group of the frontend document | The set is stored, shown nowhere         | Adding the group places it |
| Invalid record                    | The post answers 400, and stores nothing | Fix `fs`, then `fs post`   |
| A placement load fails            | That group keeps its previous studios    | Reload the group           |
| An example edited in Onshape      | The old thumbnail shows                  | The owner's **Reload**     |
| A branch's workspace outlives it  | An extra workspace in the document       | `fs prune`                 |

## Decisions

**A post, not a load.** A record is everything the app needs, computed by `fs`
before it touches the frontend. Reading it back from Onshape costs calls in
every environment, and can only lag `fs`.

**What people make by hand stays in Onshape.** Hand-made parts, examples and
the FeatureScripts' folders are arranged in Onshape, where people browse them
too. Only what `fs` writes moves.

**A FeatureScript's text from its source.** Its description is its
`"Feature Type Description"`, released like the rest of it. A tweak is a
commit and a release, not an edit in the frontend workspace.

**The library for part sets on staging, the backend for FeatureScripts.** A
soft release can't version the frontend. A part set's studios must be built
somewhere that is versioned, and the library is shared by every set. A
FeatureScript's backend version is already the feature the frontend
re-exports.

**Placement by frontend document, not by configuration.** Every group pairs a
set with the hand-made parts of its document. Naming groups in `fs.toml` would
repeat that, and drift from what admins arrange.

**A token, not an admin session.** Posts come from CI and from `fs`, which hold
no browser session. A record is recoverable data, so one token per
environment is enough.

**The seed copies production.** The seed stands for production. Copying its
records through its API spends no Onshape calls, and needs no token.

**Workspaces per branch, never merged.** Branches pushing to one workspace
overwrite each other, and several run at once. A merge in Onshape would
restore what was deleted on purpose, and tangle the version graph. So a
branch's workspace is a disposable copy, and git carries the change to
`staging`.

**A branch is tested in its workspace, not released to the library.**
Inserting from another document needs a version, and a version outlives the
workspace it was made in. Testing within the workspace needs none, so a
closed branch leaves nothing behind. Test releases to a library go. A version
for inserting elsewhere is opt-in, as it outlives the branch.

**A branch record in a group of its own.** Browsing, configuring and
inserting all hang off a group. A group of its own keeps the released set
beside it to compare, and holds only what the record names, never the
backend's other studios.

**Drafts, so a Preview shows its branch.** Seeing a change to a part set
shouldn't need an Onshape release. A draft is everything a release holds but
its tabs, which only inserting and adding need.

**No analytics event.** Posting a release isn't something a person does in the
app. Uses of placed parts, and adds of features, are recorded as now.

## Building it

Each step is a pull request, and leaves every environment working.

1. **`fs` writes records.** `fs release`, `fs publish` and `fs deprecate` also
   write each record to a file. A part set's soft release also
   builds into the library and versions it. `fs post` exists, writing to a
   file only. The tabs are still written.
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
   and production. The seed copies production's releases, and a Preview gets
   its token.
5. **Branch workspaces.** `fs` finds or makes the branch's workspace for
   `push` and `build`, and Push FeatureScripts uses it. Push records name the
   path. `fs build --post` and `--version`, branch records and their groups,
   and the app inserting from a workspace `source` only within it. Adding the
   backend as a group is refused. `fs prune`, run
   by the Preview closed workflow. Test releases to a library go. Needs the
   insert check above first.
6. **Drafts.** `fs draft`, posting drafts from a Preview's deploy, and the app
   hiding insert and add for what has no `source`.
7. **Removing the old path.** The loads' manifest branches, `generated_sets`,
   `insertables.is_generated`, the FeatureScripts webhook and the adoption go.
   `fs` stops writing the tabs, and deletes them at each release.
   [generated-parts.md](./generated-parts.md) and
   [featurescripts.md](./featurescripts.md) take this document in.
