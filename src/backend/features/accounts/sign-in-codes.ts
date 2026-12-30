/** The codes emailed to sign in with: in D1 rather than KV, since their limits have to hold at once. */
import { and, count, desc, eq, gt, lt, sql } from "drizzle-orm";
import { HttpStatus } from "http-status-ts";
import type { Db } from "../../db/client";
import { type ApiError, handledError } from "../../lib/api-error";
import { sha256Hex } from "../../lib/sha256";
import { SIGN_IN_CODE_LENGTH } from "./contract";
import { signInCodes } from "./schema";

const SECOND_MS = 1000;
const MINUTE_MS = 60 * SECOND_MS;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

const CODE_LASTS_MS = 10 * MINUTE_MS;
const MAX_ATTEMPTS = 5;
const RESEND_AFTER_MS = 30 * SECOND_MS;
/** With `MAX_ATTEMPTS`, how many guesses at one address a day allows. */
const MAX_PER_EMAIL_DAY = 10;
/** A whole team signs in from one school's address. */
const MAX_PER_IP_HOUR = 100;

function randomCode(): string {
    const limit = 10 ** SIGN_IN_CODE_LENGTH;
    // Past the last whole multiple, a remainder would favor low codes
    const unbiased = Math.floor(2 ** 32 / limit) * limit;
    let value: number;
    do {
        [value] = crypto.getRandomValues(new Uint32Array(1));
    } while (value >= unbiased);
    return (value % limit).toString().padStart(SIGN_IN_CODE_LENGTH, "0");
}

function hashOf(id: string, code: string): Promise<string> {
    return sha256Hex(`${id}:${code}`);
}

/** Makes a code for the address, refused when it or the caller has asked for too many. */
export async function createCode(
    db: Db,
    email: string,
    ip: string,
    now: Date
): Promise<string> {
    const since = (ms: number) => new Date(now.getTime() - ms);
    const ipHash = await sha256Hex(ip);
    await db.delete(signInCodes).where(lt(signInCodes.sentAt, since(DAY_MS)));
    const [byEmail, byIp] = await Promise.all([
        db
            .select({ sentAt: signInCodes.sentAt })
            .from(signInCodes)
            .where(eq(signInCodes.email, email))
            .orderBy(desc(signInCodes.sentAt))
            .all(),
        db
            .select({ value: count() })
            .from(signInCodes)
            .where(
                and(
                    eq(signInCodes.ipHash, ipHash),
                    gt(signInCodes.sentAt, since(HOUR_MS))
                )
            )
            .get()
    ]);
    if (byEmail.length > 0 && byEmail[0].sentAt > since(RESEND_AFTER_MS)) {
        throw tooManyError("Wait a moment before sending another code.");
    }
    if (
        byEmail.length >= MAX_PER_EMAIL_DAY ||
        (byIp?.value ?? 0) >= MAX_PER_IP_HOUR
    ) {
        throw tooManyError("Too many codes sent. Try again later.");
    }
    const id = crypto.randomUUID();
    const code = randomCode();
    await db.insert(signInCodes).values({
        id,
        email,
        codeHash: await hashOf(id, code),
        ipHash,
        sentAt: now
    });
    return code;
}

/** Spends the address's newest code, or throws. */
export async function spendCode(
    db: Db,
    email: string,
    code: string,
    now: Date
): Promise<void> {
    const newest = await db
        .select()
        .from(signInCodes)
        .where(eq(signInCodes.email, email))
        .orderBy(desc(signInCodes.sentAt))
        .limit(1)
        .get();
    if (!newest || now.getTime() - newest.sentAt.getTime() > CODE_LASTS_MS) {
        throw expiredError();
    }
    // Counted before it's compared, so that guesses sent together all count
    const counted = await db
        .update(signInCodes)
        .set({ attempts: sql`${signInCodes.attempts} + 1` })
        .where(
            and(
                eq(signInCodes.id, newest.id),
                lt(signInCodes.attempts, MAX_ATTEMPTS)
            )
        )
        .returning({ id: signInCodes.id });
    if (counted.length === 0) throw expiredError();
    if (newest.codeHash !== (await hashOf(newest.id, code))) {
        throw handledError("Wrong code.", HttpStatus.BAD_REQUEST);
    }
    const spent = await db
        .delete(signInCodes)
        .where(eq(signInCodes.id, newest.id))
        .returning({ id: signInCodes.id });
    if (spent.length === 0) throw expiredError();
}

function expiredError(): ApiError {
    return handledError(
        "That code no longer works. Send a new one.",
        HttpStatus.BAD_REQUEST
    );
}

function tooManyError(message: string): ApiError {
    return handledError(message, HttpStatus.TOO_MANY_REQUESTS);
}
