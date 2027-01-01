/**
 * Draws the clips on Aster's page, `src/frontend/features/aster/film/<id>.mp4`, a frame at a time from the example robot,
 * and from its intake before a redesign (`film/first`) and before its checks too (`film/draft`). Needs ffmpeg, Playwright
 * on `NODE_PATH`, and `npm run aster:examples` first. Calls no Onshape.
 *
 *     npx tsx scripts/aster-film.ts            all of them, in a few minutes
 *     npx tsx scripts/aster-film.ts checks     only that one
 *     npx tsx scripts/aster-film.ts checks 30  a picture of that frame of it, in the folder it prints
 */
import { execFileSync } from "node:child_process";
import {
    cpSync,
    existsSync,
    mkdirSync,
    mkdtempSync,
    readFileSync,
    writeFileSync
} from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { extname, join, resolve } from "node:path";
import { gunzipSync } from "node:zlib";
import { build } from "esbuild";
import { loadGeometryKernel } from "../fs/src/eval/geometry-node.ts";
import { partLibrary } from "../skill/part-library.ts";
import { buildRobot } from "../skill/src/assembly/build-robot.ts";
import { uncheckedReport } from "../skill/src/assembly/checks.ts";
import { Loader } from "../skill/src/assembly/load.ts";
import { loadSandbox } from "../skill/src/assembly/sandbox.ts";
import type { AssemblyScene } from "../skill/src/assembly/scene.ts";
import {
    exampleFilePath,
    EXAMPLES_PATH,
    type DesignExample
} from "../src/backend/features/aster/contract.ts";

const WIDTH = 540;
const HEIGHT = 432;
const FPS = 30;
const TABS = 4;
/** How long a clip fades into its next stretch, and its end into its start, so it goes around with no jump. */
const FADE = 12;

interface Page {
    goto: (url: string) => Promise<unknown>;
    waitForFunction: (code: string) => Promise<unknown>;
    evaluate: (code: string) => Promise<unknown>;
    screenshot: (to: object) => Promise<unknown>;
}

const root = resolve(import.meta.dirname, "..");
const film = join(root, "src/frontend/features/aster/film");
const work = mkdtempSync(join(tmpdir(), "aster-film-"));
const site = join(work, "site");
mkdirSync(join(site, "files"), { recursive: true });

function sceneOf(bytes: Uint8Array): AssemblyScene {
    return JSON.parse(gunzipSync(bytes).toString()) as AssemblyScene;
}

/** Puts one of the film's own intakes on the site, and gives the name of its scene. */
function buildIntake(folder: string, loader: Loader): string {
    const { files, manifest } = buildRobot(
        loader,
        join(film, folder, "Intake.assembly.json"),
        uncheckedReport
    );
    for (const [hash, bytes] of files) {
        writeFileSync(join(site, "files", `${hash}.bin`), bytes);
    }
    return manifest.documents[0].scene;
}

async function writeSite(): Promise<void> {
    const examples = JSON.parse(
        readFileSync(join(root, "public", EXAMPLES_PATH), "utf8")
    ) as DesignExample[];
    const { manifest } = examples.find(({ id }) => id === "reefscape")!;
    const { scene } = manifest.documents[0];
    const fileOf = (hash: string) =>
        join(root, "public", exampleFilePath(hash));
    for (const hash of [
        scene,
        ...sceneOf(readFileSync(fileOf(scene))).packs!
    ]) {
        cpSync(fileOf(hash), join(site, "files", `${hash}.bin`));
    }
    await Promise.all([loadGeometryKernel(), loadSandbox()]);
    const loader = new Loader(await partLibrary(root, "examples"));
    writeFileSync(
        join(site, "given.json"),
        JSON.stringify({
            today: scene,
            first: buildIntake("first", loader),
            draft: buildIntake("draft", loader)
        })
    );
    cpSync(join(film, "film.html"), join(site, "index.html"));
    await build({
        entryPoints: [join(film, "film.ts")],
        outfile: join(site, "film.js"),
        bundle: true,
        format: "esm"
    });
}

