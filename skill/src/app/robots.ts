/** The robots hosted in Aster, and what their teams say about them. */
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import {
    MAX_WAIT_SECONDS,
    type AgentProposal,
    type AgentRobotsOut,
    type AskedOut,
    type NewProposalIn,
    type NewProposalOut,
    type NewDesignComment,
    type DesignCommentsOut,
    type DesignOut,
    type DesignProposalsOut,
    type WorkOnIn
} from "../../../src/backend/features/aster/contract.ts";
import {
    answerOf,
    isAskedAfter,
    PROPOSE_CHANGES,
    PUBLISH_CHANGES,
    taggedOf
} from "../assembly/answering.ts";
import type {
    CommentType,
    PlacedComment,
    ProposalDetail,
    ReplyExtras
} from "../assembly/comment.ts";
import { goneNames } from "../assembly/relink.ts";
import type { AssemblyScene } from "../assembly/scene.ts";
import { PartsError } from "../library.ts";
import { ask, type Send } from "./client.ts";

export const robotPath = (robot: string) =>
    `agent/robots/${encodeURIComponent(robot)}`;

export function listRobots(send: Send): Promise<AgentRobotsOut> {
    return ask(send, "GET", "agent/robots");
}

export function listProposals(
    send: Send,
    robot: string
): Promise<DesignProposalsOut> {
    return ask(send, "GET", `${robotPath(robot)}/proposals`);
}

export function makeProposal(
    send: Send,
    robot: string,
    proposal: NewProposalIn
): Promise<NewProposalOut> {
    return ask(send, "POST", `${robotPath(robot)}/proposals`, proposal);
}

/** A robot's comments, with their pictures saved to a folder. */
export async function robotComments(
    send: Send,
    robot: string,
    {
        out,
        isShown,
        next
    }: {
        out: string;
        isShown: (comment: PlacedComment) => boolean;
        /** The minutes until the agent looks again. */
        next?: number;
    }
) {
    const path = `${robotPath(robot)}/comments`;
    const query = next === undefined ? "" : `?next=${next}`;
    const { comments, isProtected } = await ask<DesignCommentsOut>(
        send,
        "GET",
        path + query
    );
    const folder = resolve(out);
    const answer = answerOf(comments, comments.filter(isShown));
    return {
        ...answer,
        publishing:
            answer.howToAnswer &&
            (isProtected ? PROPOSE_CHANGES : PUBLISH_CHANGES),
        comments: await Promise.all(
            answer.comments.map(async (comment) => {
                const { id, file, status, type, parts, drawnOn } = comment;
                const { needsReply, detail } = comment;
                const { pose, moved, messages, hasPicture, isWorking } =
                    comment;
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
                    detail,
                    status,
                    needsReply,
                    isWorking,
                    parts,
                    drawnOn,
                    tagged: taggedOf(comment),
                    pose,
                    moved,
                    picture,
                    messages
                };
            })
        )
    };
}

/** Finds what the team has asked on a robot or its open proposals, by one small question until there's something. */
export async function lookAtRobot(
    send: Send,
    robot: string,
    { after, out }: { after: number; out: string }
) {
    const { robots } = await listRobots(send);
    const whole = robots.find(({ id }) => id === robot);
    const among: AgentProposal[] = whole
        ? [whole, ...whole.proposals]
        : robots
              .flatMap(({ proposals }) => proposals)
              .filter(({ id }) => id === robot);
    if (!among.length) throw new PartsError(`No robot ${robot}. See robots`);
    const asked = among.filter(
        ({ askedAt }) => askedAt && Date.parse(askedAt) > after
    );
    if (!asked.length) return undefined;
    const answers = await Promise.all(
        asked.map(({ id }) =>
            robotComments(send, id, {
                out,
                isShown: (comment) => isAskedAfter(comment, after)
            })
        )
    );
    const sum = (count: "open" | "needReply") =>
        answers.reduce((total, answer) => total + answer[count], 0);
    return {
        open: sum("open"),
        needReply: sum("needReply"),
        beforeAnswering: answers[0].beforeAnswering,
        publishing: answers[0].publishing,
        howToAnswer: Object.assign(
            {},
            ...answers.map(({ howToAnswer }) => howToAnswer)
        ) as Record<string, string>,
        // Each says which it's on, to answer it there
        comments: answers.flatMap(({ comments }, i) =>
            comments.map((comment) => ({ robot: asked[i].id, ...comment }))
        )
    };
}

/** Waits until the team has asked something that's still to be answered, or the app has held on for long enough. */
export function waitForAsked(
    send: Send,
    robot: string,
    after: number,
    atMostMs: number
): Promise<AskedOut> {
    const query = new URLSearchParams({
        after: new Date(after).toISOString(),
        seconds: String(Math.min(MAX_WAIT_SECONDS, Math.ceil(atMostMs / 1000)))
    });
    return ask(send, "GET", `${robotPath(robot)}/asked?${query.toString()}`);
}

/** Comments on parts of one of a robot's assemblies: the top one, unless it's named. */
export async function commentOnRobot(
    send: Send,
    robot: string,
    {
        text,
        type,
        detail,
        file,
        parts
    }: {
        text: string;
        type: CommentType | undefined;
        detail: ProposalDetail | undefined;
        file: string | undefined;
        parts: string[];
    }
): Promise<unknown> {
    const { documents } = await ask<DesignOut>(send, "GET", robotPath(robot));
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
    const comment: NewDesignComment = {
        file: document.file,
        text,
        type,
        detail,
        parts
    };
    const { comments } = await ask<DesignCommentsOut>(
        send,
        "POST",
        `${robotPath(robot)}/comments`,
        comment
    );
    return brief(comments.at(-1)!);
}

/** That each part named is in a published scene. */
export async function checkNames(
    send: Send,
    robot: string,
    hash: string,
    names: string[]
): Promise<void> {
    if (!names.length) return;
    const scene = await readScene(send, robot, hash);
    const [gone] = goneNames(scene, names);
    if (gone !== undefined) throw new PartsError(`No part ${gone}`);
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
            ask<DesignCommentsOut>(send, "GET", path),
            ask<DesignOut>(send, "GET", robotPath(robot))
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
    const { comments } = await ask<DesignCommentsOut>(
        send,
        "POST",
        `${path}/${encodeURIComponent(id)}`,
        { text, status: isResolved ? "resolved" : undefined, parts, options }
    );
    return brief(comments.find((each) => each.id === id)!);
}

/** Shows a robot's team that an AI is on a comment, until it answers. */
export async function workOnRobotComment(
    send: Send,
    robot: string,
    id: string,
    isAgain: boolean
): Promise<unknown> {
    const { comments } = await ask<DesignCommentsOut>(
        send,
        "POST",
        `${robotPath(robot)}/comments/${encodeURIComponent(id)}/working`,
        { isAgain } satisfies WorkOnIn
    );
    return brief(comments.find((each) => each.id === id)!);
}

export function brief({
    id,
    file,
    type,
    status,
    parts,
    messages
}: PlacedComment) {
    return { id, file, type, status, parts, messages };
}
