/** What agents ask of their person's open tab, and what it answers. In D1, since both sides have to see it at once. */
import { and, count, eq, gt, isNull, lt, or, sql } from "drizzle-orm";
import { HttpStatus } from "http-status-ts";
import type { Db } from "../../db/client";
import { handledError } from "../../lib/api-error";
import {
    JOB_LEASE_MS,
    type JobAnswer,
    type JobRequest,
    type NextJobOut
} from "./jobs-contract";
import { designJobs } from "./schema";

/** How long one is kept, for an agent to ask after or build on. */
const KEPT_MS = 60 * 60 * 1000;
/** One nobody took by then is dropped, so that opening a robot later does nothing unexpected. */
const WAITING_MS = 10 * 60 * 1000;
/** A job that stops its tab this often, as by running it out of memory, isn't handed out again. */
const MAX_TRIES = 2;
const MAX_WAITING = 10;

type JobRow = typeof designJobs.$inferSelect;

const ago = (ms: number) => new Date(Date.now() - ms);

const isFree = () =>
    or(isNull(designJobs.beatAt), lt(designJobs.beatAt, ago(JOB_LEASE_MS)));

/** Those a tab could still take. */
const isWaiting = (designId: string, userId: string) =>
    and(
        eq(designJobs.designId, designId),
        eq(designJobs.userId, userId),
        isNull(designJobs.answer),
        lt(designJobs.tries, MAX_TRIES),
        gt(designJobs.createdAt, ago(WAITING_MS)),
        isFree()
    );

export async function addJob(
    db: Db,
    designId: string,
    userId: string,
    request: JobRequest
): Promise<string> {
    await db.delete(designJobs).where(lt(designJobs.createdAt, ago(KEPT_MS)));
    const waiting = await db
        .select({ value: count() })
        .from(designJobs)
        .where(isWaiting(designId, userId))
        .get();
    if ((waiting?.value ?? 0) >= MAX_WAITING) {
        throw handledError(
            "Too much is waiting for this robot's tab already.",
            HttpStatus.TOO_MANY_REQUESTS
        );
    }
    const [{ id }] = await db
        .insert(designJobs)
        .values({ designId, userId, request, createdAt: new Date() })
        .returning({ id: designJobs.id });
    return id;
}

/** Hands the oldest one waiting to the tab that asks, and to no other. */
export async function takeJob(
    db: Db,
    designId: string,
    userId: string
): Promise<NextJobOut["job"]> {
    const oldest = db
        .select({ id: designJobs.id })
        .from(designJobs)
        .where(isWaiting(designId, userId))
        .orderBy(designJobs.createdAt)
        .limit(1);
    const [job] = await db
        .update(designJobs)
        .set({ beatAt: new Date(), tries: sql`${designJobs.tries} + 1` })
        .where(eq(designJobs.id, sql`(${oldest})`))
        .returning({ id: designJobs.id, request: designJobs.request });
    return job;
}

export async function findJob(
    db: Db,
    designId: string,
    userId: string,
    id: string
): Promise<JobRow> {
    const job = await db
        .select()
        .from(designJobs)
        .where(
            and(
                eq(designJobs.id, id),
                eq(designJobs.designId, designId),
                eq(designJobs.userId, userId)
            )
        )
        .get();
    if (job) return job;
    throw handledError(
        "There's no such job on this robot. They're kept for an hour.",
        HttpStatus.NOT_FOUND
    );
}

export async function beatJob(db: Db, { id }: JobRow): Promise<void> {
    await db
        .update(designJobs)
        .set({ beatAt: new Date() })
        .where(eq(designJobs.id, id));
}

/** Whether it's the first answer, which is the only one kept. */
export async function answerJob(
    db: Db,
    { id }: JobRow,
    answer: JobAnswer
): Promise<boolean> {
    const answered = await db
        .update(designJobs)
        .set({ answer })
        .where(and(eq(designJobs.id, id), isNull(designJobs.answer)))
        .returning({ id: designJobs.id });
    return answered.length > 0;
}

export type JobState = "waiting" | "working" | "stopped" | "expired";

/** How one with no answer yet stands. */
export function stateOf({ beatAt, tries, createdAt }: JobRow): JobState {
    if (beatAt && beatAt > ago(JOB_LEASE_MS)) return "working";
    if (tries >= MAX_TRIES) return "stopped";
    return createdAt > ago(WAITING_MS) ? "waiting" : "expired";
}
