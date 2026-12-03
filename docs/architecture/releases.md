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

It is not:

- a change to how FeatureScripts and part sets are written, built or released
  into Onshape;
- a change to rendering, the parts cache or Auto Assembly's sizing, beyond
  where they read a release from;
- a way to edit a release from the app.

## Release records

Each is JSON, built by `fs` and posted to `POST /api/releases` with the
environment's `RELEASE_TOKEN`. Every record holds:

- `kind`: `parts` or `featurescript`.
- `version`: `1.2.0`, a test release's name, or a draft's commit.
- `source`: the document and version a part is inserted from, or a feature
  added from. See [Where a release points](#where-a-release-points). A
  [draft](#drafts) has none.

### A part set's

- `set`: the set's name in `fs.toml` (`fasteners`).
- `partFiles`: the release's folder in the parts cache, as today.
- `frontend`: the frontend document's id. A set without one names the
  document it was released to.
- `studios`: by key, each studio's:
    - name, feature, and mate connector ids, as the manifest holds them now;
    - `frontendElementId`: its tab in the frontend;
    - `elementId` and `microversionId`: its tab in `source`;
    - its configuration, as Onshape stores it;
    - its records.
- `catalog`: the manifest less its studios, as today.
- `renderSource`: the render source, inline.

`fs` reads each studio's configuration back from `source` once per release
(one call per studio). The app parses it with the parser a load uses, so a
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

Inserting and adding need an Onshape version. A soft release doesn't version
the frontend, since people using it directly would get it. So each environment
points at a different document:

| Release               | Posts to   | A part set's `source`  | A FeatureScript's `source` |
| --------------------- | ---------- | ---------------------- | -------------------------- |
| Soft, on `staging`    | staging    | the library's version  | the backend's version      |
| Hard, `fs publish`    | production | the frontend's version | the frontend's version     |
| Test, from any branch | named app  | the library's version  | the backend's version      |
| Draft, a Preview      | it         | none                   | none                       |

**Part sets on staging** use the library, `library` in `fs.toml`. A soft
release builds the studios there too, and versions it. Every set, FRC's and
FTC's, shares it. `fs` finds a studio's tab there by the location its
definition records for that document, never by name: FRC's and FTC's sets
both have a `Screw`. The library's own hand-made parts, for demo mode and the
seed, stay.

**FeatureScripts on staging** use the backend. Every release already versions
it, and the frontend's Feature Studio only re-exports that version's, so
adding from it adds the same feature, at no extra cost.

## Previews and the seed

A Preview is a pull request's own copy of the app, with its own D1 and R2,
started from the seed. Nothing posts to it unless someone does so on purpose.

- **The seed** copies production's releases when it is built: each record, and
  each part set's render source. It reads them from production's
  `GET /api/releases`, which needs no Onshape call and no token. A pull
  request's Preview starts with them, as it starts with the seed's groups.
- **A Preview's token** is made for it at deploy, as its
  `RENDER_TICKET_SECRET` is, and shown in its run's summary. With it, the
  owner can post a test release to that Preview, to insert a change that
  isn't merged.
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

A draft replaces the release of the same name, as any post does. So the
Preview shows the branch's parts: thumbnails rendered in the browser,
metadata, STEP files and configuration options. It shows the branch's
FeatureScripts' names, descriptions and icons.

With no `source`, nothing in a draft can be inserted or added: the app hides
both, as standalone mode does. A draft's studios have no tab, so their files
are named by set, studio key and commit in place of a tab and microversion.

To insert a part from the branch, post a test release over the draft. To add a
feature, use Push FeatureScripts, as now.

## Storage

**D1** `releases`, one row per kind and name (a set, or a feature's
`frontendElementId`): the last record posted to this environment, less its
studios. Replaced by each post. Auto Assembly reads a set's `catalog` here,
in place of `generated_sets`.

**D1** `release_studios`, one row per set and studio key: the studio as the
record holds it, configuration and records included. Replaced with its set's
row. Placement reads it, so a group added later gets the set without a post.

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

1. `fs release`, `fs publish`, `fs deprecate` or a test release does its work
   in Onshape, as today, less the tabs above.
2. For a part set, it reads each studio's configuration back from `source`.
3. It posts the record, with the app's `RELEASE_TOKEN`.
4. The app checks the token and the record, then writes its rows, and the
   render source or icon.
5. A part set's post starts a placement load of each group whose document is
   the record's `frontend`, in every library. A FeatureScript's bumps the
   FeatureScripts cache version and pushes `featurescripts-changed`.

The Onshape workflow posts to staging after each soft release, and to
production after `fs publish`. It holds both tokens.

`fs post NAME --to <app>` posts a release again, rebuilt from its version:
for a post that failed, or an environment that missed one.

### Placing a part set

A placement load runs the load workflow for one group, in a mode that only
places. It calls Onshape for nothing.

1. Read every `release_studios` row whose set's `frontend` is the group's
   document.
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
the library's tabs that staging and test releases built.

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
- A part set appears in every group of its frontend document, and in no other.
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

**Drafts, so a Preview shows its branch.** Seeing a change to a part set
shouldn't need an Onshape release. A draft is everything a release holds but
its tabs, which only inserting and adding need.

**No analytics event.** Posting a release isn't something a person does in the
app. Uses of placed parts, and adds of features, are recorded as now.

## Building it

Each step is a pull request, and leaves every environment working.

1. **`fs` writes records.** `fs release`, `fs publish`, `fs deprecate` and test
   releases also write each record to a file. A part set's soft release also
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
5. **Drafts.** `fs draft`, posting drafts from a Preview's deploy, and the app
   hiding insert and add for what has no `source`.
6. **Removing the old path.** The loads' manifest branches, `generated_sets`,
   `insertables.is_generated`, the FeatureScripts webhook and the adoption go.
   `fs` stops writing the tabs, and deletes them at each release.
   [generated-parts.md](./generated-parts.md) and
   [featurescripts.md](./featurescripts.md) take this document in.
