/**
 * The parts viewer `fs render` writes: the configurations it built in 3D (turn, zoom and pan by mouse or touch), a list
 * of them, and the one shown's spec sheet: what it is, what it's made of, how big and heavy it is, its threads, and its
 * mate connectors. The view is drawn as Onshape's, view cube and all, and the rest styled as Mantine's defaults, as
 * FRCDesignApp is. three.js loads from jsDelivr.
 *
 * Written two ways: a standalone page, its data inline, to open from disk or show in `fs audit` and VS Code's preview;
 * or a claude.ai Artifact's, its data in `parts.json` beside it, to publish.
 */

import { htmlEscape } from "../util/text.ts";
import { MANIPULATORS_SCRIPT, PART_PAGE_SCRIPT, PART_PAGE_STYLE } from "./assets.ts";
import { THREAD_SHADER } from "./cosmetic-thread.ts";
import type { Manipulator } from "./manipulators.ts";
import { MATE_GLYPH } from "./mate-glyph.ts";
import type { PageMesh } from "./page-mesh.ts";

const THREE = "https://cdn.jsdelivr.net/npm/three@0.147.0/build/three.min.js";
const ORBIT = "https://cdn.jsdelivr.net/npm/three@0.147.0/examples/js/controls/OrbitControls.js";
const ICONS = {
    home: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"><path d="M8 1.8 14 5v6.2L8 14.4 2 11.2V5z"/><path d="M2 5l6 3.2L14 5M8 8.2v6.2"/></svg>',
    prev: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M10 3.5 5.5 8l4.5 4.5"/></svg>',
    next: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3.5 10.5 8 6 12.5"/></svg>'
};

/** A configuration as the viewer shows it (render.ts's `pageEntry` makes one). */
export interface PageEntry {
    /** Unique on the page: `SET/STUDIO:CHOICES` */
    key: string;
    label: string;
    /** The studio's heading: `Bearings · Bearing` */
    studio: string;
    /** The studio as `fs render` takes it (`SET/STUDIO`), which a configuration panel names it by */
    target: string;
    /** Input id to option id */
    configuration: Record<string, string>;
    /** Input name and option name */
    choices: [string, string][];
    metadata: Record<string, unknown>;
    mesh: PageMesh;
    /** Those a feature shows while it's open, in `fs run`'s page */
    manipulators?: Manipulator[];
}

export interface PartPage {
    page: string;
    /** An Artifact's data, to write beside it as `parts.json` */
    data?: string;
}

/**
 * The viewer page of `entries`. With none, it shows `status` until a host posts it parts.
 *
 * A host (VS Code's preview) can post it `{fsParts: {parts, show}}` to show other parts (`show` the key of the one to
 * show), and `{fsStatus: text}` for a note (empty clears it).
 *
 * With `live`, it posts each change to a manipulator to `/change`, and shows the entry it's answered with (run-live.ts).
 */
export function partPage(title: string, entries: readonly PageEntry[], options: { artifact?: boolean; status?: string; live?: boolean } = {}): PartPage {
    const data = JSON.stringify({ parts: entries, ...(options.live ? { live: true } : {}), ...(options.status ? { status: options.status } : {}) });
    const body = `<div class="app" id="app">
  <aside class="panel list">
    <div class="list-head">
      <h1>${htmlEscape(title)} <span id="count"></span></h1>
      <input class="search" id="search" type="search" placeholder="Filter" hidden>
    </div>
    <nav class="items" id="items"></nav>
  </aside>
  <main class="panel stage" id="stage">
    <div class="status" id="status">Loading&hellip;</div>
    <div class="notice" id="notice" hidden></div>
    <div class="bar top">
      <div class="card toggles">
        <button class="switch" id="edges" type="button" aria-pressed="true"><span class="track"></span>Edges</button>
        <button class="switch" id="mates" type="button" aria-pressed="true"><span class="track"></span>Mate connectors</button>
        <button class="switch" id="manipulators" type="button" aria-pressed="true" hidden><span class="track"></span>Manipulators</button>
      </div>
    </div>
    <button class="card icon-btn home" id="home" type="button" title="Home">${ICONS.home}</button>
    <div class="bar bottom card pager">
      <button class="icon-btn" id="prev" type="button" title="Previous (&uarr;)">${ICONS.prev}</button>
      <span class="step" id="step"></span>
      <button class="icon-btn" id="next" type="button" title="Next (&darr;)">${ICONS.next}</button>
    </div>
  </main>
  <section class="panel sheet" id="sheet"></section>
</div>`;
    const inline = options.artifact ? "" : `<script type="application/json" id="parts-data">${safe(data)}</script>`;
    const scripts = `<script src="${THREE}"></script>\n<script src="${ORBIT}"></script>\n${inline}\n<script>const THREAD_SHADER = ${JSON.stringify(THREAD_SHADER)};\nconst MATE_GLYPH = ${JSON.stringify(MATE_GLYPH)};\nconst MANIPULATORS = ${safe(MANIPULATORS_SCRIPT)};\n${safe(PART_PAGE_SCRIPT)}</script>`;
    const head =
        `<title>${htmlEscape(title)}</title>\n<meta name="claude:viewport-fit-sides" content="cover">\n` +
        `<style>${PART_PAGE_STYLE}</style>`;
    if (options.artifact) return { page: `${head}\n${body}\n${scripts}\n`, data };
    return {
        page:
            '<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n' +
            `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n${head}\n</head>\n` +
            `<body>\n${body}\n${scripts}\n</body>\n</html>\n`
    };
}

function safe(text: string): string {
    return text.replaceAll("</", "<\\/");
}
