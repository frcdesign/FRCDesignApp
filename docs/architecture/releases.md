# Releases

## Purpose

How the app learns what `fs` released: a part set's parts, and a
FeatureScript. `fs` sends each release to the app directly. The app never
reads it back from Onshape.

How it fits together:

- `fs` posts a **release record** to each environment's app.
- The app stores it. A part set's studios are **placed** into the groups of
  its frontend document, beside the parts admins model by hand. A
  FeatureScript is listed in the FeatureScripts tab.
- A load **skips** every tab a release names. It reads from Onshape only the
  parts people make by hand. FeatureScripts have no load at all.
- A contributor tests a branch in a **document of their own**. A Preview's
  Push FeatureScripts writes the branch there, builds its part sets, versions
  it, and places them in a group of the Preview's library.
- **Emulate Onshape** answers for a fake document outside production. See
  [environments.md](./environments.md).

The released tabs stay in Onshape. Inserting a part and adding a feature need
a version to derive from, and people use ConfigLib's and the FeatureScripts
frontend documents directly.

It is not a way to edit a release from the app.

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

**A Preview** uses the contributor's own document.

## Invariants

- A load never reads, probes or writes a tab a release names. Only a record
  and placement write what a release describes.
- Everything a placed insertable describes comes from one record: its tab,
  version, configuration, records and part files.
- Each environment holds one record per set or feature and track: the
  newest. A record older than the one stored is refused.
- Production's records point at frontend versions, and only `fs publish`
  posts there, once the commit it runs at is deployed: an older app drops the
  fields it doesn't know. Staging's point at backend versions.
- Only the Onshape workflow on `staging` and `main` writes the backend. A
  branch writes only its contributor's document.
- `fs` never merges a workspace, in any document.
- A part cut to a new tab keeps its insertable, so its saved parts stay, and its
  usage moves with it. Its record names its former tabs, which stay known as it.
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

## Decisions

**A post, not a load.** A record is everything the app needs, computed by `fs`
before it touches the frontend. Reading it back from Onshape costs calls in
every environment, and can only lag `fs`.

**What people make by hand stays in Onshape.** Hand-made parts are modeled in
Onshape, where people browse them too. So are the examples not yet in code:
`fs` reads one at each release, and posts it in the record. The FeatureScripts tab's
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

**Emulation over demo mode.** Demo mode depends on a public document someone
keeps, and only shows its reads. A generated document needs no document in
Onshape, shows writes too, and changes with the code: a new endpoint or field
is a function, not a recording to make again with the owner's calls. Production is for people's own documents,
so it emulates nothing.

**No analytics event.** Posting a release isn't something a person does in the
app. Uses of placed parts, and adds of features, are recorded as now.
