/**
 * Draws the pictures of FeatureScripts' tips (`src/frontend/features/featurescripts/tips.ts`), offline, from the
 * features themselves: `npm run tips`. Run it after changing what one shows.
 */
import { mkdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import { loadConfig } from "../fs/src/cli/config.ts";
import { meshPart, meshRun, type PartMesh } from "../fs/src/cli/part-mesh.ts";
import { png, projection, render } from "../fs/src/cli/raster.ts";
import { geometryEvaluator } from "../fs/src/cli/render.ts";
import { runFeature } from "../fs/src/cli/run-feature.ts";
import { screenshot } from "../fs/src/cli/ui-node.ts";
import { renderFeature } from "../fs/src/cli/ui.ts";
import { geometryModel } from "../fs/src/eval/geometry.ts";
import type { Vec3 } from "../fs/src/eval/vectors.ts";
import { nodeFiles } from "../fs/src/util/node-files.ts";
import { resolve } from "../fs/src/util/node-io.ts";

const OUT = "src/frontend/features/featurescripts/tip-pictures";
const FRAME = resolve("featurescripts/released/frame/robotFrame.fs");
const FASTENERS = resolve("featurescripts/fasteners/fasteners.fs");
const VIEW = "iso";
const INCH = 0.0254;
/** As `edgeScene` draws it. */
const EDGE_LENGTH = 3.5 * INCH;

/** What Onshape draws a selection in, and a manipulator. */
const SELECTED = "#f28019";
const MANIPULATOR = "#228be6";

interface Size {
    width: number;
    height: number;
}
/** Twice the size they're shown at. */
const WIDE: Size = { width: 640, height: 400 };
const SQUARE: Size = { width: 500, height: 480 };
const HALF: Size = { width: 360, height: 270 };

const config = loadConfig(nodeFiles, process.cwd());
const project = config.project(nodeFiles);
const evaluator = await geometryEvaluator(config);
const scenes = evaluator.module(
    resolve("featurescripts/released/frame/robotFrame.tips.local.fs")
);

function frame(sceneName: string, choices: Record<string, string>): PartMesh {
    const run = runFeature(project, evaluator, FRAME, {
        scene: scenes,
        sceneName,
        choices: new Map(Object.entries(choices))
    });
    const mesh = meshRun(run);
    run.model.solids.dispose();
    return mesh;
}

/** The frame as it is once its dialog closes, with nothing highlighted. */
function closed(mesh: PartMesh): PartMesh {
    return { ...mesh, highlights: undefined };
}

function moved(mesh: PartMesh, by: Vec3): PartMesh {
    const move = (p: Vec3): Vec3 => [p[0] + by[0], p[1] + by[1], p[2] + by[2]];
    return {
        ...mesh,
        primitives: mesh.primitives.map((each) => ({
            ...each,
            positions: Array.from(
                each.positions,
                (value, i) => value + by[i % 3]
            )
        })),
        edges: mesh.edges.map((polyline) => polyline.map(move)),
        bounds: [move(mesh.bounds[0]), move(mesh.bounds[1])]
    };
}

function together(meshes: readonly PartMesh[]): PartMesh {
    const [first] = meshes;
    const corner = (end: 0 | 1, pick: (...values: number[]) => number) =>
        [0, 1, 2].map((axis) =>
            pick(...meshes.map((each) => each.bounds[end][axis]))
        ) as Vec3;
    return {
        ...first,
        primitives: meshes.flatMap((each) => each.primitives),
        edges: meshes.flatMap((each) => each.edges),
        mateConnectors: [],
        bounds: [corner(0, Math.min), corner(1, Math.max)]
    };
}

type Place = (p: Vec3) => [number, number];

/** The mesh as a PNG, with `overlay`'s SVG over it, and `underlay`'s under. */
async function picture(
    mesh: PartMesh,
    { width, height }: Size,
    overlay?: (place: Place) => string,
    fitted?: PartMesh,
    underlay?: (place: Place) => string
): Promise<Buffer> {
    const image = png(render(mesh, VIEW, width, height, 3, 0, fitted));
    if (!overlay && !underlay) return Buffer.from(image);
    const { toScreen } = projection(fitted ?? mesh, VIEW, width, height);
    const drawn = (layer?: (place: Place) => string) =>
        Buffer.from(
            `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${
                layer?.((p) => {
                    const [x, y] = toScreen(p);
                    return [x, y];
                }) ?? ""
            }</svg>`
        );
    return sharp(drawn(underlay))
        .composite([{ input: Buffer.from(image) }, { input: drawn(overlay) }])
        .png()
        .toBuffer();
}

function line(from: [number, number], to: [number, number]): string {
    return `<line x1="${from[0]}" y1="${from[1]}" x2="${to[0]}" y2="${to[1]}" stroke="${SELECTED}" stroke-width="5" stroke-linecap="round"/>`;
}

/** A hole's edge, flat on the plane Z = 0. */
function circle(place: Place, x: number, radius: number): string {
    const points = Array.from({ length: 24 }, (_, i) => {
        const angle = (i * Math.PI) / 12;
        return place([
            x + radius * Math.cos(angle),
            radius * Math.sin(angle),
            0
        ]).join();
    });
    return `<polygon points="${points.join(" ")}" fill="none" stroke="${SELECTED}" stroke-width="4"/>`;
}

function dot([x, y]: [number, number], radius: number, fill: string): string {
    return `<circle cx="${x}" cy="${y}" r="${radius}" fill="${fill}" stroke="#fff" stroke-width="2.5"/>`;
}

/** The arrow that drags a length, from the point along X. */
function arrow(place: Place, from: Vec3): string {
    const [x, y] = place(from);
    const [ax, ay] = place([from[0] + INCH, from[1], from[2]]);
    const angle = (Math.atan2(ay - y, ax - x) * 180) / Math.PI;
    return `<path transform="translate(${x} ${y}) rotate(${angle})" d="M0 -4H34V-14L60 0L34 14V4H0Z" fill="${MANIPULATOR}" stroke="#fff" stroke-width="2" stroke-linejoin="round"/>`;
}

/** A mouse pointer, its tip at the point. */
function pointer([x, y]: [number, number]): string {
    return `<path transform="translate(${x} ${y}) scale(2)" d="M0 0V17L4.5 13L7.5 19.5L10.5 18L7.5 12H13Z" fill="#fff" stroke="#000" stroke-width="1.2" stroke-linejoin="round"/>`;
}

async function save(name: string, image: Buffer): Promise<void> {
    const { size } = await sharp(image)
        .webp({ quality: 85 })
        .toFile(`${OUT}/${name}.webp`);
    console.log(`${name}: ${Math.round(size / 1024)} KB`);
}

interface Frame {
    image: Buffer;
    /** Milliseconds */
    delay: number;
}

async function saveAnimation(name: string, frames: Frame[]): Promise<void> {
    const { size } = await sharp(
        frames.map(({ image }) => image),
        { join: { animated: true } }
    )
        .webp({
            quality: 80,
            effort: 4,
            loop: 0,
            delay: frames.map(({ delay }) => delay)
        })
        .toFile(`${OUT}/${name}.webp`);
    console.log(
        `${name}: ${Math.round(size / 1024)} KB, ${frames.length} frames`
    );
}

/** Clicking the manipulator's points in turn, each putting that point of the frame on the edge. */
async function ninePoints(): Promise<void> {
    // As `ninePointOffsets` orders them: center, bottom, a top corner, and back
    const clicked = [4, 1, 8, 4];
    const placed = new Map(
        [...new Set(clicked)].map((index) => [
            index,
            closed(
                frame("edgeScene", {
                    placement: "EDGE",
                    index: String(index),
                    tieHoles: "false"
                })
            )
        ])
    );
    const fitted = together([...placed.values()]);
    const points = (mesh: PartMesh): Vec3[] => {
        const [lo, hi] = mesh.bounds;
        const at = (axis: number, share: number) =>
            lo[axis] + (hi[axis] - lo[axis]) * share;
        return Array.from({ length: 9 }, (_, i) => [
            at(0, 0.5),
            at(1, (i % 3) / 2),
            at(2, Math.floor(i / 3) / 2)
        ]);
    };
    const frames: Frame[] = [];
    for (let i = 0; i + 1 < clicked.length; i++) {
        const mesh = placed.get(clicked[i])!;
        const all = points(mesh);
        const onEdge = all.reduce((best, each) =>
            Math.hypot(each[1], each[2]) < Math.hypot(best[1], best[2])
                ? each
                : best
        );
        const next = points(placed.get(clicked[i + 1])!);
        const target =
            all[next.findIndex((each) => Math.hypot(each[1], each[2]) < 1e-6)];
        for (const isClicking of [false, true]) {
            const image = await picture(
                mesh,
                SQUARE,
                (place) =>
                    [
                        line(place([0, 0, 0]), place([EDGE_LENGTH, 0, 0])),
                        ...all.map((each) =>
                            dot(
                                place(each),
                                each === onEdge ? 13 : 10,
                                each === onEdge ? SELECTED : MANIPULATOR
                            )
                        ),
                        isClicking ? pointer(place(target)) : ""
                    ].join(""),
                fitted
            );
            frames.push({ image, delay: isClicking ? 700 : 900 });
        }
    }
    await saveAnimation("frame-nine-points", frames);
}

/** A frame on one rail of a sketched layout, by the corners of each: the back's is `faceScene`'s. */
async function sketchFace(): Promise<Buffer> {
    const rail = (x0: number, y0: number, x1: number, y1: number): Vec3[] =>
        [
            [x0, y0],
            [x1, y0],
            [x1, y1],
            [x0, y1]
        ].map(([x, y]) => [x * INCH, y * INCH, 0]);
    const back = rail(0, 3, 5, 4);
    const others = [rail(0, 0, 5, 1), rail(0, 1, 1, 3), rail(4, 1, 5, 3)];
    const mesh = frame("faceScene", { placement: "FACE", tieHoles: "false" });
    return picture(
        mesh,
        HALF,
        (place) =>
            line(place(back[0]), place(back[1])) +
            line(place(back[1]), place(back[2])),
        { ...mesh, edges: [...mesh.edges, ...others] },
        (place) =>
            others
                .map(
                    (corners) =>
                        `<polygon points="${corners.map(place).join(" ")}" fill="${MANIPULATOR}" fill-opacity="0.25" stroke="${MANIPULATOR}" stroke-width="2"/>`
                )
                .join("")
    );
}

/** The frame placed by each Selection type, with what's selected marked. */
async function selectionTypes(): Promise<void> {
    const untied = { tieHoles: "false" };
    const edge = frame("edgeScene", { placement: "EDGE", ...untied });
    await save(
        "frame-edge",
        await picture(edge, HALF, (place) =>
            line(place([0, 0, 0]), place([EDGE_LENGTH, 0, 0]))
        )
    );
    await save("frame-face", await sketchFace());
    const holes = frame("holesScene", { placement: "HOLES", ...untied });
    await save(
        "frame-holes",
        await picture(holes, HALF, (place) =>
            [0.5, 3.5].map((x) => circle(place, x * INCH, 0.1 * INCH)).join("")
        )
    );
    const point = frame("pointScene", {
        placement: "POINT",
        depth: "4 in",
        // So the end at the point faces the view
        oppositeDirection: "true",
        ...untied
    });
    await save(
        "frame-point",
        await picture(point, HALF, (place) =>
            dot(place([0, 0, 0]), 8, SELECTED)
        )
    );
}

/** A bracket stretching with the frame, as the screws at one of its ends are in tied holes. */
async function tiedHoles(): Promise<void> {
    const screwRun = runFeature(project, evaluator, FASTENERS, {
        feature: "fastenerScrew",
        choices: new Map([
            ["size", "NO_10_32"],
            ["head", "SOCKET"],
            ["length", "IN_0_5"]
        ])
    });
    const screw = meshPart(screwRun.model);
    screwRun.model.solids.dispose();

    const at = (length: number): PartMesh => {
        const tube = closed(
            frame("pointScene", {
                placement: "POINT",
                depth: `${length} in`,
                tieHolesBy: "COUNT",
                tiedHoleCount: "3"
            })
        );
        const context = evaluator.eval("newContextWithDefaults()");
        evaluator.eval(
            'tiedBracket(context, makeId("bracket"), length)',
            scenes,
            { context, length }
        );
        const model = geometryModel(context)!;
        const bracket = meshPart(model);
        model.solids.dispose();
        const screws = [1, 1.5, length - 1.5, length - 1].map((x) =>
            moved(screw, [x * INCH, 0, 0.625 * INCH])
        );
        return together([tube, bracket, ...screws]);
    };

    // Holes are spaced from the start, so only whole spacings keep the screws in them
    const meshes = [3.5, 4, 4.5, 5, 5.5].map(at);
    const longest = meshes.at(-1)!;
    // Room for the arrow
    const framing = together([longest, moved(longest, [0.5 * INCH, 0, 0])]);
    const images: Buffer[] = [];
    for (const mesh of meshes) {
        const end: Vec3 = [mesh.bounds[1][0], 0, 0];
        images.push(
            await picture(mesh, WIDE, (place) => arrow(place, end), framing)
        );
    }
    const there = images.map((image, i) => ({
        image,
        delay: i === 0 || i === images.length - 1 ? 1000 : 350
    }));
    const back = there.slice(1, -1).reverse();
    await saveAnimation("frame-tied-holes", [...there, ...back]);
}

/** The frame once its dialog closes, with Color tied holes on and off. */
async function tiedColors(): Promise<void> {
    for (const [name, colorTiedHoles] of [
        ["frame-colored", "true"],
        ["frame-uncolored", "false"]
    ] as const) {
        const mesh = frame("pointScene", {
            placement: "POINT",
            depth: "4 in",
            colorTiedHoles
        });
        await save(name, await picture(closed(mesh), HALF));
    }
}

/** Robot frame's dialog, down to the group with `parameter`, which is outlined. */
async function dialog(name: string, parameter: string): Promise<void> {
    const item = `[data-parameter-id='${parameter}']`;
    // Cut off around the dialog below
    const around = "#ff00ff";
    const style = `
        body { background: ${around} !important; }
        #feature-dialog { box-shadow: none !important; background: light-dark(#fff, #333) !important; }
        .ns-parameter-list { padding-block: 4px 8px !important; }
        .ns-preview-control,
        os-parameter-list-view > os-parameter-group:not(:has(${item})) { display: none !important; }
        .os-parameter-list-item${item} { outline: 2px solid ${SELECTED}; outline-offset: 1px; border-radius: 4px; }`;
    for (const theme of ["light", "dark"] as const) {
        const [page] = renderFeature(
            project,
            config.stdDir,
            FRAME,
            null,
            new Map(),
            { theme }
        );
        const file = join(tmpdir(), `${name}-${theme}.png`);
        screenshot(
            page.replace(
                "</head>",
                `<style>:root { color-scheme: ${theme}; }${style}</style></head>`
            ),
            file
        );
        await save(
            `${name}-${theme}`,
            await sharp(file).trim({ background: around }).png().toBuffer()
        );
        rmSync(file);
    }
}

mkdirSync(OUT, { recursive: true });
await ninePoints();
await selectionTypes();
await tiedColors();
await tiedHoles();
await dialog("frame-dialog-selection-type", "placement");
await dialog("frame-dialog-tie-holes", "tieHoles");
await dialog("frame-dialog-color-tied-holes", "colorTiedHoles");
