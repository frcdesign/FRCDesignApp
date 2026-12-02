import { and, asc, eq, like, or, sql } from "drizzle-orm";
import { HttpStatus } from "http-status-ts";
import { z } from "zod";
import { getDb } from "../../db/client";
import {
    firstTeams,
    groups,
    libraries,
    teamOrganizations,
    teams
} from "../../db/schema";
import { bumpLibraryVersion } from "../library/db";
import { toTeamLibraryId } from "../library/library-id";
import { handledError } from "../../lib/api-error";
import { cacheMiddleware } from "../../lib/cache";
import { getApp } from "../../lib/context";
import { getLibraryParam, libraryRoute } from "../../lib/route-params";
import { validate } from "../../lib/validate";
import {
    requireOwnerMiddleware,
    requireSignInMiddleware
} from "../auth/guards";
import { toDayKey } from "../analytics/day";
import { Vendor } from "../library/vendors";
import { resolveTeamContext } from "./context";
import {
    GenericVendorPolicy,
    MAX_COLOR_NAME_LENGTH,
    MAX_TEAM_COLORS,
    PERSONAL,
    Program,
    type FirstTeam,
    type TeamAdminOut,
    type TeamContextOut
} from "./contract";
import { refreshFirstTeams } from "./first-teams";
import {
    getRequiredParam,
    getTeamParam,
    requireTeamAdminMiddleware,
    requireTeamMemberMiddleware,
    teamRoute
} from "./guards";
import { getTeamRecents } from "./recents";
import { registerOrganization } from "./register";
import { isCompanyAdmin } from "./membership";
import { applyRosters, readAdminTeam, syncTeam } from "./roster";
import { getTeamReport } from "./report";
import {
    chosenTeamStore,
    documentOwnerStore,
    getMyTeams,
    getOrganizationRegistrations,
    getTeamsById,
    toFirstTeam
} from "./store";
import { getTeam } from "../../lib/onshape/endpoints/teams";

export const teamRoutes = getApp();

/** An Onshape id: 24 hex digits. */
const ONSHAPE_ID = /^[0-9a-f]{24}$/;

/** GET /api/teams/context?documentId= */
teamRoutes.get(
    "/teams/context",
    requireSignInMiddleware,
    cacheMiddleware(),
    async (c) => {
        const userId = await c.var.getUserId();
        const documentId = c.req.query("documentId") || undefined;
        const db = getDb(c.env.DB);
        const [myTeams, current, chosen, owner] = await Promise.all([
            getMyTeams(db, userId),
            resolveTeamContext(c.env, userId, documentId),
            chosenTeamStore.get(c.env.KV, userId),
            documentId
                ? documentOwnerStore.get(c.env.KV, documentId)
                : undefined
        ]);

        let organization: TeamContextOut["organization"];
        if (owner?.kind !== undefined) {
            const registrations = await getOrganizationRegistrations(
                db,
                owner.companyId
            );
            const byId = await getTeamsById(
                db,
                registrations.map((registration) => registration.teamId)
            );
            organization = {
                companyId: owner.companyId,
                kind: owner.kind,
                name: registrations[0]?.name,
                isAdmin: await isCompanyAdmin(c, owner.companyId, userId),
                teams: [...byId.values()].map(({ team, first }) => ({
                    id: team.id,
                    first
                }))
            };
        }
        return c.json({
            teams: myTeams,
            current,
            chosen,
            organization
        } satisfies TeamContextOut);
    }
);

const SEARCH_LIMIT = 20;

/** GET /api/teams/first?q=&program=: by number's leading digits, or name; every program without one. */
teamRoutes.get(
    "/teams/first",
    requireSignInMiddleware,
    validate(
        "query",
        z.object({
            program: z.enum(Program).optional(),
            q: z.string().trim().max(60)
        })
    ),
    async (c) => {
        const { program, q } = c.req.valid("query");
        if (!q) return c.json([] satisfies FirstTeam[]);
        const pattern = `${q.replace(/[%_\\]/g, (char) => `\\${char}`)}%`;
        const rows = await getDb(c.env.DB)
            .select()
            .from(firstTeams)
            .where(
                and(
                    program ? eq(firstTeams.program, program) : undefined,
                    or(
                        like(sql`cast(${firstTeams.number} as text)`, pattern),
                        like(firstTeams.name, `%${pattern}`)
                    )
                )
            )
            .orderBy(asc(firstTeams.number), asc(firstTeams.program))
            .limit(SEARCH_LIMIT)
            .all();
        return c.json(
            rows.map((row) => toFirstTeam(row, row)) satisfies FirstTeam[]
        );
    }
);

