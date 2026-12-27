import { createHash } from "node:crypto";
import { gzipSync } from "node:zlib";
import {
    MAX_FILE_BYTES,
    MAX_STUDIO_BYTES,
    type MissingFilesOut,
    type PublishOut,
    type StudioManifest
} from "../../../src/backend/features/studio/contract.ts";
import type { PageMesh } from "../../../fs/src/cli/page-mesh.ts";
import { pictureOf } from "../get.ts";
import { PartsError } from "../library.ts";
import { check } from "./checks.ts";
import type { Loader } from "./load.ts";
import { packMeshes } from "./mesh-pack.ts";
import { posedMesh } from "./posed-mesh.ts";
import type { AssemblyScene } from "./scene.ts";
import { massOf } from "./scene-mass.ts";
import { documentsOf, fileNamer, toScene } from "./to-scene.ts";

/** How much text a pack's meshes are before another is started: about half a megabyte once it's sent. */
const PACK_LENGTH = 4_000_000;

/** What a published robot's page says of it, for whoever ran the command. */
interface Published {
    url: string;
    problems: number;
    uploaded: number;
}

/**
 * Shows an assembly, and each inside it, on its robot's page in Studio. Everything is built and checked here, so the
 * app only stores what it's sent. Neither the assemblies' own files nor their comments are.
 */
export async function publish(
    loader: Loader,
    path: string,
    key: string | undefined,
    app: string
): Promise<Published> {
    if (!key) {
        throw new PartsError(
            "Set FRCDESIGN_STUDIO_KEY to the robot's upload key, from its Share menu in Studio"
        );
    }
    const api = apiOf(app, key);
    // A key that doesn't work is found before the minutes of building
    await api.missing([]);

    const { files, manifest, problems } = buildRobot(loader, path);
    const missing = await api.missing([...files.keys()]);
    for (const hash of missing) await api.upload(hash, files.get(hash)!);
    const { url } = await api.publish(manifest);
    return {
        url,
        problems,
        uploaded: missing.length
    };
}

/** A robot's page, and the files it names by their hashes. */
interface BuiltRobot {
    manifest: StudioManifest;
    files: Map<string, Uint8Array<ArrayBuffer>>;
    problems: number;
}

/** Builds and checks an assembly, and each inside it. */
export function buildRobot(loader: Loader, path: string): BuiltRobot {
    const files = new Map<string, Uint8Array<ArrayBuffer>>();
    const add = (bytes: Uint8Array): string => {
        const hash = createHash("sha256").update(bytes).digest("hex");
        if (bytes.length > MAX_FILE_BYTES) throw tooLarge();
        files.set(hash, new Uint8Array(bytes));
        return hash;
    };
    const addJson = (value: unknown) => add(gzipSync(JSON.stringify(value)));

    const whole = loader.load(path);
    const fileOf = fileNamer(path);
    const documents = documentsOf(whole, path).map(
        ({ file, name, path }, i) => {
            const assembly = i === 0 ? whole : loader.load(path);
            return {
                file,
                name,
                scene: toScene(assembly, fileOf),
                report: check(assembly)
            };
        }
    );
    const [{ scene, report }] = documents;
    const { count, grams, isPartial } = massOf(scene);
    const packs = packsOf(documents.map(({ scene }) => scene)).map(
        ({ meshes, scenes }) => ({
            file: add(gzipSync(packMeshes(meshes))),
            meshes,
            scenes
        })
    );
    const manifest: StudioManifest = {
        documents: documents.map(({ file, name, scene, report }) => ({
            file,
            name,
            scene: addJson(
                withPacks(
                    scene,
                    packs.filter(({ scenes }) => scenes.has(scene))
                )
            ),
            report: addJson(report)
        })),
        packs: packs.map(({ file }) => file),
        picture: add(pictureOf(posedMesh(whole, whole.poses[0]), "iso")),
        parts: count,
        massGrams: grams,
        isMassPartial: isPartial,
        units: scene.units
    };
    const total = [...files.values()].reduce(
        (sum, { length }) => sum + length,
        0
    );
    if (total > MAX_STUDIO_BYTES) throw tooLarge();
    return { manifest, files, problems: report.findings.length };
}

