/** What an agent is told of comments: which wait for it, how to answer each kind, and as soon as there's a new one. */
import { statSync } from "node:fs";
import { AppRefusal, Unreachable } from "../app/client.ts";
import { PartsError } from "../library.ts";
import {
    type Comment,
    COMMENT_TYPES,
    type CommentType,
    needsReply
} from "./comment.ts";
import { commentsIn } from "./comments.ts";
import type { Assembly, Loader } from "./load.ts";

/** Said with the comments themselves, since what a skill says is read long before. */
const HOW_TO_ANSWER: Record<CommentType, string> = {
    auto: "They leave it to you to tell what they want. If they ask something, answer it, change nothing and leave it open. If they want a change that's clear, small and a good idea, make it, say what you changed, by how much and why that works, and resolve it. If you're unsure, or there's more than one good way, change nothing: reply with what you'd do, or with --option for each way, and leave it open. If it's major, such as a redesign or a different mechanism, make a proposal of it first and wait for their approval, unless the robot is at an early stage or they said clearly what to build.",
    note: "They answered a note you left. Do what they say in their last reply, and nothing if they ask for nothing.",
    question:
        "Always answer it, and change nothing. Explain why, with the numbers and the parts it's about, so that whoever asked could work out the next one. Leave it open: they resolve it.",
    idea: "Say what it gains and costs, and give 2 to 4 ways to go with --option, and which you'd pick and why. Change nothing until they choose. If it's too big to weigh up in words, model it as a proposal. Leave it open: they resolve it.",
    proposal:
        "Model it apart from the design, for them to look at and decide on. On a hosted robot, robot propose with --for and this comment's id, then change and publish the copy it pulls. For an assembly on this computer, copy its folder, change the copy, and view that. Where detail is blocks, use a few plain boxes and cylinders of about the right size, and poses for what moves. Where there's more than one good way, model 2 or 3, each a proposal of its own. Then reply with where to see each, what it gains and costs, and what you're unsure of. Leave the design as it is and the comment open: they decide.",
    change: "They want it fixed, so fix it without asking first. Where there's more than one good way, take the one you'd pick, and say what the others were and why you didn't. Say what you changed, by how much and why that works, and resolve it. Leave it open and ask only if you can't tell what they want, or if you'd advise against it: then say why. If it can't be done without a redesign, make a proposal of that instead."
};

const BEFORE_ANSWERING =
    "As you start on each one, run work-on with its id, as you would reply. Its team then sees that you're on it, for 30 minutes or until you reply. Run it again if it takes longer.";

/** Where publishing is up to nobody, so that a change is seen as soon as it's made. */
export const PUBLISH_CHANGES =
    "Publish each change yourself once check agrees with it, without asking: assembly publish with --robot, --note and --for with this comment's id. Everyone on the robot is told, and its comment shows them what changed, with a way to undo it. Then reply. Only a proposal's changes stay off the robot until a person merges them.";

type Shown = Pick<Comment, "type" | "status" | "messages">;

/** What someone tagged, in millimeters, as connectors are. */
export function taggedOf({ tagged }: Pick<Comment, "tagged">) {
    const mm = (meters: number) => Number((meters * 1000).toFixed(2));
    return tagged?.map(({ part, kind, at, normal, radius }) => ({
        part,
        kind,
        atMm: at.map(mm),
        normal: normal?.map((each) => Number(each.toFixed(3))),
        acrossMm: radius && mm(2 * radius)
    }));
}

/** Comments as a command answers them. */
export function answerOf<T extends Shown>(all: readonly T[], shown: T[]) {
    const waiting = new Set(shown.filter(needsReply).map(({ type }) => type));
    return {
        open: all.filter(({ status }) => status === "open").length,
        needReply: all.filter(needsReply).length,
        beforeAnswering: waiting.size ? BEFORE_ANSWERING : undefined,
        howToAnswer: waiting.size
            ? Object.fromEntries(
                  COMMENT_TYPES.filter((type) => waiting.has(type)).map(
                      (type) => [type, HOW_TO_ANSWER[type]]
                  )
              )
            : undefined,
        comments: shown.map((comment) => ({
            ...comment,
            needsReply: needsReply(comment) || undefined
        }))
    };
}

/** When a comment's last message was written, in milliseconds. */
export function lastAt({ messages }: Pick<Comment, "messages">): number {
    return Date.parse(messages.at(-1)!.at);
}

export function isAskedAfter(comment: Shown, after: number): boolean {
    return needsReply(comment) && lastAt(comment) > after;
}

interface ListenOptions {
    /** What was seen up to, as an ISO time. */
    after?: string;
    minutes: string;
    pollMs: number;
}

/**
 * Waits until the team says something no AI has answered, then answers with it and ends, since an agent only sees what a
 * command says once it's done.
 */
export async function listen<T extends Pick<Comment, "messages">>(
    look: (after: number) => Promise<{ comments: T[] } | undefined>,
    { after, minutes, pollMs }: ListenOptions
): Promise<unknown> {
    const from = after === undefined ? 0 : Date.parse(after);
    if (Number.isNaN(from)) {
        throw new PartsError("--after takes the time the last listen gave");
    }
    const limit = Number(minutes);
    if (!(limit > 0)) throw new PartsError("--minutes takes a number over 0");
    const end = Date.now() + limit * 60_000;
    for (;;) {
        const found = await look(from).catch((error: unknown) => {
            // A moment offline isn't the end of listening
            const isPassing =
                error instanceof Unreachable ||
                (error instanceof AppRefusal &&
                    (error.status >= 500 || error.status === 429));
            if (!isPassing) throw error;
            return undefined;
        });
        if (found?.comments.length) {
            const last = new Date(Math.max(...found.comments.map(lastAt)));
            return {
                ...found,
                next: `Answer each one, then listen again with --after ${last.toISOString()}`
            };
        }
        if (Date.now() + pollMs > end) {
            return {
                comments: [],
                next: `Nothing new. Listen again${after ? ` with --after ${after}` : ""} if the person still wants you to`
            };
        }
        await new Promise((done) => setTimeout(done, pollMs));
    }
}

/** Finds what's asked on an assembly's own comments, loading it again only once it's changed. */
export function lookAt(loader: Loader, path: string) {
    let assembly: Assembly = loader.load(path);
    let changed = changedAt(assembly);
    return (after: number) => {
        const now = changedAt(assembly);
        if (now !== changed) {
            changed = now;
            try {
                assembly = loader.load(path);
            } catch (error) {
                // Someone is in the middle of an edit
                if (!(error instanceof PartsError)) throw error;
            }
        }
        return commentsIn(assembly, path).filter((each) =>
            isAskedAfter(each, after)
        );
    };
}

function changedAt({ paths }: Assembly): string {
    return paths
        .map((path) => statSync(path, { throwIfNoEntry: false })?.mtimeMs)
        .join();
}
