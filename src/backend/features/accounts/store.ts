import { eq } from "drizzle-orm";
import type { Db } from "../../db/client";
import type { Account } from "./contract";
import { accounts } from "./schema";

export async function getAccountById(
    db: Db,
    id: string
): Promise<Account | undefined> {
    return db
        .select({ id: accounts.id, email: accounts.email, name: accounts.name })
        .from(accounts)
        .where(eq(accounts.id, id))
        .get();
}

/** The address's account, made the first time it signs in. */
export async function findOrCreateAccount(
    db: Db,
    email: string,
    now: Date
): Promise<Account> {
    await db
        .insert(accounts)
        .values({ email, createdAt: now })
        .onConflictDoNothing();
    const account = await db
        .select({ id: accounts.id, email: accounts.email, name: accounts.name })
        .from(accounts)
        .where(eq(accounts.email, email))
        .get();
    if (!account) throw new Error("The account wasn't saved");
    return account;
}
