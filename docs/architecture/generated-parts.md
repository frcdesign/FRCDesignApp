# Generated parts

## Purpose

Library parts that FeatureScript generates. Each is a Part Studio in a library
document, holding one feature that builds the part and sets its properties.
`fs release` writes the Part Studio's
configuration and the feature's data from one definition. The library's
fasteners (screws, washers and nuts) are the first.

They're ordinary insertables in ordinary groups, so browsing, search,
saved parts, thumbnails and the insert menu treat them like any other part. Only
their source differs: each is placed from the set's release record, which
`fs` posts to the app, rather than loaded from Onshape. So they have no
indexing limit and no admin indexing controls. A load leaves the tabs a
release names alone ([releases.md](./releases.md)).

Parts modeled by hand aren't generated, whatever their configuration.

## Invariants

- A generated part's records are its release record's, never probed: one per
  configuration.
- A generated part's configuration and its records come from the same record,
  so placement takes the records without comparing them to the configuration.
- A generated part's indexing isn't configurable: the indexing routes refuse it
  (400), and placement ignores its stored settings.
- A generated part is visible from its first placement and can't be hidden: the
  visibility route refuses it (400). Only replacing it hides it.
- A generated studio holds one feature, the set's, which makes exactly one mate
  connector: insert and fasten names it by that feature's id.
- A set's catalog is its last stored release's.
- A generated part's name is its record's, whatever its tab is named.
- No Onshape call is made for a generated part's files: its thumbnails, STEP
  files and metadata come from the parts cache, or a render.
- A generated part's files are rendered from its release's render source, by
  `fs/src/cli/render-part.ts` at `RENDERER_VERSION`, and keyed by both.
- A configuration its feature refuses has no files: nothing is cached or
  uploaded for it. Its error, and the model of what's wrong, live only in the
  browser that rendered it. They're the person's to fix, so they're never
  reported as a render failure.
- What a feature says of a configuration is shown in its own words, from its
  FeatureScript, not from the app's messages.
- A cached file is written once: the first write of a key wins, and nothing
  overwrites it.
- Every renderer draws on a transparent background, the part fitted to its
  outline. Anything that changes a render bumps `RENDERER_VERSION`.
- Only a signed-in user, with a ticket the Worker signed for that key, or the
  renderer Container, writes the parts cache.
- A file under a renderer version is that renderer's: a browser or Container
  running another writes nothing.
- A list row is one record, and picking it sets the menu's selection to that
  record's. The list's columns are its studio's list parameters, Vendor first
  and the rest in Onshape's order.
- A list too long to show is split into groups first. Common groups are those
  holding a part its record calls common, never one the app picks.
- The hidden parameters settle every pick, so List and Configure insert the
  same selection for the same row.

## Decisions

- **The record names each feature's mate connector.** A fasten mate names a
  mate connector a feature made `<featureId>.<id>`, and Onshape's API shows no
  such connector. So the record says the id each feature gives it.
- **Named by the record, not the tab.** A release finds a studio's tab by its
  key and leaves the tab's name as it is, so renaming a part needs nothing done
  in Onshape. The tab's name can then lag behind, and the app shows the
  record's.
- **Its groups come from the record.** Onshape's configurations have no groups,
  so the record says which parameters share a heading in the insert menu. They
  only lay it out: a selection, its key and Onshape never see them.
- **`fs audit` shows the real insert menu.** `src/frontend/part-preview` mounts
  it over a checkout's part sets, answering its requests in the page, so a
  request the menu needs before it shows has to be answered there too.
- **No check of the configuration against the records.** `fs release`
  writes both in one record, so they can't disagree.
- **In the library's documents, not a library of their own.** Generated parts
  are found, saved and inserted like any part, so they share all of it.
- **Posted, not synced or evaluated.** Onshape's FeatureScript evaluation only
  sees std, so the app can't ask the feature for its table. Posted by `fs`,
  the records need no app deploy, and a new part set needs no app change.
- **The catalog is stored with the release.** What Auto Assembly offers is the
  last release posted, with no load.
- **Rendered by the app's own renderer, never Onshape.** The files are what
  `fs render` draws from the release's FeatureScripts. A part looks and
  measures the same everywhere, and costs no API calls.
- **A Worker doesn't render.** The browser renders on demand, and a Container
  fills gaps. Whether brepkit fits a Worker is untested.
- **Signed out renders, but doesn't upload.** The render needs nothing of
  Onshape, so a signed-out preview shows the configuration picked, and a
  signed-out download saves the file drawn ([download.md](./download.md)). An
  upload writes a file nobody can replace, so it takes a signed-in writer.
- **Browser uploads are trusted.** A ticket names the exact key, and the Worker
  signs it. The server checks the session, the hash and the file's kind. A bad
  upload can only fill a key nobody had rendered, and the first write wins.
- **One cache per environment.** No environment writes another's, and a
  Preview's goes with it.
- **The render source rides in the record.** Each environment gets the exact
  release without another's credentials. Std is in it, so a std update can't
  change an old release's renders.
- **brepkit, not OpenCascade.** It builds parts several times faster. At 14 MB,
  5 MB compressed, it's a static asset like any other, where opencascade.js is
  50 MB. brepkit is young, so its version is pinned, and the tests read its
  STEP files back with OpenCascade.
- **A part that can't be modeled exactly fails.** brepkit falls back to a
  triangle mesh where two surfaces only just touch. `Solids` makes that an
  error, so a STEP file always holds real surfaces.
- **Many round holes are written into the solid, not cut.** A tube has hundreds, and a
  boolean tries each on every face, for seconds. `punched.ts` only makes those straight
  through flat faces and clear of everything else. The rest are cut.
- **brepkit is AGPL-3.0.** An app serving it has to offer its users the app's
  source, so the repository stays public.
