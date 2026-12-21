import { env } from "cloudflare:workers";
import { afterEach, describe, expect, it } from "vitest";
import { createTestApp } from "../../../__test_utils__";
import { withStagingReads } from "../../lib/staging-reads";

const PR_ENV = { ...env, ENVIRONMENT: "preview", PREVIEW_NAME: "pr-4" };

async function keys(bucket: R2Bucket): Promise<string[]> {
    return (await bucket.list()).objects.map((object) => object.key);
}

async function emptyBuckets(): Promise<void> {
    for (const bucket of [
        env.BLOB,
        env.PARTS,
        env.STAGING_BLOB,
        env.STAGING_PARTS
    ]) {
        const listed = await keys(bucket);
        if (listed.length > 0) await bucket.delete(listed);
    }
}

afterEach(emptyBuckets);

describe("a Preview's buckets", () => {
    it("read staging's for a key they lack, and their own first", async () => {
        await env.STAGING_BLOB.put("thumbnails/a.png", "staging a");
        await env.STAGING_BLOB.put("thumbnails/b.png", "staging b");
        await env.BLOB.put("thumbnails/b.png", "own b");
        await env.STAGING_PARTS.put("sets/x/source.json", "{}");
        const { BLOB, PARTS } = withStagingReads(PR_ENV);

        expect(await (await BLOB.get("thumbnails/a.png"))!.text()).toBe(
            "staging a"
        );
        expect(await (await BLOB.get("thumbnails/b.png"))!.text()).toBe(
            "own b"
        );
        expect(await BLOB.head("thumbnails/a.png")).not.toBeNull();
        expect(await BLOB.get("thumbnails/c.png")).toBeNull();
        expect(await PARTS.head("sets/x/source.json")).not.toBeNull();
    });

    it("write, delete and list only their own", async () => {
        await env.STAGING_BLOB.put("thumbnails/a.png", "staging a");
        const { BLOB } = withStagingReads(PR_ENV);

        await BLOB.put("thumbnails/b.png", "own b");
        await BLOB.delete("thumbnails/a.png");

        expect(await keys(BLOB)).toEqual(["thumbnails/b.png"]);
        expect(await keys(env.STAGING_BLOB)).toEqual(["thumbnails/a.png"]);
    });

    it("are left as they are outside a Preview", () => {
        expect(withStagingReads(env).BLOB).toBe(env.BLOB);
    });

    it("are emptied before the Preview is deleted, leaving staging's", async () => {
        await env.BLOB.put("thumbnails/a.png", "a");
        await env.STAGING_BLOB.put("thumbnails/a.png", "staging a");
        const post = (environment: object) =>
            createTestApp().request(
                "/api/preview/teardown",
                { method: "POST" },
                environment
            );

        const res = await post(PR_ENV);

        expect(await res.json()).toEqual({ emptied: true });
        expect(await keys(env.BLOB)).toEqual([]);
        expect(await keys(env.STAGING_BLOB)).toEqual(["thumbnails/a.png"]);
        expect((await post(env)).status).toBe(404);
    });
});
