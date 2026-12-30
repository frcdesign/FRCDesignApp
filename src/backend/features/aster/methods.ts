/** Past robots, and the proven methods on them: words in D1, and pictures in R2 apart from the robot's files, which publishing clears. */
import { and, count, desc, eq, or, type SQL, sql } from "drizzle-orm";
import { HttpStatus } from "http-status-ts";
import type { TopicId } from "../../../../skill/src/assembly/topics.ts";
import type { Db } from "../../db/client";
import { type ApiError, handledError } from "../../lib/api-error";
import { sha256Hex } from "../../lib/sha256";
import { getMemberships, getTeamsById } from "../teams/store";
import { deleteWithPrefix } from "./files";
import {
    KEEP_PICTURE,
    MAX_LISTED_METHODS,
    MAX_ROBOT_METHODS,
    type DesignRecord,
    type MethodIn,
    type ProvenMethod
} from "./methods-contract";
import { designMethods, designRecords, designs } from "./schema";
import type { DesignRow } from "./store";

export type MethodRow = typeof designMethods.$inferSelect;
type RecordRow = typeof designRecords.$inferSelect;

const JPEG = [0xff, 0xd8, 0xff];

function picturePrefix(designId: string): string {
    return `aster-methods/${designId}/`;
}

function toRecord({
    season,
    builtBy,
    results,
    cadUrl
}: RecordRow): DesignRecord {
    return {
        season,
        builtBy: builtBy ?? undefined,
        results: results ?? undefined,
        cadUrl: cadUrl ?? undefined
    };
}

/** Those of each robot that played. */
export async function getRecords(
    db: Db,
    designIds: string[]
): Promise<Map<string, DesignRecord>> {
    const rows = await db
        .select()
        .from(designRecords)
        .where(
            // One parameter, since a statement takes at most 100
            sql`${designRecords.designId} in (select value from json_each(${JSON.stringify(designIds)}))`
        );
    return new Map(rows.map((row) => [row.designId, toRecord(row)]));
}

/** Its methods link to what this says, so changing it asks for them to be approved again. */
export async function saveRecord(
    db: Db,
    designId: string,
    { season, builtBy, results, cadUrl }: DesignRecord
): Promise<void> {
    const row = {
        season,
        builtBy: builtBy ?? null,
        results: results ?? null,
        cadUrl: cadUrl ?? null
    };
    await db.batch([
        db
            .insert(designRecords)
            .values({ designId, ...row })
            .onConflictDoUpdate({ target: designRecords.designId, set: row }),
        db
            .update(designMethods)
            .set({ approvedBy: null })
            .where(eq(designMethods.designId, designId))
    ]);
}

export async function deleteRecord(db: Db, designId: string): Promise<void> {
    if ((await countMethods(db, designId)) > 0) {
        throw handledError("Delete its methods first.", HttpStatus.CONFLICT);
    }
    await db.delete(designRecords).where(eq(designRecords.designId, designId));
}

async function countMethods(db: Db, designId: string): Promise<number> {
    const row = await db
        .select({ value: count() })
        .from(designMethods)
        .where(eq(designMethods.designId, designId))
        .get();
    return row?.value ?? 0;
}

/** Who asks for methods. */
export interface MethodReader {
    userId: string;
    /** Whether they decide which every team sees, and so see those still to decide on. */
    canApprove: boolean;
}

/** Every method on a robot is its team's to see. Another team's is seen once it's approved, while its robot is public. */
async function readableBy(
    db: Db,
    { userId, canApprove }: MethodReader,
    isRobotShown: SQL
): Promise<SQL | undefined> {
    const memberships = await getMemberships(db, userId);
    const teamIds = JSON.stringify(memberships.map(({ teamId }) => teamId));
    return or(
        sql`${designs.teamId} in (select value from json_each(${teamIds}))`,
        and(
            isRobotShown,
            canApprove
                ? undefined
                : sql`${designMethods.approvedBy} is not null`
        )
    );
}

const isPublicRobot = sql`${designs.isPublic} = 1`;

/** The ones on every robot, the newest season first. */
export async function listMethods(
    db: Db,
    reader: MethodReader,
    topic: TopicId | undefined
): Promise<ProvenMethod[]> {
    return selectMethods(
        db,
        and(
            await readableBy(db, reader, isPublicRobot),
            topic && eq(designMethods.topic, topic)
        )
    );
}

/** One robot's, for whoever may see the robot, by its link too. */
export async function listRobotMethods(
    db: Db,
    reader: MethodReader,
    designId: string
): Promise<ProvenMethod[]> {
    return selectMethods(
        db,
        and(
            eq(designMethods.designId, designId),
            await readableBy(db, reader, sql`1`)
        )
    );
}

async function selectMethods(
    db: Db,
    where: SQL | undefined
): Promise<ProvenMethod[]> {
    const rows = await db
        .select({
            method: designMethods,
            record: designRecords,
            name: designs.name,
            isPublic: designs.isPublic,
            teamId: designs.teamId
        })
        .from(designMethods)
        .innerJoin(designs, eq(designs.id, designMethods.designId))
        .innerJoin(
            designRecords,
            eq(designRecords.designId, designMethods.designId)
        )
        .where(where)
        .orderBy(desc(designRecords.season), desc(designMethods.writtenAt))
        .limit(MAX_LISTED_METHODS);
    const teams = await getTeamsById(db, [
        ...new Set(rows.map(({ teamId }) => teamId))
    ]);
    return rows.flatMap(({ method, record, name, isPublic, teamId }) => {
        const team = teams.get(teamId);
        if (!team) return [];
        const { id, topic, title, works, change, url, file, picture } = method;
        return [
            {
                id,
                topic,
                title,
                works,
                change,
                url: url ?? undefined,
                file: file ?? undefined,
                picture: picture ?? undefined,
                robot: {
                    id: method.designId,
                    name,
                    team: team.first,
                    isPublic,
                    ...toRecord(record)
                },
                isApproved: method.approvedBy !== null,
                at: method.writtenAt.toISOString()
            }
        ];
    });
}

