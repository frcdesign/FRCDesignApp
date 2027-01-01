import { env } from "cloudflare:workers";
import { afterEach, describe, expect, it, vi } from "vitest";
import { and, eq } from "drizzle-orm";
import { getDb } from "../../db/client";
import {
    configurations,
    firstTeams,
    teamInvitedMembers,
    teamInvites,
    teamMembers,
    teamOrganizations,
    teams,
    users
} from "../../db/schema";
import * as Companies from "../../lib/onshape/endpoints/companies";
import * as Documents from "../../lib/onshape/endpoints/documents";
import * as Teams from "../../lib/onshape/endpoints/teams";
import { OnshapePermission } from "../../lib/onshape/endpoints/permissions";
import {
    OnshapeOwnerType,
    type OnshapeDocumentInfo
} from "../../lib/onshape/types";
import {
    TEST_LIBRARY_ID,
    TEST_PART_STUDIO_ID,
    TEST_USER_ID,
    createTestApp,
    jsonRequest,
    loggedEvents,
    seedPartStudio,
    seedSavedPart
} from "../../../__test_utils__";
import { ParameterRole, ParameterType } from "../configurations/contract";
import { Vendor } from "../library/vendors";
import { readSelection } from "../library/insertables/read-selection";
import { vendorPreferencesFor } from "./context";
import { dailyTeamMetrics, dailyTeamUsers } from "../analytics/schema";
import { recordInserts } from "../analytics/tracking";
import { AppFeature, EventType, UseSource } from "../analytics/usage";
import { ElementType } from "../../lib/onshape/element-type";
import {
    ALL_USES,
    GenericVendorPolicy,
    MIN_RANKED_TEAMS,
    PERSONAL,
    Program,
    TeamContextSource,
    TeamRole,
    type FirstTeam,
    type InviteOut,
    type OrganizationMember,
    type TeamContextOut,
    type TeamFavoritesData,
    type TeamMembersOut,
    type TeamReportOut
} from "./contract";
import { applyRosters } from "./roster";
import { designs } from "../aster/schema";
import { writeTeamRecentInsert } from "./recents";
import { refreshFirstTeams, upsertTeams } from "./first-teams";
import { getTeamsById } from "./store";
import { toDayKey } from "../analytics/day";
import type { RecentsData } from "../recents/contract";
import { writeRecentInsert } from "../recents/store";
import {
    partsVersion,
    type ReaderVersionsOut,
    ScopeKind,
    teamVersion,
    withLibraryVersion
} from "../cache-versions/contract";
import type { VersionsOut } from "../library/contract";
import { bumpLibraryVersion } from "../library/db";

const db = getDb(env.DB);
const COMPANY = "company-1";
const ORG_DOC = "org-doc";
const PERSONAL_DOC = "personal-doc";

function orgDocument(
    permissionSet: string[] = [OnshapePermission.WRITE],
    id = ORG_DOC,
    companyId = COMPANY
): OnshapeDocumentInfo {
    return {
        id,
        name: "Robot",
        public: false,
        permissionSet,
        owner: {
            id: companyId,
            type: OnshapeOwnerType.COMPANY,
            isEnterpriseOwnedResource: true
        }
    };
}

const personalDocument: OnshapeDocumentInfo = {
    id: PERSONAL_DOC,
    name: "Mine",
    public: false,
    permissionSet: [OnshapePermission.WRITE],
    owner: { id: TEST_USER_ID, type: OnshapeOwnerType.USER }
};

function launch(document: OnshapeDocumentInfo, userId = TEST_USER_ID) {
    vi.spyOn(Documents, "getDocument").mockResolvedValue(document);
    return createTestApp({ userId }).request(
        `/init?documentId=${document.id}`,
        jsonRequest("GET"),
        env
    );
}

async function seedFirst(number = 254, program = Program.FRC) {
    await upsertTeams(db, program, 2027, [
        {
            teamNumber: number,
            nameShort: `Team ${number} name`,
            city: "San Jose"
        }
    ]);
}

/** A team registered straight into D1, as `registerOrganization` would leave it. */
async function seedTeam(
    options: {
        id?: string;
        number?: number;
        companyId?: string;
        subteamId?: string;
        roster?: OrganizationMember[];
        /** When the roster was last read from Onshape. */
        syncedAt?: Date;
        admins?: string[];
        members?: string[];
    } = {}
): Promise<string> {
    const id = options.id ?? crypto.randomUUID();
    const number = options.number ?? 254;
    await seedFirst(number);
    const now = new Date();
    await db.insert(teams).values({
        id,
        program: Program.FRC,
        number,
        registeredAt: now,
        registeredBy: "someone"
    });
    if (options.companyId) {
        await db.insert(teamOrganizations).values({
            teamId: id,
            companyId: options.companyId,
            kind: "enterprise" as never,
            name: "School",
            subteamId: options.subteamId ?? "",
            members: options.roster ?? [],
            syncedAt: options.syncedAt ?? now,
            registeredAt: now,
            registeredBy: "someone"
        });
    }
    for (const [role, users] of [
        [TeamRole.ADMIN, options.admins ?? []],
        [TeamRole.MEMBER, options.members ?? []]
    ] as const) {
        for (const userId of users) {
            await db.insert(teamMembers).values({
                teamId: id,
                userId,
                role,
                joinedAt: now,
                lastSeenAt: now
            });
        }
    }
    return id;
}

async function getContext(
    documentId?: string,
    userId = TEST_USER_ID
): Promise<TeamContextOut> {
    const query = documentId ? `?documentId=${documentId}` : "";
    const res = await createTestApp({ userId }).request(
        `/api/teams/context${query}`,
        jsonRequest("GET"),
        env
    );
    expect(res.status).toBe(200);
    return res.json();
}