const TYPES: Record<string, string> = {
    ".html": "text/html",
    ".js": "text/javascript",
    ".json": "application/json"
};

await writeSite();
const server = createServer(({ url = "/" }, response) => {
    const path = join(site, url === "/" ? "index.html" : url);
    if (!existsSync(path)) return response.writeHead(404).end();
    response
        .writeHead(200, { "content-type": TYPES[extname(path)] ?? "" })
        .end(readFileSync(path));
});
await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
const { port } = server.address() as { port: number };

const { chromium } = createRequire(import.meta.url)("playwright") as {
    chromium: {
        launch: (options: object) => Promise<{
            newPage: (options: object) => Promise<Page>;
            close: () => Promise<void>;
        }>;
    };
};

interface Clip {
    id: string;
    parts: number[];
}

const [only, ...pictured] = process.argv.slice(2);
const pictureOf = (id: string, frame: number | string) =>
    join(work, `${id}-${String(frame).padStart(4, "0")}.jpg`);
const sum = (parts: number[]) => parts.reduce((a, b) => a + b, 0);

async function draw(tab: number): Promise<Clip[]> {
    const browser = await chromium.launch({
        args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"]
    });
    const page = await browser.newPage({
        viewport: { width: WIDTH, height: HEIGHT },
        deviceScaleFactor: 2
    });
    await page.goto(`http://127.0.0.1:${port}/`);
    await page.waitForFunction("window.film");
    const all = (await page.evaluate("window.film.clips")) as Clip[];
    const clips = all.filter(({ id }) => !only || id === only);
    const frames = clips.flatMap(({ id, parts }) =>
        pictured.length > 0
            ? pictured.map((frame) => ({ id, frame: Number(frame) }))
            : Array.from({ length: sum(parts) }, (_, frame) => ({ id, frame }))
    );
    for (const { id, frame } of frames.filter((_, i) => i % TABS === tab)) {
        await page.evaluate(`window.film.draw("${id}", ${frame})`);
        await page.screenshot({
            path: pictureOf(id, frame),
            type: "jpeg",
            quality: 95
        });
    }
    await browser.close();
    return clips;
}

function ffmpeg(...args: string[]): void {
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...args]);
}

function write(clip: Clip): void {
    const { id, parts } = clip;
    // The start is shown last, as what the end fades into
    const stretches = parts.map((count, i) => {
        const from = sum(parts.slice(0, i));
        return i === 0 ? [from + FADE, count - FADE] : [from, count];
    });
    stretches.push([0, FADE]);
    const inputs = stretches.flatMap(([from, count]) => [
        ...["-framerate", String(FPS), "-start_number", String(from)],
        ...["-t", String(count / FPS), "-i", pictureOf(id, "%04d")]
    ]);
    let length = stretches[0][1];
    const fades = stretches.slice(1).map(([, count], i) => {
        const offset = (length - FADE) / FPS;
        length += count - FADE;
        return `[${i === 0 ? "0" : `f${i}`}][${i + 1}]xfade=duration=${FADE / FPS}:offset=${offset}[f${i + 1}]`;
    });
    const last = `[f${fades.length}]`;
    ffmpeg(
        ...inputs,
        ...["-filter_complex", `${fades.join(";")};${last}scale=720:-2[out]`],
        ...["-map", "[out]", "-c:v", "libx264", "-preset", "slow"],
        ...["-crf", "29", "-pix_fmt", "yuv420p", "-movflags", "+faststart"],
        join(film, `${id}.mp4`)
    );
    ffmpeg(
        ...["-i", pictureOf(id, sum(parts) - FADE - 1), "-quality", "75"],
        ...["-vf", "scale=720:-2", join(film, `${id}.webp`)]
    );
}

const [clips] = await Promise.all(
    Array.from({ length: TABS }, (_, tab) => draw(tab))
);
server.close();
if (pictured.length === 0) clips.forEach(write);
console.log(work);
