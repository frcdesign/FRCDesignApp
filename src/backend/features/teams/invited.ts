/** Teams people create themselves, and who is invited to them. Every change ends in `applyRosters`. */
import { and, count, eq, gt, isNull } from "drizzle-orm";
import { HttpStatus } from "http-status-ts";
import type { Db } from "../../db/client";
import {
    teamInvitedMembers,
    teamInvites,
    teamMembers,
    teams
} from "../../db/schema";
import { type ApiError, handledError } from "../../lib/api-error";
import { accounts } from "../accounts/schema";
import { designs, teamArticles } from "../aster/schema";
import { randomToken } from "../aster/store";
import { hasReferences } from "../aster/team-setups";
import {
    type CreateTeamIn,
    INVITE_DAYS,
    type InvitedMember,
    MAX_CREATED_TEAMS,
    MAX_INVITED_MEMBERS,
    type TeamMembersOut,
    Program,
    TeamRole
} from "./contract";
import { applyRosters, readRosters, requireAdminLeft } from "./roster";

/** Whoever is creating or joining a team. */
export interface Joiner {
    userId: string;
    name: string | undefined;
}

/** Returns the new team, with its creator its admin. */
export async function createTeam(
    db: Db,
    { first }: CreateTeamIn,
    { userId, name }: Joiner,
    now: Date
): Promise<string> {
    const created = await db
        .select({ value: count() })
        .from(teams)
        .where(and(eq(teams.registeredBy, userId), isNull(teams.soloUserId)))
        .get();
    if ((created?.value ?? 0) >= MAX_CREATED_TEAMS) {
        throw handledError(
            `You can create ${MAX_CREATED_TEAMS} teams.`,
            HttpStatus.CONFLICT
        );
    }
    const teamId = crypto.randomUUID();
    await db.batch([
        db.insert(teams).values({
            id: teamId,
            program: first.program,
            number: first.number,
            registeredAt: now,
            registeredBy: userId
        }),
        db.insert(teamInvitedMembers).values({
            teamId,
            userId,
            name,
            role: TeamRole.ADMIN,
            joinedAt: now
        })
    ]);
    await applyRosters(db, teamId, now);
    return teamId;
}

/** The hidden team that holds the robots of someone on their own, made with their first. */
export async function soloTeamOf(
    db: Db,
    { userId, name }: Joiner,
    now: Date
): Promise<string> {
    await db
        .insert(teams)
        .values({
            program: Program.FRC,
            number: 0,
            registeredAt: now,
            registeredBy: userId,
            soloUserId: userId
        })
        .onConflictDoNothing();
    const solo = await db
        .select({ id: teams.id })
        .from(teams)
        .where(eq(teams.soloUserId, userId))
        .get();
    if (!solo) throw new Error("Failed to make a solo team");
    await db
        .insert(teamInvitedMembers)
        .values({
            teamId: solo.id,
            userId,
            name,
            role: TeamRole.ADMIN,
            joinedAt: now
        })
        .onConflictDoNothing();
    await applyRosters(db, solo.id, now);
    return solo.id;
}

/** Those invited, the first to join first, and the link that works now. */
export async function getTeamMembers(
    db: Db,
    teamId: string,
    callerId: string,
    now: Date
): Promise<TeamMembersOut> {
    const [members, invite] = await Promise.all([
        db
            .select({
                userId: teamInvitedMembers.userId,
                role: teamInvitedMembers.role,
                name: teamInvitedMembers.name,
                accountName: accounts.name
            })
            .from(teamInvitedMembers)
            .leftJoin(accounts, eq(accounts.id, teamInvitedMembers.userId))
            .where(eq(teamInvitedMembers.teamId, teamId))
            .orderBy(teamInvitedMembers.joinedAt)
            .all(),
        db
            .select()
            .from(teamInvites)
            .where(
                and(
                    eq(teamInvites.teamId, teamId),
                    gt(teamInvites.expiresAt, now)
                )
            )
            .get()
    ]);
    return {
        members: members.map(
            ({ userId, role, name, accountName }): InvitedMember => ({
                userId,
                role,
                name: accountName || name || undefined,
                isYou: userId === callerId
            })
        ),
        invite: invite && {
            token: invite.token,
            expiresAt: invite.expiresAt.getTime()
        }
    };
}

/** Makes a new link, which ends the last. */
export async function replaceInvite(
    db: Db,
    teamId: string,
    createdBy: string,
    now: Date
): Promise<void> {
    const expiresAt = new Date(now);
    expiresAt.setUTCDate(expiresAt.getUTCDate() + INVITE_DAYS);
    const invite = { token: randomToken(), createdBy, expiresAt };
    await db
        .insert(teamInvites)
        .values({ teamId, ...invite })
        .onConflictDoUpdate({ target: teamInvites.teamId, set: invite });
}

export async function endInvite(db: Db, teamId: string): Promise<void> {
    await db.delete(teamInvites).where(eq(teamInvites.teamId, teamId));
}