function choose(teamId: string | undefined, userId = TEST_USER_ID) {
    return createTestApp({ userId }).request(
        "/api/teams/chosen",
        jsonRequest("POST", { teamId }),
        env
    );
}

async function memberIds(teamId: string): Promise<string[]> {
    const rows = await db
        .select({ userId: teamMembers.userId })
        .from(teamMembers)
        .where(eq(teamMembers.teamId, teamId));
    return rows.map((row) => row.userId).sort();
}

afterEach(() => {
    vi.restoreAllMocks();
});

function companyAdmin(admin: boolean) {
    return vi
        .spyOn(Companies, "getCompany")
        .mockResolvedValue({ id: COMPANY, name: "School", admin });
}

/** The company's people as Onshape lists them, or only its admins when asked for those. */
function companyUsers(
    users: { id: string; admin?: boolean; guest?: boolean }[]
) {
    return vi
        .spyOn(Companies, "getCompanyUsers")
        .mockImplementation((_api, _companyId, adminsOnly) =>
            Promise.resolve(
                users
                    .filter((user) => !adminsOnly || user.admin)
                    .map((user) => ({
                        admin: user.admin ?? false,
                        guest: user.guest,
                        user: { id: user.id }
                    }))
            )
        );
}

function roleOf(teamId: string, userId = TEST_USER_ID) {
    return db
        .select({ role: teamMembers.role })
        .from(teamMembers)
        .where(
            and(eq(teamMembers.teamId, teamId), eq(teamMembers.userId, userId))
        )
        .get()
        .then((row) => row?.role);
}

function sync(teamId: string, userId = TEST_USER_ID) {
    return createTestApp({ userId }).request(
        `/api/teams/${teamId}/sync`,
        jsonRequest("POST"),
        env
    );
}

const ADMIN_TEAM = "a".repeat(24);
const DAY_AGO = new Date(Date.now() - 25 * 60 * 60 * 1000);

describe("membership synced from Onshape", () => {
    it("syncs a day-old roster on a company admin's launch, adding and removing people", async () => {
        const teamId = await seedTeam({
            companyId: COMPANY,
            roster: [
                { userId: TEST_USER_ID, admin: true },
                { userId: "leaver", admin: false }
            ],
            syncedAt: DAY_AGO,
            admins: [TEST_USER_ID],
            members: ["leaver"]
        });
        companyAdmin(true);
        companyUsers([
            { id: TEST_USER_ID, admin: true },
            { id: "newcomer" },
            { id: "guest", guest: true }
        ]);
        await launch(orgDocument());
        expect(await memberIds(teamId)).toEqual(
            ["newcomer", TEST_USER_ID].sort()
        );
        expect(await roleOf(teamId, "newcomer")).toBe(TeamRole.MEMBER);
        expect(await roleOf(teamId)).toBe(TeamRole.ADMIN);
    });

    it("doesn't sync on a member's launch", async () => {
        await seedTeam({
            companyId: COMPANY,
            syncedAt: DAY_AGO,
            members: ["student"]
        });
        const listed = companyUsers([{ id: "student" }]);
        companyAdmin(false);
        await launch(orgDocument(), "student");
        expect(listed).not.toHaveBeenCalled();
    });

    it("doesn't sync a roster synced within a day", async () => {
        await seedTeam({ companyId: COMPANY, admins: [TEST_USER_ID] });
        const listed = companyUsers([{ id: TEST_USER_ID, admin: true }]);
        companyAdmin(true);
        await launch(orgDocument());
        expect(listed).not.toHaveBeenCalled();
    });

    it("keeps the last roster when Onshape won't list it", async () => {
        const teamId = await seedTeam({
            companyId: COMPANY,
            roster: [
                { userId: TEST_USER_ID, admin: true },
                { userId: "student", admin: false }
            ],
            admins: [TEST_USER_ID],
            members: ["student"]
        });
        vi.spyOn(Companies, "getCompanyUsers").mockRejectedValue(
            new Error("403")
        );
        expect((await sync(teamId)).status).toBe(502);
        expect(await memberIds(teamId)).toEqual(
            ["student", TEST_USER_ID].sort()
        );
    });

    it("lets a subteam's members join, administered by its admins and the company's", async () => {
        const teamId = await seedTeam({
            companyId: COMPANY,
            subteamId: "onshape-team",
            admins: [TEST_USER_ID]
        });
        vi.spyOn(Teams, "getTeam").mockResolvedValue({
            id: "onshape-team",
            name: "FRC",
            owner: { type: OnshapeOwnerType.COMPANY, id: COMPANY }
        });
        vi.spyOn(Teams, "getTeamMembers").mockResolvedValue([
            { admin: false, member: { id: "student" } },
            { admin: true, member: { id: "lead" } }
        ]);
        companyUsers([{ id: TEST_USER_ID, admin: true }, { id: "outsider" }]);
        expect((await sync(teamId)).status).toBe(200);
        expect(await memberIds(teamId)).toEqual(
            ["lead", "student", TEST_USER_ID].sort()
        );
        expect(await roleOf(teamId, "lead")).toBe(TeamRole.ADMIN);
        expect(await roleOf(teamId, "student")).toBe(TeamRole.MEMBER);
        expect(await roleOf(teamId)).toBe(TeamRole.ADMIN);
    });

    it("lets an admin team decide the admins, and clearing it hands them back", async () => {
        const teamId = await seedTeam({
            companyId: COMPANY,
            roster: [
                { userId: TEST_USER_ID, admin: false },
                { userId: "principal", admin: true },
                { userId: "mentor", admin: false }
            ],
            admins: [TEST_USER_ID, "principal"],
            members: ["mentor"]
        });
        vi.spyOn(Teams, "getTeam").mockResolvedValue({
            id: ADMIN_TEAM,
            name: "Leads",
            owner: { type: OnshapeOwnerType.COMPANY, id: COMPANY }
        });
        vi.spyOn(Teams, "getTeamMembers").mockResolvedValue([
            { admin: false, member: { id: TEST_USER_ID } },
            { admin: false, member: { id: "mentor" } }
        ]);
        const setAdminTeam = (adminTeamId?: string) =>
            createTestApp().request(
                `/api/teams/${teamId}/admin-team`,
                jsonRequest("POST", { adminTeamId }),
                env
            );

        expect((await setAdminTeam(ADMIN_TEAM)).status).toBe(200);
        expect(await roleOf(teamId, "mentor")).toBe(TeamRole.ADMIN);
        expect(await roleOf(teamId, "principal")).toBe(TeamRole.MEMBER);
        expect(await roleOf(teamId)).toBe(TeamRole.ADMIN);

        expect((await setAdminTeam()).status).toBe(200);
        expect(await roleOf(teamId, "principal")).toBe(TeamRole.ADMIN);
        expect(await roleOf(teamId)).toBe(TeamRole.MEMBER);
    });

    it("refuses an admin team the caller isn't in", async () => {
        const teamId = await seedTeam({ admins: [TEST_USER_ID] });
        vi.spyOn(Teams, "getTeam").mockResolvedValue({
            id: ADMIN_TEAM,
            name: "Leads",
            owner: { type: OnshapeOwnerType.COMPANY, id: COMPANY }
        });
        vi.spyOn(Teams, "getTeamMembers").mockResolvedValue([
            { admin: false, member: { id: "someone-else" } }
        ]);
        const res = await createTestApp().request(
            `/api/teams/${teamId}/admin-team`,
            jsonRequest("POST", { adminTeamId: ADMIN_TEAM }),
            env
        );
        expect(res.status).toBe(400);
        expect(await roleOf(teamId)).toBe(TeamRole.ADMIN);
    });

    it("removes an organization's people with it", async () => {
        const teamId = await seedTeam({
            companyId: COMPANY,
            roster: [{ userId: "student", admin: false }],
            admins: [TEST_USER_ID],
            members: ["student"]
        });
        const [organization] = await db.select().from(teamOrganizations);
        await createTestApp().request(
            `/api/teams/${teamId}/organizations/${organization.id}`,
            jsonRequest("DELETE"),
            env
        );
        expect(await memberIds(teamId)).toEqual([]);
    });
});

