import { createHash } from "node:crypto";
import { gzipSync } from "node:zlib";
import {
    MAX_FILE_BYTES,
    MAX_STUDIO_BYTES,
    type MissingFilesOut,
    type PublishOut,
    type StudioManifest
} from "../../../src/backend/features/studio/contract.ts";
import { pictureOf } from "../get.ts";
import { PartsError } from "../library.ts";
import { check } from "./checks.ts";
import type { Loader } from "./load.ts";
import { posedMesh } from "./posed-mesh.ts";
import { massOf } from "./scene-mass.ts";
import { documentsOf, fileNamer, toScene } from "./to-scene.ts";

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
    const scene = toScene(whole, fileOf);
    const report = check(whole);
    const { count, grams, isPartial } = massOf(scene);
    const manifest: StudioManifest = {
        documents: documentsOf(whole, path).map(({ file, name, path }, i) => {
            const shown = i === 0 ? whole : loader.load(path);
            return {
                file,
                name,
                scene: addJson(i === 0 ? scene : toScene(shown, fileOf)),
                report: addJson(i === 0 ? report : check(shown))
            };
        }),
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
