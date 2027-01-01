/** Ideas modeled in a copy of a robot, which its team reviews and merges into it or closes. */
import { and, count, desc, eq, isNull, type SQL, sql } from "drizzle-orm";
import { HttpStatus } from "http-status-ts";
import type { Db } from "../../db/client";
import { teams } from "../../db/schema";
import {
    type ApiError,
    forbiddenError,
    handledError
} from "../../lib/api-error";
import { sha256Hex } from "../../lib/sha256";
import { getComment, relinkComments } from "./comments";
import {
    MAX_DESIGN_PROPOSALS,
    type NewProposalIn,
    type OpenedProposal,
    type PublishIn,
    type DesignProposal
} from "./contract";
import {
    designComments,
    designProposals,
    designs,
    designVersions
} from "./schema";
import {
    getDesign,
    getDesignAccess,
    randomToken,
    type DesignRow
} from "./store";
import {
    addVersion,
    findVersion,
    getVersion,
    newerThan,
    renamesSince,
    type VersionRow
} from "./versions";

type ProposalRow = typeof designProposals.$inferSelect;

/** The robot's newest is its first version, so that it can be opened, pulled and compared as any robot can. */
const FIRST = 1;

export async function propose(
    db: Db,
    robot: DesignRow,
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
        .from(designs)
        .where(eq(designs.proposalFor, robot.id))
        .get();
    if ((existing?.value ?? 0) >= MAX_DESIGN_PROPOSALS) {
        throw handledError(
            `A robot can have ${MAX_DESIGN_PROPOSALS} proposals. Delete some first.`,
            HttpStatus.CONFLICT
        );
    }
    const id = crypto.randomUUID();
    const createdAt = new Date();
    const { manifest, source, files } = base;
    await db.batch([
        db.insert(designs).values({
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
        db.insert(designProposals).values({
            id,
            description,
            status: "open",
            base: base.number,
            commentId
        }),
        db.insert(designVersions).values({
            designId: id,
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
): Promise<DesignProposal[]> {
    const rows = await selectProposals(db, eq(designs.proposalFor, robotId));
    return rows.map(toProposal);
}

async function selectProposals(db: Db, where: SQL) {
    return db
        .select({
            design: designs,
            proposal: designProposals,
            newest: sql<number>`(select max(number) from design_versions where design_id = ${designs.id})`,
            mockupsBefore: sql<
                number | null
            >`(select json_extract(manifest, '$.mockups') from design_versions where design_id = ${designs.proposalFor} and number = ${designProposals.base})`
        })
        .from(designs)
        .innerJoin(designProposals, eq(designProposals.id, designs.id))
        .where(where)
        .orderBy(desc(designs.createdAt));
}

function toProposal({
    design,
    proposal,
    newest,
    mockupsBefore
}: Awaited<ReturnType<typeof selectProposals>>[number]): DesignProposal {
    const isModeled = newest > FIRST;
    return {
        id: design.id,
        name: design.name,
        description: proposal.description,
        status: proposal.status,
        at: design.createdAt.toISOString(),
        isModeled,
        isBlocks:
            isModeled && (design.manifest?.mockups ?? 0) > (mockupsBefore ?? 0),
        commentId: proposal.commentId ?? undefined,
        mergedVersion: proposal.mergedVersion ?? undefined
    };
}

/** What a proposal's own page says of it; undefined for a robot. */
export async function openedProposal(
    db: Db,
    design: DesignRow,
    userId: string
): Promise<OpenedProposal | undefined> {
    if (design.proposalFor === null) return undefined;
    const [row] = await selectProposals(db, eq(designs.id, design.id));
    const { robot, canMerge } = await robotOf(db, design, userId);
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
    { id, proposalFor }: DesignRow,
    userId: string
): Promise<{ robot: DesignRow; canMerge: boolean }> {
    const robot = proposalFor && (await getDesign(db, proposalFor));
    if (!robot) throw new Error(`Proposal ${id} has no robot`);
    const { canManage } = await getDesignAccess(db, robot, userId, undefined);
    return { robot, canMerge: canManage };
}

/** The robot a proposal is for, if the caller can change that. */
export async function requireRobotManager(
    db: Db,
    design: DesignRow,
    userId: string
): Promise<DesignRow> {
    const { robot, canMerge } = await robotOf(db, design, userId);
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
        .from(designProposals)
        .where(eq(designProposals.id, id))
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
    design: DesignRow
): Promise<void> {
    if (design.proposalFor === null) return;
    requireOpen(await getProposal(db, design.id));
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

/** Those of some robots whose teams let only a merged proposal change them. One with no files yet has nothing to propose a change to. */
export async function protectedRobots(
    db: Db,
    ids: string[]
): Promise<Set<string>> {
    const rows = await db
        .select({ id: designs.id })
        .from(designs)
        .innerJoin(teams, eq(teams.id, designs.teamId))
        .where(
            and(
                // One parameter, since a statement takes at most 100
                sql`${designs.id} in (select value from json_each(${JSON.stringify(ids)}))`,
                isNull(designs.proposalFor),
                eq(teams.protectsRobots, true),
                sql`(select source from design_versions where design_id = ${designs.id} order by number desc limit 1) is not null`
            )
        );
    return new Set(rows.map(({ id }) => id));
}

export async function isProtected(
    db: Db,
    { id }: Pick<DesignRow, "id">
): Promise<boolean> {
    return (await protectedRobots(db, [id])).has(id);
}

/** Refuses what would change a protected robot without anyone deciding on it. */
export async function requireUnprotected(
    db: Db,
    design: DesignRow
): Promise<void> {
    if (!(await isProtected(db, design))) return;
    throw forbiddenError(
        "This robot is protected, so a person has to merge each change. Make a proposal and publish to that."
    );
}

/** Makes a proposal the robot's newest version, and answers the robot. */
export async function mergeProposal(
    db: Db,
    design: DesignRow,
    userId: string
): Promise<DesignRow> {
    const proposal = await getProposal(db, design.id);
    const robot = await requireRobotManager(db, design, userId);
    requireOpen(proposal);
    const merged = await getVersion(db, design.id);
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
    const renames = await renamesSince(db, design.id, FIRST);
    const mergedVersion = await addVersion(db, robot.id, {
        manifest,
        source,
        files,
        name: design.name,
        note: proposal.description,
        userId,
        comments: proposal.commentId ? [proposal.commentId] : undefined,
        renames
    });
    await relinkComments(db, robot.id, renames);
    const decide = db
        .update(designProposals)
        .set({ status: "merged", mergedVersion })
        .where(eq(designProposals.id, design.id));
    if (proposal.commentId === null) {
        await decide;
        return robot;
    }
    await db.batch([
        decide,
        db
            .update(designComments)
            .set({ status: "resolved" })
            .where(eq(designComments.id, proposal.commentId))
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
    design: DesignRow,
    status: "open" | "closed"
): Promise<void> {
    const proposal = await getProposal(db, design.id);
    if (proposal.status === "merged") requireOpen(proposal);
    await db
        .update(designProposals)
        .set({ status })
        .where(
            and(
                eq(designProposals.id, design.id),
                // One merged meanwhile stays merged
                sql`${designProposals.status} <> 'merged'`
            )
        );
}

/** What publishing to a proposal can change about it, beside its files. */
type ProposalUpdate = Pick<PublishIn, "onto" | "about">;

/** Refuses what {@link updateProposal} couldn't do, before anything's published. */
export async function requireUpdatable(
    db: Db,
    design: DesignRow,
    { onto, about }: ProposalUpdate
): Promise<void> {
    if (onto === undefined && about === undefined) return;
    if (design.proposalFor === null) throw notProposalError();
    if (onto !== undefined) await getVersion(db, design.proposalFor, onto);
}

export async function updateProposal(
    db: Db,
    design: DesignRow,
    { onto, about }: ProposalUpdate
): Promise<void> {
    if (onto === undefined && about === undefined) return;
    await db
        .update(designProposals)
        .set({ base: onto, description: about })
        .where(eq(designProposals.id, design.id));
}

/** What a design is compared with when nobody says: for a proposal, the robot it was made from. */
export async function versionBefore(
    db: Db,
    design: DesignRow
): Promise<VersionRow> {
    if (design.proposalFor === null) {
        throw handledError(
            "Say which version to compare from.",
            HttpStatus.BAD_REQUEST
        );
    }
    const { base } = await getProposal(db, design.id);
    return (
        // One that's been deleted leaves the robot as it is now
        (await findVersion(db, design.proposalFor, base)) ??
        getVersion(db, design.proposalFor)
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
            id: designs.id,
            name: designs.name,
            robotId: designs.proposalFor
        })
        .from(designs)
        .innerJoin(designProposals, eq(designProposals.id, designs.id))
        .where(
            and(
                // One parameter, since a statement takes at most 100
                sql`${designs.proposalFor} in (select value from json_each(${JSON.stringify(robotIds)}))`,
                eq(designProposals.status, "open")
            )
        )
        .orderBy(desc(designs.createdAt));
    return rows.map((row) => ({ ...row, robotId: row.robotId! }));
}
