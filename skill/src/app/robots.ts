/** The robots hosted in Studio, and what their teams say about them. */
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import type {
    AgentRobotsOut,
    NewStudioComment,
    StudioCommentsOut,
    StudioOut
} from "../../../src/backend/features/studio/contract.ts";
import type { PlacedComment } from "../assembly/comment.ts";
import type { AssemblyScene } from "../assembly/scene.ts";
import { PartsError } from "../library.ts";
import type { Send } from "./client.ts";

const robotPath = (robot: string) =>
    `agent/robots/${encodeURIComponent(robot)}`;

async function ask<T>(send: Send, path: string, body?: object): Promise<T> {
    const response = body
        ? await send("POST", path, JSON.stringify(body))
        : await send("GET", path);
    return (await response.json()) as T;
}

export function listRobots(send: Send): Promise<AgentRobotsOut> {
    return ask(send, "agent/robots");
}

/** A robot's comments, with their pictures saved to a folder. */
export async function robotComments(
    send: Send,
    robot: string,
    { all, out }: { all: boolean; out: string }
): Promise<unknown> {
    const path = `${robotPath(robot)}/comments`;
    const { comments } = await ask<StudioCommentsOut>(send, path);
    const folder = resolve(out);
    const shown = comments.filter(({ status }) => all || status === "open");
    return {
        open: comments.filter(({ status }) => status === "open").length,
        comments: await Promise.all(
            shown.map(async (comment) => {
                const { id, file, status, parts, drawnOn } = comment;
                const { pose, messages, hasPicture } = comment;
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
                    status,
                    parts,
                    drawnOn,
                    pose,
                    picture,
                    messages
                };
            })
        )
    };
}

/** Comments on parts of one of a robot's assemblies: the top one, unless it's named. */
export async function commentOnRobot(
    send: Send,
    robot: string,
    {
        text,
        file,
        parts
    }: { text: string; file: string | undefined; parts: string[] }
): Promise<unknown> {
    const { documents } = await ask<StudioOut>(send, robotPath(robot));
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
    if (parts.length) {
        const scene = await ask<AssemblyScene>(
            send,
            `${robotPath(robot)}/files/${document.scene}`
        );
        for (const name of parts) {
            const isThere = scene.parts.some(
                ({ id, entry }) =>
                    id === name ||
                    entry === name ||
                    entry.startsWith(`${name}/`)
            );
            if (!isThere) throw new PartsError(`No part ${name}`);
        }
    }
    const comment: NewStudioComment = { file: document.file, text, parts };
    const { comments } = await ask<StudioCommentsOut>(
        send,
        `${robotPath(robot)}/comments`,
        comment
    );
    return brief(comments.at(-1)!);
}

export async function replyOnRobot(
    send: Send,
    robot: string,
    id: string,
    { text, isResolved }: { text: string; isResolved: boolean }
): Promise<unknown> {
    const { comments } = await ask<StudioCommentsOut>(
        send,
        `${robotPath(robot)}/comments/${encodeURIComponent(id)}`,
        { text, status: isResolved ? "resolved" : undefined }
    );
    return brief(comments.find((each) => each.id === id)!);
}

function brief({ id, file, status, parts, messages }: PlacedComment) {
    return { id, file, status, parts, messages };
}
