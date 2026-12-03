# Part releases

**Status: proposed.** Nothing here is built. Once it is,
[generated-parts.md](./generated-parts.md) takes it in and this document goes.

## Purpose

How the app learns about a FeatureScript-backed part set's release. `fs`
sends the release to the app directly. The app never reads it back from
Onshape.

Today `fs release` computes everything the app needs offline. It writes that
to file tabs (`<set>.parts.json`, `<set>.render.json`) in the frontend
document. A load downloads them again and infers which tabs are generated.
That round trip is why a load can hold a generated part without the release
folder its renders need.

Under this design:

- `fs` posts a **release record** to each environment's app.
- The app **places** each studio of the set into the groups of its frontend
  document, beside the parts admins model by hand.
- A load **skips** every tab a release names, and reads only hand-made parts
  from Onshape.

The Part Studios themselves stay in Onshape. Inserting derives from them, and
people insert from ConfigLib's documents directly.

It is not:

- a change to how sets are defined, built or released into Onshape;
- a way to edit a released part from the app;
- a change to rendering, the parts cache or Auto Assembly's sizing, beyond
  where they read the release from.

## The release record

One per set per release, built by `fs` and posted as JSON. It holds:

- `set`: the set's name in `fs.toml` (`fasteners`).
- `version`: `1.2.0`, or a test release's name.
- `partFiles`: the release's folder in the parts cache, as today.
- `frontend`: the frontend document's id. A set without one names the
  document it was released to.
- `source`: the document and version inserts derive from.
- `studios`: by key, each studio's:
    - name, feature, and mate connector ids, as the manifest holds them now;
    - `frontendElementId`: its tab in the frontend;
    - `elementId` and `microversionId`: its tab in `source`;
    - its configuration, as Onshape stores it;
    - its records.
- `catalog`: the manifest less its studios, as today.
- `renderSource`: the render source, inline.