describe("team context", () => {
    it("credits an organization's document to its team", async () => {
        const teamId = await seedTeam({
            companyId: COMPANY,
            members: [TEST_USER_ID]
        });
        await launch(orgDocument());

        const context = await getContext(ORG_DOC);
        expect(context.current).toEqual({
            teamId,
            source: TeamContextSource.DOCUMENT
        });
        expect(context.organization?.teams.map((team) => team.id)).toEqual([
            teamId
        ]);
    });

    it("keeps the document's team even after choosing Personal", async () => {
        const teamId = await seedTeam({
            companyId: COMPANY,
            members: [TEST_USER_ID]
        });
        await launch(orgDocument());
        await choose(PERSONAL);
        expect((await getContext(ORG_DOC)).current?.teamId).toBe(teamId);
    });

    it("credits a personal document to the chosen team, or none for Personal", async () => {
        const first = await seedTeam({ members: [TEST_USER_ID] });
        const second = await seedTeam({
            number: 1678,
            members: [TEST_USER_ID]
        });
        await launch(personalDocument);

        await choose(second);
        expect((await getContext(PERSONAL_DOC)).current).toEqual({
            teamId: second,
            source: TeamContextSource.CHOSEN
        });
        await choose(PERSONAL);
        expect((await getContext(PERSONAL_DOC)).current).toBeUndefined();
        await choose(first);
        expect((await getContext()).current?.teamId).toBe(first);
    });

    it("refuses choosing a team the caller isn't on", async () => {
        const teamId = await seedTeam();
        expect((await choose(teamId)).status).toBe(403);
    });

    it("picks the chosen team among an organization's several", async () => {
        const frc = await seedTeam({
            companyId: COMPANY,
            subteamId: "frc",
            members: [TEST_USER_ID]
        });
        const ftc = await seedTeam({ number: 9999, members: [TEST_USER_ID] });
        await db.insert(teamOrganizations).values({
            teamId: ftc,
            companyId: COMPANY,
            kind: "enterprise" as never,
            name: "School",
            subteamId: "ftc",
            syncedAt: new Date(),
            registeredAt: new Date(),
            registeredBy: "someone"
        });
        await launch(orgDocument());

        await choose(ftc);
        expect((await getContext(ORG_DOC)).current?.teamId).toBe(ftc);
        await choose(frc);
        expect((await getContext(ORG_DOC)).current?.teamId).toBe(frc);
    });
});

describe("GET /api/teams/first", () => {
    async function search(query: string): Promise<FirstTeam[]> {
        const res = await createTestApp().request(
            `/api/teams/first?${query}`,
            jsonRequest("GET"),
            env
        );
        expect(res.status).toBe(200);
        return res.json();
    }

    it("searches every program without one, by number", async () => {
        await seedFirst(254, Program.FRC);
        await seedFirst(2540, Program.FTC);
        await seedFirst(971, Program.FRC);

        const found = await search("q=254");
        expect(found.map((team) => [team.program, team.number])).toEqual([
            [Program.FRC, 254],
            [Program.FTC, 2540]
        ]);
        const frc = await search("q=254&program=FRC");
        expect(frc.map((team) => team.number)).toEqual([254]);
    });
});

