/**
 * What a Preview's resources are called, and the wrangler config `wrangler
 * preview` deploys its prebuilt Worker with. Pure: CI writes the config with
 * `preview-config.ts`.
 */
import { join } from "node:path";
import {
    type PreviewName,
    PREVIEW_WORKER_NAME,
    previewOrigin,
    toPreviewName,
    toWorkersSubdomain
} from "../../src/backend/features/environments/names.ts";

export interface PreviewResources {
    d1: string;
    kv: string;
    blob: string;
    /** Its parts cache, bound as PARTS. */
    parts: string;
}

export function previewResources(name: PreviewName): PreviewResources {
    const base = `${PREVIEW_WORKER_NAME}-${name}`;
    return {
        d1: `${base}-db`,
        kv: base,
        blob: `${base}-blob`,
        parts: `${base}-parts`
    };
}

const RESOURCE = new RegExp(
    `^${PREVIEW_WORKER_NAME}-(pr-[1-9][0-9]*)(?:-db|-blob|-parts)?$`
);

/** The Preview a D1, KV namespace or bucket is one of `previewResources`; undefined for anything else. */
export function previewOfResource(resource: string): PreviewName | undefined {
    return toPreviewName(RESOURCE.exec(resource)?.[1]);
}

type Json = Record<string, unknown>;

function staging(base: Json): Json {
    const env = (base.env ?? {}) as Record<string, Json | undefined>;
    return env.staging ?? {};
}

function stagingVars(base: Json): Json {
    return (staging(base).vars ?? {}) as Json;
}

/** Staging's bucket bound as `binding`, from wrangler.jsonc. */
function stagingBucket(base: Json, binding: string): string {
    const buckets = (staging(base).r2_buckets ?? []) as {
        binding: string;
        bucket_name: string;
    }[];
    const bucket = buckets.find((each) => each.binding === binding);
    if (bucket === undefined) {
        throw new Error(`Bind ${binding} in wrangler.jsonc's staging`);
    }
    return bucket.bucket_name;
}

/** The account's workers.dev subdomain, from wrangler.jsonc's staging vars. */
export function workersSubdomainOf(base: Json): string {
    const raw = stagingVars(base).WORKERS_SUBDOMAIN;
    const subdomain = toWorkersSubdomain(
        typeof raw === "string" ? raw : undefined
    );
    if (subdomain === undefined) {
        throw new Error(
            "Set WORKERS_SUBDOMAIN in wrangler.jsonc's staging vars"
        );
    }
    return subdomain;
}

/**
 * A built Worker, laid out by the build: `worker/` holds the Vite plugin's
 * Worker output with `index.js`, `client/` its assets, `drizzle/` the
 * migrations. Only these paths are read from it; its own wrangler.json is not.
 */
export interface PreviewBuild {
    /** An absolute path. */
    dir: string;
}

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
    main: string;
    no_bundle: true;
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
    "compatibility_date",
    "compatibility_flags",
    "observability",
    "upload_source_maps"
];

function d1Binding(
    name: PreviewName,
    ids: PreviewIds,
    build: PreviewBuild
): D1Binding {
    return {
        binding: "DB",
        database_name: previewResources(name).d1,
        database_id: ids.d1Id,
        migrations_dir: join(build.dir, "drizzle")
    };
}

/** A config whose top-level DB is the Preview's, which `wrangler d1` commands act on. */
export function previewMigrationsConfig(
    base: Json,
    name: PreviewName,
    ids: PreviewIds,
    build: PreviewBuild
): MigrationsConfig {
    return {
        name: PREVIEW_WORKER_NAME,
        compatibility_date: base.compatibility_date,
        d1_databases: [d1Binding(name, ids, build)]
    };
}

/**
 * One Preview's config: the base Worker, with no Workflows, deploying the
 * build as it is, and a `previews` block pointing at this Preview's D1, KV
 * and R2, at staging's buckets to read, and at the timings' dataset. Its
 * Workflows run in
 * `PREVIEW_WORKFLOW_RUNNER`.
 */
export function previewConfig(
    base: Json,
    name: PreviewName,
    ids: PreviewIds,
    build: PreviewBuild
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
        // The Vite plugin's output settings: the build is already bundled.
        main: join(build.dir, "worker", "index.js"),
        no_bundle: true,
        rules: [{ type: "ESModule", globs: ["**/*.js", "**/*.mjs"] }],
        assets: {
            ...((base.assets ?? {}) as Json),
            directory: join(build.dir, "client")
        },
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
                APP_URL: previewOrigin(name, workersSubdomainOf(base)),
                OWNER_USER_ID: vars.OWNER_USER_ID,
                FEATURESCRIPTS_DOCUMENT_ID: vars.FEATURESCRIPTS_DOCUMENT_ID
            },
            d1_databases: [d1Binding(name, ids, build)],
            kv_namespaces: [{ binding: "KV", id: ids.kvId }],
            r2_buckets: [
                { binding: "BLOB", bucket_name: resources.blob },
                { binding: "PARTS", bucket_name: resources.parts },
                {
                    binding: "STAGING_BLOB",
                    bucket_name: stagingBucket(base, "BLOB")
                },
                {
                    binding: "STAGING_PARTS",
                    bucket_name: stagingBucket(base, "PARTS")
                }
            ],
            // One dataset for every environment, which each point names.
            ...("analytics_engine_datasets" in staging(base)
                ? {
                      analytics_engine_datasets:
                          staging(base).analytics_engine_datasets
                  }
                : {}),
            durable_objects: durableObjects
        }
    };
}
