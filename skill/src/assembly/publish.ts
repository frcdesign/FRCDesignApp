import { resolve } from "node:path";
import {
    MAX_VERSION_NOTE_LENGTH,
    type MissingFilesIn,
    type MissingFilesOut,
    type PublishIn,
    type PublishOut
} from "../../../src/backend/features/aster/contract.ts";
import { originOf, type Send, senderTo } from "../app/client.ts";
import { agentSender } from "../app/session.ts";
import { findLostLinks, type LostLinks, readDocuments } from "../app/links.ts";
import { robotUrl } from "../app/versions.ts";
import { rememberVersion, versionHere } from "../app/working-copy.ts";
import { PartsError } from "../library.ts";
import { buildRobot } from "./build-robot.ts";
import { check } from "./checks.ts";
import type { Loader } from "./load.ts";
import { findRenames } from "./relink.ts";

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

    const { files, manifest, problems, source, folder, documents } = buildRobot(
        loader,
        path,
        check
    );
    // An upload key reads nothing back
    const send = robot === undefined ? undefined : agentSender(app);
    const renames =
        send && findRenames(await readDocuments(send, robot!), documents);
    const missing = await api.missing({ files: [...files.keys()], base });
    for (const hash of missing) await api.upload(hash, files.get(hash)!);
    const { url, version } = await api.publish({
        ...manifest,
        source,
        name,
        note,
        base,
        onto,
        about,
        comments,
        renames
    });
    if (here) rememberVersion(here, version, folder);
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

function apiOf({ app, robot, key }: PublishTo) {
    const query = robot ? `?robot=${encodeURIComponent(robot)}` : "";
    if (!robot && !key) {
        throw new PartsError(
            "Say which robot with --robot, by its id from `robots`"
        );
    }
    const sendAs = robot ? agentSender(app) : senderTo(originOf(app), key);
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
