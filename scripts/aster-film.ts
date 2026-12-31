/**
 * Draws Aster's video, `src/frontend/features/aster/film/aster-film.mp4`, a frame at a time from the example robot. Needs
 * ffmpeg, Playwright on `NODE_PATH`, and `npm run aster:examples` first. Calls no Onshape.
 *
 *     npx tsx scripts/aster-film.ts            the whole video, in about ten minutes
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
const POSTER_SECONDS = 60;
const INTAKE = "Intake/";
const ARMS = ["Left Arm", "Right Arm"];
/** What's another shape in the first intake, then what's only somewhere else. */
const CHANGED = [
    ...ARMS.map((name) => `Roller Frame/${name}`),
    "Pivot Gearbox/Motor Plate"
];
const MOVED = [2, 3].map((i) => `Pivot Gearbox/Motor Screws#${i}`);
/** Where its motor's screws were, in degrees: two of them behind the first gear. */
const FIRST_SCREWS = [90, 150, -150, -90];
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

interface EditedFile {
    parts: Record<
        string,
        {
            material?: string;
            motors?: Record<string, { screws: number[] }>;
        }
    >;
}

/** The first intake, with what the video's checks find: heavy arms, screws behind a gear, and loose bearings. */
async function buildFirst(): Promise<AssemblyScene> {
    cpSync(join(root, EXAMPLES), join(work, "examples"), { recursive: true });
    const pathOf = (name: string) =>
        join(work, `examples/robot/${name}.assembly.json`);
    const edit = (
        name: string,
        change: (parts: EditedFile["parts"]) => void
    ) => {
        const file = JSON.parse(
            readFileSync(pathOf(name), "utf8")
        ) as EditedFile;
        change(file.parts);
        writeFileSync(pathOf(name), JSON.stringify(file));
    };
    edit("Roller Frame", (parts) => {
        for (const name of ARMS) parts[name].material = "aluminum";
        delete parts["Bearing Screws"];
    });
    edit("Pivot Gearbox", (parts) => {
        parts["Motor Plate"].motors!.motor.screws = FIRST_SCREWS;
    });
    await Promise.all([loadGeometryKernel(), loadSandbox()]);
    const { files, manifest } = buildRobot(
        new Loader(await partLibrary(root, "examples")),
        pathOf("Intake"),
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
    const first = await buildFirst();
    const firstPart = (id: string) =>
        first.parts.find((part) => part.id === id)!;
    const [petals, middle] = readFileSync(
        join(film, "../components/aster-icon.tsx"),
        "utf8"
    ).matchAll(/ d="([^"]+)"/g);
    writeFileSync(
        join(site, "given.json"),
        JSON.stringify({
            scene: `after/${scene}.bin`,
            before: Object.fromEntries(
                CHANGED.map((id) => {
                    const { packed } = first.models[firstPart(id).model];
                    const [pack, at] = packed!;
                    return [
                        INTAKE + id,
                        [`before/${first.packs![pack]}.bin`, at]
                    ];
                })
            ),
            moved: Object.fromEntries(
                MOVED.map((id) => [INTAKE + id, firstPart(id).placed.start])
            ),
            parts: manifest.parts,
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
        ...["-vf", "scale=864:-2"],
        ...["-c:v", "libx264", "-preset", "slow", "-crf", "30"],
        ...["-pix_fmt", "yuv420p", "-movflags", "+faststart"],
        join(film, "aster-film.mp4")
    );
    ffmpeg(
        ...["-i", pictureAt(POSTER_SECONDS * FPS), "-quality", "80"],
        join(film, "aster-film.webp")
    );
}
console.log(work);
