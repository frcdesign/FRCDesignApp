/** Waiting for the team's next comment, for an agent that runs a command and is woken when it ends. */
import { statSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";
import { AppRefusal, Unreachable } from "../app/client.ts";
import { PartsError } from "../library.ts";
import { isAskedAfter, lastAt } from "./answering.ts";
import type { Comment } from "./comment.ts";
import { commentsIn } from "./comments.ts";
import type { Assembly, Loader } from "./load.ts";

/** Before trying again, once the app can't be reached. */
const OFFLINE_MS = 10_000;
const QUICK_MS = 1000;

interface ListenOptions {
    /** What was seen up to, as an ISO time. */
    after?: string;
    minutes: string;
    /** Until there may be something to look at again. */
    wait: (after: number, atMostMs: number) => Promise<unknown>;
}

/**
 * Waits until the team says something no AI has answered, then answers with it and ends, since an agent only sees what a
 * command says once it's done.
 */
export async function listen<T extends Pick<Comment, "messages">>(
    look: (after: number) => Promise<{ comments: T[] } | undefined>,
    { after, minutes, wait }: ListenOptions
): Promise<unknown> {
    const from = after === undefined ? 0 : Date.parse(after);
    if (Number.isNaN(from)) {
        throw new PartsError("--after takes the time the last listen gave");
    }
    const limit = Number(minutes);
    if (!(limit > 0)) throw new PartsError("--minutes takes a number over 0");
    const end = Date.now() + limit * 60_000;
    let hadNothing = false;
    for (;;) {
        const found = await look(from).catch(passing);
        if (found?.comments.length) {
            const last = new Date(Math.max(...found.comments.map(lastAt)));
            return {
                ...found,
                next: `Answer each one, then listen again with --after ${last.toISOString()}`
            };
        }
        const left = end - Date.now();
        if (left <= 0) {
            return {
                comments: [],
                next: `Nothing new. Listen again${after ? ` with --after ${after}` : ""} if the person still wants you to`
            };
        }
        const asked = Date.now();
        await wait(from, left).catch(async (error: unknown) => {
            passing(error);
            await sleep(Math.min(OFFLINE_MS, left));
        });
        // Told of something it doesn't find, which asking again at once won't change
        if (hadNothing && Date.now() - asked < QUICK_MS) {
            await sleep(Math.min(OFFLINE_MS, left));
        }
        hadNothing = true;
    }
}

/** Throws unless it's a moment offline, which isn't the end of listening. */
function passing(error: unknown): undefined {
    const isPassing =
        error instanceof Unreachable ||
        (error instanceof AppRefusal &&
            (error.status >= 500 || error.status === 429));
    if (!isPassing) throw error;
    return undefined;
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
