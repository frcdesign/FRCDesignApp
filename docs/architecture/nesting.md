# Nesting

**Last reviewed:** 2026-12-08

## Purpose

Lays flat parts out on sheets for CNC cutting, through the **Sheet layout**
feature in the user's Part Studio. Sheet layout exports its parts (format
`nest-layout 3`), the app packs them in the browser, and writes the layout
back into the feature, which moves the parts.

This is the first integration: the packer and the Onshape calls, with no tab,
route or strings yet. Those come with the UI, as do analytics and a feedback
topic.

The packer is nest-pack (MIT), a dependency pinned to a tag of its
GitHub repository and shared with the 4481 CAM tools page. Its README
documents the API, and its `index.d.ts` types it.

## Code map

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

## Flows

Reading and writing are the only Onshape calls; packing is in the browser.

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

## Failure and recovery

- **The export does not parse** (an older Sheet layout, a changed format):
  `readSheetLayoutExport` gives a sentence naming what is wrong, and nothing
  is packed.
- **The script fails:** `readSheetLayoutExports` throws with Onshape's notices.
- **The layout is stale** (parts changed since the export, other settings):
  Sheet layout keeps the parts where they were and warns. `writeSheetLayout`
  answers that as the `WARNING` feature state, not as an error. Read and pack
  again.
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
  its own `id[0]`, taken to be the API's `featureId`
  ([ONSHAPE.md](../ONSHAPE.md#calling-the-api)).