/** POST /api/teams/register: `RegisterTeamIn`. */
teamRoutes.post(
    "/teams/register",
    requireSignInMiddleware,
    validate(
        "json",
        z.object({
            documentId: z.string().min(1),
            subteamId: z.string().min(1).optional(),
            first: z
                .object({
                    program: z.enum(Program),
                    number: z.number().int().positive()
                })
                .optional(),
            teamId: z.string().min(1).optional()
        })
    ),
    async (c) => {
        const teamId = await registerOrganization(c, c.req.valid("json"));
        return c.json({ teamId });
    }
);

/** POST /api/teams/chosen: a team of the caller's, `personal`, or none for the default. */
teamRoutes.post(
    "/teams/chosen",
    requireSignInMiddleware,
    validate("json", z.object({ teamId: z.string().min(1).optional() })),
    async (c) => {
        const { teamId } = c.req.valid("json");
        const userId = await c.var.getUserId();
        if (teamId === undefined) {
            await chosenTeamStore.delete(c.env.KV, userId);
            return c.json({ success: true });
        }
        if (teamId !== PERSONAL) {
            const mine = await getMyTeams(getDb(c.env.DB), userId);
            if (!mine.some((team) => team.id === teamId)) {
                throw handledError(
                    "You aren't on that team.",
                    HttpStatus.FORBIDDEN
                );
            }
        }
        await chosenTeamStore.put(c.env.KV, userId, teamId);
        return c.json({ success: true });
    }
);

/** GET /api/teams/:teamId/admin */
teamRoutes.get(
    teamRoute() + "/admin",
    requireTeamAdminMiddleware,
    cacheMiddleware(),
    async (c) => {
        const teamId = getTeamParam(c);
        const db = getDb(c.env.DB);
        const [team, organizations] = await Promise.all([
            db.select().from(teams).where(eq(teams.id, teamId)).get(),
            db
                .select()
                .from(teamOrganizations)
                .where(eq(teamOrganizations.teamId, teamId))
                .all()
        ]);
        return c.json({
            organizations: organizations.map((organization) => ({
                id: organization.id,
                companyId: organization.companyId,
                kind: organization.kind,
                name: organization.name,
                subteamId: organization.subteamId || undefined,
                syncedAt: organization.syncedAt.getTime()
            })),
            adminTeam: team?.adminTeamId
                ? {
                      id: team.adminTeamId,
                      name: team.adminTeamName ?? team.adminTeamId
                  }
                : undefined
        } satisfies TeamAdminOut);
    }
);

const HEX_COLOR = /^#[0-9a-f]{6}$/;

/** POST /api/teams/:teamId/settings: `Partial<TeamSettings>`. */
teamRoutes.post(
    teamRoute() + "/settings",
    requireTeamAdminMiddleware,
    validate(
        "json",
        z.object({
            membersEditFavorites: z.boolean().optional(),
            membersEditLibrary: z.boolean().optional(),
            vendorRanking: z.array(z.enum(Vendor)).optional(),
            genericVendor: z.enum(GenericVendorPolicy).optional(),
            colors: z
                .array(
                    z.object({
                        name: z
                            .string()
                            .trim()
                            .min(1)
                            .max(MAX_COLOR_NAME_LENGTH),
                        hex: z
                            .string()
                            .transform((color) => color.toLowerCase())
                            .pipe(z.string().regex(HEX_COLOR))
                    })
                )
                .max(MAX_TEAM_COLORS)
                .optional()
        })
    ),
    async (c) => {
        const settings = c.req.valid("json");
        if (Object.keys(settings).length > 0) {
            await getDb(c.env.DB)
                .update(teams)
                .set({
                    ...settings,
                    vendorRanking: settings.vendorRanking && [
                        ...new Set(settings.vendorRanking)
                    ],
                    // One name per color: the first a list gives it wins.
                    colors:
                        settings.colors &&
                        settings.colors.filter(
                            (color, index, all) =>
                                all.findIndex(
                                    (each) => each.hex === color.hex
                                ) === index
                        )
                })
                .where(eq(teams.id, getTeamParam(c)));
        }
        return c.json({ success: true });
    }
);

/** DELETE /api/teams/:teamId/organizations/:organizationId */
teamRoutes.delete(
    teamRoute() + "/organizations/:organizationId",
    requireTeamAdminMiddleware,
    async (c) => {
        const db = getDb(c.env.DB);
        const teamId = getTeamParam(c);
        await db
            .delete(teamOrganizations)
            .where(
                and(
                    eq(
                        teamOrganizations.id,
                        getRequiredParam(c, "organizationId")
                    ),
                    eq(teamOrganizations.teamId, teamId)
                )
            );
        await applyRosters(db, teamId, new Date());
        return c.json({ success: true });
    }
);

