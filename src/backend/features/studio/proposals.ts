/** Ideas modeled in a copy of a robot, which its team reviews and merges into it or closes. */
import { and, count, desc, eq, type SQL, sql } from "drizzle-orm";
import { HttpStatus } from "http-status-ts";
import type { Db } from "../../db/client";
import {
    type ApiError,
    forbiddenError,
    handledError
} from "../../lib/api-error";
import { sha256Hex } from "../../lib/sha256";
import { getComment } from "./comments";
import {
    MAX_STUDIO_PROPOSALS,
    type NewProposalIn,
    type OpenedProposal,
    type PublishIn,
    type StudioProposal
} from "./contract";
import {
    studioComments,
    studioProposals,
    studios,
    studioVersions
} from "./schema";
import {
    getStudio,
    getStudioAccess,
    randomToken,
    type StudioRow
} from "./store";
import {
    addVersion,
    findVersion,
    getVersion,
    newerThan,
    type VersionRow
} from "./versions";

type ProposalRow = typeof studioProposals.$inferSelect;

/** The robot's newest is its first version, so that it can be opened, pulled and compared as any robot can. */
const FIRST = 1;

export async function propose(
    db: Db,
    robot: StudioRow,
    { name, description, commentId }: NewProposalIn,
    userId: string
): Promise<string> {
    if (robot.proposalFor !== null) {
        throw handledError(
            "That's a proposal already. Publish your change to it.",
            HttpStatus.CONFLICT
        );
    }
    if (commentId !== undefined) await getComment(db, robot, commentId);
    const base = await getVersion(db, robot.id);
    if (!base.source) {
        throw handledError(
            "The robot was published without its files. Publish it again first.",
            HttpStatus.CONFLICT
        );
    }
    const existing = await db
        .select({ value: count() })
        .from(studios)
        .where(eq(studios.proposalFor, robot.id))
        .get();
    if ((existing?.value ?? 0) >= MAX_STUDIO_PROPOSALS) {
        throw handledError(
            `A robot can have ${MAX_STUDIO_PROPOSALS} proposals. Delete some first.`,
            HttpStatus.CONFLICT
        );
    }
    const id = crypto.randomUUID();
    const createdAt = new Date();
    const { manifest, source, files } = base;
    await db.batch([
        db.insert(studios).values({
            id,
            teamId: robot.teamId,
            name,
            proposalFor: robot.id,
            createdBy: userId,
            createdAt,
            // Shown to nobody, so only agents publish to it
            uploadKeyHash: await sha256Hex(randomToken()),
            uploadKeyBy: userId,
            manifest,
            publishedAt: createdAt
        }),
        db.insert(studioProposals).values({
            id,
            description,
            status: "open",
            base: base.number,
            commentId
        }),
        db.insert(studioVersions).values({
            studioId: id,
            number: FIRST,
            createdBy: userId,
            createdAt,
            manifest,
            source,
            files
        })
    ]);
    return id;
}

/** A robot's, the newest first. */
export async function listProposals(
    db: Db,
    robotId: string
): Promise<StudioProposal[]> {
    const rows = await selectProposals(db, eq(studios.proposalFor, robotId));
    return rows.map(toProposal);
}

async function selectProposals(db: Db, where: SQL) {
    return db
        .select({
            studio: studios,
            proposal: studioProposals,
            newest: sql<number>`(select max(number) from studio_versions where studio_id = ${studios.id})`,
            mockupsBefore: sql<
                number | null
            >`(select json_extract(manifest, '$.mockups') from studio_versions where studio_id = ${studios.proposalFor} and number = ${studioProposals.base})`
        })
        .from(studios)
        .innerJoin(studioProposals, eq(studioProposals.id, studios.id))
        .where(where)
        .orderBy(desc(studios.createdAt));
}

function toProposal({
    studio,
    proposal,
    newest,
    mockupsBefore
}: Awaited<ReturnType<typeof selectProposals>>[number]): StudioProposal {
    const isModeled = newest > FIRST;
    return {
        id: studio.id,
        name: studio.name,
        description: proposal.description,
        status: proposal.status,
        at: studio.createdAt.toISOString(),
        isModeled,
        isBlocks:
            isModeled && (studio.manifest?.mockups ?? 0) > (mockupsBefore ?? 0),
        commentId: proposal.commentId ?? undefined,
        mergedVersion: proposal.mergedVersion ?? undefined
    };
}

/** What a proposal's own page says of it; undefined for a robot. */
export async function openedProposal(
    db: Db,
    studio: StudioRow,
    userId: string
): Promise<OpenedProposal | undefined> {
    if (studio.proposalFor === null) return undefined;
    const [row] = await selectProposals(db, eq(studios.id, studio.id));
    const { robot, canMerge } = await robotOf(db, studio, userId);
    const { base } = row.proposal;
    return {
        ...toProposal(row),
        robot: { id: robot.id, name: robot.name },
        base,
        isBehind: (await newerThan(db, robot.id, base)) !== undefined,
        canMerge
    };
}

async function robotOf(
    db: Db,
    { id, proposalFor }: StudioRow,
    userId: string
): Promise<{ robot: StudioRow; canMerge: boolean }> {
    const robot = proposalFor && (await getStudio(db, proposalFor));
    if (!robot) throw new Error(`Proposal ${id} has no robot`);
    const { canManage } = await getStudioAccess(db, robot, userId, undefined);
    return { robot, canMerge: canManage };
}

