# FeatureScripts

## Purpose

A tab of the app, beside the libraries, that lists the released FeatureScripts
in the public frontend document (`frontend` in `fs.toml`),
grouped by category, such as Lightening or Parts. It shows each one by its icon and name, lets a
signed-in person save it, opens it onto
its example's thumbnail as a hero image, adds its feature to the
open Part Studio in one click, opens its Feature Studio or its source on
GitHub, and takes feedback on it, as a part's **Report an issue** does. A
library part an admin links to a released feature points at that feature
from its insert menu. What it
knows of each feature comes from its release record, which `fs` posts to the
app ([releases.md](./releases.md)). A released feature is added from its
record's `source`, and shows the example its record names. Its category and
place come from `src/backend/features/featurescripts/categories.ts`, in the
app's own source. A feature with no stored release isn't listed. The app reads
Onshape for none of it.

It is its own area, not a library. A library is many documents of parts,
curated by an admin team, with configurations, and is measured in uses of
parts. FeatureScripts are one document, released by the owner with `fs release`,
with no configurations, and are measured in features added. They share the
infrastructure underneath, and none of the library's
tables, metrics or pages.

It is not:

- **Documentation.** A feature shows its own `"Feature Type Description"`,
  without its credit line, and a few tips on what people miss. Documentation in
  the app is a later project, and `featurescripts.description` is where it would
  hang from.
- **The custom toolbar.** Onshape refuses every toolbar call from the app's
  token ([ONSHAPE.md](../ONSHAPE.md#custom-toolbar)), so the app adds a feature
  to a Part Studio rather than a tool to someone's toolbar.
- **Beta releases.** Only `frontend`'s records are taken, never `frontend_beta`'s.
- **Assembly features.** Every released feature is a Part Studio feature.

## Invariants

- A feature is added from a version, never from a workspace, so what's added
  is what was released: its record's `source`.
- The list is the records not deprecated. The app calls Onshape for none of
  it.
- An example is in code, and its record brings its pictures alone, or it is a
  Part Studio in the **frontend**, found by `findExample` alone,
  and named by the feature's record. A `branch` record keeps the example the
  row shows.
- An icon is stored under its SVG's hash, so its url never changes and one
  stored is never rewritten.
- The credit line is never shown: `fs release` cuts it before writing the
  description.
- An icon is only ever shown as an image, never inlined into the page.
- An example's thumbnail is stored under the example's element and
  microversion, or for one in code the feature's own element and the pictures'
  hash, and is live while a `featurescripts` row names it.
- A feature's dialog is only ever shown in a sandboxed frame, as its page has a
  script and Onshape's styles. It sets nothing in Onshape.
- A feature add is never a use: it writes no library rollup, and a use never
  writes a FeatureScripts rollup.
- A feature add is recorded once, in the background, after Onshape accepted
  it.
- A feature's category and place are its `categories.ts` entry's; nothing
  else sets them.
- A part suggests at most one feature, and only one with a `featurescripts`
  row: the foreign key clears a link when its row is deleted.
- Only an editor sets a part's suggestion, and no load writes it.
- Favorites are a person's own: every favorite route answers for the caller
  alone, and the list is never cached.
- Only the owner shows or hides a feature, and no record writes
  `is_visible`, so a choice outlasts every release. Hiding
  one bumps the cache version, so no cached list still shows it.

## Decisions

- **Records, not tabs.** `fs` posts each release to the app
  ([releases.md](./releases.md)), so the app reads none of what `fs` writes.
  A feature with no record isn't listed: every released feature has one.
- **Each feature carries its source.** Staging adds a feature from the
  backend's version, and production from the frontend's. So the version is the row's, not the
  document's, and **Get FeatureScript** opens what a Part Studio adds.
- **Icons by hash.** A record brings its icon's SVG, not a tab. Its hash names
  it, so the same icon is stored once, and a changed one gets a new url
  without a version to key it by.
- **The arrangement is in source.** Onshape's API can't make folders or
  reorder tabs ([ONSHAPE.md](../ONSHAPE.md#documents-workspaces-versions-and-microversions)), so folders couldn't be
  kept from code. `categories.ts` is reviewed like any change and needs no
  load: a category is a message, so its name is translated as the rest are.
- **Tips are in source.** They are the app's own messages, by the feature's type
  (`tips.ts` in the frontend), so they are reviewed and translated as the rest
  are, and rewording one needs no release. Each is a line over pictures, which
  `npm run tips` draws from the features themselves, as it does the dialog a
  parameter named in one shows on hover. They describe the latest release, so
  one about a new option waits for it.
- **Dialogs are built with the app, not in the record.** `fs audit`'s page
  already draws a feature's dialog from its source, so the build draws each
  released feature's (`scripts/featurescript-dialogs.ts`), with no release to
  wait for. It's of the source the app was built from, so like a tip, it can be
  ahead of a release not made yet.
- **The example in the record.** `fs` already reads the frontend to find the
  example, so it renders the thumbnails and posts them. The app calls Onshape
  for nothing, and has no load to run, claim or report.
- **Examples in code.** A Part Studio per feature is upkeep by hand, and a
  release waits for it. A scene beside the feature is reviewed with it, tested,
  and drawn offline by `fs`. The app then has no example to open, which matters
  less than its picture. The Part Studios stay for features not moved yet.
- **A thumbnail is never required.** A first release makes its example empty,
  to be modeled before it is hard, so its picture is worth nothing yet. The
  feature is listed without one, and `fs publish` brings the modeled one.
- **Its own area, on shared plumbing.** A library's tables, metrics and pages
  assume parts: configurations, admin teams, uses. FeatureScripts are measured
  and shown differently, so they get their own tables, event and pages, and the
  plumbing both need is made generic once rather than built twice.
- **Examples found by name and place.** An example is named for its feature,
  and one shared by several sits after them in their folder; the owner sets
  both by hand in Onshape. Each release finds it again, so a remade or swapped
  example needs no id written down anywhere.
- **Added at defaults, then opened.** The API can add a feature only whole,
  so it is added at its defaults, failing until its selections are made, and
  the client then opens its dialog with `openFeatureDialog`, which leaves the
  person where clicking the feature in Onshape's toolbar would.
- **A suggestion is an admin's setting, linked to the feature.** Which parts
  a feature replaces is a judgment about the library, like its other admin
  settings. A foreign key, not the feature's type, so deprecating a feature
  takes its links with it rather than leaving names nothing resolves.
- **Suggested, not converted.** The library parts a feature makes stay as
  they are, modeled by hand. The callout points at the feature instead of
  backing those parts with it.
- **Hiding keeps saves.** A hidden feature's saves are left out of the
  list while it is hidden, so showing it again loses nothing. A library's hide
  does the same. A new feature starts shown: a
  release is already reviewed in its pull request.

## Open questions

Each wants a check from the testbench before building on it, and an entry in
[ONSHAPE.md](../ONSHAPE.md) once answered:

- Whether `POST /partstudios/.../features` accepts a custom feature with no
  parameters, filling its defaults, as it does for std features.
- Whether adding a feature this way puts it in the document's or the user's
  toolbar.
- That `openFeatureDialog` opens a custom feature added at its defaults, as it
  does a derive.
