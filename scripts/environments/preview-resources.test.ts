import { describe, expect, it } from "vitest";
import {
    previewConfig,
    previewMigrationsConfig,
    previewResources,
    SEED_ARCHIVE_BUCKET
} from "./preview-resources";

const BASE = {
    main: "src/backend/index.ts",
    compatibility_date: "2026-05-14",
    assets: { binding: "ASSETS" },
    workflows: [{ name: "reload-library-workflow" }],
    vars: { OWNER_USER_ID: "owner", APP_URL: "https://dev.frcdesign.org" },
    env: { production: {} }
};
const IDS = { d1Id: "d1-uuid", kvId: "kv-id" };

describe("a Preview's wrangler config", () => {
    const config = previewConfig(BASE, "pr-12", IDS);

    it("is the base Worker with no Workflows or other environments", () => {
        expect(config.name).toBe("frc-design-app-preview");
        expect(config.main).toBe(BASE.main);
        expect(config.workflows).toBeUndefined();
        expect(config.env).toBeUndefined();
    });

    it("points its previews block at this Preview's own D1, KV and R2", () => {
        const resources = previewResources("pr-12");
        expect(config.previews.d1_databases[0]).toMatchObject({
            binding: "DB",
            database_name: resources.d1,
            database_id: "d1-uuid"
        });
        expect(config.previews.kv_namespaces).toEqual([
            { binding: "KV", id: "kv-id" }
        ]);
        expect(config.previews.r2_buckets).toEqual([
            { binding: "BLOB", bucket_name: resources.blob },
            { binding: "SEED", bucket_name: SEED_ARCHIVE_BUCKET }
        ]);
    });

    it("names itself, and runs Workflows in the Durable Object runner", () => {
        expect(config.previews.vars).toMatchObject({
            ENVIRONMENT: "preview",
            PREVIEW_NAME: "pr-12",
            OWNER_USER_ID: "owner",
            APP_URL:
                "https://pr-12-frc-design-app-preview.frcdesign-previews.workers.dev"
        });
        expect(
            config.previews.durable_objects.bindings.map((each) => each.name)
        ).toContain("PREVIEW_WORKFLOW_RUNNER");
    });

    it("gives wrangler d1 the Preview's own database", () => {
        const migrations = previewMigrationsConfig(BASE, "seed", IDS);
        expect(migrations.d1_databases[0].database_name).toBe(
            previewResources("seed").d1
        );
    });

    it("keeps each Preview's resources apart", () => {
        expect(previewResources("pr-1").d1).not.toBe(
            previewResources("pr-2").d1
        );
        expect(previewResources("seed").blob).not.toBe(SEED_ARCHIVE_BUCKET);
    });
});
