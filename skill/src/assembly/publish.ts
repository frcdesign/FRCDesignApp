import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { gzipSync } from "node:zlib";
import {
    MAX_FILE_BYTES,
    MAX_DESIGN_BYTES,
    MAX_VERSION_NOTE_LENGTH,
    type MissingFilesIn,
    type MissingFilesOut,
    type PublishIn,
    type PublishOut,
    type DesignManifest
} from "../../../src/backend/features/aster/contract.ts";
import type { PageMesh } from "../../../fs/src/cli/page-mesh.ts";
import { originOf, type Send, senderTo } from "../app/client.ts";
import { agentSender } from "../app/session.ts";
import { findLostLinks, type LostLinks, readDocuments } from "../app/links.ts";
import { robotUrl } from "../app/versions.ts";
import {
    rememberVersion,
    type SourceFiles,
    sourceOf,
    versionHere
} from "../app/working-copy.ts";
import { pictureOf } from "../get.ts";
import { PartsError } from "../library.ts";
import { findRenames, type NamedDocument } from "./relink.ts";
import { check } from "./checks.ts";
import type { Assembly, Loader } from "./load.ts";
import { packMeshes } from "./mesh-pack.ts";
import { posedMesh } from "./posed-mesh.ts";
import type { AssemblyScene } from "./scene.ts";
import { massOf } from "./scene-mass.ts";
import type { Report } from "./report.ts";
import { documentsOf, fileNamer, toScene } from "./to-scene.ts";

/** How much text a pack's meshes are before another is started: about half a megabyte once it's sent. */
const PACK_LENGTH = 4_000_000;

/** What a published robot's page says of it, for whoever ran the command. */
interface Published {
    url: string;
    version: number;
    problems: number;
    uploaded: number;
    /** What was renamed, so that comments on it still point at it. */
    renamed?: Record<string, string>;
    /** The open comments on parts that aren't there anymore. */
    lostLinks?: LostLinks;
}

interface PublishTo {
    app: string;
    /** The robot's id, for an agent that's signed in. */
    robot?: string;
    /** The robot's own upload key, which needs nobody signed in. */
    key?: string;
    /** The version's. */
    name?: string;
    /** What changed since the last version, and why. */
    note?: string;
    /** For a proposal, the robot's version whose changes these files now have. */
    onto?: number;
    /** What a proposal is for, now that it's changed. */
    about?: string;
    /** The robot's comments it answers, by id. */
    comments?: string[];
    /** Whether to publish over a version newer than these files. */
    isForced?: boolean;
}

/**
 * Makes an assembly, and each inside it, its robot's newest version in Aster. Everything is built and checked here, so
 * the app only stores what it's sent. The files it's read from are too, for the team alone, but not their comments.
 */
export async function publish(
    loader: Loader,
    path: string,
    { app, robot, key, ...given }: PublishTo
): Promise<Published> {
    const { name, note, onto, about, comments, isForced = false } = given;
    checkNote(note);
    checkNote(about, "--about");
    const api = apiOf({ app, robot, key });
    const here = robot && robotUrl(app, robot);
    const base =
        here && !isForced ? versionHere(here, resolve(path)) : undefined;
    // A key that doesn't work, or files that are out of date, are found before the minutes of building
    await api.missing({ files: [], base });

    const { files, manifest, problems, source, documents } = buildRobot(
        loader,
        path
    );
    const sourceFiles = Object.fromEntries(
        [...source.files].map(([each, bytes]) => {
            const zipped = new Uint8Array(gzipSync(bytes));
            const hash = hashOf(zipped);
            files.set(hash, zipped);
            return [each, hash];
        })
    );
    if (sizeOf(files) > MAX_DESIGN_BYTES) throw tooLarge();
    // An upload key reads nothing back
    const send = robot === undefined ? undefined : agentSender(app);
    const renames =
        send && findRenames(await readDocuments(send, robot!), documents);
    const missing = await api.missing({ files: [...files.keys()], base });
    for (const hash of missing) await api.upload(hash, files.get(hash)!);
    const { url, version } = await api.publish({
        ...manifest,
        source: { top: source.top, files: sourceFiles },
        name,
        note,
        base,
        onto,
        about,
        comments,
        renames
    });
    if (here) rememberVersion(here, version, source);
    const renamed = Object.assign(
        {},
        ...(renames ?? []).map(({ parts }) => parts)
    ) as Record<string, string>;
    return {
        url,
        version,
        problems,
        uploaded: missing.length,
        renamed: Object.keys(renamed).length ? renamed : undefined,
        // It's published, whether or not these can be read
        lostLinks:
            send &&
            (await findLostLinks(send, robot!, documents).catch(
                () => undefined
            ))
    };
}

