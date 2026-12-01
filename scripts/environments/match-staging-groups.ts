/**
 * Writes the SQL that gives staging every group production has, as an unloaded group, and production's library
 * settings: which groups exist, their names, order and sorting, and whether a library holds new versions. Nothing a
 * person left (favorites, recents, usage, sessions) is read. Staging then loads them itself: the owner's Reload all on
 * staging. See docs/staging-runbook.md.
 *
 *     npx wrangler d1 execute DB --remote --env production --json \
 *         --command "SELECT library_id, document_id, name, sort_order, sort_alphabetically FROM groups" > prod-groups.json
 *     npx wrangler d1 execute DB --remote --env production --json \
 *         --command "SELECT id, hold_new_versions FROM libraries" > prod-libraries.json
 *     npx wrangler d1 execute DB --remote --env staging --json \
 *         --command "SELECT library_id, document_id FROM groups" > staging-groups.json
 *     npx tsx scripts/environments/match-staging-groups.ts prod-groups.json prod-libraries.json staging-groups.json > match.sql
 *     npx wrangler d1 execute DB --remote --env staging --file match.sql
 */
import { readFileSync } from "node:fs";

export interface GroupRow {
    library_id: string;
    document_id: string;
    name?: string;
    sort_order?: number;
    sort_alphabetically?: number;
}

export interface LibraryRow {
    id: string;
    hold_new_versions: number;
}

/** As a load's shell group is written: a placeholder version, and "not loaded" until it is. */
const PLACEHOLDER_VERSION_ID = "placeholder";
const NOT_LOADED = JSON.stringify([{ type: "not-loaded" }]);

function quote(value: string): string {
    return `'${value.replaceAll("'", "''")}'`;
}

export function matchStagingSql(
    prodGroups: GroupRow[],
    prodLibraries: LibraryRow[],
    stagingGroups: GroupRow[],
    newId: () => string = () => crypto.randomUUID()
): string {
    const has = new Set(
        stagingGroups.map((row) => `${row.library_id}/${row.document_id}`)
    );
    const statements: string[] = [];
    for (const library of prodLibraries) {
        statements.push(
            `INSERT INTO libraries (id, hold_new_versions) VALUES (${quote(library.id)}, ${library.hold_new_versions ? 1 : 0}) ` +
                `ON CONFLICT (id) DO UPDATE SET hold_new_versions = excluded.hold_new_versions;`
        );
    }
    for (const group of prodGroups) {
        if (has.has(`${group.library_id}/${group.document_id}`)) continue;
        statements.push(
            "INSERT INTO groups (id, library_id, name, document_id, version_id, sort_order, sort_alphabetically, build_issues) " +
                `VALUES (${quote(newId())}, ${quote(group.library_id)}, ${quote(group.name ?? group.document_id)}, ` +
                `${quote(group.document_id)}, ${quote(PLACEHOLDER_VERSION_ID)}, ${group.sort_order ?? 0}, ` +
                `${group.sort_alphabetically ? 1 : 0}, ${quote(NOT_LOADED)});`
        );
    }
    return statements.join("\n") + "\n";
}

/** `wrangler d1 execute --json` answers a list of statement results, each with its rows. */
function rows<T>(file: string): T[] {
    const parsed = JSON.parse(readFileSync(file, "utf8")) as { results: T[] }[];
    return parsed.flatMap((result) => result.results);
}

function main(): void {
    const [prodGroups, prodLibraries, stagingGroups] = process.argv.slice(2);
    if (!prodGroups || !prodLibraries || !stagingGroups) {
        throw new Error(
            "Usage: match-staging-groups.ts <prod-groups.json> <prod-libraries.json> <staging-groups.json>"
        );
    }
    process.stdout.write(
        matchStagingSql(
            rows<GroupRow>(prodGroups),
            rows<LibraryRow>(prodLibraries),
            rows<GroupRow>(stagingGroups)
        )
    );
}

if (import.meta.url === `file://${process.argv[1]}`) main();
