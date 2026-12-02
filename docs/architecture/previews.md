# Previews and FRCDesignApp Companion

## Purpose

Showing parts in Onshape's graphics window before they're inserted, and
flipping them there. Today that's Auto Assembly: every screw, washer and nut
a run would insert, where it would go, as the picks are checked, with a flip
arrow on each hole.

There are three pieces:

- **The app** serves each part's mesh. A generated part's comes from its
  render, made by the FeatureScript renderer. Any other's is made once from
  Onshape's tessellation, and stored.
- **The panel** fetches the meshes and posts them, with the flip arrows, to the
  Onshape page.
- **FRCDesignApp Companion** draws them in Onshape's view, and tells the panel when an
  arrow is clicked.

FRCDesignApp Companion is a browser extension, `src/extension/`, built for Chrome
and for Firefox. Its name is a working one, kept in one place
(`COMPANION_NAME`); the code calls it the Companion. It is deliberately light.
It draws only what the panel sends, calls no API and fetches nothing. The
app's own Auto Assembly does all the planning and inserting. Without the
extension, nothing is previewed, and flipping is done from the panel's rows.
The panel offers it in the navbar and after an insert.

Onshape has no API for drawing in its view. The extension reaches into
Onshape's web client, so every release of Onshape can break it; see
[The web client's viewer](../ONSHAPE.md#the-web-clients-viewer).

## Code map

`src/frontend/features/companion/connection.ts`,
`src/frontend/features/companion/components/companion-button.tsx` and
`src/frontend/features/companion/companion-tip.ts`

```ts
// Asks the Onshape page for the extension once a launch names it, and hears its flips; from the app shell.
function useCompanionHandshake(): void;
const useCompanion: UseBoundStore<StoreApi<CompanionState>>;
// Inside Onshape, in a browser that can install it.
function useCanUseCompanion(): boolean;
function postToCompanion(server: string, request: CompanionRequest): void;
// A message from the Onshape page: the extension's answer, or a flip arrow clicked once it has answered.
function receiveCompanionMessage(data: unknown): void;
// Calls `handler` with each flip arrow's key as it's clicked.
function onCompanionFlip(handler: (key: string) => void): () => void;
// Beside the theme toggle: gets the extension, or says it's connected.
function CompanionButton(): ReactNode;
// After an insert, until the extension has connected on any computer.
function useCompanionTip(): () => void;
```

`src/backend/features/companion/contract.ts`, shared by the frontend and the
extension

```ts
const COMPANION_NAME = "FRCDesignApp Companion";
function parseCompanionRequest(data: unknown): CompanionRequest | undefined;
function parseCompanionMessage(data: unknown): CompanionMessage | undefined;
const APP_ORIGINS: string[];

/** What the panel posts to the Onshape page it's in. */
type CompanionRequest =
    | { source: typeof COMPANION_SOURCE; type: "hello" }
    | {
          source: typeof COMPANION_SOURCE;
          type: "show-preview";
          meshes: Record<string, ArrayBuffer>;
          parts: PreviewInstance[];
          handles: FlipHandle[];
      }
    | { source: typeof COMPANION_SOURCE; type: "clear-preview" };

/** What the extension posts back to the panel. */
type CompanionMessage =
    | { source: typeof COMPANION_SOURCE; type: "ready"; version: number }
    | { source: typeof COMPANION_SOURCE; type: "flip"; key: string };
```

`src/backend/features/auto-assembly/routes.ts`, `insert.ts` and `check.ts`

```text
POST /api/auto-assembly/check    answers `previews` and `flips` with the plans
```

```ts
// Each part as the extension draws it, from its studio's loaded version.
function previewParts(set: FastenerSet, parts: PartPlacement[]): PreviewPart[];
// A flip arrow on each hole a run would fasten, keyed by what clicking it flips.
function flipHandles(
    request: Pick<PickCheckIn, "selectionMode" | "targets">,
    indexed: Pick<IndexedHoles, "pickEdges">,
    plans: HolePlan[]
): FlipHandle[];
```

`src/frontend/features/preview/queries.ts` and `src/frontend/lib/messages.ts`

```ts
// Previews `parts` while they're set, with `flips`' arrows; clears when there are neither or the caller unmounts.
function usePartPreview(
    parts: PreviewPart[] | undefined,
    isUpdating?: boolean,
    flips?: PreviewFlips
): void;
// Onshape's spinner for work going on in its tab.
function sendWorkingSpinnerMessage(
    elementPath: ElementPath,
    isWorking: boolean
): void;

interface PreviewFlips {
    handles: FlipHandle[];
    onFlip: (key: string) => void;
}
```

`src/backend/features/previews/routes.ts`, `tessellate.ts` and `store.ts`

```text
GET /api/preview-mesh/insertable/:insertableId?microversionId=&configuration=&v=
```

```ts
// Two calls to Onshape, under the caller's session.
async function tessellate(
    client: OnshapeApi,
    path: ElementPath,
    configuration: Selection
): Promise<PreviewMesh>;
function toPreviewMesh(faces: unknown, edges: unknown): PreviewMesh;
function previewKey(
    elementId: string,
    microversionId: string,
    configurationKey: ConfigurationKey
): string;
```

`src/backend/features/previews/contract.ts`, shared by the backend, the
frontend, the extension and `fs render`

```ts
function previewMeshId(part: PreviewPart): string;
function encodePreviewMesh(mesh: PreviewMesh): ArrayBuffer;
function decodePreviewMesh(buffer: ArrayBuffer): PreviewMesh | undefined;

/** A part's surface and its edges, in its Part Studio's coordinates, in metres. */
interface PreviewMesh {
    positions: Float32Array;
    normals: Float32Array;
    indices: Uint32Array;
    /** Edge segments, two points each, xyz. */
    edges: Float32Array;
    /** Every triangle is in exactly one, in order. */
    groups: PreviewGroup[];
}

/** A run of `indices` drawn in one color. */
interface PreviewGroup {
    start: number;
    count: number;
    color: PreviewColor;
}

/** A flip arrow drawn in Onshape's view. Clicking it tells the panel its `key`. */
interface FlipHandle {
    key: string;
    origin: [number, number, number];
    /** Unit: the way the arrow points. */
    axis: [number, number, number];
}
```

`fs/src/cli/part-preview.ts`

```ts
// A built part as FRCDesignApp's preview mesh, for `fs render --all`.
function previewMeshFile(mesh: PartMesh): Uint8Array;
```

`src/extension/main.ts`, `preview.ts`, `ghost-renderer.ts`, `flip-handles.ts`
and `onshape-viewer.ts`

```ts
// Draws into Onshape's own frame.
class PreviewController {
    show(meshes: Record<string, ArrayBuffer>, parts: PreviewInstance[]): void;
    clear(): void;
}
class GhostRenderer {
    setScene(meshes: Map<string, PreviewMesh>, instances: Instance[]): void;
    drawInScene(camera: Camera): void;
}
// Flip arrows over the graphics window, following the camera.
class FlipHandles {
    show(handles: FlipHandle[], onFlip: (key: string) => void): void;
    clear(): void;
}
function findViewer(): OnshapeViewer | undefined;
function readCamera(viewer: OnshapeViewer): Camera | undefined;
function findDepthClearPass(viewer: OnshapeViewer): DrawPass | undefined;
```

`npm run build:extension` builds the extension twice with
`vite.extension.config.ts`, into `dist-extension/chrome/` and
`dist-extension/firefox/`. The script is the same; each gets its own manifest
from `companionManifest` in `src/extension/manifest.ts`:

- Chrome's names its oldest version, 111, the first to run a content script in
  the page's own world.
- Firefox's names the add-on's id (`companion@frcdesign.org`), its oldest
  version, 128, for the same reason, and that it collects no data.

`COMPANION_CHROME_URL` and `COMPANION_FIREFOX_URL` in
`src/frontend/lib/url.tsx` are where the app sends someone to get it.

## Storage

- **R2** `previews/{elementId}/{microversionId}/{configuration}` — one mesh,
  in `encodePreviewMesh`'s format. The configuration is the selection's
  `ConfigurationKey`, url-encoded, or `default`. A key names an element's
  version, so a stored mesh is never stale. A generated part's are copied from
  the parts cache, by a load or once rendered, with custom metadata
  `source: part-files` (see [generated-parts.md](./generated-parts.md)). The
  rest are made on demand. Deleted with their element's thumbnails once a load
  orphans them. A forced reload deletes those made on demand, keeping those
  copied from the parts cache (`deleteStaleThumbnails`, see
  [thumbnails.md](./thumbnails.md)).
- **R2** (`PARTS`) `<release>/r<RENDERER_VERSION>/<studio>/<key>.mesh` — a
  generated part's rendered preview mesh, in the parts cache.
- **KV** `seen-hints:` — `Hint.CONNECTED_COMPANION`, once the extension has
  answered; see [auth.md](./auth.md).
- **localStorage** (`ui-state`): `companionTipCount`.
- **Memory** — each mesh the panel fetched, in the query cache for the page's
  life, and the extension's GPU copies while they're shown.

## Flows

### Finding the extension

1. The extension's script runs in the Onshape page itself (the manifest's
   `"world": "MAIN"`), at `document_start`, so it listens before any panel
   loads.
