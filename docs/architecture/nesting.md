# Nesting

**Last reviewed:** 2026-12-08

## Purpose

Lays flat parts out on sheets for CNC cutting, through the **Sheet layout**
feature in the user's Part Studio. Sheet layout exports its parts (format
`nest-layout 3`), the app packs them in the browser, and writes the layout
back into the feature, which moves the parts.

The Nesting tab, a utility, drives it in the Part Studio the panel is open in.
Its strings are in [strings/nesting.md](../strings/nesting.md).

The packer is nest-pack (MIT), a dependency pinned to a tag of its
GitHub repository and shared with the 4481 CAM tools page. Its README
documents the API, and its `index.d.ts` types it.

## Code map

| File                                                         | What it holds                                                              |
| ------------------------------------------------------------ | -------------------------------------------------------------------------- |
| `src/frontend/routes/app/nesting.tsx`                        | The page and its zero states                                               |
| `src/frontend/features/nesting/components/nesting-panel.tsx` | Picking a Sheet layout, the run, applying, the feature's state             |
| `src/frontend/features/nesting/components/sheet-preview.tsx` | The sheets with the placed parts, as SVG                                   |
| `src/frontend/features/nesting/queries.ts`                   | The read query and the write and insert mutations                          |
| `src/frontend/features/nesting/navigation.ts`                | `useIsNesting`, `useIsNestingNew`                                          |
| `src/backend/features/nesting/routes.ts`                     | `GET /api/nesting`, `POST /api/nesting/layout`, `POST /api/nesting/insert` |
| `src/backend/features/nesting/contract.ts`                   | Their bodies and answers; a leaf the frontend imports                      |
| `src/backend/features/nesting/sheet-layout-source.ts`        | `SHEET_LAYOUT_SOURCE`: the Feature Studio inserted from                    |

`src/frontend/features/nesting/sheet-layout.ts`

```ts
function readSheetLayoutExport(
    text: string
): { data: ExportData } | { error: string };
// Web workers: one for the genetic algorithm, the rest for no-fit polygons.
function nestSheetLayout(
    data: ExportData,
    options?: NestingOptions
): NestingRun;
// Undefined when longer than the "Layout" parameter takes.
function toLayoutText(layout: Layout): string | undefined;

interface NestingOptions {
    onBest?: (best: Best) => void;
    onProgress?: (progress: Progress) => void;
    /** Milliseconds without a better layout before it stops by itself. */
    quietMs?: number;
}

interface NestingResult {
    /** The best layout found, checked; undefined when no part fits. */
    layout?: Layout;
    sheets: number;
    /** Ids of the parts too big for the sheet at every angle they may take. */
    tooBig: string[];
    tries: number;
    stopped: boolean;
}

interface NestingRun {
    done: Promise<NestingResult>;
    stop: () => void;
}
```

`ExportData`, `Layout`, `Best` and `Progress` are nest-pack's.

`src/backend/features/nesting/sheet-layout.ts`

```ts
// One FeatureScript call: every Sheet layout feature's export.
function readSheetLayoutExports(
    client: OnshapeApi,
    partStudioPath: ElementPath
): Promise<SheetLayoutExport[]>;
// Lists the features, sets the layout parameter, posts the feature back.
function writeSheetLayout(
    client: OnshapeApi,
    partStudioPath: ElementPath,
    featureId: string,
    layout: string
): Promise<OnshapeFeatureState | undefined>;
function withLayout(
    feature: OnshapePartStudioFeature,
    layout: string
): OnshapePartStudioFeature | undefined;

/** One Sheet layout feature's export, the text nest-pack reads. */
interface SheetLayoutExport {
    featureId: string;
    exportText: string;
}
```

`updatePartStudioFeature` in `src/backend/lib/onshape/endpoints/part-studios.ts`
posts the changed feature.

## Storage

None. The layout lives in the Sheet layout feature; the app keeps nothing.

## Flows

Reading, writing and inserting are the only Onshape calls; packing is in the
browser.

### Finding the page

1. The page picker lists Nesting under Utilities everywhere, with a dot until
   it is opened (`OPENED_NESTING`). The splash screen offers it among the
   utilities.
2. Standalone, the page is a notice that it is only available inside Onshape.
   Inside Onshape but outside a Part Studio workspace, the notice says to open
   it from a Part Studio. Signed out, it is a notice with a sign-in button.
3. `/` resumes into it only when the launch names an element
   (`canResume` in `src/frontend/routes/index.tsx`).

### The page

1. **`GET /api/nesting`**, signed in, as the caller. Lists the features
   (`getFeatures`), keeps those whose `featureType` is `sheetLayout`, and
   notes a `nest` one. Only if an unsuppressed Sheet layout is there does it
   read the exports (step 1 below). The query is never stale and never
   retried; the refresh button reads again.
