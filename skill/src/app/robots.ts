/** The robots hosted in Studio, and what their teams say about them. */
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import type {
    AgentRobotsOut,
    NewStudioComment,
    StudioCommentsOut,
    StudioOut
} from "../../../src/backend/features/studio/contract.ts";
import { answerOf, isAskedAfter } from "../assembly/answering.ts";
import type {
    CommentType,
    PlacedComment,
    ReplyExtras
} from "../assembly/comment.ts";
import type { AssemblyScene } from "../assembly/scene.ts";
import { PartsError } from "../library.ts";
import { ask, type Send } from "./client.ts";

export const robotPath = (robot: string) =>
    `agent/robots/${encodeURIComponent(robot)}`;

export function listRobots(send: Send): Promise<AgentRobotsOut> {
    return ask(send, "GET", "agent/robots");
}

/** A robot's comments, with their pictures saved to a folder. */
export async function robotComments(
    send: Send,
    robot: string,
    {
        out,
        isShown
    }: { out: string; isShown: (comment: PlacedComment) => boolean }
) {
    const path = `${robotPath(robot)}/comments`;
    const { comments } = await ask<StudioCommentsOut>(send, "GET", path);
    const folder = resolve(out);
    const answer = answerOf(comments, comments.filter(isShown));
    return {
        ...answer,
        comments: await Promise.all(
            answer.comments.map(async (comment) => {
                const { id, file, status, type, parts, drawnOn } = comment;
                const { needsReply } = comment;
                const { pose, moved, messages, hasPicture } = comment;
                let picture: string | undefined;
                if (hasPicture) {
                    const found = await send("GET", `${path}/${id}/picture`);
                    picture = join(folder, `comment-${id}.png`);
                    mkdirSync(folder, { recursive: true });
                    writeFileSync(
                        picture,
                        new Uint8Array(await found.arrayBuffer())
                    );
                }
                return {
                    id,
                    file,
                    type,
                    status,
                    needsReply,
                    parts,
                    drawnOn,
                    pose,
                    moved,
                    picture,
                    messages
                };
            })
        )
    };
}

/** Finds what the team has asked on a robot, by one small question until there's something. */
export async function lookAtRobot(
    send: Send,
    robot: string,
    { after, out }: { after: number; out: string }
) {
    const { robots } = await listRobots(send);
    const found = robots.find(({ id }) => id === robot);
    if (!found) throw new PartsError(`No robot ${robot}. See robots`);
    if (!found.askedAt || Date.parse(found.askedAt) <= after) return undefined;
    return robotComments(send, robot, {
        out,
        isShown: (comment) => isAskedAfter(comment, after)
    });
}

/** Comments on parts of one of a robot's assemblies: the top one, unless it's named. */
export async function commentOnRobot(
    send: Send,
    robot: string,
    {
        text,
        type,
        file,
        parts
    }: {
        text: string;
        type: CommentType | undefined;
        file: string | undefined;
        parts: string[];
    }
): Promise<unknown> {
    const { documents } = await ask<StudioOut>(send, "GET", robotPath(robot));
    const document = file
        ? documents.find((each) => each.file === file)
        : documents[0];
    if (!document) {
        throw new PartsError(
            documents.length
                ? `The robot has no ${file}. It has: ${documents.map((each) => each.file).join(", ")}`
                : "The robot isn't published yet"
        );
    }
    await checkNames(send, robot, document.scene, parts);
    const comment: NewStudioComment = {
        file: document.file,
        text,
        type,
        parts
    };
    const { comments } = await ask<StudioCommentsOut>(
        send,
        "POST",
        `${robotPath(robot)}/comments`,
        comment
    );
    return brief(comments.at(-1)!);
}

/** That each part named is in a published scene. */
async function checkNames(
    send: Send,
    robot: string,
    scene: string,
    names: string[]
): Promise<void> {
    if (!names.length) return;
    const { parts } = await readScene(send, robot, scene);
    for (const name of names) {
        const isThere = parts.some(
            ({ id, entry }) =>
                id === name || entry === name || entry.startsWith(`${name}/`)
        );
        if (!isThere) throw new PartsError(`No part ${name}`);
    }
}

export function readScene(
    send: Send,
    robot: string,
    scene: string
): Promise<AssemblyScene> {
    return ask(send, "GET", `${robotPath(robot)}/files/${scene}`);
}

export async function replyOnRobot(
    send: Send,
    robot: string,
    id: string,
    {
        text,
        isResolved,
        parts,
        options
    }: { text: string; isResolved: boolean } & ReplyExtras
): Promise<unknown> {
    const path = `${robotPath(robot)}/comments`;
    if (parts) {
        const [before, { documents }] = await Promise.all([
            ask<StudioCommentsOut>(send, "GET", path),
            ask<StudioOut>(send, "GET", robotPath(robot))
        ]);
        const on = before.comments.find((each) => each.id === id);
        const document = documents.find(({ file }) => file === on?.file);
        if (!document) {
            throw new PartsError(
                on
                    ? `${on.file} isn't in the robot anymore, so leave out --on`
                    : `No comment ${id}`
            );
        }
        await checkNames(send, robot, document.scene, parts);
    }
    const { comments } = await ask<StudioCommentsOut>(
        send,
        "POST",
        `${path}/${encodeURIComponent(id)}`,
        { text, status: isResolved ? "resolved" : undefined, parts, options }
    );
    return brief(comments.find((each) => each.id === id)!);
}

function brief({ id, file, type, status, parts, messages }: PlacedComment) {
    return { id, file, type, status, parts, messages };
}
