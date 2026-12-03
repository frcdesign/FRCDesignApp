/** Copying another environment's releases, for the seed. See docs/architecture/releases.md. */
import { HttpStatus } from "http-status-ts";
import { getDb } from "../../db/client";
import type { AppBindings } from "../../lib/context";
import { parseReleaseRecord } from "../../../../fs/src/cli/release-record.ts";
import { storeFeatureScript } from "../featurescripts/release";
import type { ReleasesOut } from "./contract";
import { storePartSet } from "./store";

/**
 * Stores every record `origin` serves at `GET /api/releases`, with its render
 * source or icon. Places nothing: the loads that follow do.
 */
export async function copyReleases(
    env: AppBindings,
    origin: string
): Promise<number> {
    const url = `${origin}/api/releases`;
    const response = await fetch(url);
    // Deployed before it served releases, it has none to copy
    if (response.status === HttpStatus.NOT_FOUND) return 0;
    if (!response.ok) {
        throw new Error(`${url} answered ${response.status}`);
    }
    const { records } = await response.json<ReleasesOut>();
    const db = getDb(env.DB);
    const documentId = env.FEATURESCRIPTS_DOCUMENT_ID;
    for (const each of records) {
        const record = parseReleaseRecord(each);
        if (record.kind === "parts") {
            await storePartSet(db, env.PARTS, record);
        } else if (documentId) {
            await storeFeatureScript(env, documentId, record);
        }
    }
    return records.length;
}
