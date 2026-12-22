/**
 * Makes and deletes a Preview's D1, KV and R2, through Cloudflare's API, and
 * finds those left by closed pull requests. Reads CLOUDFLARE_API_TOKEN and
 * CLOUDFLARE_ACCOUNT_ID, the `pr` GitHub Environment's, which only workflows on
 * the default branch can read; `stale` reads GITHUB_TOKEN and
 * GITHUB_REPOSITORY too. Each command writes `key=value` lines to
 * $GITHUB_OUTPUT when it's set, and to stdout. See
 * docs/architecture/environments.md.
 *
 *     npx tsx scripts/environments/cloudflare.ts provision pr-12   # d1_id, kv_id, fresh
 *     npx tsx scripts/environments/cloudflare.ts teardown pr-12
 *     npx tsx scripts/environments/cloudflare.ts stale             # previews
 */
import { appendFileSync } from "node:fs";
import {
    type PreviewName,
    PREVIEW_WORKER_NAME,
    prNumberOf,
    toPreviewName
} from "../../src/backend/features/environments/names.ts";
import { previewOfResource, previewResources } from "./preview-resources.ts";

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
    /** The D1 was made just now, so staging's is still to copy in. */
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

/** Whether a D1 holds no group, so it has no copy of staging's. */
async function holdsNoGroups(
    cloudflare: Cloudflare,
    uuid: string
): Promise<boolean> {
    try {
        const [result] = await cloudflare.call<{ results: { n: number }[] }[]>(
            "POST",
            `/d1/database/${uuid}/query`,
            { sql: "SELECT COUNT(*) AS n FROM groups" }
        );
        return result.results[0]?.n === 0;
    } catch (error) {
        if (
            error instanceof CloudflareError &&
            error.message.includes("no such table")
        ) {
            return true;
        }
        throw error;
    }
}

/** Makes what the Preview lacks. A D1 holding no group is made again, to be copied into. */
export async function provision(
    cloudflare: Cloudflare,
    name: PreviewName
): Promise<Provisioned> {
    const resources = previewResources(name);
    let database = await findDatabase(cloudflare, resources.d1);
    if (database && (await holdsNoGroups(cloudflare, database.uuid))) {
        await cloudflare.remove(`/d1/database/${database.uuid}`);
        database = undefined;
    }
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
    for (const bucket of [resources.blob, resources.parts]) {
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

/** Expires every object a day after it was written, so a bucket nothing empties can be deleted later. */
const EXPIRE_ALL = {
    rules: [
        {
            id: "expire-all",
            enabled: true,
            conditions: { prefix: "" },
            deleteObjectsTransition: {
                condition: { type: "Age", maxAge: 24 * 3600 }
            }
        }
    ]
};

export interface TornDown {
    deleted: string[];
    /** Buckets still holding objects, set to expire them; the next teardown deletes them. */
    expiring: string[];
}

/**
 * Deletes the Preview's D1, KV and R2. A bucket must be empty to delete, which
 * the Preview's own teardown route sees to first; one it couldn't empty is
 * set to expire its objects instead.
 */
export async function teardown(
    cloudflare: Cloudflare,
    name: PreviewName
): Promise<TornDown> {
    const resources = previewResources(name);
    const deleted: string[] = [];
    const expiring: string[] = [];
    const remove = async (what: string, path: string) => {
        if (await cloudflare.remove(path)) deleted.push(what);
    };
    const removeBucket = async (bucket: string) => {
        try {
            await remove(`R2 ${bucket}`, `/r2/buckets/${bucket}`);
        } catch (error) {
            if (!(error instanceof CloudflareError && error.status === 409)) {
                throw error;
            }
            await cloudflare.call(
                "PUT",
                `/r2/buckets/${bucket}/lifecycle`,
                EXPIRE_ALL
            );
            expiring.push(`R2 ${bucket}`);
        }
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
    await removeBucket(resources.blob);
    await removeBucket(resources.parts);
    return { deleted, expiring };
}

/** Every Preview with a D1, KV namespace or bucket in the account. */
export async function previewsWithResources(
    cloudflare: Cloudflare
): Promise<PreviewName[]> {
    const databases = await cloudflare.call<{ name: string }[]>(
        "GET",
        "/d1/database?per_page=10000"
    );
    const namespaces = await cloudflare.call<{ title: string }[]>(
        "GET",
        "/storage/kv/namespaces?per_page=1000"
    );
    const { buckets } = await cloudflare.call<{ buckets: { name: string }[] }>(
        "GET",
        `/r2/buckets?per_page=1000&name_contains=${PREVIEW_WORKER_NAME}-`
    );
    const names = [
        ...databases.map((each) => each.name),
        ...namespaces.map((each) => each.title),
        ...buckets.map((each) => each.name)
    ];
    const previews = new Set(
        names.flatMap((each) => previewOfResource(each) ?? [])
    );
    return [...previews].sort((a, b) => prNumberOf(a) - prNumberOf(b));
}

/** The Previews whose pull requests aren't open. */
export function stalePreviews(
    previews: PreviewName[],
    openPullRequests: number[]
): PreviewName[] {
    const open = new Set(openPullRequests);
    return previews.filter((each) => !open.has(prNumberOf(each)));
}

/** This repository's open pull requests, a page of 100 at a time. */
export async function openPullRequests(
    repository: string,
    token: string,
    fetcher: Fetch = fetch
): Promise<number[]> {
    const numbers: number[] = [];
    for (let page = 1; ; page++) {
        const res = await fetcher(
            `https://api.github.com/repos/${repository}/pulls?state=open&per_page=100&page=${page}`,
            {
                headers: {
                    Accept: "application/vnd.github+json",
                    Authorization: `Bearer ${token}`,
                    "User-Agent": "frc-design-app-ci"
                }
            }
        );
        if (!res.ok) throw new Error(`GitHub answered ${res.status}`);
        const pulls = (await res.json()) as { number: number }[];
        numbers.push(...pulls.map((pull) => pull.number));
        if (pulls.length < 100) return numbers;
    }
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
        throw new Error(`Name a Preview, pr-<number>, not ${argument}`);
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
            const { deleted, expiring } = await teardown(
                cloudflare,
                previewName(argument)
            );
            console.log(
                deleted.length
                    ? `Deleted ${deleted.join(", ")}`
                    : "Nothing left to delete"
            );
            if (expiring.length) {
                console.log(
                    `Not empty, so set to expire: ${expiring.join(", ")}`
                );
            }
            return;
        }
        case "stale": {
            const { GITHUB_TOKEN, GITHUB_REPOSITORY } = process.env;
            if (!GITHUB_TOKEN || !GITHUB_REPOSITORY) {
                throw new Error("Set GITHUB_TOKEN and GITHUB_REPOSITORY");
            }
            const stale = stalePreviews(
                await previewsWithResources(cloudflare),
                await openPullRequests(GITHUB_REPOSITORY, GITHUB_TOKEN)
            );
            output({ previews: stale.join(" ") });
            return;
        }
        default:
            throw new Error(
                "Commands: provision <name>, teardown <name>, stale"
            );
    }
}

if (process.argv[1]?.endsWith("cloudflare.ts")) {
    main().catch((error: unknown) => {
        console.error(error instanceof Error ? error.message : error);
        process.exit(1);
    });
}
