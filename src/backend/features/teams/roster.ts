/** A team's members and roles, synced from Onshape: the only writer of `team_members`. */
import { and, eq, inArray } from "drizzle-orm";
import type { BatchItem } from "drizzle-orm/batch";
import { type Db } from "../../db/client";
import { teamMembers, teamOrganizations, teams } from "../../db/schema";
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

/**
 * Everyone on any roster is a member. An admin team, when set, decides the
 * admins, and its members are on the team whether or not a roster has them.
 */
export function teamRoles(
    rosters: OrganizationMember[][],
    adminTeam: string[] | undefined
): Map<string, TeamRole> {
    const roles = new Map<string, TeamRole>();
    for (const member of rosters.flat()) {
        const admin = adminTeam ? false : member.admin;
        if (admin || !roles.has(member.userId)) {
            roles.set(member.userId, admin ? TeamRole.ADMIN : TeamRole.MEMBER);
        }
    }
    for (const userId of adminTeam ?? []) {
        roles.set(userId, TeamRole.ADMIN);
    }
    return roles;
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

/** Replaces the team's members with what its stored rosters and admin team say. */
export async function applyRosters(
    db: Db,
    teamId: string,
    now: Date
): Promise<void> {
    const [team, organizations, existing] = await Promise.all([
        db.select().from(teams).where(eq(teams.id, teamId)).get(),
        db
            .select({ members: teamOrganizations.members })
            .from(teamOrganizations)
            .where(eq(teamOrganizations.teamId, teamId))
            .all(),
        db
            .select({ userId: teamMembers.userId })
            .from(teamMembers)
            .where(eq(teamMembers.teamId, teamId))
            .all()
    ]);
    if (!team) return;
    const roles = teamRoles(
        organizations.map((organization) => organization.members),
        team.adminTeamId ? team.adminTeamMembers : undefined
    );

    const writes: BatchItem<"sqlite">[] = [];
    const removed = existing
        .map((row) => row.userId)
        .filter((userId) => !roles.has(userId));
    for (let start = 0; start < removed.length; start += DELETE_CHUNK) {
        writes.push(
            db
                .delete(teamMembers)
                .where(
                    and(
                        eq(teamMembers.teamId, teamId),
                        inArray(
                            teamMembers.userId,
                            removed.slice(start, start + DELETE_CHUNK)
                        )
                    )
                )
        );
    }
    for (const [userId, role] of roles) {
        writes.push(upsertMember(db, teamId, userId, role, now));
    }
    if (writes.length > 0) {
        await db.batch([writes[0], ...writes.slice(1)]);
    }
}
