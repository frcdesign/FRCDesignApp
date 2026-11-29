/**
 * Exports the legacy app's usage log as one JSON object per line, for build-sql.ts.
 *
 *     GCP_ACCESS_TOKEN=$(gcloud auth print-access-token) \
 *         npx tsx scripts/migrate-analytics/export.ts out/legacy-events.jsonl
 *     npx tsx scripts/migrate-analytics/export.ts --archive <dir> out/legacy-events.jsonl
 *
 * The second reads the archived log bucket instead (its monthly `*.jsonl.gz`, one whole BigQuery row per line) and
 * writes the same rows the query does.
 *
 * The Cloud Run app wrote each insert and app open to Cloud Logging, tagged `source: frc-design-app-data` and routed to
 * a log bucket that BigQuery links as `frc_design_app_data`. See README.md beside this file.
 */

import { execFileSync } from "node:child_process";
import * as fs from "node:fs";
import * as path from "node:path";
import { gunzipSync } from "node:zlib";

const PROJECT = "frc-design-lib";
const API = `https://bigquery.googleapis.com/bigquery/v2/projects/${PROJECT}`;
const PAGE_ROWS = 20_000;

// Cloud Logging retries a write under the same insert_id, so a few entries
// arrive twice; the first copy is kept.
const QUERY = `
SELECT
  insert_id AS id,
  UNIX_MILLIS(timestamp) AS created_at,
  JSON_VALUE(json_payload, '$.message') AS message,
  JSON_VALUE(json_payload, '$.userId') AS user_id,
  JSON_VALUE(json_payload, '$.library') AS library,
  JSON_VALUE(json_payload, '$.elementId') AS element_id,
  JSON_VALUE(json_payload, '$.name') AS name,
  JSON_VALUE(json_payload, '$.version.id') AS version_id,
  JSON_VALUE(json_payload, '$.targetElementType') AS target,
  JSON_VALUE(json_payload, '$.isFavorite') AS is_favorite,
  JSON_VALUE(json_payload, '$.quickInsert') AS quick_insert,
  JSON_VALUE(json_payload, '$.fasten') AS fasten,
  TO_JSON_STRING(ARRAY(
    SELECT AS STRUCT
      JSON_VALUE(c, '$.id') AS id,
      JSON_VALUE(c, '$.name') AS name,
      JSON_VALUE(c, '$.type') AS type,
      JSON_VALUE(c, '$.value') AS value
    FROM UNNEST(JSON_QUERY_ARRAY(json_payload, '$.configuration')) AS c
  )) AS configuration
FROM \`frc-design-lib.frc_design_app_data._AllLogs\`
WHERE JSON_VALUE(json_payload, '$.source') = 'frc-design-app-data'
  AND JSON_VALUE(json_payload, '$.message') IN ('Part inserted', 'App opened')
QUALIFY ROW_NUMBER() OVER (PARTITION BY insert_id ORDER BY timestamp) = 1
`;

interface Job {
    jobReference: { jobId: string; location: string };
}

interface QueryPage {
    jobComplete?: boolean;
    totalRows?: string;
    schema: { fields: { name: string }[] };
    rows?: { f: { v: unknown }[] }[];
    pageToken?: string;
}

interface LogPayload {
    source?: unknown;
    message?: unknown;
    userId?: unknown;
    library?: unknown;
    elementId?: unknown;
    name?: unknown;
    version?: unknown;
    targetElementType?: unknown;
    isFavorite?: unknown;
    quickInsert?: unknown;
    fasten?: unknown;
    configuration?: unknown;
}

interface LogEntry {
    timestamp: string;
    insert_id: string;
    json_payload?: LogPayload;
}

type AppEntry = LogEntry & { json_payload: LogPayload };

/** Python's `json.dumps(value, separators=(",", ":"))`: compact, and ASCII only. */
function compactJson(value: unknown): string {
    return JSON.stringify(value).replace(
        /[\x7f-￿]/g,
        (char) => "\\u" + char.charCodeAt(0).toString(16).padStart(4, "0")
    );
}

function count(value: number): string {
    return value.toLocaleString("en-US");
}

function fail(message: string): never {
    console.error(message);
    process.exit(1);
}

function token(): string {
    const found = process.env.GCP_ACCESS_TOKEN;
    if (found) return found;
    return execFileSync("gcloud", ["auth", "print-access-token"], {
        encoding: "utf8",
        shell: process.platform === "win32"
    }).trim();
}

async function call<T>(
    method: string,
    apiPath: string,
    body?: unknown
): Promise<T> {
    const response = await fetch(API + apiPath, {
        method,
        body: body !== undefined ? JSON.stringify(body) : undefined,
        headers: {
            Authorization: `Bearer ${token()}`,
            "Content-Type": "application/json"
        },
        signal: AbortSignal.timeout(300_000)
    });
    if (!response.ok)
        throw new Error(
            `${method} ${apiPath}: ${response.status} ${await response.text()}`
        );
    return (await response.json()) as T;
}

function* rows(
    page: QueryPage,
    names: string[]
): Generator<Record<string, unknown>> {
    for (const row of page.rows ?? []) {
        yield Object.fromEntries(
            names.map((name, index) => [name, row.f[index].v])
        );
    }
}

function openOut(outPath: string): number {
    fs.mkdirSync(path.dirname(outPath) || ".", { recursive: true });
    return fs.openSync(outPath, "w");
}