describe("POST /api/teams/register", () => {
    function register(body: object, userId = TEST_USER_ID) {
        return createTestApp({ userId }).request(
            "/api/teams/register",
            jsonRequest("POST", body),
            env
        );
    }

    function asCompanyAdmin(admin = true) {
        vi.spyOn(Documents, "getDocument").mockResolvedValue(orgDocument());
        vi.spyOn(Companies, "getCompany").mockResolvedValue({
            id: COMPANY,
            name: "School",
            admin
        });
        companyUsers([{ id: TEST_USER_ID, admin }, { id: "student" }]);
    }

    it("creates the team with the caller as its admin", async () => {
        await seedFirst(254);
        asCompanyAdmin();
        const res = await register({
            documentId: ORG_DOC,
            first: { program: Program.FRC, number: 254 }
        });
        expect(res.status).toBe(200);
        const { teamId } = await res.json<{ teamId: string }>();

        const context = await getContext(ORG_DOC);
        expect(context.teams).toMatchObject([
            {
                id: teamId,
                role: TeamRole.ADMIN,
                first: {
                    program: Program.FRC,
                    number: 254,
                    name: "Team 254 name"
                }
            }
        ]);
        expect(context.organization?.name).toBe("School");
        expect(await roleOf(teamId, "student")).toBe(TeamRole.MEMBER);
    });

    it("refuses anyone but a company admin", async () => {
        await seedFirst(254);
        asCompanyAdmin(false);
        const res = await register({
            documentId: ORG_DOC,
            first: { program: Program.FRC, number: 254 }
        });
        expect(res.status).toBe(403);
        expect(await db.select().from(teams)).toEqual([]);
    });

    it("refuses an organization already registered, but lets another claim the number", async () => {
        await seedFirst(254);
        asCompanyAdmin();
        const body = {
            documentId: ORG_DOC,
            first: { program: Program.FRC, number: 254 }
        };
        expect((await register(body)).status).toBe(200);
        expect((await register(body)).status).toBe(409);

        vi.spyOn(Documents, "getDocument").mockResolvedValue(
            orgDocument(undefined, "other-doc", "company-2")
        );
        expect(
            (await register({ ...body, documentId: "other-doc" })).status
        ).toBe(200);
        expect(await db.select().from(teams)).toHaveLength(2);
    });

    it("takes a team FIRST doesn't list, which gets its name once it does", async () => {
        asCompanyAdmin();
        const res = await register({
            documentId: ORG_DOC,
            first: { program: Program.FRC, number: 254 }
        });
        expect(res.status).toBe(200);
        const { teamId } = await res.json<{ teamId: string }>();
        const nameOf = async () =>
            (await getTeamsById(db, [teamId])).get(teamId)?.first.name;
        expect(await nameOf()).toBe("");
        await seedFirst(254);
        expect(await nameOf()).toBeTruthy();
    });

    it("adds a second organization to the caller's team", async () => {
        const teamId = await seedTeam({ admins: [TEST_USER_ID] });
        asCompanyAdmin();
        const res = await register({ documentId: ORG_DOC, teamId });
        expect(res.status).toBe(200);
        const organizations = await db
            .select()
            .from(teamOrganizations)
            .where(eq(teamOrganizations.teamId, teamId));
        expect(organizations.map((each) => each.companyId)).toEqual([COMPANY]);
    });

    it("registers a subteam of the organization with its members", async () => {
        await seedFirst(254);
        asCompanyAdmin();
        vi.spyOn(Teams, "getTeam").mockResolvedValue({
            id: "onshape-team",
            name: "FRC",
            owner: { type: OnshapeOwnerType.COMPANY, id: COMPANY }
        });
        vi.spyOn(Teams, "getTeamMembers").mockResolvedValue([
            { admin: false, member: { id: "student" } }
        ]);
        const res = await register({
            documentId: ORG_DOC,
            subteamId: "onshape-team",
            first: { program: Program.FRC, number: 254 }
        });
        expect(res.status).toBe(200);
        const row = await db.select().from(teamOrganizations).get();
        expect(row?.members).toEqual([
            { userId: "student", admin: false },
            { userId: TEST_USER_ID, admin: true }
        ]);
    });

    it("refuses a subteam another company owns", async () => {
        await seedFirst(254);
        asCompanyAdmin();
        vi.spyOn(Teams, "getTeam").mockResolvedValue({
            id: "onshape-team",
            name: "Elsewhere",
            owner: { type: OnshapeOwnerType.COMPANY, id: "company-2" }
        });
        const res = await register({
            documentId: ORG_DOC,
            subteamId: "onshape-team",
            first: { program: Program.FRC, number: 254 }
        });
        expect(res.status).toBe(400);
    });
});

