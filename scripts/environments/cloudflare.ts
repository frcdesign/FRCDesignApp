/**
 * Makes and deletes a Preview's D1, KV and R2, through Cloudflare's API. Reads
 * CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID, the `pr` GitHub
 * Environment's, which only workflows on the default branch can read. Each
 * command writes `key=value` lines to $GITHUB_OUTPUT when it's set, and to
 * stdout. See docs/architecture/environments.md.
 *
 *     npx tsx scripts/environments/cloudflare.ts provision pr-12   # d1_id, kv_id, fresh
 *     npx tsx scripts/environments/cloudflare.ts teardown pr-12
 */
import { appendFileSync } from "node:fs";
import {
    type PreviewName,
    toPreviewName
} from "../../src/backend/features/environments/names.ts";
import { SEED_ARCHIVE_BUCKET, previewResources } from "./preview-resources.ts";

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

    /** Deletes, taking "already gone" as done. */
    async remove(path: string): Promise<boolean> {
        try {
            await this.call("DELETE", path);
            return true;
        } catch (error) {
            if (error instanceof CloudflareError && error.status === 404) {
                return false;
            }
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

async function findDatabase(
    cloudflare: Cloudflare,
    name: string
): Promise<{ uuid: string; name: string } | undefined> {
    const databases = await cloudflare.call<{ uuid: string; name: string }[]>(
        "GET",
        `/d1/database?name=${encodeURIComponent(name)}`
    );
    return databases.find((each) => each.name === name);
}

async function findNamespace(
    cloudflare: Cloudflare,
    title: string
): Promise<{ id: string; title: string } | undefined> {
    const namespaces = await cloudflare.call<{ id: string; title: string }[]>(
        "GET",
        "/storage/kv/namespaces?per_page=1000"
    );
    return namespaces.find((each) => each.title === title);
}

export async function provision(
    cloudflare: Cloudflare,
    name: PreviewName
): Promise<Provisioned> {
    const resources = previewResources(name);
    let database = await findDatabase(cloudflare, resources.d1);
    const fresh = database === undefined;
    database ??= await cloudflare.call("POST", "/d1/database", {
        name: resources.d1
    });
    const namespace =
        (await findNamespace(cloudflare, resources.kv)) ??
        (await cloudflare.call<{ id: string }>(
            "POST",
            "/storage/kv/namespaces",
            { title: resources.kv }
        ));
    for (const bucket of [
        resources.blob,
        resources.parts,
        SEED_ARCHIVE_BUCKET
    ]) {
        try {
            await cloudflare.call("GET", `/r2/buckets/${bucket}`);
        } catch (error) {
            if (!(error instanceof CloudflareError && error.status === 404)) {
                throw error;
            }
            await cloudflare.call("POST", "/r2/buckets", { name: bucket });
        }
    }
    return { d1Id: database!.uuid, kvId: namespace.id, fresh };
}

/** The buckets must be empty, which the Preview's own teardown route sees to first. */
export async function teardown(
    cloudflare: Cloudflare,
    name: PreviewName
): Promise<string[]> {
    const resources = previewResources(name);
    const deleted: string[] = [];
    const remove = async (what: string, path: string) => {
        if (await cloudflare.remove(path)) deleted.push(what);
    };
    const database = await findDatabase(cloudflare, resources.d1);
    if (database) {
        await remove(`D1 ${resources.d1}`, `/d1/database/${database.uuid}`);
    }
    const namespace = await findNamespace(cloudflare, resources.kv);
    if (namespace) {
        await remove(
            `KV ${resources.kv}`,
            `/storage/kv/namespaces/${namespace.id}`
        );
    }
    await remove(`R2 ${resources.blob}`, `/r2/buckets/${resources.blob}`);
    await remove(`R2 ${resources.parts}`, `/r2/buckets/${resources.parts}`);
    return deleted;
}

export function output(values: Record<string, string>): void {
    const lines = Object.entries(values).map(
        ([key, value]) => `${key}=${value}`
    );
    console.log(lines.join("\n"));
    if (process.env.GITHUB_OUTPUT) {
        appendFileSync(process.env.GITHUB_OUTPUT, lines.join("\n") + "\n");
    }
}

function previewName(argument: string | undefined): PreviewName {
    const name = toPreviewName(argument);
    if (name === undefined) {
        throw new Error(`Name a Preview, pr-<number> or seed, not ${argument}`);
    }
    return name;
}

async function main(): Promise<void> {
    const token = process.env.CLOUDFLARE_API_TOKEN;
    const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
    if (!token || !accountId) {
        throw new Error("Set CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID");
    }
    const cloudflare = new Cloudflare(token, accountId);
    const [command, argument] = process.argv.slice(2);
    switch (command) {
        case "provision": {
            const made = await provision(cloudflare, previewName(argument));
            output({
                d1_id: made.d1Id,
                kv_id: made.kvId,
                fresh: String(made.fresh)
            });
            return;
        }
        case "teardown": {
            const deleted = await teardown(cloudflare, previewName(argument));
            console.log(
                deleted.length
                    ? `Deleted ${deleted.join(", ")}`
                    : "Nothing left to delete"
            );
            return;
        }
        default:
            throw new Error("Commands: provision <name>, teardown <name>");
    }
}

if (process.argv[1]?.endsWith("cloudflare.ts")) {
    main().catch((error: unknown) => {
        console.error(error instanceof Error ? error.message : error);
        process.exit(1);
    });
}
