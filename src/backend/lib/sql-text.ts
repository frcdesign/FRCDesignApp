import { type AnyColumn, type SQL, sql } from "drizzle-orm";

/** Whether a column has this text in it, in any case. Not LIKE, whose pattern D1 caps at 50 bytes. */
export function contains(column: AnyColumn, text: string): SQL {
    return sql`instr(lower(${column}), lower(${text})) > 0`;
}
