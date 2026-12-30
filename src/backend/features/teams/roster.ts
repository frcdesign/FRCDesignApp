/** A team's members and roles, from Onshape's lists and who was invited: the only writer of `team_members`. */
import { and, eq, inArray, sql } from "drizzle-orm";
import { HttpStatus } from "http-status-ts";
import type { BatchItem } from "drizzle-orm/batch";
import { type Db } from "../../db/client";
import {
    teamInvitedMembers,
    teamMembers,
    teamOrganizations,
    teams
} from "../../db/schema";
import { handledError } from "../../lib/api-error";
import { type OAuthApi } from "../../lib/onshape/client";
import { getCompanyUsers } from "../../lib/onshape/endpoints/companies";
import { getTeamMembers } from "../../lib/onshape/endpoints/teams";
import { describeError } from "../../lib/error-text";
import { type OrganizationMember, TeamRole } from "./contract";
import { upsertMember } from "./store";
import { readSubteam } from "./subteam";

/** D1 binds at most 100 parameters to a statement. */
const DELETE_CHUNK = 90;

/**
 * An organization's people as Onshape lists them: everyone in the company but
 * its guests, or its subteam's members. The company's admins administer
 * either, in the subteam or not.
 */
export async function readRoster(
    api: OAuthApi,
    organization: { companyId: string; subteamId: string }
): Promise<OrganizationMember[]> {
    const { companyId, subteamId } = organization;
    if (subteamId === "") {
        const users = await getCompanyUsers(api, companyId);
        return users
            .filter((user) => !user.guest)
            .map((user) => ({ userId: user.user.id, admin: user.admin }));
    }
    const [subteam, admins] = await Promise.all([
        readSubteam(api, subteamId, companyId),
        getCompanyUsers(api, companyId, true)
    ]);
    const companyAdmins = new Set(admins.map((admin) => admin.user.id));
    const inSubteam = new Set(subteam.map((member) => member.userId));
    return [
        ...subteam.map((member) => ({
            userId: member.userId,
            admin: member.admin || companyAdmins.has(member.userId)
        })),
        ...[...companyAdmins]
            .filter((userId) => !inSubteam.has(userId))
            .map((userId) => ({ userId, admin: true }))
    ];
}

/** An admin team's members: Onshape's word on who administers a team. */
export async function readAdminTeam(
    api: OAuthApi,
    adminTeamId: string
): Promise<string[]> {
    const members = await getTeamMembers(api, adminTeamId);
    return members.map((member) => member.member.id);
}

/** What decides who is on a team: what Onshape last listed, and who was invited. */
export interface TeamRosters {
    organizations: { id: string; members: OrganizationMember[] }[];
    /** Undefined while the organizations' own admins are the team's. */
    adminTeam: string[] | undefined;
    invited: { userId: string; role: TeamRole }[];
}

/**
 * Everyone on any roster is a member. An admin team, when set, decides who of
 * Onshape's are admins, and its members are on the team whether or not a
 * roster has them. Those invited keep the role they were given.
 */
export function teamRoles(rosters: TeamRosters): Map<string, TeamRole> {
    const { organizations, adminTeam, invited } = rosters;
    const roles = new Map<string, TeamRole>();
    const add = (userId: string, isAdmin: boolean) => {
        if (isAdmin || !roles.has(userId)) {
            roles.set(userId, isAdmin ? TeamRole.ADMIN : TeamRole.MEMBER);
        }
    };
    for (const member of organizations.flatMap(({ members }) => members)) {
        add(member.userId, !adminTeam && member.admin);
    }
    for (const userId of adminTeam ?? []) add(userId, true);
    for (const { userId, role } of invited) {
        add(userId, role === TeamRole.ADMIN);
    }
    return roles;
}

