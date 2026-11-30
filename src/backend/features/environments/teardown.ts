/**
 * What a PR environment does for itself before CI deletes it: unregister its
 * webhooks while a session can, and empty its bucket, which R2 won't delete
 * otherwise.
 */
import { getDb } from "../../db/client";
import { onshapeWebhooks } from "../../db/schema";
import type { AppBindings } from "../../lib/context";
import { getBackgroundOnshapeApi } from "../auth/background-sessions";
import { LibraryId } from "../library/library-id";
import { removeWebhook } from "../webhooks/registration";

/** R2 deletes at most 1,000 keys a call. */
const DELETE_PAGE = 1000;

export interface TeardownResult {
    /** Webhooks unregistered from Onshape. */
    unregistered: number;
    /** Webhooks left for Onshape to drop once their deliveries fail. */
    abandoned: number;
    /** False while the bucket still holds objects; CI calls again. */
    emptied: boolean;
}

export async function tearDown(env: AppBindings): Promise<TeardownResult> {
    const [webhooks, emptied] = await Promise.all([
        unregisterWebhooks(env),
        emptyBucketPage(env.BLOB)
    ]);
    return { ...webhooks, emptied };
}

async function unregisterWebhooks(
    env: AppBindings
): Promise<Pick<TeardownResult, "unregistered" | "abandoned">> {
    const rows = await getDb(env.DB).select().from(onshapeWebhooks);
    if (rows.length === 0) return { unregistered: 0, abandoned: 0 };
    const api = await getBackgroundOnshapeApi(env, Object.values(LibraryId));
    if (!api) return { unregistered: 0, abandoned: rows.length };
    let unregistered = 0;
    for (const row of rows) {
        try {
            await removeWebhook(env, api, row.subject, row.subjectId);
            unregistered++;
        } catch (error) {
            console.warn("Failed to unregister a webhook on teardown", {
                subject: row.subject,
                error: String(error)
            });
        }
    }
    return { unregistered, abandoned: rows.length - unregistered };
}

/** Deletes one page of objects; true once the bucket is empty. */
export async function emptyBucketPage(bucket: R2Bucket): Promise<boolean> {
    const page = await bucket.list({ limit: DELETE_PAGE });
    if (page.objects.length > 0) {
        await bucket.delete(page.objects.map((object) => object.key));
    }
    return !page.truncated && page.objects.length < DELETE_PAGE;
}
