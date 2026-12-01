import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
    previewConfig,
    previewMigrationsConfig,
    previewResources,
    SEED_ARCHIVE_BUCKET,
    workersSubdomainOf
} from "./preview-resources";
import {
    type PullRequest,
    pullRequestState,
    toPullRequestNumber
} from "./pull-request";

const BASE = {
    main: "src/backend/index.ts",
    compatibility_date: "2026-05-14",
    assets: {
        binding: "ASSETS",
        not_found_handling: "single-page-application"
    },
    workflows: [{ name: "reload-library-workflow" }],
    d1_databases: [{ binding: "DB", database_name: "frc-design-app-dev-db" }],
    vars: { OWNER_USER_ID: "owner", APP_URL: "https://dev.frcdesign.org" },
    env: {
        staging: { vars: { WORKERS_SUBDOMAIN: "frcdesign" } },
        production: {}
    }
};
const IDS = { d1Id: "d1-uuid", kvId: "kv-id" };
const BUILD = { dir: join("/tmp", "preview-build") };

describe("a Preview's wrangler config", () => {
    const config = previewConfig(BASE, "pr-12", IDS, BUILD);

    it("is the base Worker with no Workflows, bindings or other environments of its own", () => {
        expect(config.name).toBe("frc-design-app-preview");
        expect(config.workflows).toBeUndefined();
        expect(config.d1_databases).toBeUndefined();
        expect(config.env).toBeUndefined();
    });

    it("deploys the build as it is, with its assets", () => {
        expect(config.main).toBe(join(BUILD.dir, "worker", "index.js"));
        expect(config.no_bundle).toBe(true);
        expect(config.assets).toEqual({
            ...BASE.assets,
            directory: join(BUILD.dir, "client")
        });
    });

    it("points its previews block at this Preview's own D1, KV and R2", () => {
        const resources = previewResources("pr-12");
        expect(config.previews.d1_databases[0]).toMatchObject({
            binding: "DB",
            database_name: resources.d1,
            database_id: "d1-uuid",
            migrations_dir: join(BUILD.dir, "drizzle")
        });
        expect(config.previews.kv_namespaces).toEqual([
            { binding: "KV", id: "kv-id" }
        ]);
        expect(config.previews.r2_buckets).toEqual([
            { binding: "BLOB", bucket_name: resources.blob },
            { binding: "PARTS", bucket_name: resources.parts },
            { binding: "SEED", bucket_name: SEED_ARCHIVE_BUCKET }
        ]);
    });

    it("names itself, and runs Workflows in the Durable Object runner", () => {
        expect(config.previews.vars).toMatchObject({
            ENVIRONMENT: "preview",
            PREVIEW_NAME: "pr-12",
            OWNER_USER_ID: "owner",
            APP_URL:
                "https://pr-12-frc-design-app-preview.frcdesign.workers.dev"
        });
        expect(
            config.previews.durable_objects.bindings.map((each) => each.name)
        ).toContain("PREVIEW_WORKFLOW_RUNNER");
    });

    it("takes demo mode's ids from staging's vars", () => {
        const demo = {
            DEMO_DOCUMENT_ID: "a".repeat(24),
            DEMO_WORKSPACE_ID: "b".repeat(24)
        };
        const withDemo = previewConfig(
            {
                ...BASE,
                env: {
                    ...BASE.env,
                    staging: { vars: { ...BASE.env.staging.vars, ...demo } }
                }
            },
            "pr-12",
            IDS,
            BUILD
        );
        expect(withDemo.previews.vars).toMatchObject(demo);
        expect(config.previews.vars).not.toHaveProperty("DEMO_DOCUMENT_ID");
    });

    it("needs staging's workers.dev subdomain", () => {
        expect(workersSubdomainOf(BASE)).toBe("frcdesign");
        expect(() =>
            previewConfig({ ...BASE, env: {} }, "pr-12", IDS, BUILD)
        ).toThrow(/WORKERS_SUBDOMAIN/);
    });

    it("gives wrangler d1 the Preview's own database", () => {
        const migrations = previewMigrationsConfig(BASE, "seed", IDS, BUILD);
        expect(migrations.d1_databases[0]).toMatchObject({
            database_name: previewResources("seed").d1,
            migrations_dir: join(BUILD.dir, "drizzle")
        });
    });

    it("keeps each Preview's resources apart", () => {
        expect(previewResources("pr-1").d1).not.toBe(
            previewResources("pr-2").d1
        );
        expect(previewResources("seed").blob).not.toBe(SEED_ARCHIVE_BUCKET);
    });
});

describe("a Preview build's pull request", () => {
    const REPO = "frcdesign/FRCDesignApp";
    const pull = (overrides: Partial<PullRequest> = {}): PullRequest => ({
        number: 12,
        state: "open",
        head: { sha: "head", repo: { full_name: REPO } },
        merge_commit_sha: "merge",
        ...overrides
    });

    it("takes only a plain number from the artifact", () => {
        expect(toPullRequestNumber("12\n")).toBe(12);
        expect(toPullRequestNumber("0")).toBeUndefined();
        expect(toPullRequestNumber("12; rm -rf /")).toBeUndefined();
        expect(toPullRequestNumber("$(whoami)")).toBeUndefined();
        expect(toPullRequestNumber("1e3")).toBeUndefined();
    });

    it("is open or closed when it is this repository's, at the commit built", () => {
        expect(pullRequestState(pull(), "head", REPO)).toBe("open");
        expect(pullRequestState(pull(), "merge", REPO)).toBe("open");
        expect(pullRequestState(pull({ state: "closed" }), "head", REPO)).toBe(
            "closed"
        );
    });

    it("is superseded when it moved on, or isn't the one the build claims", () => {
        expect(pullRequestState(pull(), "older", REPO)).toBe("superseded");
        expect(
            pullRequestState(
                pull({ head: { sha: "head", repo: { full_name: "a/fork" } } }),
                "head",
                REPO
            )
        ).toBe("superseded");
    });
});