`source` differs from `frontend` only on staging and for test releases. See
[Where a release points](#where-a-release-points).

`fs` reads each studio's configuration back from `source` once per release
(one call per studio). The app parses it with the parser a load uses, so a
parameter is the same whichever path made it.

## Where a release points

Inserting needs an Onshape version. A soft release doesn't version the
frontend, since people inserting from it directly would get it. So each
environment points at a different document:

| Release               | Versions                     | Posts to   | `source`               |
| --------------------- | ---------------------------- | ---------- | ---------------------- |
| Soft, on `staging`    | the backend, and the library | staging    | the library's version  |
| Hard, `fs publish`    | the frontend                 | production | the frontend's version |
| Test, from any branch | the backend, and the library | named app  | the library's version  |

The library is `library` in `fs.toml`, the FRCDesignLib test document. Every
set, FRC's and FTC's, shares it. Nobody inserts from it, so how often it is
versioned doesn't matter. Its own hand-made parts, for demo mode and the seed,
stay.

`fs` finds a studio's tab in the library as it finds one in a frontend: by the
location its definition records for that document. Two sets' studios share
names (FRC's and FTC's `Screw`), so it never finds one by name there.

## Storage

**D1** `part_releases`, one row per set: the last record posted to this
environment, less its studios. Replaced by each post. It takes the place of
`generated_sets`: Auto Assembly reads a set's `catalog` here.

**D1** `part_release_studios`, one row per set and studio key: the studio as
the record holds it, configuration and records included. Replaced with its
set's row. A placement reads it, so a group added later gets the set without
a post.

**D1** `insertables.part_set` and `insertables.studio_key`: the set and studio a
placed insertable is, null for a hand-made one. They replace
`insertables.is_generated`, which the API still sends, as
`part_set !== null`. Unique per group.

A placed insertable's `document_id`, `version_id`, `element_id` and
`microversion_id` are its studio's in `source`. Its records, metadata and
parameters are stored as any indexed insertable's are.

**R2** `PARTS` `<release>/source.json`: the render source, written by the post
rather than copied by a load. Nothing else in the parts cache changes.

## Flows

### Releasing

1. `fs release`, `fs publish` or a test release builds the studios in
   Onshape, as today. It writes no manifest or render-source tab.
2. It reads each studio's configuration back from `source`.
3. It posts the record to the app, with that app's `PART_RELEASE_TOKEN`.
4. The app checks the token and the record, then writes `part_releases`,
   `part_release_studios` and the render source.
5. It starts a placement load of each group whose document is the record's
   `frontend`, in every library.

The Onshape workflow posts to staging after each soft release, and to
production after `fs publish`. It holds both apps' tokens.

`fs post SET --to <app>` posts a set's current release again, rebuilt from its
version: for a post that failed, or an environment that missed one.

### Placing

A placement load runs the load workflow for one group, in a mode that only
places. It calls Onshape for nothing.

1. Read every `part_release_studios` row whose set's `frontend` is the
   group's document.
2. For each, upsert the insertable by group, set and studio key. Its id
   stays across releases, so favorites, recents and analytics carry over.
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

## Invariants

- A placed insertable is written only by placement. A load never reads,
  probes or writes a tab a release names.
- A placed insertable's tab, version, configuration, records and part files
  all come from one record, so they describe the same part.
- Each environment holds one release per set: the last posted.
- Production's records point at frontend versions, and only `fs publish`
  posts there. Staging's point at library versions.
- The app calls Onshape for nothing about a released set. Its renders come
  from the render source, as today.
- The release endpoint accepts only the environment's `PART_RELEASE_TOKEN`.
  The token grants nothing else.
- A set appears in every group of its frontend document, and in no other.

## Failure and recovery

| What goes wrong                   | What it looks like                       | What puts it right         |
| --------------------------------- | ---------------------------------------- | -------------------------- |
| A post fails after the release    | The app shows the previous release       | `fs post SET --to <app>`   |
| No group of the frontend document | The set is stored, shown nowhere         | Adding the group places it |
| Invalid record                    | The post answers 400, and stores nothing | Fix `fs`, then `fs post`   |
| A placement load fails            | That group keeps its previous studios    | Reload the group           |

## Decisions

**A post, not a load.** The record is everything the app needs, computed by
`fs` before it touches the frontend. Reading it back from Onshape costs calls
on every environment, and can only lag `fs`.

**The library as staging's document.** A soft release can't version the
frontend, because ConfigLib's users insert from it directly. One shared
document serves every set, since only the app inserts from it.

**Placement by frontend document, not by configuration.** Every group already
pairs a set with the hand-made parts of its document. Naming groups in
`fs.toml` would repeat that, and drift from what admins arrange.

**A token, not an admin session.** Posts come from CI and from `fs`, which
hold no browser session. The token can only post releases.

**No analytics event.** Posting a release isn't something a person does in the
app. Uses of placed parts are recorded as any part's are.

## Building it

Each step is a pull request, and leaves every environment working.

1. **`fs` records.** `fs release`, `fs publish` and test releases also write
   the record to a file. A soft release also builds into the library and
   versions it. `fs post` exists, writing to a file only. The manifest tabs
   are still written.
2. **The endpoint and placement.** The tables, `PART_RELEASE_TOKEN`, the
   endpoint, and placement loads. A load skips released tabs only for sets
   with a stored release, and keeps reading manifests for the rest. Placement
   adopts an existing generated insertable on the group's
   `frontendElementId`, keeping its id.
3. **Post.** The Onshape workflow posts after each soft release and publish.
   Run `fs post` for each released set against staging and production.
4. **Remove the old path.** The load's manifest branch, `generated_sets`,
   `insertables.is_generated` and the adoption go. `fs` stops writing the
   manifest and render-source tabs, and deletes them at each set's next
   release. [generated-parts.md](./generated-parts.md) takes this document in.

## Open questions

- **Previews.** Whether a Preview gets staging's `PART_RELEASE_TOKEN` or its
  own, and whether the seed copies staging's releases or posts its own.
- **The FeatureScripts tab.** Its `featurescripts.json` is the same round trip
  through Onshape. It could move to a post the same way, later.