2. Once the launch names Onshape's server, the app shell posts `hello` to the
   page (`useCompanionHandshake`).
3. The extension answers `ready` with its protocol version to a `hello` from
   one of `APP_ORIGINS`, and remembers that panel. A matching version sets
   `isConnected`, and records `Hint.CONNECTED_COMPANION` against the user.

### Offering the extension

Both offers show only inside Onshape, in a browser that can install it
(`useCanUseCompanion`). Each opens its store (`companionStoreUrl`):

- Firefox, its add-ons site;
- Chrome, Edge and Opera, the Chrome Web Store.

- **The navbar** has a puzzle piece beside the theme toggle
  (`CompanionButton`), badged with its status (`BadgedIcon`). Without the
  extension, it carries the info badge, its tooltip says to get it, and a
  click opens the store. Connected, it carries the check, and its tooltip
  says so.
- **After an insert** — a library insert, or starting an Auto Assembly run —
  a tip toast offers it, with a button opening the store
  (`useCompanionTip`). It shows at most once a page load and three times in
  all, and never once the extension has connected on any computer.

### Rendering a generated part's mesh

1. The renderer builds a configuration in the evaluator, on OpenCascade, in
   the browser or the renderer Container (see
   [generated-parts.md](./generated-parts.md) and
   [rendering.md](../featurescripts/rendering.md)).
