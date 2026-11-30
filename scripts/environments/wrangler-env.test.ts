import { readFileSync } from "node:fs";
import { parse } from "jsonc-parser";
import { describe, expect, it } from "vitest";
import { addEnvironment, type WranglerConfig } from "./wrangler-env.ts";

const config = parse(readFileSync("wrangler.jsonc", "utf8")) as WranglerConfig;

describe("a PR environment", () => {
    const pr = addEnvironment(config, {
        name: "pr-12",
        d1Id: "d1-id",
        kvId: "kv-id",
        vars: { PR_NUMBER: "12" }
    }).env["pr-12"];

    it("owns its D1, KV and bucket, and reads the seed archive", () => {
        expect(pr.d1_databases).toEqual([
            expect.objectContaining({
                binding: "DB",
                database_name: "frc-design-app-pr-12-db",
                database_id: "d1-id"
            })
        ]);
        expect(pr.kv_namespaces).toEqual([{ binding: "KV", id: "kv-id" }]);
        const buckets = Object.fromEntries(
            pr.r2_buckets.map((bucket) => [bucket.binding, bucket.bucket_name])
        );
        expect(buckets).toEqual({
            BLOB: "frc-design-app-pr-12-blob",
            PARTS: "frcdesign-parts",
            SEED: "frc-design-app-seed"
        });
    });

    it("runs Workflows of its own, never staging's", () => {
        const names = pr.workflows.map((workflow) => workflow.name);
        expect(names).toHaveLength(config.workflows.length);
        for (const name of names) expect(name).toMatch(/-pr-12$/);
    });

    it("is served on workers.dev, as production, without staging's event log or domain", () => {
        expect(pr.workers_dev).toBe(true);
        expect(pr.routes).toBeUndefined();
        expect(pr.pipelines).toBeUndefined();
        expect(pr.vars).toMatchObject({
            NODE_ENV: "production",
            ENVIRONMENT: "pr",
            APP_URL: "https://frc-design-app-pr-12.frcdesign-org.workers.dev",
            PR_NUMBER: "12"
        });
    });

    it("leaves staging and production as they were", () => {
        const updated = addEnvironment(config, {
            name: "pr-12",
            d1Id: "d1-id",
            kvId: "kv-id"
        });
        expect(updated.env.staging).toEqual(config.env.staging);
        expect(updated.env.production).toEqual(config.env.production);
    });
});

describe("the seed environment", () => {
    it("is marked as the seed's", () => {
        const seed = addEnvironment(config, {
            name: "seed",
            d1Id: "d1-id",
            kvId: "kv-id"
        }).env.seed;
        expect(seed.vars.ENVIRONMENT).toBe("seed");
        expect(seed.workflows[0].name).toMatch(/-seed$/);
    });
});
