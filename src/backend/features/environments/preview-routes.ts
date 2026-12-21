import { HttpStatus } from "http-status-ts";
import { internalError } from "../../lib/api-error";
import { getApp, type AppContext } from "../../lib/context";
import { isPreview } from "./choice";

/**
 * A Preview's own upkeep; mounted at /api. What a Preview holds is disposable
 * test data, so CI's upkeep routes need no secret.
 */
export const previewRoutes = getApp();

function requirePreview(c: AppContext): void {
    if (!isPreview(c)) throw internalError("Not found", HttpStatus.NOT_FOUND);
}

/** R2 deletes at most 1,000 keys a call. */
const DELETE_PAGE = 1000;

/** Deletes a page of the bucket's own objects; true once none are left. */
async function deletePage(bucket: R2Bucket): Promise<boolean> {
    const page = await bucket.list({ limit: DELETE_PAGE });
    if (page.objects.length > 0) {
        await bucket.delete(page.objects.map((object) => object.key));
    }
    return !page.truncated && page.objects.length < DELETE_PAGE;
}

/** POST /api/preview/teardown: empties a page of the buckets, which R2 won't delete otherwise. */
previewRoutes.post("/preview/teardown", async (c) => {
    requirePreview(c);
    const emptied =
        (await deletePage(c.env.BLOB)) && (await deletePage(c.env.PARTS));
    return c.json({ emptied });
});
