/** Calls to FRCDesignApp, whose answers in words are shown as they are. */
import { PartsError } from "../library.ts";

export type Send = (
    method: string,
    /** After `/api/`. */
    path: string,
    body?: string | Uint8Array<ArrayBuffer>,
    type?: string
) => Promise<Response>;

/** The app's own address, which a key is only sent to if nobody can read it on the way. */
export function originOf(app: string): string {
    const { protocol, hostname, origin } = new URL(app);
    if (protocol !== "https:" && hostname !== "localhost") {
        throw new PartsError("--app has to start with https://");
    }
    return origin;
}

/** Without a key, for what anyone may ask. */
export function senderTo(origin: string, key?: string): Send {
    return async (method, path, body, type = "application/json") => {
        const response = await fetch(`${origin}/api/${path}`, {
            method,
            body,
            headers: {
                ...(key && { authorization: `Bearer ${key}` }),
                ...(body !== undefined && { "content-type": type })
            }
        }).catch((error: Error) => {
            throw new Unreachable(
                `${origin} can't be reached: ${error.message}`
            );
        });
        if (!response.ok) {
            throw new AppRefusal(await problemOf(response), response.status);
        }
        return response;
    };
}

/** For what's answered in JSON. */
export async function ask<T>(
    send: Send,
    method: string,
    path: string,
    body?: object
): Promise<T> {
    const response = await send(method, path, body && JSON.stringify(body));
    return (await response.json()) as T;
}

export class Unreachable extends PartsError {}

export class AppRefusal extends PartsError {
    readonly status: number;
    constructor(message: string, status: number) {
        super(message);
        this.status = status;
    }
}

/** Throws unless it's a moment offline, which doesn't end a wait. */
export function passing(error: unknown): undefined {
    const isPassing =
        error instanceof Unreachable ||
        (error instanceof AppRefusal &&
            (error.status >= 500 || error.status === 429));
    if (!isPassing) throw error;
    return undefined;
}

/** When a command that waits gives up, from its `--minutes`. */
export function minutesFrom(minutes: string): number {
    const limit = Number(minutes);
    if (!(limit > 0)) throw new PartsError("--minutes takes a number over 0");
    return Date.now() + limit * 60_000;
}

async function problemOf(response: Response): Promise<string> {
    const text = await response.text();
    try {
        const { message } = JSON.parse(text) as { message?: string };
        if (message) return message;
    } catch {
        // Not the app's own answer
    }
    return `The app answered ${response.status}`;
}
