import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { describe, expect, it } from "vitest";
import {
    Cloudflare,
    openPullRequests,
    previewsWithResources,
    provision,
    stalePreviews,
    teardown
} from "./cloudflare";
import { copyableDump } from "./copyable-dump";
import {
    previewConfig,
    previewMigrationsConfig,
    previewOfResource,
    previewResources,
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
        staging: {
            vars: { WORKERS_SUBDOMAIN: "frcdesign" },
            r2_buckets: [
                { binding: "BLOB", bucket_name: "staging-blob" },
                { binding: "PARTS", bucket_name: "staging-parts" }
            ]
        },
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

    it("points its previews block at this Preview's own D1, KV and R2, and staging's buckets", () => {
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
            { binding: "STAGING_BLOB", bucket_name: "staging-blob" },
            { binding: "STAGING_PARTS", bucket_name: "staging-parts" }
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

    it("needs staging's workers.dev subdomain", () => {
        expect(workersSubdomainOf(BASE)).toBe("frcdesign");
        expect(() =>
            previewConfig({ ...BASE, env: {} }, "pr-12", IDS, BUILD)
        ).toThrow(/WORKERS_SUBDOMAIN/);
    });

    it("gives wrangler d1 the Preview's own database", () => {
        const migrations = previewMigrationsConfig(BASE, "pr-12", IDS, BUILD);
        expect(migrations.d1_databases[0]).toMatchObject({
            database_name: previewResources("pr-12").d1,
            migrations_dir: join(BUILD.dir, "drizzle")
        });
    });

    it("keeps each Preview's resources apart", () => {
        expect(previewResources("pr-1").d1).not.toBe(
            previewResources("pr-2").d1
        );
    });

    it("knows a Preview by any of its resources, and nothing else", () => {
        const { d1, kv, blob, parts } = previewResources("pr-12");
        for (const resource of [d1, kv, blob, parts]) {
            expect(previewOfResource(resource)).toBe("pr-12");
        }
        expect(previewOfResource("frc-design-app-preview")).toBeUndefined();
        expect(
            previewOfResource("frc-design-app-preview-pr-1-db-old")
        ).toBeUndefined();
        expect(previewOfResource("frc-design-app-cert-db")).toBeUndefined();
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

/** Cloudflare's API, answering each `METHOD /path` it is given; anything else is a 404. */
function fakeCloudflare(answers: Record<string, unknown>) {
    const calls: string[] = [];
    const fetcher = (input: string | URL | Request, init?: RequestInit) => {
        const url = input instanceof Request ? input.url : input.toString();
        const path = url.replace(/^.*\/accounts\/acct/, "");
        const call = `${init?.method ?? "GET"} ${path}`;
        calls.push(call);
        const answer = answers[call];
        if (answer instanceof Response) return Promise.resolve(answer);
        return Promise.resolve(
            answer === undefined
                ? Response.json(
                      { success: false, errors: [{ message: "Not found" }] },
                      { status: 404 }
                  )
                : Response.json({ success: true, errors: [], result: answer })
        );
    };
    return { cloudflare: new Cloudflare("token", "acct", fetcher), calls };
}

describe("cleaning up closed pull requests' Previews", () => {
    it("finds every Preview with something left, by any of its resources", async () => {
        const { cloudflare } = fakeCloudflare({
            "GET /d1/database?per_page=10000": [
                { name: "frc-design-app-preview-pr-79-db" },
                { name: "frc-design-app-cert-db" }
            ],
            "GET /storage/kv/namespaces?per_page=1000": [
                { title: "frc-design-app-preview-pr-101" }
            ],
            "GET /r2/buckets?per_page=1000&name_contains=frc-design-app-preview-":
                {
                    buckets: [
                        { name: "frc-design-app-preview-pr-80-blob" },
                        { name: "frc-design-app-preview-pr-79-parts" }
                    ]
                }
        });

        const previews = await previewsWithResources(cloudflare);

        expect(previews).toEqual(["pr-79", "pr-80", "pr-101"]);
        expect(stalePreviews(previews, [101, 102])).toEqual(["pr-79", "pr-80"]);
    });

    it("sets a bucket it can't empty to expire, and deletes the rest", async () => {
        const notEmpty = Response.json(
            { success: false, errors: [{ message: "Bucket not empty" }] },
            { status: 409 }
        );
        const { cloudflare, calls } = fakeCloudflare({
            "GET /d1/database?name=frc-design-app-preview-pr-79-db": [
                { uuid: "d1", name: "frc-design-app-preview-pr-79-db" }
            ],
            "DELETE /d1/database/d1": {},
            "GET /storage/kv/namespaces?per_page=1000": [],
            "DELETE /r2/buckets/frc-design-app-preview-pr-79-blob": notEmpty,
            "PUT /r2/buckets/frc-design-app-preview-pr-79-blob/lifecycle": {},
            "DELETE /r2/buckets/frc-design-app-preview-pr-79-parts": {}
        });

        expect(await teardown(cloudflare, "pr-79")).toEqual({
            deleted: [
                "D1 frc-design-app-preview-pr-79-db",
                "R2 frc-design-app-preview-pr-79-parts"
            ],
            expiring: ["R2 frc-design-app-preview-pr-79-blob"]
        });
        expect(calls).toContain(
            "PUT /r2/buckets/frc-design-app-preview-pr-79-blob/lifecycle"
        );
    });

    it("makes a D1 holding no group again, to copy staging into", async () => {
        const d1 = "frc-design-app-preview-pr-76-db";
        const existing = {
            "GET /storage/kv/namespaces?per_page=1000": [
                { id: "kv", title: "frc-design-app-preview-pr-76" }
            ],
            "GET /r2/buckets/frc-design-app-preview-pr-76-blob": {},
            "GET /r2/buckets/frc-design-app-preview-pr-76-parts": {},
            [`GET /d1/database?name=${d1}`]: [{ uuid: "old", name: d1 }]
        };
        const empty = fakeCloudflare({
            ...existing,
            "POST /d1/database/old/query": [{ results: [{ n: 0 }] }],
            "DELETE /d1/database/old": {},
            "POST /d1/database": { uuid: "new", name: d1 }
        });
        const copied = fakeCloudflare({
            ...existing,
            "POST /d1/database/old/query": [{ results: [{ n: 4 }] }]
        });

        expect(await provision(empty.cloudflare, "pr-76")).toEqual({
            d1Id: "new",
            kvId: "kv",
            fresh: true
        });
        expect(empty.calls).toContain("DELETE /d1/database/old");
        expect(await provision(copied.cloudflare, "pr-76")).toEqual({
            d1Id: "old",
            kvId: "kv",
            fresh: false
        });
    });

    it("lists every open pull request, a page at a time", async () => {
        const pages = [
            Array.from({ length: 100 }, (_, i) => ({ number: i + 1 })),
            [{ number: 101 }]
        ];
        const fetcher = (input: string | URL | Request) => {
            const url = input instanceof Request ? input.url : input.toString();
            const page = Number(new URL(url).searchParams.get("page"));
            return Promise.resolve(Response.json(pages[page - 1]));
        };

        const open = await openPullRequests("a/b", "token", fetcher);

        expect(open).toHaveLength(101);
        expect(open.at(-1)).toBe(101);
    });

    it("fails when GitHub does, so no Preview is taken for closed", async () => {
        const fetcher = () =>
            Promise.resolve(new Response("", { status: 502 }));
        await expect(openPullRequests("a/b", "token", fetcher)).rejects.toThrow(
            /502/
        );
    });
});

describe("copyableDump", () => {
    const long = "it's\n\\n é".repeat(30_000);
    const quoted = long.replaceAll("'", "''");
    const DUMP = `PRAGMA defer_foreign_keys=TRUE;
        CREATE TABLE configurations (part_id text PRIMARY KEY, records text NOT NULL, FOREIGN KEY (part_id) REFERENCES parts(id));
        INSERT INTO configurations VALUES('a','${quoted}');
        CREATE TABLE parts (id text PRIMARY KEY, replaced_by text REFERENCES parts(id), size real);
        INSERT INTO parts VALUES('a','b',0.1);
        INSERT INTO parts VALUES('b',NULL,NULL);
        CREATE UNIQUE INDEX parts_size ON parts (size);`;

    it("writes statements D1 can each commit alone, and loses nothing", () => {
        const db = new DatabaseSync(":memory:");
        for (const statement of copyableDump(DUMP)) {
            expect(Buffer.byteLength(statement)).toBeLessThan(100_000);
            db.exec(statement);
        }
        expect(
            db.prepare("SELECT * FROM parts ORDER BY id").all()
        ).toMatchObject([
            { id: "a", replaced_by: "b", size: 0.1 },
            { id: "b", replaced_by: null, size: null }
        ]);
        expect(
            db.prepare("SELECT records FROM configurations").get()?.records ===
                long
        ).toBe(true);
        expect(
            db
                .prepare(
                    "SELECT 1 FROM sqlite_schema WHERE type = 'index' AND name = 'parts_size'"
                )
                .get()
        ).toBeDefined();
    });

    it("leaves what people reported on staging", () => {
        const reports = `CREATE TABLE reports (id text PRIMARY KEY, title text);
            INSERT INTO reports VALUES('r','It broke');`;
        const copied = [...copyableDump(DUMP + reports)].join("\n");
        expect(copied).toContain("CREATE TABLE reports");
        expect(copied).not.toContain("It broke");
    });

    it("refuses a row whose reference is missing", () => {
        const dump = DUMP.replace(
            "VALUES('b',NULL,NULL)",
            "VALUES('c',NULL,NULL)"
        );
        expect(() => [...copyableDump(dump)]).toThrow("missing row of parts");
    });
});