2. **No Sheet layout:** the page offers to add one, saying so when the Part
   Studio uses Nest instead. **`POST /api/nesting/insert`** posts a
   `CustomFeature` from `SHEET_LAYOUT_SOURCE` under `retryInsert`, and the
   panel opens its dialog in Onshape (`sendOpenFeatureMessage`). The user
   picks the parts and refreshes.
3. **Several Sheet layouts:** a select picks one; the first unsuppressed one
   to start with. A suppressed one, or one without parts, is a notice.
4. **Lay out** packs (step 2 below), showing the tries, how many parts are
   placed on how many sheets, any too big for the sheet, and the best layout
   drawn. **Stop** ends the run and keeps the best layout.
5. **Apply** stops the run and posts the layout to
   **`POST /api/nesting/layout`** (step 3 below). Onshape rebuilds the Part
   Studio first, about 20 s, so the page says it is waiting. The answer's
   feature state shows as an alert: OK, a warning (a stale layout), or an
   error. Unless it is an error, `trackSheetLayoutWrite` records it
   ([analytics.md](./analytics.md)).

### Onshape calls

1. **Read.** `readSheetLayoutExports` runs `SHEET_LAYOUT_SCRIPT`. It returns
   the `export` of every part carrying the `nestSheetLayout` attribute, with
   the `feature` that wrote it. Sheet layout puts the export on its first
   part only.
2. **Pack.** `readSheetLayoutExport` parses the text. `nestSheetLayout` then
   packs it in web workers. Every layout it passes on has passed nest-pack's
   `checkLayout`: margins, distance, grain angles, turning over, and each
   part's `check`. It stops after `quietMs` without a better layout, or on
   `stop`.
3. **Write.** `toLayoutText` turns the layout into text.
   `writeSheetLayout` lists the Part Studio's features and changes only the
   feature's `layout` parameter. It posts the feature back with the
   listing's `sourceMicroversion` and `serializationVersion`. Onshape rebuilds
   it and answers its `featureState`.

## Invariants

- A layout is written only if nest-pack's `checkLayout` found no problems with
  it, and its text fits the parameter (`MAX_LAYOUT_TEXT`).
- The layout echoes the export's `settings` and each part's `check`
  unchanged: Sheet layout compares them to tell a stale layout.
- One FeatureScript call per read and one feature update per write. Nothing
  polls or refetches them: both endpoints lock a user out for about a day once
  spent ([ONSHAPE.md](../ONSHAPE.md#calling-the-api)).
- Only a workspace is written to.
- Each route takes the Part Studio's path and acts as the caller; the
  frontend sends only the path, not the launch's other fields.

## Failure and recovery

- **The export does not parse** (an older Sheet layout, a changed format):
  `readSheetLayoutExport` gives a sentence naming what is wrong, and nothing
  is packed.
- **The script fails:** `readSheetLayoutExports` throws with Onshape's notices.
- **The layout is stale** (parts changed since the export, other settings):
  Sheet layout keeps the parts where they were and warns. `writeSheetLayout`
  answers that as the `WARNING` feature state, not as an error. Read and pack
  again.
- **A read fails:** the page is an error with Send a report, under the
  Nesting feedback topic ([feedback.md](./feedback.md)).
- **No Sheet layout release is configured** (`SHEET_LAYOUT_SOURCE` unset):
  Add Sheet layout is disabled, and `POST /api/nesting/insert` answers 503.
- **A worker breaks:** a broken helper's jobs go back to the packing worker;
  a broken packing worker rejects `done`.

## Decisions

- **Packing in the browser, not the Worker.** It runs for up to a minute on
  every core, which a Cloudflare Worker can't, and the user watches it improve.
- **nest-pack is not pre-bundled** (`optimizeDeps.exclude` in
  `vite.config.ts`). Its workers start from
  `new URL("./pack-worker.js", import.meta.url)`, which a pre-bundled copy
  would resolve against the bundle instead of the package. The build bundles
  each worker as its own chunk.
- **The feature is found by the attribute's `feature`.** Sheet layout stores
  its own `id[0]`, which is the API's `featureId`
  ([ONSHAPE.md](../ONSHAPE.md#calling-the-api)).
- **Its own tab, not a FeatureScript in the library.** Sheet layout lives in
  its own FeatureScript document, so the FeatureScripts tab doesn't list it;
  the Nesting tab inserts it from `SHEET_LAYOUT_SOURCE`.
- **Nest is detected, not driven.** Its layout text is v2, which nest-pack
  doesn't read; the page offers Sheet layout instead.
- **The preview is drawn in React**, not with nest-pack's `svg()` string, so
  no HTML is injected and the colors follow the theme.