describe("team administration", () => {
    it("lets only an admin change settings, and keeps colors to hex", async () => {
        const teamId = await seedTeam({
            admins: ["admin"],
            members: [TEST_USER_ID]
        });
        const url = `/api/teams/${teamId}/settings`;
        const asMember = await createTestApp().request(
            url,
            jsonRequest("POST", { membersEditFavorites: true }),
            env
        );
        expect(asMember.status).toBe(403);

        const bad = await createTestApp({ userId: "admin" }).request(
            url,
            jsonRequest("POST", { colors: [{ name: "Red", hex: "red" }] }),
            env
        );
        expect(bad.status).toBe(400);

        const ok = await createTestApp({ userId: "admin" }).request(
            url,
            jsonRequest("POST", {
                colors: [
                    { name: "Poof Red", hex: "#FF0000" },
                    { name: "Again", hex: "#ff0000" },
                    { name: " Field Green ", hex: "#00ff00" }
                ]
            }),
            env
        );
        expect(ok.status).toBe(200);
        const team = await db.select().from(teams).get();
        expect(team?.colors).toEqual([
            { name: "Poof Red", hex: "#ff0000" },
            { name: "Field Green", hex: "#00ff00" }
        ]);

        const policy = (genericVendor: string) =>
            createTestApp({ userId: "admin" }).request(
                url,
                jsonRequest("POST", { genericVendor }),
                env
            );
        expect((await policy("sometimes")).status).toBe(400);
        expect((await policy(GenericVendorPolicy.BAN)).status).toBe(200);
        expect((await db.select().from(teams).get())?.genericVendor).toBe(
            GenericVendorPolicy.BAN
        );
    });
});

describe("team favorites and recents", () => {
    async function addFavorite(teamId: string, userId: string) {
        return createTestApp({ userId }).request(
            `/api/teams/${teamId}/favorites/library/${TEST_LIBRARY_ID}?insertableId=${TEST_PART_STUDIO_ID}&id=fav-1`,
            jsonRequest("POST", {}),
            env
        );
    }

    it("lets members edit favorites only when the team allows it", async () => {
        await seedPartStudio(db);
        const teamId = await seedTeam({
            admins: ["admin"],
            members: [TEST_USER_ID]
        });
        expect((await addFavorite(teamId, TEST_USER_ID)).status).toBe(403);
        await db
            .update(teams)
            .set({ membersEditFavorites: true })
            .where(eq(teams.id, teamId));
        expect((await addFavorite(teamId, TEST_USER_ID)).status).toBe(200);

        const res = await createTestApp().request(
            `/api/teams/${teamId}/favorites/library/${TEST_LIBRARY_ID}`,
            jsonRequest("GET"),
            env
        );
        const data = await res.json<TeamFavoritesData>();
        expect(data.favoriteOrder).toEqual(["fav-1"]);
    });

    it("shows a team's recents to its members alone", async () => {
        await seedPartStudio(db);
        const teamId = await seedTeam({ members: [TEST_USER_ID] });
        await writeTeamRecentInsert(
            db,
            teamId,
            "teammate",
            {
                libraryId: TEST_LIBRARY_ID,
                insertableId: TEST_PART_STUDIO_ID,
                selection: undefined,
                parameters: []
            },
            new Date()
        );
        const url = `/api/teams/${teamId}/recents/library/${TEST_LIBRARY_ID}`;
        const res = await createTestApp().request(url, jsonRequest("GET"), env);
        const data = await res.json<RecentsData>();
        expect(data.recents.map((recent) => recent.insertableId)).toEqual([
            TEST_PART_STUDIO_ID
        ]);
        const outsider = await createTestApp({ userId: "outsider" }).request(
            url,
            jsonRequest("GET"),
            env
        );
        expect(outsider.status).toBe(403);
    });
});

describe("what the panel reads of someone's parts and team", () => {
    const LIBRARY = `/library/${TEST_LIBRARY_ID}`;

    /** What they'd ask for it under now. */
    async function versionsFor(userId: string, teamId: string) {
        const request = async <Value>(path: string) =>
            (
                await createTestApp({ userId }).request(`/api${path}`, {}, env)
            ).json<Value>();
        const own = await request<ReaderVersionsOut>("/reader-versions");
        const { libraries } = await request<VersionsOut>("/versions");
        const inLibrary = (version: string) =>
            withLibraryVersion(version, libraries[TEST_LIBRARY_ID]);
        return {
            [`/saved-parts${LIBRARY}`]: inLibrary(
                partsVersion(own, ScopeKind.SAVED)
            ),
            [`/recents${LIBRARY}`]: inLibrary(
                partsVersion(own, ScopeKind.RECENTS)
            ),
            [`/teams/${teamId}/favorites${LIBRARY}`]: inLibrary(
                teamVersion(own, ScopeKind.TEAM_SAVED, teamId)
            ),
            [`/teams/${teamId}/recents${LIBRARY}`]: inLibrary(
                teamVersion(own, ScopeKind.TEAM_RECENTS, teamId)
            ),
            [`/teams/${teamId}/members`]: teamVersion(
                own,
                ScopeKind.TEAM,
                teamId
            )
        };
    }

    /** Which of them a browser would keep, or the status of one that's refused. */
    async function kept(userId: string, versions: Record<string, string>) {
        const out: (string | number)[] = [];
        for (const [path, version] of Object.entries(versions)) {
            const { status, headers } = await createTestApp({
                userId
            }).request(`/api${path}?v=build.${version}`, {}, env);
            const cached = headers.get("Cache-Control");
            if (status !== 200) out.push(status);
            else if (cached === "private, max-age=31536000, immutable") {
                out.push(path);
            } else expect(cached).toBe("private, no-store");
        }
        return out;
    }

    async function seed() {
        await seedPartStudio(db);
        const teamId = await seedTeam({ admins: ["ada", "ben"] });
        const versions = await versionsFor("ada", teamId);
        const [saved, recents, teamSaved, teamRecents, members] =
            Object.keys(versions);
        return {
            teamId,
            versions,
            paths: { saved, recents, teamSaved, teamRecents, members }
        };
    }

    it("is kept until it changes, and by nobody else", async () => {
        const { teamId, versions, paths } = await seed();
        const all = Object.values(paths);
        const insert = {
            libraryId: TEST_LIBRARY_ID,
            insertableId: TEST_PART_STUDIO_ID,
            selection: undefined,
            parameters: []
        };
        expect(await kept("ada", versions)).toEqual(all);
        expect(await kept("ben", versions)).toEqual([]);

        const changes: [() => unknown, string[]][] = [
            [
                async () => {
                    await db
                        .insert(users)
                        .values({ id: "ada", libraryId: TEST_LIBRARY_ID });
                    await seedSavedPart(db, TEST_PART_STUDIO_ID, "ada");
                },
                [paths.saved]
            ],
            [
                () => writeRecentInsert(db, "ada", insert, new Date()),
                [paths.recents]
            ],
            [
                () =>
                    writeTeamRecentInsert(
                        db,
                        teamId,
                        "ben",
                        insert,
                        new Date()
                    ),
                [paths.teamRecents]
            ],
            [
                () =>
                    createTestApp({ userId: "ben" }).request(
                        `/api${paths.teamSaved}?insertableId=${TEST_PART_STUDIO_ID}&id=fav-1`,
                        jsonRequest("POST", {}),
                        env
                    ),
                [paths.teamSaved]
            ],
            [
                () =>
                    createTestApp({ userId: "ben" }).request(
                        `/api/teams/${teamId}/invite`,
                        { method: "PUT" },
                        env
                    ),
                [paths.members]
            ],
            // Its parts' names and options are in all but the members
            [
                () => bumpLibraryVersion(db, TEST_LIBRARY_ID),
                all.filter((path) => path !== paths.members)
            ]
        ];
        for (const [change, changed] of changes) {
            const before = await versionsFor("ada", teamId);
            await change();
            expect(await kept("ada", before)).toEqual(
                all.filter((path) => !changed.includes(path))
            );
            expect(await kept("ada", await versionsFor("ada", teamId))).toEqual(
                all
            );
        }
    });

    it("isn't asked for as before once someone has left, and is refused", async () => {
        const { teamId, versions, paths } = await seed();
        await db.delete(teamMembers).where(eq(teamMembers.userId, "ada"));
        const after = await versionsFor("ada", teamId);
        for (const path of [
            paths.teamSaved,
            paths.teamRecents,
            paths.members
        ]) {
            expect(after[path]).not.toBe(versions[path]);
        }
        expect(await kept("ada", after)).toEqual([
            paths.saved,
            paths.recents,
            403,
            403,
            403
        ]);
    });
});