export function checkNote(note: string | undefined, flag = "--note"): void {
    if (!note || note.length <= MAX_VERSION_NOTE_LENGTH) return;
    throw new PartsError(
        `${flag} can be ${MAX_VERSION_NOTE_LENGTH} letters long`
    );
}

const NOT_CHECKED: Report = {
    findings: [],
    guidance: [],
    accepted: [],
    joints: [],
    parts: 0,
    massGrams: 0,
    massUnknown: [],
    mockups: [],
    sizeMm: {}
};

/** A robot's page, and the files it names by their hashes. */
interface BuiltRobot {
    manifest: DesignManifest;
    files: Map<string, Uint8Array<ArrayBuffer>>;
    problems: number;
    source: SourceFiles;
    documents: NamedDocument[];
}

/** Builds an assembly, and each inside it, and checks them, unless it's one that's played. */
export function buildRobot(
    loader: Loader,
    path: string,
    isChecked = true
): BuiltRobot {
    const files = new Map<string, Uint8Array<ArrayBuffer>>();
    const add = (bytes: Uint8Array): string => {
        const hash = hashOf(bytes);
        if (bytes.length > MAX_FILE_BYTES) throw tooLarge();
        files.set(hash, new Uint8Array(bytes));
        return hash;
    };
    const addJson = (value: unknown) => add(gzipSync(JSON.stringify(value)));

    const whole = loader.load(path);
    const fileOf = fileNamer(path);
    // Read now, since checking takes long enough for someone to change one
    const read = new Map<string, Uint8Array<ArrayBuffer>>();
    const keep = ({ paths }: Assembly) => {
        for (const each of paths) {
            if (!read.has(each)) {
                read.set(each, new Uint8Array(readFileSync(each)));
            }
        }
    };
    keep(whole);
    const documents = documentsOf(whole, path).map(
        ({ file, name, path }, i) => {
            const assembly = i === 0 ? whole : loader.load(path);
            keep(assembly);
            return {
                file,
                name,
                scene: toScene(assembly, fileOf),
                report: isChecked ? check(assembly) : NOT_CHECKED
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
    const manifest: DesignManifest = {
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
        mockups: scene.parts.filter(({ category }) => category === "mockup")
            .length,
        massGrams: grams,
        isMassPartial: isPartial,
        units: scene.units
    };
    if (sizeOf(files) > MAX_DESIGN_BYTES) throw tooLarge();
    return {
        manifest,
        files,
        problems: report.findings.length,
        source: sourceOf(path, read),
        documents
    };
}

function hashOf(bytes: Uint8Array): string {
    return createHash("sha256").update(bytes).digest("hex");
}

function sizeOf(files: Map<string, Uint8Array>): number {
    return [...files.values()].reduce((sum, { length }) => sum + length, 0);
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
    const largestFirst = [...drawnIn].sort(
        ([a], [b]) => lengthAcross(b) - lengthAcross(a)
    );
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

function lengthAcross({ bounds: [low, high] }: PageMesh): number {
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
        `It's too large to publish: its files can be ${MAX_DESIGN_BYTES / 1e6} MB, compressed`
    );
}

function apiOf({ app, robot, key }: PublishTo) {
    const query = robot ? `?robot=${encodeURIComponent(robot)}` : "";
    if (!robot && !key) {
        throw new PartsError(
            "Say which robot with --robot, by its id from `robots`"
        );
    }
    const sendAs = robot ? agentSender(app) : senderTo(originOf(app), key!);
    const send: Send = (method, path, body, type) =>
        sendAs(method, `aster-upload/${path}${query}`, body, type);
    const sendJson = async <T>(path: string, body: unknown): Promise<T> => {
        const response = await send("POST", path, JSON.stringify(body));
        return (await response.json()) as T;
    };
    return {
        missing: async (asked: MissingFilesIn) =>
            (await sendJson<MissingFilesOut>("missing", asked)).missing,
        upload: (hash: string, bytes: Uint8Array<ArrayBuffer>) =>
            send("PUT", `files/${hash}`, bytes, "application/octet-stream"),
        publish: (version: PublishIn) =>
            sendJson<PublishOut>("publish", version)
    };
}
