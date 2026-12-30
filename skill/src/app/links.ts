/** Keeps a hosted robot's comments pointing at its parts once they're called something else. */
import type {
    CommentLinksIn,
    DesignCommentsOut,
    DesignOut
} from "../../../src/backend/features/aster/contract.ts";
import { goneNames, type NamedDocument } from "../assembly/relink.ts";
import { PartsError } from "../library.ts";
import { ask, type Send } from "./client.ts";
import { brief, checkNames, readScene, robotPath } from "./robots.ts";

/** A robot's newest assemblies, drawn as they were published. None before its first. */
export async function readDocuments(
    send: Send,
    robot: string
): Promise<NamedDocument[]> {
    const { documents } = await ask<DesignOut>(send, "GET", robotPath(robot));
    return Promise.all(
        documents.map(async ({ file, name, scene }) => ({
            file,
            name,
            scene: await readScene(send, robot, scene)
        }))
    );
}

export interface LostLinks {
    next: string;
    comments: {
        id: string;
        file: string;
        text: string;
        gone: string[];
        isFileGone?: true;
    }[];
}

/** The open comments on what isn't in the robot anymore; undefined where there are none. */
export async function findLostLinks(
    send: Send,
    robot: string,
    documents: readonly NamedDocument[]
): Promise<LostLinks | undefined> {
    const path = `${robotPath(robot)}/comments`;
    const { comments } = await ask<DesignCommentsOut>(send, "GET", path);
    const lost = comments.flatMap(({ id, file, status, parts, messages }) => {
        if (status !== "open") return [];
        const document = documents.find((each) => each.file === file);
        const names = [
            ...new Set([
                ...parts,
                ...messages.flatMap(({ parts = [] }) => parts)
            ])
        ];
        const gone = document ? goneNames(document.scene, names) : names;
        if (document && !gone.length) return [];
        const [{ text }] = messages;
        const isFileGone = document ? undefined : (true as const);
        return [{ id, file, text, gone, isFileGone }];
    });
    if (!lost.length) return undefined;
    return {
        next: `These open comments are on what isn't in the robot anymore. Where something took a part's place, run robot relink ${robot} "Old Name=New Name" --file FILE, and with --to for an assembly's new file. Leave one whose part is gone for good`,
        comments: lost
    };
}

/** Points comments on some parts at what took their place. */
export async function relinkRobot(
    send: Send,
    robot: string,
    renamed: readonly string[],
    { file, toFile }: { file?: string; toFile?: string }
): Promise<unknown> {
    const { documents } = await ask<DesignOut>(send, "GET", robotPath(robot));
    const from = file ?? documents.at(0)?.file;
    const now = documents.find((each) => each.file === (toFile ?? from));
    if (!from || !now) {
        throw new PartsError(
            `The robot has no ${toFile ?? file ?? "assemblies"}. It has: ${documents.map((each) => each.file).join(", ")}`
        );
    }
    const parts = renamesFrom(renamed);
    await checkNames(send, robot, now.scene, Object.values(parts));
    const { comments } = await ask<DesignCommentsOut>(
        send,
        "POST",
        `${robotPath(robot)}/comment-links`,
        { file: from, toFile, parts } satisfies CommentLinksIn
    );
    return {
        comments: comments
            .filter((each) => each.file === now.file && each.status === "open")
            .map(brief)
    };
}

/** What `Old Name=New Name`s say. */
export function renamesFrom(given: readonly string[]): Record<string, string> {
    return Object.fromEntries(
        given.map((each) => {
            const [old, now, ...rest] = each.split("=").map((s) => s.trim());
            if (old && now && !rest.length) return [old, now];
            throw new PartsError(
                `Give each as "Old Name=New Name", not ${each}`
            );
        })
    );
}
