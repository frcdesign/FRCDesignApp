/**
 * The release records `fs` makes for FRCDesignApp (see release-record.ts): written to one file per app and release, the
 * last made, at `.fs-releases/<app>/<kind>/<name>.json`, and posted to the app's `POST /api/releases`.
 */

import * as fs from "node:fs";
import type { Config } from "./config.ts";
import type { ReleaseRecord } from "./release-record.ts";
import { UsageError } from "./workspace.ts";
import { dirname, join, relativeTo } from "../util/path.ts";

export const RECORDS_FOLDER = ".fs-releases";

/** Staging's records point at the backend's versions; production's at the frontends'. */
export const App = { STAGING: "staging", PRODUCTION: "production" } as const;
export type App = (typeof App)[keyof typeof App];
export const APPS: readonly App[] = [App.STAGING, App.PRODUCTION];

export function parseApp(name: string): App {
    const app = APPS.find((each) => each === name);
    if (app === undefined) throw new UsageError(`Name the app with --to: ${APPS.join(" or ")}${name ? `, not ${name}` : ""}.`);
    return app;
}

export function recordPath(config: Config, app: App, record: ReleaseRecord, name: string): string {
    const kind = record.kind === "parts" ? "parts" : "featurescripts";
    return join(config.root, RECORDS_FOLDER, app, kind, `${name}.json`);
}

export function writeRecord(config: Config, app: App, record: ReleaseRecord, name: string): string {
    const path = recordPath(config, app, record, name);
    fs.mkdirSync(dirname(path), { recursive: true });
    fs.writeFileSync(path, JSON.stringify(record, null, 2) + "\n");
    return relativeTo(path, config.root);
}

/** The variable holding the app's `RELEASE_TOKEN`. */
export function tokenVariable(app: App): string {
    return `RELEASE_TOKEN_${app.toUpperCase()}`;
}

export class PostError extends Error {}

/** Posts the record to the app; the url it was posted to. */
export function postRecord(
    config: Config,
    app: App,
    record: ReleaseRecord,
    env: Readonly<Record<string, string | undefined>> = process.env
): Promise<string> {
    return post(config, app, "releases", record, env);
}

/** Tells staging how many Onshape calls a command made, by kind, for its performance dashboard and alerts. */
export async function postCalls(
    config: Config,
    command: string,
    calls: ReadonlyMap<string, number>,
    env: Readonly<Record<string, string | undefined>> = process.env
): Promise<void> {
    await post(config, App.STAGING, "onshape-calls", { command, calls: Object.fromEntries(calls) }, env);
}

/** Posts to the app, as `[apps]` in fs.toml names it. */
async function post(
    config: Config,
    app: App,
    path: string,
    body: unknown,
    env: Readonly<Record<string, string | undefined>>
): Promise<string> {
    const origin = config.apps[app];
    if (origin === undefined) throw new PostError(`[apps] in fs.toml has no origin for ${app}.`);
    const token = env[tokenVariable(app)];
    if (!token) throw new PostError(`${tokenVariable(app)} is unset.`);
    const url = `${origin}/api/${path}`;
    let response: Response;
    try {
        response = await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
            body: JSON.stringify(body)
        });
    } catch (error) {
        throw new PostError(`Couldn't reach ${url}: ${error instanceof Error ? error.message : String(error)}`);
    }
    if (!response.ok) {
        const text = await response.text();
        let message = text;
        try {
            message = (JSON.parse(text) as { message?: string }).message ?? text;
        } catch {
            // Not the app's JSON error: its text says what went wrong
        }
        throw new PostError(`${url} answered ${response.status}: ${message}`);
    }
    return url;
}

/**
 * Writes the record each app gets of a release, and posts it where fs.toml names the app. The release is done by then,
 * so a record that fails is reported with how to make it again, and the rest still go.
 */
export async function writeRecords(
    config: Config,
    name: string,
    apps: readonly App[],
    build: (app: App) => Promise<ReleaseRecord | undefined>,
    log: (message: string) => void
): Promise<void> {
    for (const app of apps) {
        try {
            const record = await build(app);
            if (record === undefined) continue;
            log(`Wrote ${app}'s release record, ${writeRecord(config, app, record, name)}`);
            if (config.apps[app] !== undefined) log(`Posted it to ${await postRecord(config, app, record)}`);
        } catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            console.error(`Failed to send ${app} the release record of ${name}: ${message}`);
            console.error(`Run \`fs post ${name} --to ${app}\` to send it again.`);
        }
    }
}
