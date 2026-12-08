/**
 * POST /api/releases: a release record from `fs` or CI, with the
 * environment's `RELEASE_TOKEN`, which grants nothing else. GET: every
 * released record, for the seed. See docs/architecture/releases.md.
 */
import { HttpStatus } from "http-status-ts";
import { eq } from "drizzle-orm";
import { type AppContext, getApp } from "../../lib/context";
import { forbiddenError, handledError } from "../../lib/api-error";
import { getDb } from "../../db/client";
import { groups } from "../../db/schema";
import {
    InvalidRecordError,
    parseReleaseRecord,
    type ReleaseRecord
} from "../../../../fs/src/cli/release-record.ts";
import {
    GeneratedManifestError,
    parseRecords
} from "../generated-parts/manifest";
import type { LibraryId } from "../library/library-id";
import { requestReload } from "../load/jobs";
import type { PostReleaseOut, ReleasesOut } from "./contract";
import { releasedRecords, storedReleasedAt, storePartSet } from "./store";
import { storeFeatureScript } from "../featurescripts/release";

export const releaseRoutes = getApp();

releaseRoutes.post("/releases", async (c) => {
    await checkReleaseToken(c);
    const record = await readRecord(c);
    if (record.track !== "released") {
        throw handledError(
            "Branch records come from a Preview's push",
            HttpStatus.BAD_REQUEST
        );
    }
    const stored = await storedReleasedAt(getDb(c.env.DB), record);
    if (stored !== undefined && Date.parse(stored) > Date.parse(record.releasedAt)) {
        throw handledError(
            `A newer release is stored, from ${stored}`,
            HttpStatus.CONFLICT
        );
    }
    if (record.kind === "featurescript") {
        const documentId = c.env.FEATURESCRIPTS_DOCUMENT_ID;
        if (!documentId) {
            throw handledError(
                "FeatureScripts aren't set up",
                HttpStatus.SERVICE_UNAVAILABLE
            );
        }
        await storeFeatureScript(c.env, documentId, record);
        return c.json({ placing: 0 } satisfies PostReleaseOut);
    }
    const db = getDb(c.env.DB);
    await storePartSet(db, c.env.PARTS, record);

    const rows = await db
        .select({ groupId: groups.id, libraryId: groups.libraryId })
        .from(groups)
        .where(eq(groups.documentId, record.frontend));
    const byLibrary = new Map<LibraryId, string[]>();
    for (const { groupId, libraryId } of rows) {
        byLibrary.set(libraryId, [...(byLibrary.get(libraryId) ?? []), groupId]);
    }
    for (const [libraryId, groupIds] of byLibrary) {
        await requestReload(c.env, {
            libraryId,
            groupIds,
            forceReload: false,
            placeOnly: true
        });
    }
    return c.json({ placing: rows.length } satisfies PostReleaseOut);
});

/** Public: a record holds nothing more than the documents it names show anyone. */
releaseRoutes.get("/releases", async (c) => {
    const records = await releasedRecords(
        getDb(c.env.DB),
        c.env.PARTS,
        c.env.BLOB
    );
    return c.json({ records } satisfies ReleasesOut);
});

/** Unset, the environment takes no records. */
async function checkReleaseToken(c: AppContext): Promise<void> {
    const token = c.env.RELEASE_TOKEN;
    if (!token) {
        throw handledError(
            "Releases aren't set up",
            HttpStatus.SERVICE_UNAVAILABLE
        );
    }
    const header = c.req.header("Authorization") ?? "";
    const sent = header.startsWith("Bearer ") ? header.slice(7) : "";
    if (!(await sameToken(sent, token))) {
        throw forbiddenError("Unrecognized release token");
    }
}

/** Compared as hashes, so the comparison's time says nothing of the token or its length. */
async function sameToken(sent: string, token: string): Promise<boolean> {
    const hash = async (text: string) =>
        crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
    const [a, b] = (await Promise.all([hash(sent), hash(token)])).map(
        (digest) => new Uint8Array(digest)
    );
    let difference = 0;
    a.forEach((byte, index) => (difference |= byte ^ b[index]));
    return difference === 0;
}

/** The record, or a 400 naming what's wrong with it. */
async function readRecord(c: AppContext): Promise<ReleaseRecord> {
    let body: unknown;
    try {
        body = await c.req.json();
    } catch {
        throw handledError("Release record isn't JSON", HttpStatus.BAD_REQUEST);
    }
    try {
        const record = parseReleaseRecord(body);
        if (record.kind === "parts") {
            for (const [key, studio] of Object.entries(record.studios)) {
                parseRecords(studio.records, `${record.set}/${key}`);
            }
        }
        return record;
    } catch (error) {
        if (
            error instanceof InvalidRecordError ||
            error instanceof GeneratedManifestError
        ) {
            throw handledError(error.message, HttpStatus.BAD_REQUEST);
        }
        throw error;
    }
}
