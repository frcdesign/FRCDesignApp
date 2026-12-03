/**
 * Where `fs` keeps the release records it makes for FRCDesignApp (see release-record.ts): one file per app and release,
 * the last made, at `.fs-releases/<app>/<kind>/<name>.json`.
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

/**
 * Writes the record each app gets of a release. The release is done by then, so a record that fails is reported with
 * how to make it again, and the rest are still written.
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
            if (record !== undefined) log(`Wrote ${app}'s release record, ${writeRecord(config, app, record, name)}`);
        } catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            console.error(`Failed to write ${app}'s release record of ${name}: ${message}`);
            console.error(`Run \`fs post ${name} --to ${app}\` to make it again.`);
        }
    }
}