describe("team usage", () => {
    function insertInto(documentId: string, source = UseSource.SAVED) {
        return {
            libraryId: TEST_LIBRARY_ID,
            path: {
                documentId: "lib-doc",
                instanceType: "v" as const,
                instanceId: "v1",
                elementId: "el"
            },
            insertableId: "ins",
            selection: undefined,
            parameters: [],
            isSaved: false,
            fromList: false,
            source,
            targetDocumentId: documentId,
            targetElementType: ElementType.PART_STUDIO,
            isQuickInsert: false,
            fasten: false,
            fastenable: false,
            preselected: false,
            atInsertLocation: false
        };
    }

    it("credits an insert to the team and its rollups", async () => {
        const teamId = await seedTeam({
            companyId: COMPANY,
            members: [TEST_USER_ID]
        });
        await launch(orgDocument());
        await recordInserts(env, TEST_USER_ID, [insertInto(ORG_DOC)]);

        const event = loggedEvents()[0];
        expect(event?.teamId).toBe(teamId);
        const metrics = await db.select().from(dailyTeamMetrics);
        expect(metrics.map((row) => [row.category, row.count]).sort()).toEqual(
            [
                [AppFeature.SAVED, 1],
                [ALL_USES, 1]
            ].sort()
        );
        expect(await db.select().from(dailyTeamUsers)).toHaveLength(1);
    });

    it("credits nobody's team for a user on none", async () => {
        await recordInserts(env, TEST_USER_ID, [insertInto(PERSONAL_DOC)]);
        const event = loggedEvents()[0];
        expect(event?.teamId).toBeNull();
        expect(await db.select().from(dailyTeamMetrics)).toEqual([]);
    });

    it("ranks a team only once enough teams used a category", async () => {
        const mine = await seedTeam({ members: [TEST_USER_ID] });
        const day = toDayKey(Date.now());
        const others = Array.from({ length: MIN_RANKED_TEAMS - 1 }, (_, i) =>
            seedTeam({ number: 1000 + i })
        );
        const otherIds = await Promise.all(others);
        const seedUses = (teamId: string, count: number) =>
            db.insert(dailyTeamMetrics).values({
                teamId,
                day,
                category: ALL_USES,
                count
            });
        await seedUses(mine, 100);
        for (const [index, id] of otherIds.entries()) {
            await seedUses(id, index + 1);
        }

        const report = async () => {
            const res = await createTestApp().request(
                `/api/teams/${mine}/report`,
                jsonRequest("GET"),
                env
            );
            expect(res.status).toBe(200);
            const out = await res.json<TeamReportOut>();
            return out.standings.find((each) => each.category === ALL_USES);
        };
        expect((await report())?.ranking).toBeDefined();

        await db
            .delete(dailyTeamMetrics)
            .where(eq(dailyTeamMetrics.teamId, otherIds[0]));
        const below = await report();
        expect(below?.uses).toBe(100);
        expect(below?.ranking).toBeUndefined();
    });

    it("refuses the report to anyone off the team", async () => {
        const teamId = await seedTeam();
        const res = await createTestApp().request(
            `/api/teams/${teamId}/report`,
            jsonRequest("GET"),
            env
        );
        expect(res.status).toBe(403);
    });
});

