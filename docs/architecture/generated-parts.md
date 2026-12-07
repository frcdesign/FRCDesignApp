# Generated parts

## Purpose

Library parts that FeatureScript generates. Each is a Part Studio in a library
document, holding one feature that builds the part and sets its properties.
`fs release` writes the Part Studio's
configuration and the feature's data from one definition. The library's
fasteners (screws, washers and nuts) are the first.

They're ordinary insertables in ordinary groups, so browsing, search,
favorites, thumbnails and the insert menu treat them like any other part. Only
the source of their records differs: a load reads them from the manifest
`fs release` writes beside the Part Studios, rather than asking Onshape about
each configuration. So they have no indexing limit and no admin indexing
controls. A set whose release record has been posted is placed from that
record instead, and a load leaves its tabs and manifest alone (see
[releases.md](./releases.md)).

Parts modeled by hand aren't generated, whatever their configuration.

## Code map

| Path                                                             | Role                                                                                                             |
| ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `src/backend/features/generated-parts/manifest.ts`               | The released manifest: `findManifestTabs`, `parseManifest`, `generatedTabs`, `releasedStudio`, `releasedCatalog` |
| `src/backend/features/generated-parts/store.ts`                  | `saveGeneratedSet`, `getGeneratedSet`, `generatedFeatures`: the stored catalogs                                  |
| `src/backend/features/generated-parts/records.ts`                | `generatedConfiguration`: a studio's records as a load stores them                                               |
| `src/backend/features/generated-parts/render-contract.ts`        | The parts cache's keys, `RENDERER_VERSION`, and the ticket and upload contract; client-safe                      |
| `src/backend/features/generated-parts/parts-cache.ts`            | `cachedConfigurations`, `missingKinds`, `putPartFile`, `serveCachedFile`, `cachedMetadata`                       |
| `src/backend/features/generated-parts/generated-part.ts`         | `generatedPartOf`: an insertable's release and studio                                                            |
| `src/backend/features/generated-parts/render-routes.ts`          | Render tickets, uploads, and the render source and OpenCascade served from the cache                             |
| `src/backend/features/generated-parts/render-ticket.ts`          | `signTicket`, `verifyTicket`, `spendTicket`                                                                      |
| `src/backend/features/generated-parts/renderer-container.ts`     | `PartRenderer`, the Durable Object running the renderer Container; `queueRenders`                                |
| `containers/renderer/`                                           | The renderer Container's image and server                                                                        |
| `src/frontend/features/generated-parts/renderer.ts`              | `renderMissing`: the browser's render, kept in Cache Storage and uploaded                                        |
| `src/frontend/features/generated-parts/render-worker.ts`         | The Web Worker running the renderer                                                                              |
| `fs/src/cli/render-part.ts`                                      | The renderer every renderer runs: `renderPart`, `sourceEvaluator`, `RENDERER_VERSION`                            |
| `fs/src/cli/render-source.ts`                                    | `renderSource`: what `fs release` writes beside a release's manifests                                            |
| `src/backend/features/mass-analysis/generated-mass.ts`           | `withGeneratedMasses`: a generated part's mass from its render                                                   |
| `src/backend/lib/onshape/endpoints/blob-elements.ts`             | `getBlobText`: a file tab's contents                                                                             |
| `src/backend/features/load/load-group.ts`                        | `readGeneratedTabsStep`: which tabs the version's manifests name, storing each's catalog                         |
| `src/backend/features/load/load-insertable.ts`                   | `probeInsertable`: a generated tab's records come from `generatedConfiguration`                                  |
| `src/backend/features/generated-parts/studios.ts`                | `StudioLocation`; client-safe                                                                                    |
| `src/frontend/components/generated-badge.tsx`                    | `GeneratedBadge`: the FeatureScript mark, blue, in the build status card's header                                |
| `src/frontend/features/build-status/components/build-status.tsx` | Leaves out the configuration section for a generated part, which indexes every configuration                     |

Each set's definition is a TypeScript module beside its FeatureScript. For the fasteners it's
`featurescripts/fasteners/fastenerTables.ts`, which writes three things from
one list of records:

- the FeatureScript's tables;
- each Part Studio's configuration;
- the manifest, with one record per configuration.

Each release writes the manifest into the library document as a file tab named
`<set>.parts.json` (`fasteners.parts.json`). For each studio it names:

