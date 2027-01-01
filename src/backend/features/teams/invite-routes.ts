/** Creating a team, and inviting people to it; an account signed in by email can do all of it. */
import z from "zod";
import { getDb } from "../../db/client";
import { cacheMiddleware } from "../../lib/cache";
import { type AppContext, getApp } from "../../lib/context";
import { validate } from "../../lib/validate";
import { trackTeam } from "../analytics/tracking";
import { EventType } from "../analytics/usage";
import { requireIdentifiedMiddleware } from "../auth/guards";
import { isIdentified } from "../auth/request-auth";
import { teamCache } from "../cache-versions/reader";
import {
    type CreateTeamIn,
    type InviteOut,
    Program,
    type TeamMembersOut,
    TeamRole
} from "./contract";
import {
    getRequiredParam,
    getTeamParam,
    requireTeamAdminMiddleware,
    requireTeamMemberMiddleware,
    teamNumberType,
    teamRoute
} from "./guards";
import {
    createTeam,
    endInvite,
    getTeamMembers,
    joinTeam,
    type Joiner,
    leaveTeam,
    removeInvited,
    replaceInvite,
    requireInvitedTeam,
    setInvitedRole
} from "./invited";
import { getRole, getTeamsById } from "./store";

export const teamInviteRoutes = getApp();

async function getJoiner(c: AppContext): Promise<Joiner> {
    return {
        userId: await c.var.getUserId(),
        name: await c.var.getUserName()
    };
}

const createType: z.ZodType<CreateTeamIn> = z.object({
    first: z.object({
        program: z.enum(Program),
        number: teamNumberType
    })
});

teamInviteRoutes.post(
    "/teams",
    requireIdentifiedMiddleware,
    validate("json", createType),
    async (c) => {
        const joiner = await getJoiner(c);
        const teamId = await createTeam(
            getDb(c.env.DB),
            c.req.valid("json"),
            joiner,
            new Date()
        );
        await trackTeam(c, EventType.TEAM_CREATE, joiner.userId, teamId);
        return c.json({ teamId });
    }
);

teamInviteRoutes.get(
    teamRoute() + "/members",
    requireTeamAdminMiddleware,
    teamCache,
    async (c) =>
        c.json(
            (await getTeamMembers(
                getDb(c.env.DB),
                getTeamParam(c),
                await c.var.getUserId(),
                new Date()
            )) satisfies TeamMembersOut
        )
);

teamInviteRoutes.put(
    teamRoute() + "/members/:userId",
    requireTeamAdminMiddleware,
    validate("json", z.object({ role: z.enum(TeamRole) })),
    async (c) => {
        await setInvitedRole(
            getDb(c.env.DB),
            getTeamParam(c),
            getRequiredParam(c, "userId"),
            c.req.valid("json").role
        );
        return c.body(null, 204);
    }
);

teamInviteRoutes.delete(
    teamRoute() + "/members/:userId",
    requireTeamAdminMiddleware,
    async (c) => {
        await removeInvited(
            getDb(c.env.DB),
            getTeamParam(c),
            getRequiredParam(c, "userId")
        );
        return c.body(null, 204);
    }
);

/** The caller leaving. */
teamInviteRoutes.delete(
    teamRoute() + "/membership",
    requireTeamMemberMiddleware,
    async (c) => {
        await leaveTeam(
            getDb(c.env.DB),
            getTeamParam(c),
            await c.var.getUserId()
        );
        return c.body(null, 204);
    }
);

/** A new link, in place of the last. */
teamInviteRoutes.put(
    teamRoute() + "/invite",
    requireTeamAdminMiddleware,
    async (c) => {
        await replaceInvite(
            getDb(c.env.DB),
            getTeamParam(c),
            await c.var.getUserId(),
            new Date()
        );
        return c.body(null, 204);
    }
);

teamInviteRoutes.delete(
    teamRoute() + "/invite",
    requireTeamAdminMiddleware,
    async (c) => {
        await endInvite(getDb(c.env.DB), getTeamParam(c));
        return c.body(null, 204);
    }
);

/** Answers somebody signed out too, so that they see what they're signing in for. */
teamInviteRoutes.get("/invites/:token", cacheMiddleware(), async (c) => {
    const db = getDb(c.env.DB);
    const teamId = await requireInvitedTeam(
        db,
        getRequiredParam(c, "token"),
        new Date()
    );
    const team = (await getTeamsById(db, [teamId])).get(teamId);
    if (!team) throw new Error(`Invite to ${teamId}, which is gone`);
    const role = (await isIdentified(c))
        ? await getRole(db, teamId, await c.var.getUserId())
        : undefined;
    return c.json({
        teamId,
        first: team.first,
        isMember: role !== undefined
    } satisfies InviteOut);
});

teamInviteRoutes.put(
    "/invites/:token",
    requireIdentifiedMiddleware,
    async (c) => {
        const db = getDb(c.env.DB);
        const now = new Date();
        const teamId = await requireInvitedTeam(
            db,
            getRequiredParam(c, "token"),
            now
        );
        const joiner = await getJoiner(c);
        if (await joinTeam(db, teamId, joiner, now)) {
            await trackTeam(c, EventType.TEAM_JOIN, joiner.userId, teamId);
        }
        return c.json({ teamId });
    }
);