describe("refreshFirstTeams", () => {
    it("pages FIRST's list for each program with credentials", async () => {
        const fetchSpy = vi
            .spyOn(globalThis, "fetch")
            .mockImplementation((input) => {
                const url = new URL(input as string);
                const page = Number(url.searchParams.get("page"));
                return Promise.resolve(
                    Response.json({
                        teams: [
                            {
                                teamNumber: page,
                                nameShort: `Team ${page}`,
                                city: "Somewhere"
                            }
                        ],
                        pageCurrent: page,
                        pageTotal: 2
                    })
                );
            });
        const result = await refreshFirstTeams(
            {
                ...env,
                FIRST_FRC_API_USERNAME: "user",
                FIRST_FRC_API_TOKEN: "token"
            },
            new Date("2026-03-01T00:00:00Z")
        );

        // FTC has no credentials here, so only FRC's two pages.
        expect(result).toEqual({
            missing: ["FIRST_FTC_API_USERNAME", "FIRST_FTC_API_TOKEN"],
            refused: [],
            failed: []
        });
        expect(fetchSpy).toHaveBeenCalledTimes(2);
        const header = new Headers(fetchSpy.mock.calls[0][1]?.headers);
        expect(header.get("Authorization")).toBe(`Basic ${btoa("user:token")}`);
        const rows = await db.select().from(firstTeams);
        expect(rows.map((row) => row.number).sort()).toEqual([1, 2]);
        expect(rows[0].lastSeason).toBe(2026);
    });
});

it("says whose key FIRST refused, and still reads the other's list", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation((input) =>
        Promise.resolve(
            new URL(input as string).host.startsWith("frc")
                ? new Response("", { status: 401 })
                : Response.json({
                      teams: [{ teamNumber: 7, nameShort: "Seven" }],
                      pageCurrent: 1,
                      pageTotal: 1
                  })
        )
    );
    const result = await refreshFirstTeams({
        ...env,
        FIRST_FRC_API_USERNAME: "user",
        FIRST_FRC_API_TOKEN: "wrong",
        FIRST_FTC_API_USERNAME: "user",
        FIRST_FTC_API_TOKEN: "token"
    });
    expect(result).toEqual({
        missing: [],
        refused: [Program.FRC],
        failed: []
    });
    const rows = await db.select().from(firstTeams);
    expect(rows.map(({ program }) => program)).toEqual([Program.FTC]);
});

describe("vendor preferences on insert", () => {
    it("holds a quick insert at the defaults to the team's Generic policy and ranking", async () => {
        await seedPartStudio(db);
        await db.insert(configurations).values({
            insertableId: TEST_PART_STUDIO_ID,
            parameters: [
                {
                    id: "vendor",
                    name: "Vendor",
                    type: ParameterType.ENUM,
                    default: "generic",
                    options: [
                        { id: "generic", name: "Generic" },
                        { id: "wcp", name: "West Coast Products" },
                        { id: "rev", name: "REV Robotics" }
                    ],
                    optionConditions: [],
                    role: ParameterRole.VENDOR
                }
            ]
        });
        const teamId = await seedTeam({ members: [TEST_USER_ID] });
        await db
            .update(teams)
            .set({
                genericVendor: GenericVendorPolicy.BAN,
                vendorRanking: [Vendor.REV]
            })
            .where(eq(teams.id, teamId));

        const preferences = await vendorPreferencesFor(
            env,
            TEST_USER_ID,
            undefined
        );
        const atDefaults = await readSelection(
            db,
            TEST_PART_STUDIO_ID,
            undefined,
            preferences
        );
        expect(atDefaults.selection).toEqual({ vendor: "rev" });
        // Chosen in the menu: the team's ranking leaves it alone.
        const chosen = await readSelection(
            db,
            TEST_PART_STUDIO_ID,
            { vendor: "wcp" },
            preferences
        );
        expect(chosen.selection).toEqual({ vendor: "wcp" });
        // Off a team, the part's own default.
        const offTeam = await readSelection(db, TEST_PART_STUDIO_ID, undefined);
        expect(offTeam.selection).toEqual({ vendor: "generic" });
    });
});

describe("the document's organization", () => {
    it("says whether the caller administers the document's organization, asking Onshape once a day", async () => {
        await seedTeam({ companyId: COMPANY });
        vi.spyOn(Documents, "getDocument").mockResolvedValue(
            orgDocument([OnshapePermission.READ])
        );
        await createTestApp().request(
            `/init?documentId=${ORG_DOC}`,
            jsonRequest("GET"),
            env
        );
        const asked = vi
            .spyOn(Companies, "getCompany")
            .mockResolvedValue({ id: COMPANY, name: "School", admin: true });
        expect((await getContext(ORG_DOC)).organization?.isAdmin).toBe(true);
        expect((await getContext(ORG_DOC)).organization?.isAdmin).toBe(true);
        expect(asked).toHaveBeenCalledOnce();
    });
});