interface Pack {
    meshes: PageMesh[];
    /** Those that draw every one of its meshes. */
    scenes: Set<AssemblyScene>;
}

/**
 * Shares out every mesh, once each, the largest first. A pack's are all drawn by the same scenes, so that opening one
 * reads nothing it doesn't draw.
 */
function packsOf(scenes: AssemblyScene[]): Pack[] {
    const drawnIn = new Map<PageMesh, Set<AssemblyScene>>();
    for (const scene of scenes) {
        for (const { mesh } of scene.models) {
            const already = drawnIn.get(mesh!) ?? new Set();
            drawnIn.set(mesh!, already.add(scene));
        }
    }
    const packs: Pack[] = [];
    const filling = new Map<string, { pack: Pack; length: number }>();
    const largestFirst = [...drawnIn].sort(([a], [b]) => sizeOf(b) - sizeOf(a));
    for (const [mesh, drawing] of largestFirst) {
        const key = [...drawing].map((scene) => scenes.indexOf(scene)).join();
        const length = JSON.stringify(mesh).length;
        const last = filling.get(key);
        if (last && last.length + length <= PACK_LENGTH) {
            last.pack.meshes.push(mesh);
            last.length += length;
            continue;
        }
        const pack = { meshes: [mesh], scenes: drawing };
        packs.push(pack);
        filling.set(key, { pack, length });
    }
    return packs;
}

function sizeOf({ bounds: [low, high] }: PageMesh): number {
    return Math.hypot(...high.map((value, i) => value - low[i]));
}

/** The scene with its meshes named by where they're packed. */
function withPacks(
    scene: AssemblyScene,
    packs: { file: string; meshes: PageMesh[] }[]
): AssemblyScene {
    const places = new Map(
        packs.flatMap(({ meshes }, pack) =>
            meshes.map((mesh, i): [PageMesh, [number, number]] => [
                mesh,
                [pack, i]
            ])
        )
    );
    return {
        ...scene,
        models: scene.models.map(({ mesh, ...model }) => ({
            ...model,
            packed: places.get(mesh!)
        })),
        packs: packs.map(({ file }) => file)
    };
}

function tooLarge(): PartsError {
    return new PartsError(
        `It's too large to publish: its files can be ${MAX_STUDIO_BYTES / 1e6} MB, compressed`
    );
}

function apiOf(app: string, key: string) {
    const { protocol, hostname, origin } = new URL(app);
    // The key would be readable on the way
    if (protocol !== "https:" && hostname !== "localhost") {
        throw new PartsError("--app has to start with https://");
    }
    const send = async (
        method: string,
        path: string,
        body: string | Uint8Array<ArrayBuffer>,
        type: string
    ): Promise<Response> => {
        const response = await fetch(`${origin}/api/studio-upload/${path}`, {
            method,
            body,
            headers: { authorization: `Bearer ${key}`, "content-type": type }
        }).catch((error: Error) => {
            throw new PartsError(
                `${origin} can't be reached: ${error.message}`
            );
        });
        if (!response.ok) throw new PartsError(await problemOf(response));
        return response;
    };
    const sendJson = async <T>(path: string, body: unknown): Promise<T> => {
        const text = JSON.stringify(body);
        const response = await send("POST", path, text, "application/json");
        return (await response.json()) as T;
    };
    return {
        missing: async (files: string[]) =>
            (await sendJson<MissingFilesOut>("missing", { files })).missing,
        upload: (hash: string, bytes: Uint8Array<ArrayBuffer>) =>
            send("PUT", `files/${hash}`, bytes, "application/octet-stream"),
        publish: (manifest: StudioManifest) =>
            sendJson<PublishOut>("publish", manifest)
    };
}

async function problemOf(response: Response): Promise<string> {
    const text = await response.text();
    try {
        const { message } = JSON.parse(text) as { message?: string };
        if (message) return message;
    } catch {
        // Not the app's own answer
    }
    return `The app answered ${response.status}`;
}
