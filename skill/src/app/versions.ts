/** A hosted robot's versions, what changed between them, and getting the files one was designed in. */
import { join, resolve } from "node:path";
import {
    type ComparedVersionsOut,
    isSourcePath,
    type NewProposalIn,
    type NewVersionIn,
    type StudioOut,
    type StudioVersionOut,
    type StudioVersionsOut,
    type VersionNameIn
} from "../../../src/backend/features/studio/contract.ts";
import { diffScenes, groupChanges, groupMove } from "../assembly/diff.ts";
import { massOf } from "../assembly/scene-mass.ts";
import type { AssemblyScene, ScenePart } from "../assembly/scene.ts";
import { PartsError } from "../library.ts";
import { ask, originOf, type Send } from "./client.ts";
import { makeProposal, readScene, robotPath } from "./robots.ts";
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
): Promise<object> {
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

/** Makes a copy of a robot to model an idea in, and writes its files to a folder, ready to change and publish. */
export async function propose(
    send: Send,
    robot: string,
    proposal: NewProposalIn,
    { app, out }: Pick<PullOptions, "app" | "out">
): Promise<unknown> {
    const { id, url } = await makeProposal(send, robot, proposal);
    const pulled = await pull(send, id, {
        app,
        // Each has a folder of its own, since its files are named as the robot's are
        out: join(out, id),
        version: undefined,
        isForced: false
    });
    return { proposal: id, url, ...pulled };
}

/** What changed between two of a robot's versions: the last two, or all that a proposal changes, unless they're named. */
export async function robotDiff(
    send: Send,
    robot: string,
    { from, to }: { from?: number; to?: number }
): Promise<unknown> {
    const [{ versions }, { proposal }] = await Promise.all([
        listVersions(send, robot),
        ask<StudioOut>(send, "GET", robotPath(robot))
    ]);
    const newer = to ?? versions.at(0)?.number;
    const isFromRobot = proposal !== undefined && from === undefined;
    const older =
        from ??
        versions.find(({ number }) => newer !== undefined && number < newer)
            ?.number;
    if (newer === undefined || (older === undefined && !isFromRobot)) {
        throw new PartsError("There's no version before it to compare with");
    }
    const compared = await ask<ComparedVersionsOut>(
        send,
        "GET",
        `${robotPath(robot)}/compare?to=${newer}${isFromRobot ? "" : `&from=${older}`}`
    );
    const [before, after] = await Promise.all(
        [compared.from, compared.to].map(({ document }) =>
            readScene(send, robot, document.scene)
        )
    );
    const nameOf = (scene: AssemblyScene, part: ScenePart | undefined) =>
        part && scene.models[part.model].name;
    const groups = groupChanges(diffScenes(before, after), before, after);
    return {
        from: compared.from.number,
        isFromRobot: isFromRobot || undefined,
        to: newer,
        note: compared.to.note,
        massGrams: { from: massOf(before).grams, to: massOf(after).grams },
        changes: groups.map((group) => {
            const { kind, id, changes, isAssembly } = group;
            const [first] = changes;
            const move = groupMove(group);
            return {
                kind,
                name: id,
                parts: changes.length,
                was: isAssembly ? undefined : nameOf(before, first.before),
                now: isAssembly ? undefined : nameOf(after, first.after),
                movedMm: move && Number((move.meters * 1000).toFixed(2)),
                pose: move?.pose
            };
        })
    };
}
