/**
 * Draws Aster's video, `src/frontend/features/aster/film/aster-film.mp4`, a frame at a time from the example robot. Needs
 * ffmpeg, Playwright on `NODE_PATH`, and `npm run aster:examples` first. Calls no Onshape.
 *
 *     npx tsx scripts/aster-film.ts            the whole video, in about six minutes
 *     npx tsx scripts/aster-film.ts 8.5 29     a picture at each of those seconds, in the folder it prints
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
import { Loader } from "../skill/src/assembly/load.ts";
import { loadSandbox } from "../skill/src/assembly/sandbox.ts";
import type { AssemblyScene } from "../skill/src/assembly/scene.ts";
import {
    exampleFilePath,
    EXAMPLES_PATH,
    type DesignExample
} from "../src/backend/features/aster/contract.ts";

const SIZE = 540;
const FPS = 30;
const TABS = 4;
/** The whole robot, for before the video plays. */
const POSTER_SECONDS = 17.2;
const GRAMS_PER_POUND = 453.592;
const CARRIAGE = "Elevator/Stages/Carriage/";
const PLATES = ["Back Plate", "Left Side Plate", "Right Side Plate"];
const EXAMPLES = "skill/plugin/frcdesign/skills/frc-parts/examples";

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
mkdirSync(join(site, "before"), { recursive: true });

/** The carriage as it was, with its plates solid. */
async function buildBefore() {
    cpSync(join(root, EXAMPLES), join(work, "examples"), { recursive: true });
    const path = join(work, "examples/robot/Carriage.assembly.json");
    const file = JSON.parse(readFileSync(path, "utf8")) as {
        parts: Record<string, { lighten?: unknown }>;
    };
    for (const name of PLATES) delete file.parts[name].lighten;
    writeFileSync(path, JSON.stringify(file));
    await Promise.all([loadGeometryKernel(), loadSandbox()]);
    const { files, manifest } = buildRobot(
        new Loader(await partLibrary(root, "examples")),
        path,
        { isChecked: false }
    );
    for (const [hash, bytes] of files) {
        writeFileSync(join(site, "before", `${hash}.bin`), bytes);
    }
    return sceneOf(files.get(manifest.documents[0].scene)!);
}

function sceneOf(bytes: Uint8Array): AssemblyScene {
    return JSON.parse(gunzipSync(bytes).toString()) as AssemblyScene;
}

function modelsOf(scene: AssemblyScene, within: string) {
    return PLATES.map((name) => {
        const part = scene.parts.find(({ id }) => id === within + name)!;
        return scene.models[part.model];
    });
}

function poundsOf(models: AssemblyScene["models"]): number {
    const grams = models.reduce((sum, each) => sum + (each.massGrams ?? 0), 0);
    return grams / GRAMS_PER_POUND;
}

async function writeSite(): Promise<void> {
    const examples = JSON.parse(
        readFileSync(join(root, "public", EXAMPLES_PATH), "utf8")
    ) as DesignExample[];
    const { manifest } = examples.find(({ id }) => id === "reefscape")!;
    const { scene } = manifest.documents[0];
    const fileOf = (hash: string) =>
        join(root, "public", exampleFilePath(hash));
    const after = sceneOf(readFileSync(fileOf(scene)));
    mkdirSync(join(site, "after"));
    for (const hash of [scene, ...after.packs!]) {
        cpSync(fileOf(hash), join(site, "after", `${hash}.bin`));
    }
    const was = await buildBefore();
    const solid = modelsOf(was, "");
    const [petals, middle] = readFileSync(
        join(film, "../components/aster-icon.tsx"),
        "utf8"
    ).matchAll(/ d="([^"]+)"/g);
    writeFileSync(
        join(site, "given.json"),
        JSON.stringify({
            scene: `after/${scene}.bin`,
            before: Object.fromEntries(
                solid.map(({ packed }, i) => [
                    CARRIAGE + PLATES[i],
                    [`before/${was.packs![packed![0]]}.bin`, packed![1]]
                ])
            ),
            parts: manifest.parts,
            masses: {
                before: poundsOf(solid),
                after: poundsOf(modelsOf(after, CARRIAGE))
            },
            flower: `<svg viewBox="0 0 512 512" fill="currentColor"><path d="${petals[1]}"/><path fill-rule="evenodd" d="${middle[1]}"/></svg>`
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

const seconds = process.argv.slice(2).map(Number);
const pictureAt = (frame: number) =>
    join(work, `${String(frame).padStart(4, "0")}.jpg`);

async function draw(tab: number): Promise<void> {
    const browser = await chromium.launch({
        args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"]
    });
    const page = await browser.newPage({
        viewport: { width: SIZE, height: SIZE },
        deviceScaleFactor: 2
    });
    await page.goto(`http://127.0.0.1:${port}/`);
    await page.waitForFunction("window.film");
    const count = (await page.evaluate("window.film.frames")) as number;
    const frames = seconds.length
        ? seconds.map((each) => Math.round(each * FPS))
        : Array.from({ length: count }, (_, i) => i);
    for (const frame of frames.filter((_, i) => i % TABS === tab)) {
        await page.evaluate(`window.film.draw(${frame})`);
        await page.screenshot({
            path: pictureAt(frame),
            type: "jpeg",
            quality: 95
        });
    }
    await browser.close();
}

await Promise.all(Array.from({ length: TABS }, (_, tab) => draw(tab)));
server.close();
if (seconds.length === 0) {
    const ffmpeg = (...args: string[]) =>
        execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...args]);
    ffmpeg(
        ...["-framerate", String(FPS), "-i", join(work, "%04d.jpg")],
        ...["-c:v", "libx264", "-preset", "slow", "-crf", "29"],
        ...["-pix_fmt", "yuv420p", "-movflags", "+faststart"],
        join(film, "aster-film.mp4")
    );
    ffmpeg(
        ...["-i", pictureAt(POSTER_SECONDS * FPS), "-quality", "80"],
        join(film, "aster-film.webp")
    );
}
console.log(work);
