/** The key this computer's agents act for someone with. It's made here, and connected by them on the app's website. */
import { createHash, randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir, hostname } from "node:os";
import { dirname, join } from "node:path";
import {
    agentCode,
    connectPath
} from "../../../src/backend/features/agents/contract.ts";
import { PartsError } from "../library.ts";
import { AppRefusal, originOf, type Send, senderTo } from "./client.ts";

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

/** Says who's signed in, or where a person signs this computer's agents in. */
export async function login(app: string): Promise<unknown> {
    const origin = originOf(app);
    const key = ownKey(origin);
    try {
        await senderTo(origin, key)("GET", "agent/robots");
        return { signedIn: true };
    } catch (error) {
        if (!(error instanceof AppRefusal && error.status === 401)) throw error;
    }
    return {
        signedIn: false,
        ...connecting(origin, key),
        next: "Have the person open the url, check that it shows this code, and choose Connect. Then run login again."
    };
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
export async function ifAllowed<T>(
    app: string,
    work: (send: Send) => Promise<T>,
    next: string
): Promise<T | { allowed: false; url: string; code: string; next: string }> {
    const origin = originOf(app);
    const key = ownKey(origin);
    try {
        return await work(senderTo(origin, key));
    } catch (error) {
        if (!(error instanceof AppRefusal && error.status === 401)) throw error;
        return { allowed: false, ...connecting(origin, key), next };
    }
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
