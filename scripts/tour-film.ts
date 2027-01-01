/**
 * Draws the splash screen's clips, `src/frontend/features/tour/film/<id>.mp4`, a frame at a time, and cuts Aster's from
 * the one on its page. Needs ffmpeg, Playwright on `NODE_PATH`, and `npm run aster:examples` first. Calls no Onshape.
 *
 *     npx tsx scripts/tour-film.ts              all of them, in about a minute
 *     npx tsx scripts/tour-film.ts hardware     only that one
 *     npx tsx scripts/tour-film.ts hardware 30  a picture of that frame of it, in the folder it prints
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
import type { AssemblyScene } from "../skill/src/assembly/scene.ts";
import {
    exampleFilePath,
    EXAMPLES_PATH,
    type DesignExample
} from "../src/backend/features/aster/contract.ts";

const FPS = 30;
const TABS = 4;
/** How long a clip's end fades into its start, in frames. */
const FADE = 12;
/** Aster's own clip, without the words under it, at the others' shape. */
const ASTER_CROP = "crop=720:406:0:60";

interface Page {
    goto: (url: string) => Promise<unknown>;
    waitForFunction: (code: string) => Promise<unknown>;
    evaluate: (code: string) => Promise<unknown>;
    screenshot: (to: object) => Promise<unknown>;
}

interface Clip {
    id: string;
    frames: number;
}

const root = resolve(import.meta.dirname, "..");
const film = join(root, "src/frontend/features/tour/film");
const work = mkdtempSync(join(tmpdir(), "tour-film-"));
const site = join(work, "site");
mkdirSync(join(site, "files"), { recursive: true });

async function writeSite(): Promise<void> {
    const examples = JSON.parse(
        readFileSync(join(root, "public", EXAMPLES_PATH), "utf8")
    ) as DesignExample[];
    const { manifest } = examples.find(({ id }) => id === "thrifty-elevator")!;
    const carriage = manifest.documents.find(
        ({ name }) => name === "Carriage"
    )!.scene;
    const fileOf = (hash: string) =>
        join(root, "public", exampleFilePath(hash));
    const { packs } = JSON.parse(
        gunzipSync(readFileSync(fileOf(carriage))).toString()
    ) as AssemblyScene;
    for (const hash of [carriage, ...packs!]) {
        cpSync(fileOf(hash), join(site, "files", `${hash}.bin`));
    }
    writeFileSync(join(site, "given.json"), JSON.stringify({ carriage }));
    cpSync(film, site, { recursive: true });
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
    ".json": "application/json",
    ".webp": "image/webp"
};

await writeSite();
const server = createServer(({ url = "/" }, response) => {
    const path = join(site, url === "/" ? "film.html" : url);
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

const [only, ...pictured] = process.argv.slice(2);
const pictureOf = (id: string, frame: number | string) =>
    join(work, `${id}-${String(frame).padStart(4, "0")}.jpg`);

async function draw(tab: number): Promise<Clip[]> {
    const browser = await chromium.launch({
        args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"]
    });
    const page = await browser.newPage({
        viewport: { width: 540, height: 304 },
        deviceScaleFactor: 2
    });
    await page.goto(`http://127.0.0.1:${port}/`);
    await page.waitForFunction("window.film");
    const all = (await page.evaluate("window.film.clips")) as Clip[];
    const clips = all.filter(({ id }) => !only || id === only);
    const pictures = clips.flatMap(({ id, frames }) =>
        pictured.length > 0
            ? pictured.map((frame) => ({ id, frame: Number(frame) }))
            : Array.from({ length: frames }, (_, frame) => ({ id, frame }))
    );
    for (const { id, frame } of pictures.filter((_, i) => i % TABS === tab)) {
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

const ENCODED = [
    ...["-c:v", "libx264", "-preset", "slow", "-crf", "29"],
    ...["-pix_fmt", "yuv420p", "-movflags", "+faststart", "-an"]
];

/** The last frame, which shows what the clip is of, as its still. */
function writeStill(id: string, from: string, ...at: string[]): void {
    ffmpeg(
        ...at,
        "-i",
        from,
        "-frames:v",
        "1",
        "-quality",
        "75",
        join(film, `${id}.still.webp`)
    );
}

function write({ id, frames }: Clip): void {
    const read = (from: number, count: number) => [
        ...["-framerate", String(FPS), "-start_number", String(from)],
        ...["-t", String(count / FPS), "-i", pictureOf(id, "%04d")]
    ];
    const offset = (frames - 2 * FADE) / FPS;
    ffmpeg(
        ...read(FADE, frames - FADE),
        ...read(0, FADE),
        "-filter_complex",
        `[0][1]xfade=duration=${FADE / FPS}:offset=${offset},scale=720:-2[out]`,
        ...["-map", "[out]", ...ENCODED, join(film, `${id}.mp4`)]
    );
    writeStill(id, join(film, `${id}.mp4`), "-ss", String(offset - 0.2));
}

const [clips] = await Promise.all(
    Array.from({ length: TABS }, (_, tab) => draw(tab))
);
server.close();
if (pictured.length === 0) {
    clips.forEach(write);
    const aster = join(root, "src/frontend/features/aster/film/real.mp4");
    const cut = join(film, "aster.mp4");
    ffmpeg("-i", aster, "-vf", ASTER_CROP, ...ENCODED, cut);
    writeStill("aster", cut, "-ss", "4");
}
console.log(work);