/** The robot a proposal is for, if the caller can change that. */
export async function requireRobotManager(
    db: Db,
    studio: StudioRow,
    userId: string
): Promise<StudioRow> {
    const { robot, canMerge } = await robotOf(db, studio, userId);
    if (!canMerge) {
        throw forbiddenError(
            "Only the robot's creator and your team's admins can do that."
        );
    }
    return robot;
}

async function getProposal(db: Db, id: string): Promise<ProposalRow> {
    const proposal = await db
        .select()
        .from(studioProposals)
        .where(eq(studioProposals.id, id))
        .get();
    if (proposal) return proposal;
    throw notProposalError();
}

function notProposalError(): ApiError {
    return handledError("That isn't a proposal.", HttpStatus.BAD_REQUEST);
}

/** Refuses to change a proposal that's been decided on. A robot always can be. */
export async function requireUndecided(
    db: Db,
    studio: StudioRow
): Promise<void> {
    if (studio.proposalFor === null) return;
    requireOpen(await getProposal(db, studio.id));
}

function requireOpen({ status }: ProposalRow): void {
    switch (status) {
        case "open":
            return;
        case "merged":
            throw handledError(
                "This proposal is merged. Make a new one.",
                HttpStatus.CONFLICT
            );
        case "closed":
            throw handledError(
                "This proposal is closed. Reopen it on its page first.",
                HttpStatus.CONFLICT
            );
    }
}

/** Makes a proposal the robot's newest version, and answers the robot. */
export async function mergeProposal(
    db: Db,
    studio: StudioRow,
    userId: string
): Promise<StudioRow> {
    const proposal = await getProposal(db, studio.id);
    const robot = await requireRobotManager(db, studio, userId);
    requireOpen(proposal);
    const merged = await getVersion(db, studio.id);
    if (merged.number === FIRST) {
        throw handledError(
            "Nothing has changed in this proposal yet.",
            HttpStatus.CONFLICT
        );
    }
    if ((await newerThan(db, robot.id, proposal.base)) !== undefined) {
        throw behindError();
    }
    const { manifest, source, files } = merged;
    const mergedVersion = await addVersion(db, robot.id, {
        manifest,
        source,
        files,
        name: studio.name,
        note: proposal.description,
        userId
    });
    const decide = db
        .update(studioProposals)
        .set({ status: "merged", mergedVersion })
        .where(eq(studioProposals.id, studio.id));
    if (proposal.commentId === null) {
        await decide;
        return robot;
    }
    await db.batch([
        decide,
        db
            .update(studioComments)
            .set({ status: "resolved" })
            .where(eq(studioComments.id, proposal.commentId))
    ]);
    return robot;
}

function behindError(): ApiError {
    return handledError(
        "The robot has changed since. Ask your AI agent to update this proposal.",
        HttpStatus.CONFLICT
    );
}

/** Closes a proposal, or reopens it. */
export async function decideProposal(
    db: Db,
    studio: StudioRow,
    status: "open" | "closed"
): Promise<void> {
    const proposal = await getProposal(db, studio.id);
    if (proposal.status === "merged") requireOpen(proposal);
    await db
        .update(studioProposals)
        .set({ status })
        .where(
            and(
                eq(studioProposals.id, studio.id),
                // One merged meanwhile stays merged
                sql`${studioProposals.status} <> 'merged'`
            )
        );
}

/** What publishing to a proposal can change about it, beside its files. */
type ProposalUpdate = Pick<PublishIn, "onto" | "about">;

/** Refuses what {@link updateProposal} couldn't do, before anything's published. */
export async function requireUpdatable(
    db: Db,
    studio: StudioRow,
    { onto, about }: ProposalUpdate
): Promise<void> {
    if (onto === undefined && about === undefined) return;
    if (studio.proposalFor === null) throw notProposalError();
    if (onto !== undefined) await getVersion(db, studio.proposalFor, onto);
}

export async function updateProposal(
    db: Db,
    studio: StudioRow,
    { onto, about }: ProposalUpdate
): Promise<void> {
    if (onto === undefined && about === undefined) return;
    await db
        .update(studioProposals)
        .set({ base: onto, description: about })
        .where(eq(studioProposals.id, studio.id));
}

/** What a studio is compared with when nobody says: for a proposal, the robot it was made from. */
export async function versionBefore(
    db: Db,
    studio: StudioRow
): Promise<VersionRow> {
    if (studio.proposalFor === null) {
        throw handledError(
            "Say which version to compare from.",
            HttpStatus.BAD_REQUEST
        );
    }
    const { base } = await getProposal(db, studio.id);
    return (
        // One that's been deleted leaves the robot as it is now
        (await findVersion(db, studio.proposalFor, base)) ??
        getVersion(db, studio.proposalFor)
    );
}

interface OpenProposal {
    id: string;
    name: string;
    robotId: string;
}

/** The open ones of some robots. */
export async function listOpenProposals(
    db: Db,
    robotIds: string[]
): Promise<OpenProposal[]> {
    const rows = await db
        .select({
            id: studios.id,
            name: studios.name,
            robotId: studios.proposalFor
        })
        .from(studios)
        .innerJoin(studioProposals, eq(studioProposals.id, studios.id))
        .where(
            and(
                // One parameter, since a statement takes at most 100
                sql`${studios.proposalFor} in (select value from json_each(${JSON.stringify(robotIds)}))`,
                eq(studioProposals.status, "open")
            )
        )
        .orderBy(desc(studios.createdAt));
    return rows.map((row) => ({ ...row, robotId: row.robotId! }));
}
