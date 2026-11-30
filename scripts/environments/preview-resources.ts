/**
 * What a Preview's resources in the previews account are called, and the
 * wrangler config `wrangler preview` deploys it with. Pure: CI writes the
 * config with `preview-config.ts`.
 */
import {
    type PreviewName,
    PREVIEW_WORKER_NAME,
    previewOrigin
} from "../../src/backend/features/environments/names.ts";

/** The seed archive every Preview binds as SEED: `d1.sql`, and thumbnails under `blob/`. */
export const SEED_ARCHIVE_BUCKET = `${PREVIEW_WORKER_NAME}-seed`;

export interface PreviewResources {
    d1: string;
    kv: string;
    blob: string;
}

export function previewResources(name: PreviewName): PreviewResources {
    const base = `${PREVIEW_WORKER_NAME}-${name}`;
    return { d1: `${base}-db`, kv: base, blob: `${base}-blob` };
}

type Json = Record<string, unknown>;

interface D1Binding {
    binding: string;
    database_name: string;
    database_id: string;
    migrations_dir: string;
}

interface DurableObjectBindings {
    bindings: { name: string; class_name: string }[];
}

/** What `previewMigrationsConfig` writes. */
export interface MigrationsConfig {
    name: string;
    compatibility_date: unknown;
    d1_databases: D1Binding[];
}

/** What `previewConfig` writes, beside the keys it copies from wrangler.jsonc. */
export interface PreviewConfig extends Json {
    name: string;
    durable_objects: DurableObjectBindings;
    previews: {
        vars: Record<string, unknown>;
        d1_databases: D1Binding[];
        kv_namespaces: { binding: string; id: string }[];
        r2_buckets: { binding: string; bucket_name: string }[];
        durable_objects: DurableObjectBindings;
    };
}

export interface PreviewIds {
    d1Id: string;
    kvId: string;
}

/** Copied from wrangler.jsonc's top level; everything else is the Preview's own. */
const SHARED_KEYS = [
    "$schema",
    "main",
    "compatibility_date",
    "compatibility_flags",
    "assets",
    "observability",
    "upload_source_maps"
];

/** A config whose top-level DB is the Preview's, which `wrangler d1` commands act on. */
export function previewMigrationsConfig(
    base: Json,
    name: PreviewName,
    ids: PreviewIds
): MigrationsConfig {
    return {
        name: PREVIEW_WORKER_NAME,
        compatibility_date: base.compatibility_date,
        d1_databases: [
            {
                binding: "DB",
                database_name: previewResources(name).d1,
                database_id: ids.d1Id,
                migrations_dir: "drizzle"
            }
        ]
    };
}

/**
 * The previews account's config for one Preview: the base Worker, with no
 * Workflows, and a `previews` block pointing at this Preview's D1, KV and R2.
 * Its Workflows run in `PREVIEW_WORKFLOW_RUNNER`.
 */
export function previewConfig(
    base: Json,
    name: PreviewName,
    ids: PreviewIds
): PreviewConfig {
    const resources = previewResources(name);
    const vars = (base.vars ?? {}) as Json;
    const durableObjects = {
        bindings: [
            { name: "CLIENT_RELAY", class_name: "ClientRelay" },
            {
                name: "PREVIEW_WORKFLOW_RUNNER",
                class_name: "PreviewWorkflowRunner"
            }
        ]
    };
    const config: Json = {};
    for (const key of SHARED_KEYS) {
        if (key in base) config[key] = base[key];
    }
    return {
        ...config,
        name: PREVIEW_WORKER_NAME,
        durable_objects: durableObjects,
        migrations: [
            {
                tag: "v1",
                new_sqlite_classes: ["ClientRelay", "PreviewWorkflowRunner"]
            }
        ],
        vars: { ENVIRONMENT: "preview", NODE_ENV: "production" },
        previews: {
            vars: {
                ENVIRONMENT: "preview",
                PREVIEW_NAME: name,
                NODE_ENV: "production",
                APP_URL: previewOrigin(name),
                OWNER_USER_ID: vars.OWNER_USER_ID,
                FEATURESCRIPTS_DOCUMENT_ID: vars.FEATURESCRIPTS_DOCUMENT_ID
            },
            d1_databases: [
                {
                    binding: "DB",
                    database_name: resources.d1,
                    database_id: ids.d1Id,
                    migrations_dir: "drizzle"
                }
            ],
            kv_namespaces: [{ binding: "KV", id: ids.kvId }],
            r2_buckets: [
                { binding: "BLOB", bucket_name: resources.blob },
                { binding: "SEED", bucket_name: SEED_ARCHIVE_BUCKET }
            ],
            durable_objects: durableObjects
        }
    };
}
