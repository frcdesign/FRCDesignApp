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

## Code map

| Path                                                                      | Role                                                                                                                   |
| ------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `src/backend/features/generated-parts/manifest.ts`                        | `parseRecords`, `GeneratedFeature`: a studio's records and feature, as its release holds them                          |
| `src/backend/features/generated-parts/records.ts`                         | `generatedConfiguration`: a studio's records as placement stores them                                                  |
| `src/backend/features/generated-parts/render-contract.ts`                 | The parts cache's keys, `RENDERER_VERSION`, and the ticket and upload contract; client-safe                            |
| `src/backend/features/generated-parts/parts-cache.ts`                     | `cachedConfigurations`, `missingKinds`, `putPartFile`, `serveCachedFile`, `cachedMetadata`                             |
| `src/backend/features/generated-parts/generated-part.ts`                  | `generatedPartOf`: an insertable's release and studio                                                                  |
| `src/backend/features/generated-parts/render-routes.ts`                   | Render tickets, uploads, and the render source and meshes served from the cache                                        |
| `src/backend/features/generated-parts/render-ticket.ts`                   | `signTicket`, `verifyTicket`, `spendTicket`                                                                            |
| `src/backend/features/generated-parts/renderer-container.ts`              | `PartRenderer`, the Durable Object running the renderer Container; `queueRenders`                                      |
| `containers/renderer/`                                                    | The renderer Container's image and server                                                                              |
| `src/frontend/features/generated-parts/renderer.ts`                       | `renderMissing`: the browser's render, kept in Cache Storage and uploaded when signed in                               |
| `src/frontend/features/generated-parts/queries.ts`                        | `useMeshQuery`: a configuration's model, rendered here on a miss                                                       |
| `src/frontend/features/generated-parts/components/part-model.tsx`         | `PartModel`, `PartModelPreview`: the model in place of the large thumbnail                                             |
| `src/frontend/features/generated-parts/components/part-viewer.tsx`        | `PartViewer`: the three.js viewer, loaded with the first model shown                                                   |
| `src/frontend/features/generated-parts/worker-client.ts`                  | `renderInWorker`: the shared worker, replaced after a crash                                                            |
| `src/frontend/features/generated-parts/catalog.ts`                        | `toCatalog`, `searchCatalogRows`, `chosenRows`, `optionCounts`, `catalogCategories`: a studio's configurations as rows |
| `src/frontend/features/generated-parts/components/configuration-list.tsx` | `ConfigurationList`: the insert menu's List, on `@mantine/data-grid`                                                   |
| `src/frontend/features/insert/insert-menu-size.ts`                        | `offersList`, `insertMenuSize`: which parts offer List, and the menu's width for each view                             |
| `src/frontend/features/generated-parts/render-worker.ts`                  | The Web Worker running the renderer; `load-kernel.ts` loads brepkit for it                                             |
| `fs/src/cli/render-part.ts`                                               | The renderer every renderer runs: `renderPart`, `sourceEvaluator`, `RENDERER_VERSION`                                  |
| `fs/src/cli/render-source.ts`                                             | `renderSource`: the render source a release record carries                                                             |
| `fs/src/cli/page-mesh.ts`                                                 | `pageMesh`: the `mesh` file, as the fs parts viewer loads it too                                                       |
| `src/backend/features/mass-analysis/generated-mass.ts`                    | `withGeneratedMasses`: a generated part's mass from its render, at its default color                                   |
| `src/backend/features/releases/place.ts`                                  | `placeReleasedSets`: each studio placed from its set's release record                                                  |
| `src/backend/features/load/load-insertable.ts`                            | `cachePartFilesSteps`: a placed studio's files, copied from the parts cache                                            |
| `src/backend/features/generated-parts/studios.ts`                         | `StudioLocation`; client-safe                                                                                          |
| `src/frontend/components/generated-badge.tsx`                             | `GeneratedBadge`: the FeatureScript mark, blue, in the build status card's header                                      |
| `src/frontend/features/build-status/components/build-status.tsx`          | Leaves out the configuration section for a generated part, which indexes every configuration                           |

Each set's definition is a TypeScript module beside its FeatureScript. For the fasteners it's
`featurescripts/fasteners/fastenerTables.ts`, which writes three things from
one list of records:

- the FeatureScript's tables;
- each Part Studio's configuration;
- the release record's studios, with one record per configuration.