2. It meshes it, as for its thumbnails (`meshPart`): triangles grouped by
   the body's appearance, or a face's own, and the edges a drawing shows.
3. It writes that as its `mesh` file beside its thumbnails and STEP file
   (`partFiles`, `previewMeshFile`), into the parts cache.
4. It's copied into `previews/`, keyed as the preview route keys it
   (`serveCachedFile`). Until then, the route answers 404 for it.

### Previewing Auto Assembly

1. The pick check plans each hole as a run would (see
   [auto-assembly.md](./auto-assembly.md#checking-picks--post-apiauto-assemblycheck)).
   With options, it also answers `previews`: `placements` for the ready holes,
   each as its studio's insertable, loaded version, configuration and
   transform (`previewParts`). And `flips`: an arrow on each hole
   (`flipHandles`).
2. While anything is picked, the panel passes the last check's previews and
   flips to `usePartPreview`. Nothing picked passes none.
3. With the extension connected, it fetches each distinct mesh once
   (`previewMeshId`), then posts `show-preview` with the meshes, each part's
   transform, and the flip arrows. A mesh that failed is left out, with its
   parts.
4. Onshape's working spinner turns while a planned check is going or meshes
   are coming (`sendWorkingSpinnerMessage`), and stops when they're done or
   the page is left.
5. Neither parts nor arrows posts `clear-preview`, and so does leaving the
   page.
6. A click on an arrow flips its pick; see
   [Flipping from Onshape's view](./auto-assembly.md#flipping-from-onshapes-view).

### Serving a mesh — `GET /api/preview-mesh/insertable/:insertableId`

1. Signed in only, since a miss calls Onshape as the caller.
2. Reads the insertable's current version and parameters. A `microversionId`
   other than the current one answers 404.
3. Settles the configuration as the insert menu does (`toSelection`,
   `normalizeSelection`) and keys it (`toKey`).
4. Serves the stored mesh: a generated part's from its release, or one made
   before.
5. On a miss, it asks Onshape for the configuration's tessellated faces, with
   their appearances, and edges at once (`renderOverrides`), and makes a mesh
   (`toPreviewMesh`): vertices with the same position and normal merged,
   triangles grouped by their face's color or their body's, and each edge's
   polyline cut into segments.
6. A mesh with no triangles answers 404 and isn't stored. Any other is
   stored, then served, cached as immutable for the caller.

### Drawing

1. `show-preview` decodes each mesh and turns each transform column-major.
   The renderer uploads each mesh once, and draws one instance per part.
2. **FRCShaper's look.** Each group in its own color, lit from the upper left
   with a rim and a highlight. Its edges are darker than a light part and
   lighter than a dark one.
3. **In the scene.** `findViewer` takes the viewer from Onshape's Angular
   injector. `findDepthClearPass` finds the pass that clears depth before
   what Onshape draws on top of the model, and its `draw` is wrapped. Before
   it runs, the preview is drawn in Onshape's own frame, against the model's
   depth:
    - Where the model hides it, faint faces and edges.
    - Where it doesn't, its nearest surface translucent, and its edges solid.

    Every piece of WebGL state it changes is put back after. It draws only
    into the screen's framebuffer, so never into a pick or print.

4. **Nothing otherwise.** If the viewer, the camera, Onshape's context or the
   pass can't be found, nothing is drawn. A draw that throws, or Onshape
   not running the hooked pass within 1.5 seconds while its tab is shown,
   counts as a failure. A frame drawn starts the count again; after three in
   a row, drawing stays off until the page reloads. A hidden tab draws no
   frames, so it never counts.
5. Every 400 ms it checks the viewer, pass and wrapped `draw` are still the
   ones it found, since Onshape swaps them as tabs change, and draws again
   where it should.
6. `clear-preview` puts the pass's `draw` back, frees the GPU copies, and
   takes the arrows away. `frcDesignCompanion` in the page's console clears
   it (`clearPreview`), and says whether it's drawn (`previewMode`).

### Flip arrows

1. `FlipHandles` lays an SVG over the graphics window's canvas, in its parent.
   It takes the mouse only on the arrows.
2. Every animation frame while there are arrows, it projects each one's
   origin and axis with the camera. The arrow's tip sits just short of the
   hole, pointing along the axis on screen. Seen end on, it points down.
3. Each is drawn as Onshape draws its manipulators: white, outlined gray, and
   blue under the mouse, with a "Flip" tooltip.
4. A press on one stops there, so Onshape neither picks nor rotates. Its
   release posts `flip` with the arrow's key to the panel that said `hello`,
   only when the press began on the same arrow: a rotate let go over one
   flips nothing.
5. The panel sends arrows only for a check of the picks as they are. While
   the next check is going they're gone, so a second click can't undo a flip
   before it's drawn.

## User-facing strings

In [strings/previews.md](../strings/previews.md).

## Invariants

- The extension draws only what a message from `APP_ORIGINS` sent it, answers
  only those origins, and posts flips only to the panel that said `hello`.
- The panel sends the extension nothing but `hello` until it has answered in
  this protocol's version, and acts on a flip only once it has.
- A mesh is keyed by its element's version and the selection's configuration
  key, so every selection drawing the same part shares one, and it is never
  stale.
- A generated part's mesh comes from its release, so previewing it never asks
  Onshape.
- A mesh is made under the caller's session, never stored empty, and never
  sent to Onshape.
- Drawing in Onshape's frame leaves every piece of WebGL state as it found it,
  and draws only into the screen.
- Every spinner the panel starts in Onshape, it stops.
- A flip arrow does nothing a row's flip toggle doesn't.
- Without the extension, or when it fails, the app works as it does without
  previews.

## Failure and recovery

| Failure                                        | Result                                        | Recovery                         |
| ---------------------------------------------- | --------------------------------------------- | -------------------------------- |
| The extension isn't installed                  | No preview or arrows; nothing is fetched      | Install it, or flip from rows    |
| Onshape renames what the extension reaches     | Not drawn                                     | Update `onshape-viewer.ts`       |
| A release has no meshes                        | Its parts' meshes come from Onshape           | Release the set again            |
| Onshape refuses the tessellation, or times out | That mesh is left out; its parts aren't drawn | The next check asks again        |
| Onshape answers a shape the parser can't read  | 404, nothing stored                           | Fix `toPreviewMesh`              |
| The library loads a new version mid-check      | 404 for the old url                           | The next check names the new one |
| An arrow is clicked for a pick since taken out | Ignored                                       | None needed                      |

## Decisions

- **Meshes from the renderer, Onshape's as the fallback.** A preview should
  look like the part that will be inserted. A generated part's release already
  builds every configuration, so its mesh is written there and costs nothing
  to serve. A part modeled by hand has no such build, so its first preview
  costs two calls to Onshape, and is stored.
- **One format for both.** The renderer writes `encodePreviewMesh`'s format
  itself (`fs render` imports the leaf contract), so a load copies its files
  untouched, and the route can't tell them apart.
- **In the part's own colors.** A part's preview looks like it: FRCShaper's
  look, the parts in their appearances, shaded, with their edges.
- **The panel fetches and posts.** The panel has the session and the query
  cache, so the mesh route stays behind sign-in. An extension fetching from the
  app would need a public route that calls Onshape on a miss, and CORS.
  Structured clone copies a few hundred kilobytes in a message.
- **A light extension.** It draws and reports clicks, and nothing else. The
  app decides what goes where and does the inserting, so it changes without
  the extension being released again.
- **Flip arrows as Onshape's manipulators, over the view.** They look and
  behave as a Part Studio's feature dialogs' arrows do, and an overlay takes
  the click before Onshape can. Onshape draws its manipulators on top of the
  model too, so an arrow is never hidden.
- **A flip toggle on every row too.** Flipping works without the extension,
  and the rows show what's flipped.
- **Inside Onshape's frame, or not at all.** Drawing just before the
  depth-only clear is when the model's depth is there to hide the preview
  against. A canvas over the view couldn't be hidden by the model.
- **One script for Chrome and Firefox.** Both run a content script in the
  page's own world, which is all the extension needs, so only the manifest
  differs.
- **Hidden parts show faintly.** A nut under a plate is still worth seeing,
  as Onshape shows what a feature makes behind other parts.
- **One extension, not one per feature.** What it does next joins it, and one
  install covers all of it. Its name is kept in `COMPANION_NAME`, so changing
  it is one edit.
- **Offered where it helps, then quiet.** The navbar's button stays, since it
  also says whether the extension is connected, as a status badge like the
  app's others. The tip comes after an insert, when previews would have
  helped, and stops once it's connected anywhere or after three.

_Last reviewed: 2026-11-30_