- its tab (`elementId`);
- its name (`name`), which the app shows in place of the tab's;
- its feature;
- the id the feature gives its mate connector (`mateConnector`), and a
  second on its top where it has one (`topMateConnector`, a washer's);
- its records.

The manifest also names `partFiles`, the release's folder in the parts cache
(`<set>/v<version>`, or a test release's `test/<set>/<branch>-<commit>`), and
`renderSource`, the file tab beside it holding the release's render source.
The rest of the manifest is the set's catalog, which Auto Assembly reads.

### Rendering, and the parts cache

Nothing about a generated part's files comes from Onshape: not its
thumbnails, its STEP files, or the facts the app reads about it, like its mass.
Each is rendered by `fs render`'s renderer (`fs/src/cli/render-part.ts`), from
the FeatureScripts of the release the manifest names:

- **The render source.** `fs release` records every file building each studio's
  default reads, std's included, with each studio's inputs, and writes them
  beside the manifests as `<set>.render.json`. A load copies it into the parts
  cache once. A render anywhere builds from it alone, so it builds what the
  release built.
- **The parts cache.** `PARTS` is each environment's own bucket: production's,
  staging's, and each Preview's. A configuration's files are keyed by release,
  renderer version, studio and configuration key
  (`partFileCacheKey`): `<release>/r<RENDERER_VERSION>/<studio>/<key>.<kind>`,
  the kinds `300x300`, `70x40`, `step` and `json`. A new renderer version never
  serves an old one's files.
- **The browser renders what the cache lacks.** A thumbnail miss or a
  download of a generated part asks for a render ticket, renders in a Web
  Worker, keeps the files in Cache Storage and uploads them.
- **The renderer Container fills gaps.** A Worker can't hold OpenCascade, so a
  Container runs the renderer under Node, behind the `PartRenderer` Durable
  Object, which writes the cache.

OpenCascade's WebAssembly is 50 MB, over a static asset's 25 MiB limit. The
deploy uploads it to the parts cache (`opencascadeKey`), and the Worker serves
it with an immutable cache header.

A load copies each configuration's files into `BLOB` under the keys the app
serves them from (`serveCachedFile`):

- its thumbnails, as [thumbnails.md](./thumbnails.md) keys them;
- its STEP file, under `exports/`.

## Storage

**D1** `insertables.part_set` and `insertables.studio_key` — the set and
studio a generated Part Studio is; null for one modeled by hand. Written by
each load and each placement, unique per group. The API sends `isGenerated`
as `part_set !== null`.

The records themselves are stored as any indexed insertable's are: the
default's in `insertables.part_metadata`, the rest in `configurations.records`.

**D1** `generated_sets` — one row per library and set, holding what a load
can't store on the set's insertables:

- `catalog`: the manifest less its studios. Auto Assembly sizes fasteners by
  it (screw lengths, nut heights, washer thicknesses), checked against its
  `catalogSchema`.
- `features`: each studio's tab, feature type and mate connector ids, by its key
  (`GeneratedFeature`). Auto Assembly finds each kind's insertable by its tab,
  and insert and fasten finds the mate connector in any Part Studio using the
  feature.
- `group_id`: the group it was read from, so it's deleted with the group.

Replaced by each load of the group releasing it. The studios' records aren't
kept here: a load reads them from the version it loads, in Onshape.

**R2** `PARTS`, the parts cache, one bucket per environment
(`frc-design-app-parts`, `-staging`, `-dev`, and `frc-design-app-preview-<name>-parts`):

- `<release>/source.json`: the release's render source, copied by a load.
- `<release>/r<renderer>/<studio>/<key>.<kind>`: a configuration's files. Each
  is written once and never overwritten; custom metadata `uploader` names who
  wrote it (a user id, or `container`).
- `renderer/opencascade.full.<version>.wasm`: uploaded by each deploy.

Nothing expires: a release's files never change.

**KV** `render-ticket` (`kvStore`): each kind of file a render ticket has
uploaded, by `<ticket id>:<kind>`, for the ticket's 15 minutes.

**Cache Storage** `generated-parts`, in each browser: the files it rendered,
kept so a failed upload needn't render again.

## Flows

### Loading a generated tab

`loadGroup`, after reading the document's contents:

1. `findManifestTabs` finds the version's file tabs named `*.parts.json`,
   leaving out a set with a stored release, which placement writes. With
   none, no tab is generated, and the load goes on as for any document.
2. `readGeneratedTabsStep` downloads each (`getBlobText`, one call each),
   checks it (`parseManifest`), and stores its catalog and features in
   `generated_sets` (`releasedCatalog`, `saveGeneratedSet`). It returns only
   which tab is which set's studio (`generatedTabs`), since a step returns at
   most 1 MiB. An invalid manifest fails the group's load at once
   (`NonRetryableError`).
3. Each such tab's `InsertableTarget` carries its `generated` set and key, and
   is named as its manifest names it. A manifest without names leaves the
   tab's.
4. Each such tab's `InsertableTarget` carries its `generated` set and key, is
   named as its manifest names it, and carries the manifest's `partFiles` when
   present. A manifest without names leaves the tab's name unchanged.
5. `cacheRenderSource` copies the release's render source tab into the parts
   cache, unless it's there already: one Onshape call per release, per
   environment.

`probeInsertable`, after reading the tab's configuration (one Onshape call):

1. A tab with no `generated` loads as any tab.
2. `readReleasedStudioStep` downloads its manifest again (one call) and keeps
   its own studio (`releasedStudio`): its feature, mate connector and records.
   A studio that won't fit in a step fails the tab (`Manifest too large`).
3. The default configuration's record is its part metadata, every other
   configuration's is a record, and the records' vendors are its vendors. No
   configuration is probed, and `decideIndexing` isn't consulted.

Its parts aren't read: a generated studio makes exactly one part, never a
composite, which `fs render` checks. Its configuration parameters and fasten
info are, since they describe the Part Studio inserted into Onshape. The load
copies every configuration the parts cache holds to where the app serves it,
and points the insertable at its default thumbnail's urls, cached or not (see
[thumbnails.md](./thumbnails.md#generated-parts-thumbnails-during-a-load)).
It queues the configurations the cache lacks for the renderer Container.

### Rendering in the browser

1. A thumbnail miss, or a download answered `StepExportKind.RENDER`, calls
   `renderMissing` with the insertable and selection. Concurrent calls for one
   configuration share one render.
2. `POST /api/generated-parts/render-ticket`, signed in, answers the release,
   studio, choices and the kinds the cache lacks, with a ticket. It copies any
   kind cached since the load to where the app serves it.
3. With nothing missing, that's all. Otherwise the Web Worker loads
   OpenCascade (once, from `wasmUrl`) and the render source (once a release),
   and renders the configuration.
4. The files are kept in Cache Storage, then each missing kind is uploaded:
   `PUT /api/generated-parts/files/<kind>`, with the ticket and the body's
   SHA-256.
5. The server accepts an upload only when all of these hold:
    - the session is valid;
    - the ticket was signed by the Worker, hasn't expired, and hasn't been
      spent on this kind;
    - the hash matches the body;
    - the file is its kind: a PNG of the kind's size, a STEP file's header, or
      a JSON object, within 8 MiB.
6. It writes the cache, unless the key is there already, and copies the
   cached file to where the app serves it.

### Filling gaps with the renderer Container

`queueRenders` hands the configurations a load found missing to the
`PartRenderer` Durable Object named for the release. It works through them one
at a time, in the background:

1. It skips any configuration now cached.
2. It starts the Container and renders each one.
3. It writes the cache as `container`, and copies the files to where the app
   serves them.

A failed job is retried a few times, then dropped with a logged error; the
browser still renders it on demand. Previews bind no Container, so the browser
renders theirs.

Insert and fasten is always on for a generated tab. Every load sets it, and
the toggle refuses to change it (`refuseGenerated`). Its mate connector is the
one its feature makes, found by the feature's type (`generatedFeatures`, or
the tab's own studio before any set is stored). A fasten mate names it
`<featureId>.<mateConnector>`, since Onshape's API shows no mate connector a
feature makes (`parseFastenInfoFromPartStudio`). The FeatureScript tests check that each
generated feature makes exactly one.

A tab is loaded when its microversion changes, as any is. A release rebuilds
every studio, which changes each.

### Changing a generated part

1. Change the definition. The FeatureScript tests check the records against
   the configurations offered.
2. Try it in the FeatureScripts' backend document: `fs parts fasteners --test` builds
   each Part Studio as `<Part> (TEST)` in the branch's workspace.
3. To load it in a local app, release it to a document of your own:
   `fs parts fasteners --release --target <name or url>`. Add that document as
   a group of a local library and load it.
4. Release it from a release file on staging (`fs parts fasteners --release`).
   `fs` versions the backend document, points the library document's
   Feature Studio at that version, builds each Part Studio there, and writes
   the manifest beside them. The fasteners are a part set
   (`[parts.fasteners]`; see [parts.md](../featurescripts/parts.md)).
5. Version the library document in Onshape, then load the group. Auto Assembly
   reads the new catalog from that load, with no deploy.

### Indicator

The build status carries `isGenerated`. It puts `GeneratedBadge` beside the
part's name in the build status card, and hides the indexing section and the
insert and fasten switch. The library list's rows don't mark it.

## Invariants

- A generated tab's records are the manifest's, never probed: one per
  configuration, read from the manifest in the version the load reads.
- A generated tab's configuration and its records come from the same release,
  so a load takes the records without comparing them to the configuration.
- A generated part's indexing isn't configurable: the indexing routes refuse it
  (400), and the load ignores its stored settings.
- A generated studio holds one feature, the set's, which makes exactly one mate
  connector: insert and fasten names it by that feature's id.
- A set's stored catalog is the one released in the version its group last
  loaded.
- A generated part's name is its manifest's, whatever its tab is named.
- No Onshape call is made for a generated part's files: its thumbnails, STEP
  files and metadata come from the parts cache, or a render.
- A generated part's files are rendered from its release's render source, by
  `fs/src/cli/render-part.ts` at `RENDERER_VERSION`, and keyed by both.
- A cached file is written once: the first write of a key wins, and nothing
  overwrites it.
- Only a signed-in user, with a ticket the Worker signed for that key, or the
  renderer Container, writes the parts cache.

## Failure and recovery

| Failure                               | Result                                             | Recovery                                                  |
| ------------------------------------- | -------------------------------------------------- | --------------------------------------------------------- |
| Invalid manifest                      | The group's load fails, `LOAD_FAILED` on the group | Release the set again                                     |
| Failed to find manifest's part studio | That tab's load fails                              | Release the set again                                     |
| Manifest too large                    | That tab's load fails                              | Split what the step returns (records apart from the rest) |
| Catalog not one Auto Assembly reads   | Auto Assembly says no fasteners are loaded         | Release the set and deploy the app together               |
| A configuration not rendered yet      | Its thumbnail misses; the browser renders it       | Nothing: the render fills the cache                       |
| Missing render source                 | The group's load fails                             | Release the set again                                     |
| A configuration fails to build        | Its preview says it failed to regenerate           | Fix the part set's FeatureScript and release again        |
| Rendering isn't set up (no secret)    | Tickets answer 503; misses stay missing            | Set `RENDER_TICKET_SECRET`                                |

## Decisions

- **The manifest names each feature's mate connector.** A fasten mate names a
  mate connector a feature made `<featureId>.<id>`, and Onshape's API shows no
  such connector. So the manifest says the id each feature gives it.
- **Named by the manifest, not the tab.** A release finds a studio's tab by its
  key and leaves the tab's name as it is, so renaming a part needs nothing done
  in Onshape. The tab's name can then lag behind, and the app shows the
  manifest's.
- **No check of the configuration against the records.** `fs release`
  writes both in one release, and a load reads both from one version, so they can't
  disagree.
- **In the library's documents, not a library of their own.** Generated parts
  are found, favorited and inserted like any part, so they share all of it.
- **Released beside the tabs, not synced or evaluated.** Onshape's FeatureScript
  evaluation only sees std, so a load can't ask the feature for its table.
  Read from the version a load reads, the records need no app deploy, and a new
  part set needs no app change.
- **The catalog is stored at load.** What Auto Assembly offers is what the
  library loaded, so a release reaches it with the group's next load.
- **Rendered by the app's own renderer, never Onshape.** The files are what
  `fs render` draws from the release's FeatureScripts. A part looks and
  measures the same everywhere, and costs no API calls.
- **A Worker never renders.** OpenCascade's heap exceeds an isolate's 128 MB.
  The browser renders on demand, and a Container fills gaps.
- **Browser uploads are trusted.** A ticket names the exact key, and the Worker
  signs it. The server checks the session, the hash and the file's kind. A bad
  upload can only fill a key nobody had rendered, and the first write wins.
- **One cache per environment.** No environment writes another's, and a
  Preview's goes with it.
- **The render source rides in the library document.** A load reads it with
  the manifest, from the version it loads. Each environment gets the exact
  release without another's credentials. Std is in it, so a std update can't
  change an old release's renders.
- **OpenCascade from R2, not a custom build.** The full build is 50 MB, over a
  static asset's limit. A build of only the classes the renderer uses needs
  Emscripten, which the repo doesn't build with yet. Served immutably, it's
  downloaded once a browser either way.
- **Parameters and fasten info still come from Onshape.** They describe the
  Part Studio inserted into Onshape, not the part's files.
- **Its set and studio on the insertable, and the rest in `generated_sets`.**
  An insertable knows which studio of which set it is, so its files and its
  place in a release are found from it. What belongs to the whole set (its
  catalog, and which tab and feature each studio is) is stored once, with the
  set.

_Last reviewed: 2026-11-30_
