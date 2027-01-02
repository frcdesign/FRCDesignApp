/**
 * Rewrites a D1 export in place so another D1 can import it. An import commits
 * part-way through and enforces foreign keys at each commit, and D1 refuses a
 * statement over 100 KB, but an export heeds neither. See
 * docs/architecture/environments.md.
 *
 *     npx tsx scripts/environments/copyable-dump.ts staging.sql
 */
import { readFileSync, writeFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";

/** Under D1's 100,000 bytes, with room for the rest of the statement. */
const MAX_VALUE_BYTES = 80_000;

/** What people reported, and staging's log, alerts and bill: copied empty, and read on staging alone. */
const EMPTIED_TABLES = new Set([
    "reports",
    "log_lines",
    "alerts",
    "service_costs"
]);

const identifier = (name: string) => `"${name.replaceAll('"', '""')}"`;
const literal = (text: string) => `'${text.replaceAll("'", "''")}'`;
const bytes = (text: string) => Buffer.byteLength(text);

/** Splits text into pieces whose literals each fit in a statement. */
function pieces(text: string): string[] {
    const result: string[] = [];
    let piece: string[] = [];
    let size = 0;
    for (const character of text) {
        const added = bytes(character === "'" ? "''" : character);
        if (size + added > MAX_VALUE_BYTES) {
            result.push(piece.join(""));
            piece = [];
            size = 0;
        }
        piece.push(character);
        size += added;
    }
    result.push(piece.join(""));
    return result;
}

interface Table {
    name: string;
    sql: string;
    columns: string[];
    key: string[];
    parents: Set<string>;
    selfReferences: Set<string>;
}

function readTables(db: DatabaseSync): Table[] {
    const tables = db
        .prepare(
            "SELECT name, sql FROM sqlite_schema WHERE type = 'table' AND name NOT LIKE 'sqlite\\_%' ESCAPE '\\' ORDER BY rowid"
        )
        .all() as { name: string; sql: string }[];
    return tables.map(({ name, sql }) => {
        const columns = db
            .prepare(`PRAGMA table_info(${identifier(name)})`)
            .all() as { name: string; pk: number }[];
        const references = db
            .prepare(`PRAGMA foreign_key_list(${identifier(name)})`)
            .all() as { table: string; from: string }[];
        return {
            name,
            sql,
            columns: columns.map((column) => column.name),
            key: columns
                .filter((column) => column.pk > 0)
                .map((column) => column.name),
            parents: new Set(
                references
                    .map((each) => each.table)
                    .filter((parent) => parent !== name)
            ),
            selfReferences: new Set(
                references
                    .filter((each) => each.table === name)
                    .map((each) => each.from)
            )
        };
    });
}

function parentsFirst(tables: Table[]): Table[] {
    const ordered: Table[] = [];
    const placed = new Set<string>();
    let left = tables;
    while (left.length) {
        const ready = left.filter((table) =>
            [...table.parents].every((parent) => placed.has(parent))
        );
        if (!ready.length) {
            const names = left.map((table) => table.name).join(", ");
            throw new Error(`Foreign keys form a loop among: ${names}`);
        }
        for (const table of ready) placed.add(table.name);
        ordered.push(...ready);
        left = left.filter((table) => !placed.has(table.name));
    }
    return ordered;
}

/** The table's rows, then what an INSERT couldn't hold: references within the table, and long values. */
function* rowStatements(db: DatabaseSync, table: Table): Generator<string> {
    const name = identifier(table.name);
    const columns = table.columns.map(identifier);
    const into = `INSERT INTO ${name} (${columns.join(",")}) VALUES`;
    const select = columns.map((column) => `quote(${column})`).join(",");
    const rows = db.prepare(`SELECT ${select} FROM ${name}`);
    rows.setReturnArrays(true);
    const references: string[] = [];
    for (const row of rows.iterate() as Iterable<unknown>) {
        const values = row as string[];
        const where = () => {
            if (!table.key.length) {
                throw new Error(
                    `${table.name} has no primary key to update by`
                );
            }
            return table.key
                .map(
                    (column) =>
                        `${identifier(column)}=${values[table.columns.indexOf(column)]}`
                )
                .join(" AND ");
        };
        const inserted = [...values];
        const appended: string[] = [];
        table.columns.forEach((column, index) => {
            if (table.selfReferences.has(column) && values[index] !== "NULL") {
                inserted[index] = "NULL";
                references.push(
                    `UPDATE ${name} SET ${identifier(column)}=${values[index]} WHERE ${where()};`
                );
            }
        });
        while (bytes(inserted.join(",")) > MAX_VALUE_BYTES) {
            const longest = inserted.reduce(
                (best, value, index) =>
                    bytes(value) > bytes(inserted[best]) ? index : best,
                0
            );
            const value = values[longest];
            if (!value.startsWith("'") || inserted[longest] === "''") {
                throw new Error(`A row of ${table.name} is too long to copy`);
            }
            inserted[longest] = "''";
            const column = identifier(table.columns[longest]);
            for (const piece of pieces(
                value.slice(1, -1).replaceAll("''", "'")
            )) {
                appended.push(
                    `UPDATE ${name} SET ${column}=${column}||${literal(piece)} WHERE ${where()};`
                );
            }
        }
        yield `${into}(${inserted.join(",")});`;
        yield* appended;
    }
    yield* references;
}

/** The dump's statements, each of which D1 accepts and can commit alone. */
export function* copyableDump(dump: string): Generator<string> {
    const db = new DatabaseSync(":memory:", {
        enableForeignKeyConstraints: false
    });
    try {
        db.exec(dump);
        const broken = db.prepare("PRAGMA foreign_key_check").get();
        if (broken) {
            throw new Error(
                `A row of ${String(broken.table)} references a missing row of ${String(broken.parent)}`
            );
        }
        const tables = parentsFirst(readTables(db));
        for (const table of tables) yield `${table.sql};`;
        for (const table of tables) {
            if (!EMPTIED_TABLES.has(table.name))
                yield* rowStatements(db, table);
        }
        const others = db
            .prepare(
                "SELECT sql FROM sqlite_schema WHERE type <> 'table' AND sql IS NOT NULL ORDER BY rowid"
            )
            .all() as { sql: string }[];
        for (const { sql } of others) yield `${sql};`;
    } finally {
        db.close();
    }
}

if (process.argv[1]?.endsWith("copyable-dump.ts")) {
    const path = process.argv[2];
    if (!path) throw new Error("Usage: copyable-dump.ts <dump.sql>");
    const statements = [...copyableDump(readFileSync(path, "utf8"))];
    writeFileSync(path, statements.join("\n") + "\n");
    console.log(`Wrote ${statements.length} statements.`);
}
