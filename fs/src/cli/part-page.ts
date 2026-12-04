/**
 * The parts viewer `fs render` writes: the configurations it built in 3D (turn, zoom and pan by mouse or touch), a list
 * of them, and the one shown's spec sheet: what it is, what it's made of, how big and heavy it is, its threads, and its
 * mate connectors, drawn as Onshape draws them. Cosmetic threads are drawn as helices. three.js loads from jsDelivr.
 *
 * Written two ways: a standalone page, its data inline, to open from disk or show in `fs audit` and VS Code's preview;
 * or a claude.ai Artifact's, its data in `parts.json` beside it, to publish.
 */

import { htmlEscape } from "../util/text.ts";
import { PART_PAGE_SCRIPT, PART_PAGE_STYLE } from "./assets.ts";
import type { PartMesh } from "./part-mesh.ts";

const THREE = "https://cdn.jsdelivr.net/npm/three@0.147.0/build/three.min.js";
const ORBIT = "https://cdn.jsdelivr.net/npm/three@0.147.0/examples/js/controls/OrbitControls.js";
const FONTS = "https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=IBM+Plex+Sans:wght@400;500;600&display=swap";

const ICONS = {
    iso: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"><path d="M8 1.8 14 5v6.2L8 14.4 2 11.2V5z"/><path d="M2 5l6 3.2L14 5M8 8.2v6.2"/></svg>',
    top: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3"><rect x="2.5" y="2.5" width="11" height="11" rx="1.5"/><path d="M2.5 6.5h11" opacity=".45"/></svg>',
    front: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3"><rect x="2.5" y="4.5" width="11" height="9" rx="1.5"/><path d="M4.5 2.5h7" opacity=".45"/></svg>',
    right: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3"><rect x="4.5" y="2.5" width="9" height="11" rx="1.5"/><path d="M2.5 4.5v7" opacity=".45"/></svg>',
    prev: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M10 3.5 5.5 8l4.5 4.5"/></svg>',
    next: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3.5 10.5 8 6 12.5"/></svg>'
};

/** A mesh as the viewer loads it: each primitive's arrays, and its edges', base64 encoded. */
export interface PageMesh {
    primitives: { color: number[]; positions: string; normals: string; indices: string }[];
    edges: string;
    /** Cosmetic threads' helices, as line segments */
    threads: string;
    mateConnectors: PartMesh["mateConnectors"];
    bounds: PartMesh["bounds"];
    metallic: number;
}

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
}

function base64(bytes: Uint8Array): string {
    let binary = "";
    for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(binary);
}

// Positions to the micrometer and normals to 1e-4 compress better, and look the same
const floats = (values: readonly number[], step: number): string =>
    base64(new Uint8Array(Float32Array.from(values, (value) => Math.round(value / step) * step).buffer));

function segments(polylines: readonly PartMesh["edges"][number][]): number[] {
    const out: number[] = [];
    for (const line of polylines) {
        for (let i = 0; i + 1 < line.length; i++) out.push(...line[i]!, ...line[i + 1]!);
    }
    return out;
}

export function pageMesh(mesh: PartMesh): PageMesh {
    return {
        primitives: mesh.primitives.map((primitive) => ({
            color: [...primitive.color],
            positions: floats(primitive.positions, 1e-6),
            normals: floats(primitive.normals, 1e-4),
            indices: base64(new Uint8Array(Uint32Array.from(primitive.indices).buffer))
        })),
        edges: floats(segments(mesh.edges), 1e-6),
        threads: floats(segments(mesh.threads), 1e-6),
        mateConnectors: mesh.mateConnectors,
        bounds: mesh.bounds,
        metallic: mesh.metallic
    };
}

export interface PartPage {
    page: string;
    /** An Artifact's data, to write beside it as `parts.json` */
    data?: string;
}

/**
 * The viewer page of `entries`. With none, it shows `status` until a host posts it parts.
 *
 * A host (`fs audit`'s page, VS Code's preview) can post it `{fsParts: {parts, show}}` to show other parts (`show` the
 * key of the one to show), `{fsShow: {target, values}}` for the part a configuration panel chose, and `{fsStatus: text}`
 * for a note (empty clears it).
 */
export function partPage(title: string, entries: readonly PageEntry[], options: { artifact?: boolean; status?: string } = {}): PartPage {
    const data = JSON.stringify({ parts: entries, ...(options.status ? { status: options.status } : {}) });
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
      <div class="group-btns">
        <button class="btn toggle" id="edges" type="button" aria-pressed="true"><span class="switch"></span><span class="label">Edges</span></button>
        <button class="btn toggle" id="threads" type="button" aria-pressed="true"><span class="switch"></span><span class="label">Threads</span></button>
        <button class="btn toggle" id="mates" type="button" aria-pressed="true"><span class="switch"></span><span class="label">Mate connectors</span></button>
      </div>
      <div class="group-btns">
        <button class="btn" type="button" data-view="iso" title="Isometric">${ICONS.iso}<span class="label">Iso</span></button>
        <button class="btn" type="button" data-view="top" title="Top">${ICONS.top}<span class="label">Top</span></button>
        <button class="btn" type="button" data-view="front" title="Front">${ICONS.front}<span class="label">Front</span></button>
        <button class="btn" type="button" data-view="right" title="Right">${ICONS.right}<span class="label">Right</span></button>
      </div>
    </div>
    <div class="bar bottom group-btns">
      <button class="btn" id="prev" type="button" title="Previous (&uarr;)">${ICONS.prev}</button>
      <span class="step" id="step"></span>
      <button class="btn" id="next" type="button" title="Next (&darr;)">${ICONS.next}</button>
    </div>
  </main>
  <section class="panel sheet" id="sheet"></section>
</div>`;
    const inline = options.artifact ? "" : `<script type="application/json" id="parts-data">${safe(data)}</script>`;
    const scripts = `<script src="${THREE}"></script>\n<script src="${ORBIT}"></script>\n${inline}\n<script>${safe(PART_PAGE_SCRIPT)}</script>`;
    const head =
        `<title>${htmlEscape(title)}</title>\n<meta name="claude:viewport-fit-sides" content="cover">\n` +
        `<link rel="stylesheet" href="${FONTS}">\n<style>${PART_PAGE_STYLE}</style>`;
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