/** The team a link joins, or throws. */
export async function requireInvitedTeam(
    db: Db,
    token: string,
    now: Date
): Promise<string> {
    const invite = await db
        .select({ teamId: teamInvites.teamId })
        .from(teamInvites)
        .where(
            and(eq(teamInvites.token, token), gt(teamInvites.expiresAt, now))
        )
        .get();
    if (!invite) {
        throw handledError(
            "This invite link no longer works. Ask for a new one.",
            HttpStatus.NOT_FOUND
        );
    }
    return invite.teamId;
}

/** Whether they weren't on the team before. */
export async function joinTeam(
    db: Db,
    teamId: string,
    { userId, name }: Joiner,
    now: Date
): Promise<boolean> {
    const existing = await db
        .select({ userId: teamMembers.userId })
        .from(teamMembers)
        .where(
            and(eq(teamMembers.teamId, teamId), eq(teamMembers.userId, userId))
        )
        .get();
    // Already Onshape's to list, or already invited
    if (existing) return false;
    const invited = await db
        .select({ value: count() })
        .from(teamInvitedMembers)
        .where(eq(teamInvitedMembers.teamId, teamId))
        .get();
    if ((invited?.value ?? 0) >= MAX_INVITED_MEMBERS) {
        throw handledError("This team is full.", HttpStatus.CONFLICT);
    }
    await db
        .insert(teamInvitedMembers)
        .values({ teamId, userId, name, role: TeamRole.MEMBER, joinedAt: now })
        .onConflictDoNothing();
    await applyRosters(db, teamId, now);
    return true;
}

export async function setInvitedRole(
    db: Db,
    teamId: string,
    userId: string,
    role: TeamRole
): Promise<void> {
    const rosters = await requireInvited(db, teamId, userId);
    requireAdminLeft({
        ...rosters,
        invited: rosters.invited.map((member) =>
            member.userId === userId ? { ...member, role } : member
        )
    });
    await db
        .update(teamInvitedMembers)
        .set({ role })
        .where(isInvitedMember(teamId, userId));
    await applyRosters(db, teamId, new Date());
}

/** Ends the link too, which they could otherwise join by again. */
export async function removeInvited(
    db: Db,
    teamId: string,
    userId: string
): Promise<void> {
    await withoutInvited(db, teamId, userId);
    await endInvite(db, teamId);
    await deleteInvited(db, teamId, userId);
}

/** The last one out deletes the team, unless it has robots, articles, references or an organization. */
export async function leaveTeam(
    db: Db,
    teamId: string,
    userId: string
): Promise<void> {
    const left = await withoutInvited(db, teamId, userId);
    if (left.invited.length > 0 || left.organizations.length > 0) {
        await deleteInvited(db, teamId, userId);
        return;
    }
    const robot = await db
        .select({ id: designs.id })
        .from(designs)
        .where(eq(designs.teamId, teamId))
        .limit(1)
        .get();
    const article = await db
        .select({ id: teamArticles.id })
        .from(teamArticles)
        .where(eq(teamArticles.teamId, teamId))
        .limit(1)
        .get();
    if (robot || article || (await hasReferences(db, teamId))) {
        throw handledError(
            "Delete your robots, articles and reference material first, since nobody else has them.",
            HttpStatus.CONFLICT
        );
    }
    await db.delete(teams).where(eq(teams.id, teamId));
}

export async function leaveEveryTeam(db: Db, userId: string): Promise<void> {
    const memberships = await db
        .select({ teamId: teamInvitedMembers.teamId })
        .from(teamInvitedMembers)
        .where(eq(teamInvitedMembers.userId, userId))
        .all();
    for (const { teamId } of memberships) await leaveTeam(db, teamId, userId);
}

function isInvitedMember(teamId: string, userId: string) {
    return and(
        eq(teamInvitedMembers.teamId, teamId),
        eq(teamInvitedMembers.userId, userId)
    );
}

async function deleteInvited(
    db: Db,
    teamId: string,
    userId: string
): Promise<void> {
    await db.delete(teamInvitedMembers).where(isInvitedMember(teamId, userId));
    await applyRosters(db, teamId, new Date());
}

async function requireInvited(db: Db, teamId: string, userId: string) {
    const rosters = await readRosters(db, teamId);
    if (!rosters?.invited.some((member) => member.userId === userId)) {
        throw notInvitedError();
    }
    return rosters;
}

/** The team's rosters once they're gone, or throws where they can't go. */
async function withoutInvited(db: Db, teamId: string, userId: string) {
    const rosters = await requireInvited(db, teamId, userId);
    const left = {
        ...rosters,
        invited: rosters.invited.filter((member) => member.userId !== userId)
    };
    requireAdminLeft(left);
    return left;
}

function notInvitedError(): ApiError {
    return handledError("They didn't join by an invite.", HttpStatus.NOT_FOUND);
}
