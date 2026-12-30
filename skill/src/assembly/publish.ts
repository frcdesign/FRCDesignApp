import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
    MAX_VERSION_NOTE_LENGTH,
    type MissingFilesIn,
    type MissingFilesOut,
    type PublishIn,
    type PublishOut,
    type DesignManifest
} from "../../../src/backend/features/aster/contract.ts";
import { originOf, type Send, senderTo } from "../app/client.ts";
import { agentSender } from "../app/session.ts";
import { robotUrl } from "../app/versions.ts";
import {
    rememberVersion,
    type SourceFiles,
    sourceOf,
    versionHere
} from "../app/working-copy.ts";
import { pictureOf } from "../get.ts";
import { PartsError } from "../library.ts";
import { check } from "./checks.ts";
import type { Assembly, Loader } from "./load.ts";
import { posedMesh } from "./posed-mesh.ts";
import { StoredFiles, storeRobot, summaryOf } from "./robot-files.ts";
import { documentsOf, fileNamer, toScene } from "./to-scene.ts";

/** What a published robot's page says of it, for whoever ran the command. */
interface Published {
    url: string;
    version: number;
    problems: number;
    uploaded: number;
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
    { app, robot, key, name, note, onto, about, isForced = false }: PublishTo
): Promise<Published> {
    checkNote(note);
    checkNote(about, "--about");
    const api = apiOf({ app, robot, key });
    const here = robot && robotUrl(app, robot);
    const base =
        here && !isForced ? versionHere(here, resolve(path)) : undefined;
    // A key that doesn't work, or files that are out of date, are found before the minutes of building
    await api.missing({ files: [], base });

    const { files, manifest, built, problems, source } = buildRobot(
        loader,
        path
    );
    const sourceFiles = Object.fromEntries(
        [...source.files].map(([each, bytes]) => [each, files.add(bytes)])
    );
    files.checkSize();
    const { byHash } = files;
    const missing = await api.missing({ files: [...byHash.keys()], base });
    for (const hash of missing) await api.upload(hash, byHash.get(hash)!);
    const { url, version } = await api.publish({
        ...manifest,
        source: { top: source.top, files: sourceFiles, built },
        name,
        note,
        base,
        onto,
        about
    });
    if (here) rememberVersion(here, version, source);
    return {
        url,
        version,
        problems,
        uploaded: missing.length
    };
}

export function checkNote(note: string | undefined, flag = "--note"): void {
    if (!note || note.length <= MAX_VERSION_NOTE_LENGTH) return;
    throw new PartsError(
        `${flag} can be ${MAX_VERSION_NOTE_LENGTH} letters long`
    );
}

/** A robot's page, and the files it names by their hashes. */
interface BuiltRobot {
    manifest: DesignManifest;
    files: StoredFiles;
    /** Its built parts' packs, for the team alone. */
    built: string[];
    problems: number;
    source: SourceFiles;
}

/** Builds and checks an assembly, and each inside it. */
export function buildRobot(loader: Loader, path: string): BuiltRobot {
    const files = new StoredFiles();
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
                assembly,
                scene: toScene(assembly, fileOf),
                report: check(assembly)
            };
        }
    );
    const [{ scene, report }] = documents;
    const { scenes, packs, built } = storeRobot(documents, files);
    const manifest: DesignManifest = {
        documents: documents.map(({ file, name, report }, i) => ({
            file,
            name,
            scene: scenes[i],
            report: files.addJson(report)
        })),
        packs,
        picture: files.addAsIs(
            pictureOf(posedMesh(whole, whole.poses[0]), "iso")
        ),
        ...summaryOf(scene)
    };
    files.checkSize();
    return {
        manifest,
        files,
        built,
        problems: report.findings.length,
        source: sourceOf(path, read)
    };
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