describe("a team people are invited to", () => {
    const LEAD = "lead";
    const STUDENT = "student";

    function call(method: string, path: string, userId = LEAD, body?: unknown) {
        return createTestApp({
            account: { id: userId, email: `${userId}@a.org`, name: userId }
        }).request(`/api${path}`, jsonRequest(method, body), env);
    }

    async function createTeam(userId = LEAD): Promise<string> {
        const res = await call("POST", "/teams", userId, {
            first: { program: Program.FRC, number: 254 }
        });
        expect(res.status).toBe(200);
        return (await res.json<{ teamId: string }>()).teamId;
    }

    async function getMembers(teamId: string): Promise<TeamMembersOut> {
        return (await call("GET", `/teams/${teamId}/members`)).json();
    }

    async function invite(teamId: string): Promise<string> {
        const { status } = await call("PUT", `/teams/${teamId}/invite`);
        expect(status).toBe(204);
        return (await getMembers(teamId)).invite!.token;
    }

    const join = (token: string, userId = STUDENT) =>
        call("PUT", `/invites/${token}`, userId);

    it("is its creator's to invite people to by a link", async () => {
        const teamId = await createTeam();
        const token = await invite(teamId);
        expect(
            await (await call("GET", `/invites/${token}`, STUDENT)).json()
        ).toMatchObject({
            teamId,
            isMember: false,
            first: { number: 254 }
        } satisfies Partial<Record<keyof InviteOut, unknown>>);
        expect((await join(token)).status).toBe(200);
        expect((await join(token)).status).toBe(200);
        expect((await getMembers(teamId)).members).toEqual([
            { userId: LEAD, name: LEAD, role: TeamRole.ADMIN, isYou: true },
            {
                userId: STUDENT,
                name: STUDENT,
                role: TeamRole.MEMBER,
                isYou: false
            }
        ]);
        expect(
            loggedEvents().map(({ type, userId }) => [type, userId])
        ).toEqual([
            [EventType.TEAM_CREATE, LEAD],
            [EventType.TEAM_JOIN, STUDENT]
        ]);
    });

    it("shows its members and link to its admins alone", async () => {
        const teamId = await createTeam();
        await join(await invite(teamId));
        for (const [method, path, body] of [
            ["GET", "/members"],
            ["PUT", "/invite"],
            ["DELETE", "/invite"],
            ["PUT", `/members/${STUDENT}`, { role: TeamRole.ADMIN }],
            ["DELETE", `/members/${LEAD}`]
        ] as const) {
            const res = await call(
                method,
                `/teams/${teamId}${path}`,
                STUDENT,
                body
            );
            expect(res.status).toBe(403);
        }
    });

    it("takes nobody by a link that was replaced, turned off or has expired", async () => {
        const teamId = await createTeam();
        const replaced = await invite(teamId);
        const off = await invite(teamId);
        expect((await join(replaced)).status).toBe(404);
        await call("DELETE", `/teams/${teamId}/invite`);
        expect((await join(off)).status).toBe(404);
        const expired = await invite(teamId);
        await db.update(teamInvites).set({ expiresAt: new Date(0) });
        expect((await join(expired)).status).toBe(404);
        expect(await memberIds(teamId)).toEqual([LEAD]);
    });

    it("ends the link with whoever is removed, so they can't come back", async () => {
        const teamId = await createTeam();
        const token = await invite(teamId);
        await join(token);
        await call("DELETE", `/teams/${teamId}/members/${STUDENT}`);
        expect(await memberIds(teamId)).toEqual([LEAD]);
        expect((await join(token)).status).toBe(404);
    });

    it("always keeps an admin", async () => {
        const teamId = await createTeam();
        await join(await invite(teamId));
        const leave = () => call("DELETE", `/teams/${teamId}/membership`);
        const setRole = (userId: string, role: TeamRole) =>
            call("PUT", `/teams/${teamId}/members/${userId}`, LEAD, { role });
        expect((await leave()).status).toBe(409);
        expect((await setRole(LEAD, TeamRole.MEMBER)).status).toBe(409);
        expect((await setRole(STUDENT, TeamRole.ADMIN)).status).toBe(204);
        expect((await leave()).status).toBe(204);
        expect(await memberIds(teamId)).toEqual([STUDENT]);
    });

    it("goes with the last one on it, but not while it has robots", async () => {
        const teamId = await createTeam();
        await db.insert(designs).values({
            id: "robot",
            teamId,
            name: "Robot",
            createdBy: LEAD,
            createdAt: new Date(),
            uploadKeyHash: "hash",
            uploadKeyBy: LEAD
        });
        const leave = () => call("DELETE", `/teams/${teamId}/membership`);
        expect((await leave()).status).toBe(409);
        await db.delete(designs);
        expect((await leave()).status).toBe(204);
        expect(
            await db.select().from(teams).where(eq(teams.id, teamId))
        ).toHaveLength(0);
    });

    it("keeps those invited through a sync from Onshape, under the role they were given", async () => {
        const teamId = await seedTeam({
            companyId: COMPANY,
            roster: [{ userId: "teacher", admin: true }]
        });
        await db.insert(teamInvitedMembers).values([
            {
                teamId,
                userId: STUDENT,
                role: TeamRole.MEMBER,
                joinedAt: new Date()
            },
            {
                teamId,
                userId: LEAD,
                role: TeamRole.ADMIN,
                joinedAt: new Date()
            }
        ]);
        await applyRosters(db, teamId, new Date());
        expect(await memberIds(teamId)).toEqual([LEAD, STUDENT, "teacher"]);
        const { teams: mine } = await getContext(undefined, LEAD);
        expect(mine).toMatchObject([{ role: TeamRole.ADMIN, isInvited: true }]);
    });

    it("isn't left without an admin when its organization is removed", async () => {
        const teamId = await seedTeam({
            companyId: COMPANY,
            roster: [{ userId: LEAD, admin: true }]
        });
        await db.insert(teamInvitedMembers).values({
            teamId,
            userId: STUDENT,
            role: TeamRole.MEMBER,
            joinedAt: new Date()
        });
        await applyRosters(db, teamId, new Date());
        const [{ id }] = await db
            .select({ id: teamOrganizations.id })
            .from(teamOrganizations)
            .where(eq(teamOrganizations.teamId, teamId));
        const res = await call(
            "DELETE",
            `/teams/${teamId}/organizations/${id}`
        );
        expect(res.status).toBe(409);
        expect(await memberIds(teamId)).toEqual([LEAD, STUDENT]);
    });
});
