/** A hosted robot's versions, and getting the files one was designed in. */
import { join, resolve } from "node:path";
import {
    isSourcePath,
    type NewVersionIn,
    type StudioVersionOut,
    type StudioVersionsOut,
    type VersionNameIn
} from "../../../src/backend/features/studio/contract.ts";
import { PartsError } from "../library.ts";
import { ask, originOf, type Send } from "./client.ts";
import { robotPath } from "./robots.ts";
import { writeSource } from "./working-copy.ts";

export function robotUrl(app: string, robot: string): string {
    return `${originOf(app)}/studio/${robot}`;
}

const versionsPath = (robot: string) => `${robotPath(robot)}/versions`;

export function listVersions(
    send: Send,
    robot: string
): Promise<StudioVersionsOut> {
    return ask(send, "GET", versionsPath(robot));
}

/** Makes a version the same as an earlier one, or as the newest. */
export function saveVersion(
    send: Send,
    robot: string,
    version: NewVersionIn
): Promise<StudioVersionsOut> {
    return ask(send, "POST", versionsPath(robot), version);
}

export function renameVersion(
    send: Send,
    robot: string,
    number: number,
    name: string
): Promise<StudioVersionsOut> {
    const named: VersionNameIn = { name };
    return ask(send, "PUT", `${versionsPath(robot)}/${number}`, named);
}

export function deleteVersion(
    send: Send,
    robot: string,
    number: number
): Promise<StudioVersionsOut> {
    return ask(send, "DELETE", `${versionsPath(robot)}/${number}`);
}

interface PullOptions {
    app: string;
    out: string;
    /** The newest without. */
    version: number | undefined;
    isForced: boolean;
}

/** Writes the files a version was designed in to a folder, ready to change and publish. */
export async function pull(
    send: Send,
    robot: string,
    { app, out, version, isForced }: PullOptions
): Promise<unknown> {
    const asked =
        version ?? (await listVersions(send, robot)).versions[0]?.number;
    if (asked === undefined) {
        throw new PartsError("The robot isn't published yet");
    }
    const { number, name, source } = await ask<StudioVersionOut>(
        send,
        "GET",
        `${versionsPath(robot)}/${asked}`
    );
    if (!source) {
        throw new PartsError(
            `Version ${number} was published without its files. Publish it again from the computer that has them`
        );
    }
    const files = new Map<string, Uint8Array<ArrayBuffer>>();
    for (const [path, hash] of Object.entries(source.files)) {
        if (!isSourcePath(path)) {
            throw new PartsError(`${path} would be outside the folder`);
        }
        const found = await send("GET", `${robotPath(robot)}/files/${hash}`);
        files.set(path, new Uint8Array(await found.arrayBuffer()));
    }
    const folder = resolve(out);
    writeSource(robotUrl(app, robot), number, { folder, files }, { isForced });
    return {
        version: number,
        name,
        file: join(folder, source.top),
        files: [...files.keys()]
    };
}