Each release posts its record to the app ([releases.md](./releases.md#a-part-sets)).
For each studio it names:

- its tab in the source document (`elementId`) and the frontend's (`frontendElementId`);
- its name (`name`), which the app shows in place of the tab's;
- its feature;
- the id the feature gives its mate connector (`mateConnector`), and a
  second on its top where it has one (`topMateConnector`, a washer's);
- its records.

The record also names `partFiles`, the release's folder in the parts cache
(`<set>/v<version>`, or a branch push's `branch/<set>/<branch>-<commit>`), and
carries its render source. Its `catalog` is what Auto Assembly reads.

### Rendering, and the parts cache

Nothing about a generated part's files comes from Onshape: not its
thumbnails, its STEP files, or the facts the app reads about it, like its mass.
Each is rendered by `fs render`'s renderer (`fs/src/cli/render-part.ts`), from
the FeatureScripts of the release the record names:

- **The render source.** `fs release` records every file building each studio's
  default reads, std's included, with each studio's inputs, in the release
  record. The app writes it into the parts cache when it stores the record. A render anywhere builds from it alone, so it builds what the
  release built.
- **The parts cache.** `PARTS` is each environment's own bucket: production's,
  staging's, and each Preview's. A configuration's files are keyed by release,
  renderer version, studio and configuration key
  (`partFileCacheKey`): `<release>/r<RENDERER_VERSION>/<studio>/<key>.<kind>`,
  the kinds `300x300`, `70x40`, `step`, `json` and `mesh`. A new renderer version never
  serves an old one's files.
- **The browser renders what the cache lacks.** A thumbnail miss or a
  download of a generated part asks for a render ticket, renders in a Web
  Worker, keeps the files in Cache Storage and uploads them.
- **The renderer Container fills gaps.** A Container runs the renderer under Node, behind the `PartRenderer` Durable
  Object, which writes the cache.

The `mesh` file is the part's mesh as `pageMesh` encodes it. `meshPart`
meshes it fine enough to zoom into, at tens of kilobytes gzipped for a
fastener. The thumbnails are drawn from the same mesh, so writing it costs a
render a few milliseconds. It isn't copied into `BLOB`:
`GET /api/generated-parts/mesh` serves it from the parts cache, at the url a
render ticket names (`meshUrl`).

### Turning the model

A generated part's hover card and insert preview show its model in place of
the large thumbnail:

1. Opening either calls `loadMesh`, which asks for a render ticket like any
   render. It shares a running render of that configuration.
2. A browser that rendered the configuration reads the `mesh` file it kept.
   Otherwise it fetches the ticket's `meshUrl`.
3. The thumbnail shows until the model is drawn. `PartViewer` opens from the
   thumbnail's view, fitted the same way, so the swap doesn't move the part.
   In the insert preview it draws across the whole card, so a zoomed model
   reaches the card's edges.
4. Dragging turns the model, and scrolling zooms it. A 360 mark in the
   frame's bottom-right corner says it turns. A spinner takes its place while
   the next configuration loads. The model is drawn only when it moves.

The thumbnail stays where the mesh fails to load, where three.js fails to
load, and where the browser has no WebGL 2. Rows keep their small thumbnails.

The renderer models parts with brepkit, 14 MB of WebAssembly. It's a static
asset of the app, named by its hash, which the Web Worker loads on its first
render (`loadKernel`).

Placement copies each configuration's files into `BLOB` under the keys the app
serves them from (`serveCachedFile`):

- its thumbnails, as [thumbnails.md](./thumbnails.md) keys them;
- its STEP file, under `exports/`.

## Storage

**D1** `insertables.part_set` and `insertables.studio_key` — the set and
studio a generated Part Studio is; null for one modeled by hand. Written by
each placement, unique per group. The API sends `isGenerated`
as `part_set !== null`.

The records themselves are stored as any indexed insertable's are: the
default's in `insertables.part_metadata`, the rest in `configurations.records`.

A set's catalog and each studio's feature are its release's, in `releases`
and `release_studios` ([releases.md](./releases.md#storage)). Auto Assembly
sizes fasteners by the catalog, checked against its `catalogSchema`. Insert
and fasten finds a studio's mate connector by its feature
(`releasedStudioFeatures`).

**R2** `PARTS`, the parts cache, one bucket per environment
(`frc-design-app-parts`, `-staging`, `-dev`, and `frc-design-app-preview-<name>-parts`):

- `<release>/source.json`: the release's render source, written with its record.
- `<release>/r<renderer>/<studio>/<key>.<kind>`: a configuration's files. Each
  is written once and never overwritten; custom metadata `uploader` names who
  wrote it (a user id, or `container`).

Nothing expires: a release's files never change.

**KV** `render-ticket` (`kvStore`): each kind of file a render ticket has
uploaded, by `<ticket id>:<kind>`, for the ticket's 15 minutes.

**Cache Storage** `generated-parts`, in each browser: the files it rendered,
kept so a failed upload needn't render again.

**UI state** `configurationView`, in each browser: whether the insert menu
opens a generated part on Configure or List. `catalogFilters`: whether the
list shows its filters.

## Flows

### Placing a generated set

A set is placed in each group of its frontend document, from its stored
record ([releases.md](./releases.md#placing-a-part-set)). Placement calls
Onshape for nothing:

1. The default configuration's record is its part metadata, every other
   configuration's is a record, and the records' vendors are its vendors
   (`generatedConfiguration`). No configuration is probed.
2. Its parameters are the record's configuration, and its fasten info its
   feature's mate connector.
3. It copies every configuration the parts cache holds to where the app serves
   it, and points the insertable at its default thumbnail's urls, cached or
   not, at this renderer (see [thumbnails.md](./thumbnails.md#generated-parts-thumbnails-during-placement)).
   A group with no thumbnail, or a render's, points at a studio's.
4. It queues the configurations the cache lacks for the renderer Container.

### Rendering in the browser

1. A thumbnail miss, or a download answered `StepExportKind.RENDER`, calls
   `renderMissing` with the insertable and selection. A library row's default
   is one such miss. Concurrent calls for one
   configuration share one render.
2. `POST /api/generated-parts/render-ticket` answers the release, studio,
   choices and the kinds the cache lacks. It copies any kind cached since the
   placement to where the app serves it. Anyone may ask. Only a signed-in
   caller whose renderer is the Worker's `RENDERER_VERSION` gets a ticket: a
   tab loaded before a deploy still renders, but uploads nothing.
3. With nothing missing, that's all. Otherwise the Web Worker loads
   brepkit (once) and the render source (once a release),
   and renders the configuration.
4. `renderMissing` answers as soon as the files are rendered, so nothing
   waits on an upload. A thumbnail shows this browser's file
   (`loadRenderedHere`), and a download saves its STEP file. The files are
   also kept in Cache Storage.
5. With a ticket, each missing kind is uploaded in the background:
   `PUT /api/generated-parts/files/<kind>`, with the ticket and the body's
   SHA-256. Without one, the server's cache stays as it was.
6. The server accepts an upload only when all of these hold:
    - the session is valid;
    - the ticket was signed by the Worker, hasn't expired, and hasn't been
      spent on this kind;
    - the hash matches the body;
    - the file is its kind: a PNG of the kind's size, a STEP file's header, or
      a JSON object, within 8 MiB.
7. It writes the cache, unless the key is there already, and copies the
   cached file to where the app serves it.

Every configuration the app offers renders, so a browser reports each failure
to `POST /api/generated-parts/render-failure`, which logs it with the release,
studio and choices (`RenderFailureStage` names the step):

- **Unbuildable.** The renderer refused the choices, or the FeatureScript
  failed to build them. Nothing tries again.
- **Crashed.** Anything else the renderer threw. The worker is replaced, since
  a crash can leave brepkit unusable, and the render runs once
  more there. A second crash is reported too, and fails the render.
- **Upload.** The server refused an upload. What was rendered is still shown.

### Filling gaps with the renderer Container

`queueRenders` hands the configurations a placement found missing to the
`PartRenderer` Durable Object named for the release. It works through them one
at a time, in the background:

1. It skips any configuration now cached.
2. It starts the Container and renders each one. A reply whose
   `X-Renderer-Version` isn't the Worker's `RENDERER_VERSION` writes nothing
   and is tried again: an instance can run the old image after a deploy.
3. It writes the cache as `container`, and copies the files to where the app
   serves them.

A failed job is retried a few times, then dropped with a logged error; the
browser still renders it on demand. Previews bind no Container, so the browser
renders theirs.

Insert and fasten is always on for a generated part. Every placement sets it,
and the toggle refuses to change it (`refuseGenerated`). Its mate connector is
the one its feature makes, found by the feature's type
(`releasedStudioFeatures`). A fasten mate names it
`<featureId>.<mateConnector>`, since Onshape's API shows no mate connector a
feature makes (`parseFastenInfoFromPartStudio`). The FeatureScript tests check that each
generated feature makes exactly one.

A placement writes a studio again when its release changes its version, tab
or microversion. A release rebuilds every studio, which changes each.

### Changing a generated part

1. Change the definition. The FeatureScript tests check the records against
   the configurations offered.
2. Try it in the FeatureScripts' backend document: `fs parts fasteners --test` builds
   each Part Studio as `<Part> (TEST)` in the branch's workspace.
3. To try it in a Preview, push the branch's FeatureScripts from it: the push
   builds the set in your own document and places it in that document's group
   ([releases.md](./releases.md#pushing-from-a-preview)).
4. Release it from a release file on staging (`fs parts fasteners --release`).
   `fs` versions the backend document, builds each Part Studio there, and
   posts the record. The fasteners are a part set (`[parts.fasteners]`; see
   [parts.md](../featurescripts/parts.md)). Each group of its frontend document
   is placed again, and Auto Assembly reads the new catalog, with no deploy.

### Picking from a list

The insert menu of a configurable generated part that some vendor sells offers
**Configure** and **List** at its top (`offersList`). A printed belt, the
Custom vendor's, offers only its form. The choice is `configurationView` in
the UI state, so the next such part opens on it. List lays the part's
configurations out as McMaster-Carr does:

1. The menu widens to 860 (`insertMenuSize`), and drops the preview. It opens
   at that width when List was the last choice.
2. `toCatalog` makes a row of each record, from `GET /api/configuration`,
   which a generated part answers with every configuration. Each list
   parameter without a role is a column, its cells the option names. Where
   the configuration hides a parameter, the cell shows the one option the
   part is made in, from the record's `locked` (`LookupTable.locked`), and
   is empty where the record has none.
3. A studio without a Vendor parameter, made by one vendor, gets a Vendor
   column naming it. Vendor is the first column, and shows each row's vendor
   as a tag: a known vendor's code, or Generic.
4. Rows sort by each column's option order in turn, and so does a clicked
   column: 1/2 in before 1-1/4 in.
5. A search box keeps the rows holding every word (`searchCatalogRows`). It
   stays at the top of the menu as it scrolls, beside a button that shows
   or hides the filters.
6. The filters sit beside the rows, in a pane dragged wider or narrower. In
   a narrow panel they sit above the rows, in a pane dragged taller or
   shorter. Vendor is always a filter. Any other column is one while the rows
   the search and the other filters keep differ in it, or while it's chosen
   (`catalogFilters`). Filters keep the columns' order.
7. Each filter chooses one option, from those some row holds, counting the
   rows each would keep under the other filters (`optionCounts`). Five
   options or fewer show as pills, and clicking a chosen one takes it back.
   More show as a searchable dropdown. A column shows only while the rows
   shown still differ in it, but Vendor always shows.
8. More than `MAX_LIST_ROWS` rows (50) show as a card per category instead
   (`catalogCategories`), as McMaster-Carr splits screws by head. A category
   is the rows' Head or Type, then Size (`isCategoryColumn`), split only by
   those that still differ.
9. A card shows its options on one line, its vendors' tags and its count. Its
   thumbnail is its first row's, but a quarter of the way up that part's
   lengths (`categoryExample`), so a screw shows its shank and not just its
   head. Clicking it sets those columns' filters (`chooseCategory`). The rows
   list once one category is left, however many it holds, or once the filters
   leave 50 or fewer. The card of the configuration on screen is marked.
10. Clicking a row sets the menu's selection to the row's. The parameters,
    hidden, settle it as Configure would, and the row they settle on is
    marked. Insert, Download and Save act on it as in Configure.

With Fasten on offer, its section follows the list. A list of more than 200
rows is virtualized.

Each row starts with an image icon. Hovering it shows that row's thumbnail
and model, as a part's thumbnail in a group does. Rows show no thumbnails of their own: a miss would start
a render per row, where a hover starts one. A card does start one, as a
studio has a few categories, not hundreds of rows.

### Indicator

The build status carries `isGenerated`. It puts `GeneratedBadge` beside the
part's name in the build status card, and hides the indexing section and the
insert and fasten switch. The library list's rows don't mark it.

## Invariants

- A generated part's records are its release record's, never probed: one per
  configuration.
- A generated part's configuration and its records come from the same record,
  so placement takes the records without comparing them to the configuration.
- A generated part's indexing isn't configurable: the indexing routes refuse it
  (400), and placement ignores its stored settings.
- A generated studio holds one feature, the set's, which makes exactly one mate
  connector: insert and fasten names it by that feature's id.
- A set's catalog is its last stored release's.
- A generated part's name is its record's, whatever its tab is named.
- No Onshape call is made for a generated part's files: its thumbnails, STEP
  files and metadata come from the parts cache, or a render.
- A generated part's files are rendered from its release's render source, by
  `fs/src/cli/render-part.ts` at `RENDERER_VERSION`, and keyed by both.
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
- The hidden parameters settle every pick, so List and Configure insert the
  same selection for the same row.

## Failure and recovery

| Failure                             | Result                                       | Recovery                                                  |
| ----------------------------------- | -------------------------------------------- | --------------------------------------------------------- |
| Invalid records                     | The post answers 400, and stores nothing     | Fix `fs`, then `fs post`                                  |
| A studio too large for a step       | That studio's placement fails                | Split what the step returns (records apart from the rest) |
| Catalog not one Auto Assembly reads | Auto Assembly says no fasteners are loaded   | Release the set and deploy the app together               |
| A configuration not rendered yet    | Its thumbnail misses; the browser renders it | Nothing: the render fills the cache                       |
| A configuration fails to build      | Its preview says it failed to regenerate     | Fix the part set's FeatureScript and release again        |
| The browser's renderer crashes      | One more try in a new worker; then it fails  | Find it in the Worker's logs, and fix the renderer        |
| Rendering isn't set up (no secret)  | Tickets answer 503; misses stay missing      | Set `RENDER_TICKET_SECRET`                                |

## Decisions

- **The record names each feature's mate connector.** A fasten mate names a
  mate connector a feature made `<featureId>.<id>`, and Onshape's API shows no
  such connector. So the record says the id each feature gives it.
- **Named by the record, not the tab.** A release finds a studio's tab by its
  key and leaves the tab's name as it is, so renaming a part needs nothing done
  in Onshape. The tab's name can then lag behind, and the app shows the
  record's.
- **No check of the configuration against the records.** `fs release`
  writes both in one record, so they can't disagree.
- **In the library's documents, not a library of their own.** Generated parts
  are found, saved and inserted like any part, so they share all of it.
- **Posted, not synced or evaluated.** Onshape's FeatureScript evaluation only
  sees std, so the app can't ask the feature for its table. Posted by `fs`,
  the records need no app deploy, and a new part set needs no app change.
- **The catalog is stored with the release.** What Auto Assembly offers is the
  last release posted, with no load.
- **The list reads the configuration, not the release.** A row is what
  `GET /api/configuration` answers, so any generated part set gets a list
  with no app change. Its columns are the studio's parameters, so a part
  set's dialog and its list can't disagree.
- **Categories are named by column, not declared by the part set.** Head or
  Type, then Size, are what a fastener is chosen by first in every part set,
  as Vendor is recognized by its name. A part set with none of them lists its
  rows at any count.
- **List is for parts to buy.** A list compares what vendors stock. A part the
  team makes is sized rather than picked: a printed belt's tooth count is
  typed, so its rows couldn't say which belt they are. The vendors tell the
  two apart, so a new part set needs no setting.
- **List is a view of the insert menu, not of the group.** Picking a part
  starts from the menu either way, and its buttons stay the same. A pick
  records no use of its own. The insert or download it leads to keeps its
  source and adds `fromList`, which the Part dashboard shows as a share.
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
- **brepkit is AGPL-3.0.** An app serving it has to offer its users the app's
  source, so the repository stays public.
- **A model only where it's looked at.** The hover card and insert preview
  turn the model, since a 300 px thumbnail blurs at those sizes on a phone.
  Rows keep their small thumbnails. three.js loads with the first model shown,
  and each viewer gives its WebGL context back when it closes.
- **Not a use.** Turning a model is a look at a part, like its hover, so it
  records no analytics event.
- **Its set and studio on the insertable, and the rest with the release.**
  An insertable knows which studio of which set it is, so its files and its
  place in a release are found from it. What belongs to the whole set (its
  catalog, and which tab and feature each studio is) is stored once, with its
  record.

_Last reviewed: 2026-11-30_
