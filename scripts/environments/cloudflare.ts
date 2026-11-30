/**
 * Makes and deletes a non-production environment's Cloudflare resources, through
 * Cloudflare's API, for the PR workflows. Reads CLOUDFLARE_API_TOKEN and
 * CLOUDFLARE_ACCOUNT_ID. Each command writes `key=value` lines to $GITHUB_OUTPUT
 * when it's set, and to stdout. See docs/architecture/environments.md.
 *
 *     npx tsx scripts/environments/cloudflare.ts provision pr-12   # d1_id, kv_id, fresh
 *     npx tsx scripts/environments/cloudflare.ts teardown pr-12
 *     npx tsx scripts/environments/cloudflare.ts list              # prs: the PR numbers with a Worker
 */
import { appendFileSync, readFileSync } from "node:fs";
import { parse } from "jsonc-parser";
import {
    type EnvironmentName,
    SEED_ARCHIVE_BUCKET,
    WORKER_NAME,
    environmentResources
} from "../../src/backend/features/environments/names.ts";

type Fetch = typeof fetch;

interface Envelope<T> {
    success: boolean;
    errors: { code: number; message: string }[];
    result: T;
}

export class CloudflareError extends Error {
    constructor(
        message: string,
        readonly status: number
    ) {
        super(message);
    }
}

export class Cloudflare {
    constructor(
        private readonly token: string,
        private readonly accountId: string,
        private readonly fetcher: Fetch = fetch
    ) {}

    async call<T>(method: string, path: string, body?: unknown): Promise<T> {
        const res = await this.fetcher(
            `https://api.cloudflare.com/client/v4/accounts/${this.accountId}${path}`,
            {
                method,
                headers: {
                    Authorization: `Bearer ${this.token}`,
                    "Content-Type": "application/json"
                },
                body: body === undefined ? undefined : JSON.stringify(body)
            }
        );
        const envelope = (await res.json()) as Envelope<T>;
        if (!res.ok || !envelope.success) {
            const why = envelope.errors.map((e) => e.message).join("; ");
            throw new CloudflareError(`${method} ${path}: ${why}`, res.status);
        }
        return envelope.result;
    }

    /** Deletes, treating "already gone" as done. */
    async remove(path: string): Promise<boolean> {
        try {
            await this.call("DELETE", path);
            return true;
        } catch (error) {
            if (error instanceof CloudflareError && error.status === 404)
                return false;
            throw error;
        }
    }
}

export interface Provisioned {
    d1Id: string;
    kvId: string;
    /** The D1 was made just now, so the seed is still to restore. */
    fresh: boolean;
}

export async function provision(
    cloudflare: Cloudflare,
    name: EnvironmentName
): Promise<Provisioned> {
    const resources = environmentResources(name);
    const databases = await cloudflare.call<{ uuid: string; name: string }[]>(
        "GET",
        `/d1/database?name=${encodeURIComponent(resources.d1)}`
    );
    let database = databases.find((each) => each.name === resources.d1);
    const fresh = database === undefined;
    database ??= await cloudflare.call("POST", "/d1/database", {
        name: resources.d1
    });
    const namespaces = await cloudflare.call<{ id: string; title: string }[]>(
        "GET",
        "/storage/kv/namespaces?per_page=1000"
    );
    const namespace =
        namespaces.find((each) => each.title === resources.kv) ??
        (await cloudflare.call<{ id: string }>(
            "POST",
            "/storage/kv/namespaces",
            {
                title: resources.kv
            }
        ));
    // Its own bucket, and the seed archive every PR and seed environment binds as SEED.
    for (const bucket of [resources.blob, SEED_ARCHIVE_BUCKET]) {
        try {
            await cloudflare.call("GET", `/r2/buckets/${bucket}`);
        } catch (error) {
            if (!(error instanceof CloudflareError && error.status === 404))
                throw error;
            await cloudflare.call("POST", "/r2/buckets", { name: bucket });
        }
    }
    return { d1Id: database!.uuid, kvId: namespace.id, fresh };
}

/** Top-level Workflow names, as `wrangler.jsonc` declares them. */
function baseWorkflowNames(): string[] {
    const config = parse(readFileSync("wrangler.jsonc", "utf8")) as {
        workflows: { name: string }[];
    };
    return config.workflows.map((workflow) => workflow.name);
}