async function main(outPath: string): Promise<void> {
    const job = await call<Job>("POST", "/jobs", {
        configuration: { query: { query: QUERY, useLegacySql: false } }
    });
    const jobId = job.jobReference.jobId;
    const location = job.jobReference.location;
    const results = `/queries/${jobId}?location=${location}&maxResults=${PAGE_ROWS}`;

    let page = await call<QueryPage>("GET", results + "&timeoutMs=300000");
    while (!page.jobComplete)
        page = await call<QueryPage>("GET", results + "&timeoutMs=300000");
    const total = Number(page.totalRows);
    const names = page.schema.fields.map((field) => field.name);

    let written = 0;
    const out = openOut(outPath);
    try {
        for (;;) {
            for (const row of rows(page, names)) {
                fs.writeSync(out, compactJson(row) + "\n");
                written++;
            }
            console.error(`${count(written)} / ${count(total)}`);
            const nextToken = page.pageToken;
            if (!nextToken) break;
            page = await call<QueryPage>(
                "GET",
                results + `&pageToken=${nextToken}`
            );
        }
    } finally {
        fs.closeSync(out);
    }
    if (written !== total)
        fail(
            `wrote ${count(written)} rows, but the query returned ${count(total)}`
        );
}

/** BigQuery's JSON_VALUE: a scalar as a string, anything else null. */
export function jsonValue(value: unknown): string | null {
    if (typeof value === "boolean") return value ? "true" : "false";
    if (typeof value === "number" || typeof value === "string")
        return String(value);
    return null;
}

/** `2026-08-14T20:49:47.559348Z`, or with no fraction on a whole second. */
export function unixMicros(timestamp: string): bigint {
    const trimmed = timestamp.replace(/Z+$/, "");
    const index = trimmed.indexOf(".");
    const whole = index < 0 ? trimmed : trimmed.slice(0, index);
    const fraction = index < 0 ? "" : trimmed.slice(index + 1);
    const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})$/.exec(
        whole
    );
    if (!match) throw new Error(`Unexpected timestamp ${timestamp}`);
    const [, year, month, day, hour, minute, second] = match.map(Number);
    const seconds = Date.UTC(year, month - 1, day, hour, minute, second) / 1000;
    return BigInt(seconds) * 1_000_000n + BigInt(fraction.padEnd(6, "0") || 0);
}

/** The archived rows QUERY selects, in file order. */
function* archivedEntries(archiveDir: string): Generator<AppEntry> {
    const files = fs
        .readdirSync(archiveDir)
        .filter((name) => name.endsWith(".jsonl.gz"))
        .map((name) => path.join(archiveDir, name))
        .sort();
    for (const file of files) {
        const lines = gunzipSync(fs.readFileSync(file))
            .toString("utf8")
            .split("\n");
        if (lines[lines.length - 1] === "") lines.pop();
        for (const line of lines) {
            const entry = JSON.parse(line) as LogEntry;
            const payload = entry.json_payload || {};
            if (
                payload.source === "frc-design-app-data" &&
                (payload.message === "Part inserted" ||
                    payload.message === "App opened")
            )
                yield { ...entry, json_payload: payload };
        }
    }
}

/** QUERY, applied to the archived rows: one pass finds each entry's first copy, the next writes it. */
function fromArchive(archiveDir: string, outPath: string): void {
    const first = new Map<string, bigint>();
    for (const entry of archivedEntries(archiveDir)) {
        const micros = unixMicros(entry.timestamp);
        const seen = first.get(entry.insert_id);
        if (seen === undefined || micros < seen)
            first.set(entry.insert_id, micros);
    }

    let written = 0;
    const out = openOut(outPath);
    try {
        for (const entry of archivedEntries(archiveDir)) {
            const micros = unixMicros(entry.timestamp);
            if (first.get(entry.insert_id) !== micros) continue;
            first.delete(entry.insert_id);
            const payload = entry.json_payload;
            const configuration = payload.configuration;
            const row = {
                id: entry.insert_id,
                created_at: String(micros / 1000n),
                message: payload.message,
                user_id: jsonValue(payload.userId),
                library: jsonValue(payload.library),
                element_id: jsonValue(payload.elementId),
                name: jsonValue(payload.name),
                version_id: jsonValue(
                    ((payload.version || {}) as { id?: unknown }).id
                ),
                target: jsonValue(payload.targetElementType),
                is_favorite: jsonValue(payload.isFavorite),
                quick_insert: jsonValue(payload.quickInsert),
                fasten: jsonValue(payload.fasten),
                configuration: compactJson(
                    (Array.isArray(configuration)
                        ? (configuration as Record<string, unknown>[])
                        : []
                    ).map((value) =>
                        Object.fromEntries(
                            ["id", "name", "type", "value"].map((key) => [
                                key,
                                jsonValue(value[key])
                            ])
                        )
                    )
                )
            };
            fs.writeSync(out, compactJson(row) + "\n");
            written++;
        }
    } finally {
        fs.closeSync(out);
    }
    console.error(`${count(written)} rows`);
}

const args = process.argv.slice(2);
if (args.length === 3 && args[0] === "--archive") fromArchive(args[1], args[2]);
else if (args.length === 1) await main(args[0]);
else fail("usage: export.ts [--archive <dir>] <out.jsonl>");