/** POST /api/teams/:teamId/sync: reads every roster and the admin team again, under the caller's session. */
teamRoutes.post(
    teamRoute() + "/sync",
    requireTeamAdminMiddleware,
    async (c) => {
        const failed = await syncTeam(
            getDb(c.env.DB),
            await c.var.getOnshapeApi(),
            getTeamParam(c),
            new Date()
        );
        if (failed.length > 0) {
            throw handledError(
                `Onshape wouldn't list ${failed.join(", ")}.`,
                HttpStatus.BAD_GATEWAY
            );
        }
        return c.json({ success: true });
    }
);

/** POST /api/teams/:teamId/admin-team: `{ adminTeamId? }`, an Onshape team whose members are the admins; none for the organizations' own. */
teamRoutes.post(
    teamRoute() + "/admin-team",
    requireTeamAdminMiddleware,
    validate(
        "json",
        z.object({ adminTeamId: z.string().regex(ONSHAPE_ID).optional() })
    ),
    async (c) => {
        const { adminTeamId } = c.req.valid("json");
        const db = getDb(c.env.DB);
        const teamId = getTeamParam(c);
        if (adminTeamId === undefined) {
            await db
                .update(teams)
                .set({
                    adminTeamId: null,
                    adminTeamName: null,
                    adminTeamMembers: []
                })
                .where(eq(teams.id, teamId));
        } else {
            const api = await c.var.getOnshapeApi();
            const [team, members] = await Promise.all([
                getTeam(api, adminTeamId),
                readAdminTeam(api, adminTeamId)
            ]);
            // Setting one you aren't in would leave you unable to undo it.
            if (!members.includes(await c.var.getUserId())) {
                throw handledError(
                    `You aren't in ${team.name}.`,
                    HttpStatus.BAD_REQUEST
                );
            }
            await db
                .update(teams)
                .set({
                    adminTeamId,
                    adminTeamName: team.name,
                    adminTeamMembers: members
                })
                .where(eq(teams.id, teamId));
        }
        await applyRosters(db, teamId, new Date());
        return c.json({ success: true });
    }
);

/** GET /api/teams/:teamId/recents/library/:libraryId */
teamRoutes.get(
    teamRoute() + "/recents" + libraryRoute(),
    requireTeamMemberMiddleware,
    cacheMiddleware(),
    async (c) =>
        c.json(
            await getTeamRecents(
                getDb(c.env.DB),
                getTeamParam(c),
                getLibraryParam(c)
            )
        )
);

/** GET /api/teams/:teamId/report */
teamRoutes.get(
    teamRoute() + "/report",
    requireTeamMemberMiddleware,
    cacheMiddleware(),
    async (c) => {
        const report = await getTeamReport(
            getDb(c.env.DB),
            getTeamParam(c),
            toDayKey(Date.now())
        );
        if (!report) {
            throw handledError("Team not found.", HttpStatus.NOT_FOUND);
        }
        return c.json(report);
    }
);

/** POST /api/teams/refresh-first: the weekly refresh, on demand. */
teamRoutes.post("/teams/refresh-first", requireOwnerMiddleware, async (c) => {
    await refreshFirstTeams(c.env);
    return c.json({ success: true });
});

/** POST /api/teams/:teamId/library: creates the team's library, once. */
teamRoutes.post(
    teamRoute() + "/library",
    requireTeamAdminMiddleware,
    async (c) => {
        const libraryId = toTeamLibraryId(getTeamParam(c));
        const db = getDb(c.env.DB);
        await db
            .insert(libraries)
            .values({ id: libraryId })
            .onConflictDoNothing();
        await bumpLibraryVersion(db, libraryId);
        return c.json({ libraryId });
    }
);

/** DELETE /api/teams/:teamId/library: only once its groups are gone. */
teamRoutes.delete(
    teamRoute() + "/library",
    requireTeamAdminMiddleware,
    async (c) => {
        const libraryId = toTeamLibraryId(getTeamParam(c));
        const db = getDb(c.env.DB);
        const group = await db
            .select({ id: groups.id })
            .from(groups)
            .where(eq(groups.libraryId, libraryId))
            .get();
        if (group) {
            throw handledError(
                "Delete the library's groups first.",
                HttpStatus.CONFLICT
            );
        }
        await db.delete(libraries).where(eq(libraries.id, libraryId));
        return c.json({ success: true });
    }
);
