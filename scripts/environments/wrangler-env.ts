/**
 * Adds a non-production environment to `wrangler.jsonc`, copied from staging's:
 * a PR's (`pr-<number>`) or the seed's (`seed`). CI writes the result over its
 * checkout's `wrangler.jsonc` and builds with `CLOUDFLARE_ENV` set to the name;
 * it is never committed. See docs/architecture/environments.md.
 *
 *     npx tsx scripts/environments/wrangler-env.ts --name pr-12 --d1-id <id> --kv-id <id> \
 *         --var PR_NUMBER=12 --var PR_URL=https://github.com/…
 */
import { readFileSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { parse } from "jsonc-parser";
import {
    type EnvironmentName,
    SEED_ARCHIVE_BUCKET,
    environmentResources
} from "../../src/backend/features/environments/names.ts";

/** What of `wrangler.jsonc` this reads and writes; the rest passes through untouched. */
interface Binding {
    binding: string;
    [key: string]: unknown;
}

interface Workflow extends Binding {
    name: string;
}

interface EnvironmentConfig {
    d1_databases: Binding[];
    kv_namespaces: Binding[];
    r2_buckets: Binding[];
    workflows: Workflow[];
    vars: Record<string, string>;
    pipelines?: unknown;
    routes?: unknown;
    workers_dev?: boolean;
    [key: string]: unknown;
}

export interface WranglerConfig {
    workflows: Workflow[];
    env: Record<string, EnvironmentConfig>;
    [key: string]: unknown;
}

export interface EnvironmentOptions {
    name: EnvironmentName;
    d1Id: string;
    kvId: string;
    /** Added to staging's vars, after the ones every environment gets. */
    vars?: Record<string, string>;
}

/** The environment staging's is copied from. */
const TEMPLATE = "staging";

export function addEnvironment(
    config: WranglerConfig,
    options: EnvironmentOptions
): WranglerConfig {
    const template = config.env[TEMPLATE];
    if (!template) throw new Error(`wrangler.jsonc has no env.${TEMPLATE}`);
    const resources = environmentResources(options.name);
    const baseWorkflowNames = new Map(
        config.workflows.map((workflow) => [workflow.binding, workflow.name])
    );
    const environment: EnvironmentConfig = structuredClone(template);
    // Staging's custom domain and its event log stay staging's.
    delete environment.routes;
    delete environment.pipelines;
    environment.workers_dev = true;
    environment.d1_databases = environment.d1_databases.map((database) => ({
        ...database,
        database_name: resources.d1,
        database_id: options.d1Id
    }));
    environment.kv_namespaces = environment.kv_namespaces.map((namespace) => ({
        ...namespace,
        id: options.kvId
    }));
    environment.r2_buckets = [
        ...environment.r2_buckets.map((bucket) =>
            bucket.binding === "BLOB"
                ? { ...bucket, bucket_name: resources.blob }
                : bucket
        ),
        { binding: "SEED", bucket_name: SEED_ARCHIVE_BUCKET }
    ];
    environment.workflows = environment.workflows.map((workflow) => {
        const base = baseWorkflowNames.get(workflow.binding);
        if (base === undefined) {
            throw new Error(`No top-level workflow binds ${workflow.binding}`);
        }
        return { ...workflow, name: resources.workflow(base) };
    });
    environment.vars = {
        ...environment.vars,
        APP_URL: resources.origin,
        ENVIRONMENT: options.name === "seed" ? "seed" : "pr",
        ...options.vars
    };
    return { ...config, env: { ...config.env, [options.name]: environment } };
}

function isEnvironmentName(name: string): name is EnvironmentName {
    return name === "seed" || /^pr-[1-9][0-9]*$/.test(name);
}

function main(): void {
    const { values } = parseArgs({
        options: {
            name: { type: "string" },
            "d1-id": { type: "string" },
            "kv-id": { type: "string" },
            var: { type: "string", multiple: true, default: [] },
            config: { type: "string", default: "wrangler.jsonc" }
        }
    });
    const name = values.name ?? "";
    if (!isEnvironmentName(name) || !values["d1-id"] || !values["kv-id"]) {
        throw new Error(
            "Usage: --name pr-<n>|seed --d1-id <id> --kv-id <id> [--var KEY=VALUE]..."
        );
    }
    const vars = Object.fromEntries(
        values.var.map((pair) => {
            const at = pair.indexOf("=");
            if (at <= 0) throw new Error(`--var takes KEY=VALUE, not ${pair}`);
            return [pair.slice(0, at), pair.slice(at + 1)];
        })
    );
    const config = parse(readFileSync(values.config, "utf8")) as WranglerConfig;
    const updated = addEnvironment(config, {
        name,
        d1Id: values["d1-id"],
        kvId: values["kv-id"],
        vars
    });
    writeFileSync(values.config, JSON.stringify(updated, null, 4) + "\n");
}

if (import.meta.url === `file://${process.argv[1]}`) main();
