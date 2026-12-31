/** The key this computer's agents act for someone with. It's made here, and connected by them on the app's website. */
import { createHash, randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir, hostname } from "node:os";
import { dirname, join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import {
    agentCode,
    connectPath
} from "../../../src/backend/features/agents/contract.ts";
import { PartsError } from "../library.ts";
import {
    AppRefusal,
    minutesFrom,
    originOf,
    passing,
    type Send,
    senderTo
} from "./client.ts";

/** How often to look whether someone has allowed it. */
const CONNECT_POLL_MS = 3000;

/** Each app's key, by its address. */
type Keys = Record<string, string>;

function keysPath(): string {
    const folder =
        process.env.FRCDESIGN_CONFIG_DIR ?? join(homedir(), ".frcdesign");
    return join(folder, "keys.json");
}

function readKeys(): Keys {
    const path = keysPath();
    if (!existsSync(path)) return {};
    try {
        return JSON.parse(readFileSync(path, "utf-8")) as Keys;
    } catch {
        throw new PartsError(
            `${path} can't be read. Delete it, then run login again`
        );
    }
}

function saveKeys(keys: Keys): void {
    const path = keysPath();
    mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
    writeFileSync(path, `${JSON.stringify(keys, null, 4)}\n`, { mode: 0o600 });
}

/** Sends as whoever connected this computer's agents. */
export function agentSender(app: string): Send {
    const origin = originOf(app);
    const key = readKeys()[origin];
    if (!key) throw new PartsError("Sign in first, with login");
    return senderTo(origin, key);
}

/** {@link agentSender}, or nothing for whoever hasn't signed in. */
export function agentSenderIfAny(app: string): Send | undefined {
    const origin = originOf(app);
    const key = readKeys()[origin];
    return key ? senderTo(origin, key) : undefined;
}

export interface WaitOptions {
    /** Whether to end only once a person has allowed it, or the minutes are up. */
    wait: boolean;
    minutes: string;
}

/** Says who's signed in, or where a person signs this computer's agents in. */
export async function login(
    app: string,
    waiting: WaitOptions = { wait: false, minutes: "1" }
): Promise<unknown> {
    const origin = originOf(app);
    const key = ownKey(origin);
    const signedIn = await untilAllowed(
        async () => {
            await senderTo(origin, key)("GET", "agent/robots");
            return true;
        },
        waiting,
        passing
    );
    if (signedIn) return { signedIn };
    return {
        signedIn: false,
        ...connecting(origin, key),
        next: `Have the person open the url, check that it shows this code, and choose Connect. ${waitHelp("login --wait")}`
    };
}

/** What tells an agent to find out by itself that a person has answered. */
export function waitHelp(command: string): string {
    return `As soon as you've told them, run ${command}, in the background if you can: it ends once they have, so go on then without being told. If you can only wait briefly, add --minutes 1 and run it again.`;
}

/** Undefined if a person hasn't allowed it, or doesn't while there's time to wait. */
async function untilAllowed<T>(
    work: () => Promise<T>,
    { wait, minutes }: WaitOptions,
    /** What goes wrong while waiting, which ends it unless this makes nothing of it. */
    onError = (error: unknown): undefined => {
        throw error;
    }
): Promise<T | undefined> {
    const end = minutesFrom(minutes);
    const tryWork = async () => {
        try {
            return await work();
        } catch (error) {
            if (error instanceof AppRefusal && error.status === 401) {
                return undefined;
            }
            throw error;
        }
    };
    let result = await tryWork();
    while (result === undefined && wait && Date.now() < end) {
        await sleep(CONNECT_POLL_MS);
        result = await tryWork().catch(onError);
    }
    return result;
}

/** This computer's key to an app, made the first time. */
function ownKey(origin: string): string {
    const keys = readKeys();
    if (keys[origin]) return keys[origin];
    const key = randomBytes(32).toString("base64url");
    saveKeys({ ...keys, [origin]: key });
    return key;
}

/** Where a person connects this computer's agents, or changes what they're allowed. */
function connecting(origin: string, key: string) {
    const keyHash = createHash("sha256").update(key).digest("hex");
    return {
        url: origin + connectPath(keyHash, hostname().slice(0, 60)),
        code: agentCode(keyHash)
    };
}

/** Does something as whoever connected this computer's agents, or says how a person allows it. */
export async function ifAllowed<T extends object>(
    app: string,
    work: (send: Send) => Promise<T>,
    next: string,
    waiting: WaitOptions
): Promise<T | { allowed: false; url: string; code: string; next: string }> {
    const origin = originOf(app);
    const key = ownKey(origin);
    let isStarted = false;
    const send: Send = async (...request) => {
        try {
            const response = await senderTo(origin, key)(...request);
            isStarted = true;
            return response;
        } catch (error) {
            // Refused halfway, trying again would spend Onshape calls each time
            if (
                isStarted &&
                error instanceof AppRefusal &&
                error.status === 401
            ) {
                throw new PartsError(error.message);
            }
            throw error;
        }
    };
    const done = await untilAllowed(() => work(send), waiting);
    return done ?? { allowed: false, ...connecting(origin, key), next };
}

export async function logout(app: string): Promise<unknown> {
    const origin = originOf(app);
    const { [origin]: key, ...others } = readKeys();
    if (key) {
        try {
            await senderTo(origin, key)("DELETE", "agent/key");
        } catch (error) {
            // One that was never connected, or was disconnected there
            if (!(error instanceof AppRefusal && error.status === 401)) {
                throw error;
            }
        }
        saveKeys(others);
    }
    return { signedIn: false };
}