/** Undefined for no such team. */
export async function readRosters(
    db: Db,
    teamId: string
): Promise<TeamRosters | undefined> {
    const [team, organizations, invited] = await Promise.all([
        db.select().from(teams).where(eq(teams.id, teamId)).get(),
        db
            .select({
                id: teamOrganizations.id,
                members: teamOrganizations.members
            })
            .from(teamOrganizations)
            .where(eq(teamOrganizations.teamId, teamId))
            .all(),
        db
            .select({
                userId: teamInvitedMembers.userId,
                role: teamInvitedMembers.role
            })
            .from(teamInvitedMembers)
            .where(eq(teamInvitedMembers.teamId, teamId))
            .all()
    ]);
    if (!team) return undefined;
    return {
        organizations,
        adminTeam: team.adminTeamId ? team.adminTeamMembers : undefined,
        invited
    };
}

/** Refuses a change that would leave people somebody invited with no admin, since nobody could make one. */
export function requireAdminLeft(rosters: TeamRosters): void {
    if (rosters.invited.length === 0) return;
    if ([...teamRoles(rosters).values()].includes(TeamRole.ADMIN)) return;
    throw handledError(
        "Make someone else an admin first.",
        HttpStatus.CONFLICT
    );
}

/**
 * Reads every roster of the team, and its admin team, under `api`, then
 * applies them. A roster Onshape won't list stays as last synced. Returns the
 * names of what it couldn't read.
 */
export async function syncTeam(
    db: Db,
    api: OAuthApi,
    teamId: string,
    now: Date
): Promise<string[]> {
    const [team, organizations] = await Promise.all([
        db.select().from(teams).where(eq(teams.id, teamId)).get(),
        db
            .select()
            .from(teamOrganizations)
            .where(eq(teamOrganizations.teamId, teamId))
            .all()
    ]);
    if (!team) return [];

    const writes: BatchItem<"sqlite">[] = [];
    const failed: string[] = [];
    await Promise.all(
        organizations.map(async (organization) => {
            try {
                const members = await readRoster(api, organization);
                writes.push(
                    db
                        .update(teamOrganizations)
                        .set({ members, syncedAt: now })
                        .where(eq(teamOrganizations.id, organization.id))
                );
            } catch (error) {
                console.warn(
                    `Failed to sync an organization: ${describeError(error)}`
                );
                failed.push(organization.name);
            }
        })
    );
    if (team.adminTeamId) {
        try {
            const adminTeamMembers = await readAdminTeam(api, team.adminTeamId);
            writes.push(
                db
                    .update(teams)
                    .set({ adminTeamMembers })
                    .where(eq(teams.id, teamId))
            );
        } catch (error) {
            console.warn(
                `Failed to sync an admin team: ${describeError(error)}`
            );
            failed.push(team.adminTeamName ?? team.adminTeamId);
        }
    }
    if (writes.length > 0) {
        await db.batch([writes[0], ...writes.slice(1)]);
    }
    await applyRosters(db, teamId, now);
    return failed;
}

/** Replaces the team's members with what its stored rosters, admin team and invited members say. */
export async function applyRosters(
    db: Db,
    teamId: string,
    now: Date
): Promise<void> {
    const [rosters, existing] = await Promise.all([
        readRosters(db, teamId),
        db
            .select({ userId: teamMembers.userId, role: teamMembers.role })
            .from(teamMembers)
            .where(eq(teamMembers.teamId, teamId))
            .all()
    ]);
    if (!rosters) return;
    const roles = teamRoles(rosters);

    const writes: BatchItem<"sqlite">[] = [];
    const removed = existing
        .map((row) => row.userId)
        .filter((userId) => !roles.has(userId));
    for (let start = 0; start < removed.length; start += DELETE_CHUNK) {
        writes.push(
            db.delete(teamMembers).where(
                and(
                    eq(teamMembers.teamId, teamId),
                    inArray(
                        teamMembers.userId,
                        removed.slice(start, start + DELETE_CHUNK)
                    ),
                    // Someone can join while a sync is reading
                    sql`not exists (select 1 from ${teamInvitedMembers} where team_id = ${teamId} and user_id = ${teamMembers}.user_id)`
                )
            )
        );
    }
    const current = new Map(existing.map(({ userId, role }) => [userId, role]));
    for (const [userId, role] of roles) {
        if (current.get(userId) === role) continue;
        writes.push(upsertMember(db, teamId, userId, role, now));
    }
    if (writes.length > 0) {
        await db.batch([writes[0], ...writes.slice(1)]);
    }
}