/**
 * Deletes the Worker first, so nothing writes while the rest goes. The bucket
 * must be empty, which the Worker's own `/api/ci/teardown` sees to beforehand.
 */
export async function teardown(
    cloudflare: Cloudflare,
    name: EnvironmentName,
    workflowNames: string[] = baseWorkflowNames()
): Promise<string[]> {
    const resources = environmentResources(name);
    const deleted: string[] = [];
    const remove = async (what: string, path: string) => {
        if (await cloudflare.remove(path)) deleted.push(what);
    };
    await remove(
        `Worker ${resources.worker}`,
        `/workers/scripts/${resources.worker}?force=true`
    );
    for (const base of workflowNames) {
        const workflow = resources.workflow(base);
        await remove(`Workflow ${workflow}`, `/workflows/${workflow}`);
    }
    const databases = await cloudflare.call<{ uuid: string; name: string }[]>(
        "GET",
        `/d1/database?name=${encodeURIComponent(resources.d1)}`
    );
    for (const database of databases.filter(
        (each) => each.name === resources.d1
    )) {
        await remove(`D1 ${resources.d1}`, `/d1/database/${database.uuid}`);
    }
    const namespaces = await cloudflare.call<{ id: string; title: string }[]>(
        "GET",
        "/storage/kv/namespaces?per_page=1000"
    );
    for (const namespace of namespaces.filter(
        (each) => each.title === resources.kv
    )) {
        await remove(
            `KV ${resources.kv}`,
            `/storage/kv/namespaces/${namespace.id}`
        );
    }
    await remove(`R2 ${resources.blob}`, `/r2/buckets/${resources.blob}`);
    return deleted;
}

const PR_WORKER = new RegExp(`^${WORKER_NAME}-pr-([1-9][0-9]*)$`);

/** The pull requests that have a Worker, in number order. */
export async function prsWithWorkers(
    cloudflare: Cloudflare
): Promise<number[]> {
    const scripts = await cloudflare.call<{ id: string }[]>(
        "GET",
        "/workers/scripts"
    );
    return scripts
        .map((script) => PR_WORKER.exec(script.id)?.[1])
        .filter((number): number is string => number !== undefined)
        .map(Number)
        .sort((a, b) => a - b);
}

function output(values: Record<string, string>): void {
    const lines = Object.entries(values).map(
        ([key, value]) => `${key}=${value}`
    );
    console.log(lines.join("\n"));
    if (process.env.GITHUB_OUTPUT)
        appendFileSync(process.env.GITHUB_OUTPUT, lines.join("\n") + "\n");
}

function environmentName(argument: string | undefined): EnvironmentName {
    if (argument === "seed" || /^pr-[1-9][0-9]*$/.test(argument ?? "")) {
        return argument as EnvironmentName;
    }
    throw new Error(
        `Name an environment, pr-<number> or seed, not ${argument}`
    );
}

async function main(): Promise<void> {
    const token = process.env.CLOUDFLARE_API_TOKEN;
    const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
    if (!token || !accountId)
        throw new Error("Set CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID");
    const cloudflare = new Cloudflare(token, accountId);
    const [command, argument] = process.argv.slice(2);
    switch (command) {
        case "provision": {
            const made = await provision(cloudflare, environmentName(argument));
            output({
                d1_id: made.d1Id,
                kv_id: made.kvId,
                fresh: String(made.fresh)
            });
            return;
        }
        case "teardown": {
            const deleted = await teardown(
                cloudflare,
                environmentName(argument)
            );
            console.log(
                deleted.length
                    ? `Deleted ${deleted.join(", ")}`
                    : "Nothing left to delete"
            );
            return;
        }
        case "list":
            output({ prs: (await prsWithWorkers(cloudflare)).join(" ") });
            return;
        default:
            throw new Error(
                "Commands: provision <name>, teardown <name>, list"
            );
    }
}

if (import.meta.url === `file://${process.argv[1]}`) {
    main().catch((error: unknown) => {
        console.error(error instanceof Error ? error.message : error);
        process.exit(1);
    });
}