function noMethodError(): ApiError {
    return handledError("No such method.", HttpStatus.NOT_FOUND);
}

export async function getMethod(
    db: Db,
    { id: designId }: DesignRow,
    id: string
): Promise<MethodRow> {
    const method = await db
        .select()
        .from(designMethods)
        .where(
            and(eq(designMethods.id, id), eq(designMethods.designId, designId))
        )
        .get();
    if (!method) throw noMethodError();
    return method;
}

/** Adds a method to a past robot, or writes one again, which has to be approved again. */
export async function saveMethod(
    db: Db,
    bucket: R2Bucket,
    design: DesignRow,
    { picture, url, file, ...words }: MethodIn,
    userId: string,
    changed?: MethodRow
): Promise<void> {
    if (!(await getRecords(db, [design.id])).has(design.id)) {
        throw handledError(
            "Say which season the robot played in first.",
            HttpStatus.CONFLICT
        );
    }
    if (
        file !== undefined &&
        !design.manifest?.documents.some((each) => each.file === file)
    ) {
        throw handledError(
            "That assembly isn't in the robot anymore.",
            HttpStatus.CONFLICT
        );
    }
    if (!changed && (await countMethods(db, design.id)) >= MAX_ROBOT_METHODS) {
        throw handledError(
            `A robot can have ${MAX_ROBOT_METHODS} methods.`,
            HttpStatus.CONFLICT
        );
    }
    const row = {
        ...words,
        url: url ?? null,
        file: file ?? null,
        picture:
            picture === KEEP_PICTURE
                ? (changed?.picture ?? null)
                : picture === undefined
                  ? null
                  : await savePicture(bucket, design.id, picture),
        writtenBy: userId,
        writtenAt: new Date(),
        approvedBy: null
    };
    if (changed) {
        await db
            .update(designMethods)
            .set(row)
            .where(eq(designMethods.id, changed.id));
        await deleteUnusedPicture(db, bucket, changed);
    } else {
        await db.insert(designMethods).values({ designId: design.id, ...row });
    }
}

export async function deleteMethod(
    db: Db,
    bucket: R2Bucket,
    method: MethodRow
): Promise<void> {
    await db.delete(designMethods).where(eq(designMethods.id, method.id));
    await deleteUnusedPicture(db, bucket, method);
}

/** Lets every team see a method, or stops that, unless it's changed since whoever decides read it. */
export async function decideMethod(
    db: Db,
    id: string,
    { isApproved, at }: { isApproved: boolean; at: string },
    userId: string
): Promise<void> {
    const found = await db
        .select({ method: designMethods, isPublic: designs.isPublic })
        .from(designMethods)
        .innerJoin(designs, eq(designs.id, designMethods.designId))
        .where(eq(designMethods.id, id))
        .get();
    if (!found?.isPublic) throw noMethodError();
    const decided = await db
        .update(designMethods)
        .set({ approvedBy: isApproved ? userId : null })
        .where(
            and(
                eq(designMethods.id, id),
                eq(designMethods.writtenAt, new Date(at))
            )
        )
        .returning({ id: designMethods.id });
    if (!decided.length) {
        throw handledError(
            "It was changed since. Read it again.",
            HttpStatus.CONFLICT
        );
    }
}

/** A method's picture, for whoever may read the method. */
export async function openMethodPicture(
    db: Db,
    bucket: R2Bucket,
    reader: MethodReader,
    { id: designId }: DesignRow,
    hash: string
): Promise<ReadableStream | undefined> {
    const methods = await listRobotMethods(db, reader, designId);
    if (!methods.some(({ picture }) => picture === hash)) return undefined;
    return (await bucket.get(picturePrefix(designId) + hash))?.body;
}

export function deleteMethodPictures(
    bucket: R2Bucket,
    designId: string
): Promise<void> {
    return deleteWithPrefix(bucket, picturePrefix(designId));
}

async function deleteUnusedPicture(
    db: Db,
    bucket: R2Bucket,
    { designId, picture }: MethodRow
): Promise<void> {
    if (picture === null) return;
    const used = await db
        .select({ id: designMethods.id })
        .from(designMethods)
        .where(
            and(
                eq(designMethods.designId, designId),
                eq(designMethods.picture, picture)
            )
        )
        .get();
    if (!used) await bucket.delete(picturePrefix(designId) + picture);
}

async function savePicture(
    bucket: R2Bucket,
    designId: string,
    base64: string
): Promise<string> {
    const bytes = toJpeg(base64);
    const hash = await sha256Hex(bytes);
    await bucket.put(picturePrefix(designId) + hash, bytes);
    return hash;
}

function toJpeg(base64: string): Uint8Array<ArrayBuffer> {
    const refused = () =>
        handledError("The picture isn't a JPEG.", HttpStatus.BAD_REQUEST);
    let bytes: Uint8Array<ArrayBuffer>;
    try {
        bytes = Uint8Array.from(atob(base64), (each) => each.charCodeAt(0));
    } catch {
        throw refused();
    }
    if (JPEG.some((byte, i) => bytes[i] !== byte)) throw refused();
    return bytes;
}
