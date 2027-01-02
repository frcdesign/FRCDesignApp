import type { ChecksOut } from "./checks-contract";
import type { ReviewedPiece } from "../../../../skill/src/assembly/article-marks.ts";
import type { Article } from "../../../../skill/src/assembly/articles.ts";
import type {
    ArticleChangesOut,
    ArticleHitsOut,
    ArticleReviewsOut,
    ArticlesOut,
    GreenPiecesOut,
    NewArticleOut
} from "./articles-contract";
import {
    type AgentTeamsOut,
    type NewReferenceOut,
    type TeamSetupIn,
    type TeamSetupsOut,
    TeamTool
} from "./team-setup-contract";
import { env as bindings } from "cloudflare:workers";
import { eq, getTableName } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
    createTestApp,
    jsonRequest,
    loggedEvents
} from "../../../__test_utils__";
import { getDb } from "../../db/client";
import {
    recentInserts,
    savedParts,
    teamFavorites,
    teamInvitedMembers,
    teamInvites,
    teamMembers,
    teamRecentInserts,
    teams
} from "../../db/schema";
import { OnshapeApiError } from "../../lib/onshape/client";
import { ElementType } from "../../lib/onshape/element-type";
import * as TranslationEndpoints from "../../lib/onshape/endpoints/translations";
import { OnshapeTranslationState } from "../../lib/onshape/endpoints/translations";
import { EventType } from "../analytics/usage";
import { AccessLevel } from "../auth/access-level";
import { deleteStaleTransfers } from "../cad/transfer-routes";
import { Program, type TeamContextOut, TeamRole } from "../teams/contract";
import {
    AGENT_KEY_DAYS,
    type AgentsOut,
    PLUGIN_MARKETPLACE_PATH,
    PLUGIN_RELEASE_PATH
} from "../agents/contract";
import { agentKeys } from "../agents/schema";
import {
    type AgentRobotsOut,
    exampleFilePath,
    EXAMPLES_PATH,
    type ComparedVersionsOut,
    type MissingFilesOut,
    type NewProposalIn,
    type NewProposalOut,
    type PublishIn,
    type DesignCommentsOut,
    type DesignManifest,
    type DesignOut,
    type DesignProposalsOut,
    type DesignsOut,
    type DesignVersion,
    type DesignVersionOut,
    type DesignVersionsOut,
    type UploadKeyOut
} from "./contract";
import { listComments } from "./comments";
import { filesOf, listFiles } from "./files";
import { readerVersion, wikiVersion } from "../cache-versions/contract";
import { getClientRelay } from "../push/client-relay";
import { type PushMessage, PushType } from "../push/contract";
import { WORKING_MINUTES } from "../../../../skill/src/assembly/comment.ts";
import { addJob } from "./jobs";
import type { JobAnswer, JobRequest, NextJobOut } from "./jobs-contract";
import * as asterSchema from "./schema";
import {
    designCommenters,
    designCommentMessages,
    designComments,
    designJobs,
    designs
} from "./schema";

/** The app's static files, by path; any other is answered with `index.html`. */
const assets: Record<string, Response> = {};
const env = {
    ...bindings,
    ASSETS: {
        fetch: (url: URL) =>
            Promise.resolve(
                assets[url.pathname]?.clone() ??
                    new Response("<html>", {
                        headers: { "Content-Type": "text/html" }
                    })
            )
    } as unknown as Fetcher
};
const db = getDb(env.DB);
const TEAM = "team-a";
const PICTURE = new Uint8Array([137, 80, 78, 71]);

const as = (userId: string) => createTestApp({ userId });

async function seedTeam(id: string, members: Record<string, TeamRole>) {
    const now = new Date();
    await db.insert(teams).values({
        id,
        program: Program.FRC,
        number: 10553,
        registeredBy: "admin",
        registeredAt: now
    });
    await db.insert(teamMembers).values(
        Object.entries(members).map(([userId, role]) => ({
            teamId: id,
            userId,
            role,
            joinedAt: now,
            lastSeenAt: now
        }))
    );
}

function create(userId = "maker", teamId = TEAM): Promise<UploadKeyOut> {
    return createFor(userId, teamId);
}

async function createFor(
    userId: string,
    teamId: string | undefined
): Promise<UploadKeyOut> {
    const response = await as(userId).request(
        "/api/designs",
        jsonRequest("POST", { teamId, name: "Robot" }),
        env
    );
    expect(response.status).toBe(200);
    return response.json();
}

async function hashOf(bytes: Uint8Array<ArrayBuffer>): Promise<string> {
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    return [...new Uint8Array(digest)]
        .map((byte) => byte.toString(16).padStart(2, "0"))
        .join("");
}

function upload(
    key: string,
    method: string,
    path: string,
    body: BodyInit,
    headers: Record<string, string> = { "Content-Type": "application/json" }
) {
    return as("nobody").request(
        `/api/aster-upload/${path}`,
        {
            method,
            body,
            headers: { ...headers, Authorization: `Bearer ${key}` }
        },
        env
    );
}

async function send(
    key: string,
    bytes: Uint8Array<ArrayBuffer>
): Promise<string> {
    const hash = await hashOf(bytes);
    const response = await upload(key, "PUT", `files/${hash}`, bytes, {
        "Content-Length": String(bytes.length)
    });
    expect(response.status).toBe(204);
    return hash;
}

const bytesOf = (text: string) => new TextEncoder().encode(text);

/** Sent with its key, so over whatever is there unless a base is given. */
async function publish(
    key: string,
    scene = "scene",
    about: Partial<PublishIn> = {}
): Promise<DesignManifest> {
    const { manifest, response } = await tryPublish(key, scene, about);
    expect(response.status).toBe(200);
    return manifest;
}

async function tryPublish(
    key: string,
    scene: string,
    about: Partial<PublishIn>
) {
    const manifest: DesignManifest = {
        documents: [
            {
                file: "Robot.yaml",
                name: "Robot",
                scene: await send(key, bytesOf(scene)),
                report: await send(key, bytesOf("report"))
            }
        ],
        packs: [await send(key, bytesOf(`${scene} meshes`))],
        picture: await send(key, PICTURE),
        parts: 3,
        massGrams: 1200,
        isMassPartial: false,
        units: "in"
    };
    const source = {
        top: "Robot.yaml",
        files: { "Robot.yaml": await send(key, bytesOf(`${scene} design`)) }
    };
    const response = await upload(
        key,
        "POST",
        "publish",
        JSON.stringify({ ...manifest, source, ...about } satisfies PublishIn)
    );
    return { manifest, response };
}

const status = async (userId: string, path: string) =>
    (await as(userId).request(`/api${path}`, {}, env)).status;

const settings = (userId: string, id: string, body: object) =>
    as(userId).request(
        `/api/designs/${id}/settings`,
        jsonRequest("POST", body),
        env
    );

const open = (userId: string, id: string) =>
    as(userId).request(`/api/designs/${id}/opened`, { method: "POST" }, env);
const post = (userId: string, path: string, body: object) =>
    as(userId).request(`/api${path}`, jsonRequest("POST", body), env);

beforeEach(async () => {
    await seedTeam(TEAM, {
        admin: TeamRole.ADMIN,
        maker: TeamRole.MEMBER,
        member: TeamRole.MEMBER
    });
});

afterEach(() => {
    for (const path of Object.keys(assets)) delete assets[path];
});

describe("a robot", () => {
    it("is only made by someone on the team it's for", async () => {
        const response = await as("outsider").request(
            "/api/designs",
            jsonRequest("POST", { teamId: TEAM, name: "Robot" }),
            env
        );
        expect(response.status).toBe(403);
        expect(await db.select().from(designs)).toHaveLength(0);
    });

    it("is only for somebody signed in, even a public one", async () => {
        const { id, uploadKey } = await create();
        const { documents, packs, picture } = await publish(uploadKey);
        await settings("maker", id, { isPublic: true });
        const app = createTestApp({ signedIn: false, isAuthenticated: false });
        for (const path of [
            `/designs/${id}`,
            `/designs/${id}/files/${documents[0].scene}`,
            `/designs/${id}/packs/${packs![0]}`,
            `/designs/${id}/picture/${picture}`,
            `/designs/${id}/comments`
        ]) {
            const response = await app.request(`/api${path}`, {}, env);
            expect(response.status).toBe(401);
        }
        const listed = await app.request("/api/designs", {}, env);
        expect(await listed.json()).toEqual({
            mine: [],
            shared: [],
            examples: [],
            library: []
        });
    });

    it("is private to its team until it's shared", async () => {
        const { id, uploadKey } = await create();
        const { documents, packs, picture } = await publish(uploadKey);
        const paths = [
            `/designs/${id}`,
            `/designs/${id}/files/${documents[0].scene}`,
            `/designs/${id}/packs/${packs![0]}`,
            `/designs/${id}/picture/${picture}`
        ];
        for (const path of paths) {
            expect(await status("member", path)).toBe(200);
            expect(await status("outsider", path)).toBe(404);
        }
        await settings("maker", id, { isPublic: true });
        for (const path of paths) {
            expect(await status("outsider", path)).toBe(200);
        }
        await settings("maker", id, { isPublic: false });
        for (const path of paths) {
            expect(await status("outsider", path)).toBe(404);
        }
    });

    it("opens with its link, until the link is replaced", async () => {
        const { id, uploadKey } = await create();
        await publish(uploadKey);
        const linkOf = async (link: "new" | "none") => {
            const response = await settings("maker", id, { link });
            const out: DesignOut = await response.json();
            return out.manage?.linkToken;
        };
        const first = await linkOf("new");
        expect(await status("outsider", `/designs/${id}?link=${first}`)).toBe(
            200
        );
        expect(await status("outsider", `/designs/${id}?link=wrong`)).toBe(404);

        const second = await linkOf("new");
        expect(await status("outsider", `/designs/${id}?link=${first}`)).toBe(
            404
        );
        await linkOf("none");
        for (const path of [`?link=${second}`, "?link=", ""]) {
            expect(await status("outsider", `/designs/${id}${path}`)).toBe(404);
        }
    });

    it("lists a team's own, and others' only while public", async () => {
        const { id, uploadKey } = await create();
        const listFor = async (userId: string): Promise<DesignsOut> =>
            (await as(userId).request("/api/designs", {}, env)).json();
        const ids = (list: { id: string }[]) => list.map((each) => each.id);

        await settings("maker", id, { isPublic: true, link: "new" });
        // Nothing to look at yet
        expect((await listFor("outsider")).shared).toEqual([]);
        await publish(uploadKey);
        expect(ids((await listFor("outsider")).shared)).toEqual([id]);
        expect(JSON.stringify(await listFor("outsider"))).not.toContain("link");
        const own = await listFor("member");
        expect(ids(own.mine)).toEqual([id]);
        expect(own.shared).toEqual([]);

        await settings("maker", id, { isPublic: false });
        expect((await listFor("outsider")).shared).toEqual([]);
    });

    it("needs no team, and then is its maker's alone and counts for none", async () => {
        const { id, uploadKey } = await createFor("loner", undefined);
        await publish(uploadKey);
        const { id: second } = await createFor("loner", undefined);
        const listFor = async (userId: string): Promise<DesignsOut> =>
            (await as(userId).request("/api/designs", {}, env)).json();
        const { mine } = await listFor("loner");
        expect(mine.map((each) => each.id)).toEqual([id, second]);
        expect(await status("loner", `/designs/${id}`)).toBe(200);
        expect(await status("member", `/designs/${id}`)).toBe(404);

        const context: TeamContextOut = await (
            await as("loner").request("/api/teams/context", {}, env)
        ).json();
        expect(context.teams).toEqual([]);
        expect(context.current).toBeUndefined();
        await open("loner", id);
        expect(loggedEvents().map(({ teamId }) => teamId)).toEqual([
            null,
            null
        ]);

        // Shared, it names nobody
        await settings("loner", id, { isPublic: true });
        const [shown] = (await listFor("member")).shared;
        expect(shown).toMatchObject({ id, name: "Robot" });
        expect(shown.team).toBeUndefined();
        expect(shown.isExample).toBeUndefined();
    });

    it("is changed only by whoever made it and the team's admins", async () => {
        const { id } = await create();
        await settings("maker", id, { isPublic: true, link: "new" });
        for (const userId of ["member", "outsider"]) {
            const seen: DesignOut = await (
                await as(userId).request(`/api/designs/${id}`, {}, env)
            ).json();
            expect(seen.manage).toBeUndefined();
            const responses = [
                await settings(userId, id, { name: "Theirs" }),
                await as(userId).request(
                    `/api/designs/${id}/upload-key`,
                    { method: "POST" },
                    env
                ),
                await as(userId).request(
                    `/api/designs/${id}`,
                    { method: "DELETE" },
                    env
                )
            ];
            for (const response of responses) {
                expect(response.status).toBe(403);
            }
        }
        expect((await settings("admin", id, { name: "Ours" })).status).toBe(
            200
        );
        await db.delete(teamMembers).where(eq(teamMembers.userId, "maker"));
        expect((await settings("maker", id, { name: "Mine" })).status).toBe(
            403
        );
    });

    it("counts an opening for its team only from its members", async () => {
        const { id, uploadKey } = await create();
        await publish(uploadKey);
        await settings("maker", id, { isPublic: true });
        await open("member", id);
        await open("outsider", id);
        const events = loggedEvents().map(({ type, userId, teamId }) => [
            type,
            userId,
            teamId
        ]);
        expect(events).toEqual([
            [EventType.ASTER_PUBLISH, "maker", TEAM],
            [EventType.ASTER_OPEN, "member", TEAM],
            [EventType.ASTER_OPEN, "outsider", null]
        ]);
    });
});

describe("publishing", () => {
    it("takes only the robot's own key, which a new one replaces", async () => {
        const first = await create();
        const other = await create();
        await publish(first.uploadKey);
        const rows = await db.select().from(designs);
        expect(rows.find(({ id }) => id === other.id)?.manifest).toBeNull();
        expect((await listFiles(env.BLOB, other.id)).size).toBe(0);
        expect(JSON.stringify(rows)).not.toContain(first.uploadKey);

        const renewed: UploadKeyOut = await (
            await as("admin").request(
                `/api/designs/${first.id}/upload-key`,
                { method: "POST" },
                env
            )
        ).json();
        const body = JSON.stringify({ files: [] });
        for (const key of [first.uploadKey, "wrong", first.id]) {
            const response = await upload(key, "POST", "missing", body);
            expect(response.status).toBe(401);
        }
        await publish(renewed.uploadKey);
    });

    it("asks only for the files it lacks", async () => {
        const { uploadKey } = await create();
        const { documents } = await publish(uploadKey);
        const other = await hashOf(bytesOf("other"));
        const response = await upload(
            uploadKey,
            "POST",
            "missing",
            JSON.stringify({ files: [documents[0].scene, other] })
        );
        const out: MissingFilesOut = await response.json();
        expect(out.missing).toEqual([other]);
    });

    it("refuses a robot whose files aren't all there, and keeps the last", async () => {
        const { id, uploadKey } = await create();
        const manifest = await publish(uploadKey);
        const response = await upload(
            uploadKey,
            "POST",
            "publish",
            JSON.stringify({
                ...manifest,
                source: await sourceOf(id),
                packs: ["0".repeat(64)]
            })
        );
        expect(response.status).toBe(409);
        const [row] = await db.select().from(designs).where(eq(designs.id, id));
        expect(row.manifest).toEqual(manifest);
    });

    it("refuses a file that isn't what it's named for", async () => {
        const { id, uploadKey } = await create();
        const bytes = bytesOf("one");
        const response = await upload(
            uploadKey,
            "PUT",
            `files/${await hashOf(bytesOf("two"))}`,
            bytes,
            { "Content-Length": String(bytes.length) }
        );
        expect(response.ok).toBe(false);
        expect((await listFiles(env.BLOB, id)).size).toBe(0);
    });

    it("shows what it replaced to the team alone", async () => {
        const { id, uploadKey } = await create();
        await settings("maker", id, { isPublic: true });
        const old = await publish(uploadKey, "old");
        const now = await publish(uploadKey, "new");
        const paths = (each: DesignManifest) => [
            `/designs/${id}/files/${each.documents[0].scene}`,
            `/designs/${id}/packs/${each.packs![0]}`
        ];
        for (const path of paths(old)) {
            expect(await status("member", path)).toBe(200);
            expect(await status("outsider", path)).toBe(404);
        }
        for (const path of paths(now)) {
            expect(await status("outsider", path)).toBe(200);
        }
        expect(await status("outsider", `/designs/${id}/versions`)).toBe(403);
        const other = await create("admin");
        expect(
            await status("member", paths(old)[0].replace(id, other.id))
        ).toBe(404);
    });

    it("gives the team two versions to compare, with why the newer was made", async () => {
        const { id, uploadKey } = await create();
        const old = await publish(uploadKey, "old");
        const note = "Lowered the arm so it clears";
        const now = await publish(uploadKey, "new", { note });
        const path = `/designs/${id}/compare?from=1&to=2`;
        const response = await as("member").request(`/api${path}`, {}, env);
        expect(await response.json()).toEqual({
            from: {
                number: 1,
                at: expect.any(String),
                document: old.documents[0]
            },
            to: {
                number: 2,
                at: expect.any(String),
                note,
                document: now.documents[0]
            }
        } satisfies ComparedVersionsOut);
        expect(loggedEvents().map(({ type }) => type)).toContain(
            EventType.ASTER_COMPARE
        );
        await settings("maker", id, { isPublic: true });
        expect(await status("outsider", path)).toBe(403);
        expect(await status("member", path.replace("to=2", "to=3"))).toBe(404);
        expect(await status("member", `/designs/${id}/compare`)).toBe(400);
        const shownTo = async (userId: string) => {
            const shown: DesignOut = await (
                await as(userId).request(`/api/designs/${id}`, {}, env)
            ).json();
            return shown.version;
        };
        expect(await shownTo("member")).toBe(2);
        expect(await shownTo("outsider")).toBeUndefined();
    });

    it("leaves no files behind a deleted robot, and none of another's gone", async () => {
        const { id, uploadKey } = await create();
        const other = await create();
        await publish(uploadKey);
        await publish(other.uploadKey);
        const response = await as("maker").request(
            `/api/designs/${id}`,
            { method: "DELETE" },
            env
        );
        expect(response.status).toBe(204);
        expect((await listFiles(env.BLOB, id)).size).toBe(0);
        expect((await listFiles(env.BLOB, other.id)).size).toBe(5);
    });
});

async function versionsOf(id: string): Promise<DesignVersion[]> {
    const response = await as("member").request(
        `/api/designs/${id}/versions`,
        {},
        env
    );
    const { versions }: DesignVersionsOut = await response.json();
    return versions;
}

async function versionOf(
    id: string,
    number: number
): Promise<DesignVersionOut> {
    const response = await as("member").request(
        `/api/designs/${id}/versions/${number}`,
        {},
        env
    );
    return response.json();
}

const sourceOf = async (id: string) =>
    (await versionOf(id, (await versionsOf(id))[0].number)).source!;

describe("versions", () => {
    const change = (
        userId: string,
        method: string,
        id: string,
        number: number,
        body: object = {}
    ) =>
        as(userId).request(
            `/api/designs/${id}/versions/${number}`,
            jsonRequest(method, body),
            env
        );

    it("are made by each publish, and are the team's alone with their files", async () => {
        const { id, uploadKey } = await create();
        await settings("maker", id, { isPublic: true });
        await publish(uploadKey, "one");
        await publish(uploadKey, "two", { name: "Week 1" });
        const versions = await versionsOf(id);
        expect(versions.map(({ number, name }) => [number, name])).toEqual([
            [2, "Week 1"],
            [1, undefined]
        ]);
        const { source } = await versionOf(id, 2);
        for (const path of [
            `/designs/${id}/versions`,
            `/designs/${id}/versions/1`
        ]) {
            expect(await status("outsider", path)).toBe(403);
        }
        // Its design isn't public, though it is
        const path = `/designs/${id}/files/${source!.files["Robot.yaml"]}`;
        expect(await status("member", path)).toBe(200);
        expect(await status("outsider", path)).toBe(404);
        const seen = await as("outsider").request(
            `/api/designs/${id}`,
            {},
            env
        );
        expect(await seen.text()).not.toContain("source");
    });

    it("refuse what was made from an older one, unless the files are the same", async () => {
        const { id, uploadKey } = await create();
        await publish(uploadKey, "one", { base: 0 });
        await publish(uploadKey, "two", { base: 1 });
        for (const base of [0, 1]) {
            const { response } = await tryPublish(uploadKey, "late", { base });
            expect(response.status).toBe(409);
            const asked = JSON.stringify({ files: [], base });
            const early = await upload(uploadKey, "POST", "missing", asked);
            expect(early.status).toBe(409);
        }
        expect(await versionsOf(id)).toHaveLength(2);
        // Saving the newest under a name changes nothing in it
        await post("maker", `/designs/${id}/versions`, { name: "Week 1" });
        await publish(uploadKey, "three", { base: 2 });
        expect(await versionsOf(id)).toHaveLength(4);
    });

    it("keep one of two made at once", async () => {
        const { id, uploadKey } = await create();
        await publish(uploadKey, "one");
        const results = await Promise.all(
            ["two", "three"].map((scene) =>
                tryPublish(uploadKey, scene, { base: 1 })
            )
        );
        const kept = results.filter(({ response }) => response.ok);
        expect(kept).toHaveLength(1);
        const [row] = await db.select().from(designs).where(eq(designs.id, id));
        expect(row.manifest).toEqual(kept[0].manifest);
    });

    it("bring an earlier one back as the newest, and lose none", async () => {
        const { id, uploadKey } = await create();
        const first = await publish(uploadKey, "one", { name: "Week 1" });
        await publish(uploadKey, "two");
        await post("maker", `/designs/${id}/versions`, { from: 1 });
        expect(
            (await versionsOf(id)).map(({ number, name }) => [number, name])
        ).toEqual([
            [3, "Week 1"],
            [2, undefined],
            [1, "Week 1"]
        ]);
        expect((await versionsOf(id))[0].note).toBe("Restored version 1.");
        const now: DesignOut = await (
            await as("member").request(`/api/designs/${id}`, {}, env)
        ).json();
        expect(now.documents).toEqual(first.documents);
        expect((await versionOf(id, 3)).source).toEqual(
            (await versionOf(id, 1)).source
        );
    });

    it("are changed only by the robot's managers, and never the newest deleted", async () => {
        const { id, uploadKey } = await create();
        await publish(uploadKey, "one");
        await publish(uploadKey, "two");
        for (const [method, body] of [
            ["PUT", { name: "Theirs" }],
            ["DELETE", {}]
        ] as const) {
            const { status } = await change("member", method, id, 1, body);
            expect(status).toBe(403);
        }
        const path = `/designs/${id}/versions`;
        expect((await post("member", path, {})).status).toBe(403);
        expect((await change("maker", "DELETE", id, 2)).status).toBe(409);
        expect((await change("maker", "DELETE", id, 9)).status).toBe(404);
        await change("admin", "PUT", id, 1, { name: "Week 1" });
        expect((await versionsOf(id))[1].name).toBe("Week 1");
    });

    it("take their files with them, but for those another needs", async () => {
        const { id, uploadKey } = await create();
        const old = await publish(uploadKey, "one");
        const now = await publish(uploadKey, "two");
        const { source } = await versionOf(id, 1);
        await change("maker", "DELETE", id, 1);
        // Kept for a while, in case a publish under way counts on them
        vi.useFakeTimers({ now: Date.now() + 2 * 3_600_000, toFake: ["Date"] });
        await upload(uploadKey, "POST", "missing", '{"files":[]}');
        vi.useRealTimers();
        const left = [...(await listFiles(env.BLOB, id)).keys()];
        expect(left).toHaveLength(5);
        expect(left).toEqual(expect.arrayContaining([...filesOf(now)]));
        for (const gone of [
            old.documents[0].scene,
            ...Object.values(source!.files)
        ]) {
            expect(left).not.toContain(gone);
        }
    });

    it("refuse a design file that would leave its folder", async () => {
        const { uploadKey } = await create();
        const hash = "a".repeat(64);
        for (const path of ["../a", "/a", "a/../../b", "C:\\a", "a//b", ""]) {
            const source = { top: path, files: { [path]: hash } };
            const { response } = await tryPublish(uploadKey, "one", { source });
            expect(response.status).toBe(400);
        }
    });
});

const PNG = btoa("\x89PNG\r\n\x1a\nrest");

async function commentsFor(userId: string, id: string) {
    const response = await as(userId).request(
        `/api/designs/${id}/comments`,
        {},
        env
    );
    const { comments }: DesignCommentsOut = await response.json();
    return comments;
}

describe("comments", () => {
    const comment = { file: "Robot.yaml", text: "Move it", parts: ["Plate"] };

    it("are read and written by the robot's team alone, however it's shared", async () => {
        const { id, uploadKey } = await create();
        await publish(uploadKey);
        const path = `/designs/${id}/comments`;
        const added = await post("member", path, { ...comment, picture: PNG });
        expect(added.status).toBe(200);
        const [{ id: commentId }] = await commentsFor("maker", id);
        const paths = [path, `${path}/${commentId}/picture`];
        for (const each of paths) {
            expect(await status("maker", each)).toBe(200);
            expect(await status("outsider", each)).toBe(404);
        }
        await settings("maker", id, { isPublic: true });
        for (const each of paths) {
            expect(await status("outsider", each)).toBe(403);
        }
        for (const [each, body] of [
            [path, comment],
            [`${path}/${commentId}`, { text: "No" }]
        ] as const) {
            expect((await post("outsider", each, body)).status).toBe(403);
        }
        const seen = async (userId: string): Promise<DesignOut> =>
            (await as(userId).request(`/api/designs/${id}`, {}, env)).json();
        expect((await seen("member")).canComment).toBe(true);
        expect((await seen("outsider")).canComment).toBe(false);
    });

    it("keep their replies, and a robot's stay with it as it's published again", async () => {
        const { id, uploadKey } = await create();
        await publish(uploadKey);
        const path = `/designs/${id}/comments`;
        const about = { drawnOn: ["Arm"], pin: [1, 2, 3], pose: "up" };
        await post("member", path, { ...comment, ...about, picture: PNG });
        await post("member", path, { ...comment, text: "Second" });
        const [{ id: first }] = await commentsFor("member", id);
        await post("maker", `${path}/${first}`, { text: "Done" });
        await post("maker", `${path}/${first}`, { status: "resolved" });
        await publish(uploadKey, "changed");
        const comments = await commentsFor("member", id);
        expect(comments).toMatchObject([
            {
                ...about,
                file: "Robot.yaml",
                parts: ["Plate"],
                status: "resolved",
                hasPicture: true,
                messages: [
                    { by: "team", text: "Move it" },
                    { by: "team", text: "Done" }
                ]
            },
            { status: "open", hasPicture: false, messages: [{}] }
        ]);
        expect(JSON.stringify(comments)).not.toContain("member");
        const picture = await as("member").request(
            `/api${path}/${first}/picture`,
            {},
            env
        );
        expect(btoa(String.fromCharCode(...(await picture.bytes())))).toBe(PNG);
    });

    it("are under the name of whoever wrote them, even before it was known, but not to an agent", async () => {
        const { id, uploadKey } = await create();
        await publish(uploadKey);
        const path = `/designs/${id}/comments`;
        const names = async () =>
            (await commentsFor("maker", id))[0].messages.map(
                ({ name }) => name
            );
        await post("member", path, comment);
        const [{ id: commentId }] = await commentsFor("maker", id);
        await post("maker", `${path}/${commentId}`, { text: "Done" });
        expect(await names()).toEqual([undefined, undefined]);
        for (const userName of ["Sam Lee", "Sam Li"]) {
            const app = createTestApp({ userId: "member", userName });
            await app.request(`/api${path}`, {}, env);
            expect(await names()).toEqual([userName, undefined]);
        }
        const asAgent = await listComments(db, { id, manifest: null }, "ai");
        expect(asAgent[0].messages[0].name).toBeUndefined();
    });

    it("are refused on what isn't there, and one robot's aren't another's", async () => {
        const { id, uploadKey } = await create();
        const other = await create();
        await publish(uploadKey);
        await publish(other.uploadKey);
        const path = `/designs/${id}/comments`;
        await post("member", path, comment);
        const [{ id: commentId }] = await commentsFor("member", id);
        for (const [to, body, answer] of [
            [path, { ...comment, file: "Other.yaml" }, 409],
            [path, { ...comment, text: " " }, 400],
            [path, { ...comment, picture: btoa("<svg>") }, 400],
            [path, { ...comment, parts: ["x".repeat(200_000)] }, 400],
            [`/designs/${other.id}/comments/${commentId}`, { text: "a" }, 404]
        ] as const) {
            expect((await post("member", to, body)).status).toBe(answer);
        }
        expect(await commentsFor("member", id)).toHaveLength(1);
        expect(await commentsFor("member", other.id)).toEqual([]);
    });

    it("go with a deleted robot, and leave another's", async () => {
        const robots = [await create(), await create()];
        for (const { id, uploadKey } of robots) {
            await publish(uploadKey);
            const path = `/designs/${id}/comments`;
            await post("member", path, { ...comment, picture: PNG });
        }
        await as("maker").request(
            `/api/designs/${robots[0].id}`,
            { method: "DELETE" },
            env
        );
        const { objects } = await env.BLOB.list({ prefix: "aster-comments/" });
        expect(objects).toHaveLength(1);
        expect(objects[0].key).toContain(robots[1].id);
        expect(await db.select().from(designCommentMessages)).toHaveLength(1);
    });
});

describe("an AI agent", () => {
    const connect = async (userId: string, key: string) =>
        (
            await post(userId, "/agents", {
                keyHash: await hashOf(bytesOf(key)),
                name: "Laptop"
            })
        ).status;
    /** With no session behind it, as from a command. */
    const ask = (key: string, path: string, init: RequestInit = {}) =>
        createTestApp({ signedIn: false, userId: "nobody" }).request(
            `/api/${path}`,
            {
                ...init,
                headers: { ...init.headers, Authorization: `Bearer ${key}` }
            },
            env
        );
    const robotsOf = async (key: string): Promise<AgentRobotsOut> =>
        (await ask(key, "agent/robots")).json();

    it("acts for whoever connected it, until they disconnect it", async () => {
        const { id, uploadKey } = await create();
        await publish(uploadKey);
        expect((await ask("key", "agent/robots")).status).toBe(401);
        expect(await connect("member", "key")).toBe(204);
        await connect("outsider", "theirs");
        await post("maker", `/designs/${id}/comments`, {
            file: "Robot.yaml",
            text: "Why?",
            parts: []
        });
        expect((await robotsOf("key")).robots).toMatchObject([
            { id, isPublished: true, openComments: 1 }
        ]);
        expect((await robotsOf("theirs")).robots).toEqual([]);
        expect(
            (await ask("theirs", `agent/robots/${id}/comments`)).status
        ).toBe(404);

        const [{ id: commentId }] = await commentsFor("maker", id);
        const reply = jsonRequest("POST", { text: "So", status: "resolved" });
        await ask("key", `agent/robots/${id}/comments/${commentId}`, reply);
        const [{ status: now, messages }] = await commentsFor("maker", id);
        expect(now).toBe("resolved");
        expect(messages.map(({ by }) => by)).toEqual(["team", "ai"]);

        const agentsOf = async (userId: string): Promise<AgentsOut> =>
            (await as(userId).request("/api/agents", {}, env)).json();
        const [agent] = (await agentsOf("member")).agents;
        const disconnect = (userId: string) =>
            as(userId).request(
                `/api/agents/${agent.id}`,
                { method: "DELETE" },
                env
            );
        await disconnect("outsider");
        expect((await ask("key", "agent/robots")).status).toBe(200);
        await disconnect("member");
        expect((await ask("key", "agent/robots")).status).toBe(401);
    });

    it("is told what waits for it, and leaves a question to whoever asked", async () => {
        const { id, uploadKey } = await create();
        await publish(uploadKey);
        await connect("member", "key");
        const path = `/designs/${id}/comments`;
        const about = { file: "Robot.yaml", text: "Why?", parts: ["Plate"] };
        const askedAt = async () => (await robotsOf("key")).robots[0].askedAt;
        expect(await askedAt()).toBeUndefined();
        await post("maker", path, { ...about, type: "question" });
        const [{ id: commentId, type, messages }] = await commentsFor(
            "maker",
            id
        );
        expect(type).toBe("question");
        expect(await askedAt()).toBe(messages[0].at);

        const answer = (body: object) =>
            ask(
                "key",
                `agent${path.replace("designs", "robots")}/${commentId}`,
                jsonRequest("POST", body)
            );
        const extras = { parts: ["Plate"], options: ["Thicker", "Ribbed"] };
        const resolving = { text: "It bends", status: "resolved" };
        expect((await answer(resolving)).status).toBe(409);
        expect((await answer({ ...extras, text: "It bends" })).status).toBe(
            200
        );
        expect(await askedAt()).toBeUndefined();
        await publish(uploadKey, "changed");
        await post("maker", `${path}/${commentId}`, { text: "Option 1" });
        expect(await askedAt()).toBeDefined();
        const [answered] = await commentsFor("maker", id);
        expect(answered.status).toBe("open");
        expect(answered.messages).toMatchObject([
            { by: "team", version: 1 },
            { by: "ai", version: 1, ...extras },
            { by: "team", version: 2 }
        ]);
        await post("maker", `${path}/${commentId}`, { status: "resolved" });
        expect(await askedAt()).toBeUndefined();
    });

    it("isn't asked anything by a note, or by an agent's own comment, until someone answers that", async () => {
        const { id, uploadKey } = await create();
        await publish(uploadKey);
        await connect("member", "key");
        const about = { file: "Robot.yaml", text: "Hm", parts: [] };
        const path = `/designs/${id}/comments`;
        await post("maker", path, { ...about, type: "note" });
        const mine = `agent/robots/${id}/comments`;
        await ask("key", mine, jsonRequest("POST", about));
        const [note, flagged] = await commentsFor("maker", id);
        await post("maker", `${path}/${note.id}`, { text: "Still" });
        const waiting = async () => (await robotsOf("key")).robots[0];
        expect(await waiting()).toMatchObject({ openComments: 1 });
        expect((await waiting()).askedAt).toBeUndefined();
        expect(flagged).toMatchObject({
            type: "auto",
            messages: [{ by: "ai" }]
        });
        await post("maker", `${path}/${flagged.id}`, { text: "Fix it" });
        expect((await waiting()).askedAt).toBeDefined();
    });

    it("shows which comment it's on until it answers, or has long said nothing", async () => {
        const { id, uploadKey } = await create();
        await publish(uploadKey);
        await connect("member", "key");
        await connect("outsider", "theirs");
        const path = `/designs/${id}/comments`;
        const about = { file: "Robot.yaml", text: "Move it", parts: [] };
        await post("maker", path, about);
        const [{ id: commentId }] = await commentsFor("maker", id);
        const route = `robots/${id}/comments/${commentId}`;
        const workOn = async (key = "key") =>
            (await ask(key, `agent/${route}/working`, { method: "POST" }))
                .status;
        const isWorking = async () => {
            const [{ workingUntil = 0 }] = await commentsFor("maker", id);
            return workingUntil > Date.now() || undefined;
        };

        expect(await isWorking()).toBeUndefined();
        expect(await workOn("theirs")).toBe(404);
        expect(await workOn()).toBe(200);
        expect(await isWorking()).toBe(true);
        await post("maker", `${path}/${commentId}`, { text: "By 1 in" });
        expect(await isWorking()).toBe(true);
        await ask(
            "key",
            `agent/${route}`,
            jsonRequest("POST", { text: "Moved" })
        );
        expect(await isWorking()).toBeUndefined();

        expect(await workOn()).toBe(200);
        const old = new Date(Date.now() - (WORKING_MINUTES + 1) * 60_000);
        await db.update(designComments).set({ workingAt: old });
        expect(await isWorking()).toBeUndefined();
        expect(await workOn()).toBe(200);
        await db.update(designComments).set({ workingAt: old });
        await post("maker", `${path}/${commentId}`, { status: "resolved" });
        expect(await workOn()).toBe(409);
    });

    it("has a comment to itself while it's on it", async () => {
        const { id, uploadKey } = await create();
        await publish(uploadKey);
        await connect("member", "key");
        await connect("maker", "other");
        const about = { file: "Robot.yaml", text: "Move it", parts: [] };
        await post("maker", `/designs/${id}/comments`, about);
        const [{ id: commentId }] = await commentsFor("maker", id);
        const route = `agent/robots/${id}/comments/${commentId}`;
        const workOn = async (key: string, isAgain?: boolean) =>
            (
                await ask(
                    key,
                    `${route}/working`,
                    jsonRequest("POST", { isAgain })
                )
            ).status;
        const reply = async (key: string) =>
            (await ask(key, route, jsonRequest("POST", { text: "Done" })))
                .status;

        const both = await Promise.all([workOn("key"), workOn("other")]);
        expect(both.sort()).toEqual([200, 409]);
        await db.update(designComments).set({ workingAt: null });
        expect(await workOn("key")).toBe(200);
        expect(await workOn("key")).toBe(409);
        expect(await workOn("key", true)).toBe(200);
        expect(await workOn("other", true)).toBe(409);
        expect((await robotsOf("other")).robots[0].askedAt).toBeUndefined();
        expect(await reply("other")).toBe(409);
        expect(await reply("key")).toBe(200);
        expect(await workOn("other")).toBe(200);
    });

    it("is told of a comment while it waits, but not of a note", async () => {
        const { id, uploadKey } = await create();
        await publish(uploadKey);
        await connect("member", "key");
        await connect("outsider", "theirs");
        const path = `/designs/${id}/comments`;
        const about = { file: "Robot.yaml", text: "Move it", parts: [] };
        const after = new Date(0).toISOString();
        const wait = (key: string, seconds: number) =>
            ask(
                key,
                `agent/robots/${id}/asked?after=${after}&seconds=${seconds}`
            );
        expect((await wait("theirs", 1)).status).toBe(404);

        const presence = async () => getClientRelay(env).presenceOf(id);
        const waiting = wait("key", 30);
        await vi.waitFor(async () => {
            expect(await presence()).toMatchObject({ isListening: true });
        });
        await post("maker", path, { ...about, type: "note" });
        const told = Date.now();
        await post("maker", path, about);
        expect(await (await waiting).json()).toEqual({ isAsked: true });
        expect(Date.now() - told).toBeLessThan(5000);

        const [, asked] = await commentsFor("maker", id);
        await post("maker", `${path}/${asked.id}`, { status: "resolved" });
        expect(await (await wait("key", 0.2)).json()).toEqual({
            isAsked: false
        });
        expect(await presence()).toEqual({
            isListening: true,
            checkedAt: expect.any(Number) as number
        });
    });

    it("hears of a comment, takes it and answers it with nothing installed", async () => {
        const { id, uploadKey } = await create();
        await publish(uploadKey);
        await connect("member", "key");
        const call = async (name: string, given: object, _meta?: object) => {
            const params = { name, arguments: { robot: id, ...given }, _meta };
            const body = {
                jsonrpc: "2.0",
                id: 1,
                method: "tools/call",
                params
            };
            const { headers, ...request } = jsonRequest("POST", body);
            const answered = await ask("key", "agent/mcp", {
                ...request,
                headers: {
                    ...(headers as Record<string, string>),
                    Accept: "application/json, text/event-stream"
                }
            });
            const text = await answered.text();
            const last = text.trim().split("\ndata: ").at(-1)!;
            const { result } = JSON.parse(last) as {
                result: { content: { text: string }[]; isError?: boolean };
            };
            const [{ text: said }] = result.content;
            return { said, isError: result.isError, text };
        };
        const presence = async () => getClientRelay(env).presenceOf(id);
        const waiting = call(
            "wait_for_comments",
            { minutes: 5 },
            { progressToken: 7 }
        );
        await vi.waitFor(async () => {
            expect(await presence()).toMatchObject({ isListening: true });
        });
        const about = { file: "Robot.yaml", text: "Move it", parts: [] };
        await post("maker", `/designs/${id}/comments`, about);
        const { said, text } = await waiting;
        expect(text).toContain("notifications/progress");
        const { found, after } = JSON.parse(said) as {
            found: { robot: string; comments: { id: string }[] }[];
            after: string;
        };
        expect(found).toMatchObject([
            { robot: id, comments: [{ messages: [{ text: "Move it" }] }] }
        ]);
        const comment = found[0].comments[0].id;
        await call("start_comment", { comment });
        expect(await call("start_comment", { comment })).toMatchObject({
            isError: true
        });
        await call("answer_comment", { comment, text: "Moved" });
        await call("add_comment", { text: "This may bend" });
        expect(await commentsFor("maker", id)).toMatchObject([
            { status: "open", messages: [{ by: "team" }, { by: "ai" }] },
            { messages: [{ by: "ai", text: "This may bend" }] }
        ]);
        const nothing = await call("wait_for_comments", {
            after,
            minutes: 0.001
        });
        expect(JSON.parse(nothing.said)).toMatchObject({ found: [], after });
    });

    describe("that signs in", () => {
        const origin = env.APP_URL;
        const resource = `${origin}/api/agent/mcp`;
        const VERIFIER = "v".repeat(43);
        const CLAUDE = {
            client_id: "https://claude.ai/oauth/mcp-oauth-client-metadata",
            redirect_uri: "https://claude.ai/api/mcp/auth_callback"
        };
        const signedOut = createTestApp({ signedIn: false, userId: "nobody" });

        const asked = async (changed: object = {}) => {
            const digest = await crypto.subtle.digest(
                "SHA-256",
                bytesOf(VERIFIER)
            );
            return new URLSearchParams({
                ...CLAUDE,
                response_type: "code",
                code_challenge: Buffer.from(digest).toString("base64url"),
                code_challenge_method: "S256",
                state: "12345678901234567890",
                resource,
                ...changed
            });
        };
        /** Where the app's own link leads. */
        const open = async (query: URLSearchParams) => {
            const response = await signedOut.request(
                `/api/agent/oauth/authorize?${query}`,
                {},
                env
            );
            expect(response.status).toBe(302);
            return new URL(response.headers.get("Location")!);
        };
        /** Where the app is sent once its person has answered. */
        const answer = async (query: URLSearchParams, isAllowed = true) => {
            const page = await open(query);
            expect(page.origin + page.pathname).toBe(`${origin}/aster/allow`);
            const request = page.searchParams.get("request");
            return post("member", "/agents/sign-in", { request, isAllowed });
        };
        const codeFor = async () => {
            const { url } = await (
                await answer(await asked())
            ).json<{
                url: string;
            }>();
            return new URL(url).searchParams.get("code")!;
        };
        const trade = async (form: Record<string, string>) => {
            const response = await signedOut.request(
                "/api/agent/oauth/token",
                {
                    method: "POST",
                    body: new URLSearchParams({
                        client_id: CLAUDE.client_id,
                        resource,
                        ...form
                    })
                },
                env
            );
            const body = await response.json<Record<string, string>>();
            expect(response.status).toBe(body.error ? 400 : 200);
            expect(response.headers.get("Cache-Control")).toContain("no-store");
            return body;
        };
        const tradeCode = (code: string, changed = {}) =>
            trade({
                grant_type: "authorization_code",
                code,
                code_verifier: VERIFIER,
                redirect_uri: CLAUDE.redirect_uri,
                ...changed
            });
        const refresh = (token: string, changed = {}) =>
            trade({
                grant_type: "refresh_token",
                refresh_token: token,
                ...changed
            });
        const ping = (token: string) =>
            ask(
                token,
                "agent/mcp",
                jsonRequest("POST", { jsonrpc: "2.0", id: 1, method: "ping" })
            );

        afterEach(() => vi.useRealTimers());
        const later = (minutes: number) =>
            vi.useFakeTimers({
                now: Date.now() + minutes * 60_000,
                toFake: ["Date"]
            });

        it("finds its way from being refused to acting for its person, until they disconnect it", async () => {
            const refused = await ping("nothing");
            expect(refused.status).toBe(401);
            const found = /resource_metadata="(.+)"/.exec(
                refused.headers.get("WWW-Authenticate")!
            )![1];
            const get = async (url: string) =>
                (await signedOut.request(new URL(url).pathname, {}, env)).json<
                    Record<string, unknown>
                >();
            expect(await get(found)).toMatchObject({
                resource,
                authorization_servers: [origin]
            });
            expect(
                await get(`${origin}/.well-known/oauth-authorization-server`)
            ).toMatchObject({
                issuer: origin,
                authorization_endpoint: `${origin}/api/agent/oauth/authorize`,
                token_endpoint: `${origin}/api/agent/oauth/token`,
                code_challenge_methods_supported: ["S256"],
                client_id_metadata_document_supported: true
            });

            const { url } = await (
                await answer(await asked())
            ).json<{
                url: string;
            }>();
            const back = new URL(url);
            expect(back.origin + back.pathname).toBe(CLAUDE.redirect_uri);
            expect(back.searchParams.get("state")).toBe("12345678901234567890");
            expect(back.searchParams.get("iss")).toBe(origin);
            const tokens = await tradeCode(back.searchParams.get("code")!);
            expect(tokens).toMatchObject({
                token_type: "Bearer",
                expires_in: 3600
            });
            expect((await ping(tokens.access_token)).status).toBe(200);
            // They're for that address alone
            expect(
                (await ask(tokens.access_token, "agent/robots")).status
            ).toBe(401);
            expect((await ping(tokens.refresh_token)).status).toBe(401);

            const { agents } = await (
                await as("member").request("/api/agents", {}, env)
            ).json<AgentsOut>();
            expect(agents).toMatchObject([{ name: "Claude" }]);
            await as("member").request(
                `/api/agents/${agents[0].id}`,
                { method: "DELETE" },
                env
            );
            expect((await ping(tokens.access_token)).status).toBe(401);
            expect(await refresh(tokens.refresh_token)).toEqual({
                error: "invalid_grant"
            });
        });

        it("is sent nowhere but its own app's address", async () => {
            for (const changed of [
                { redirect_uri: "https://evil.example/callback" },
                { redirect_uri: `${CLAUDE.redirect_uri}/../evil` },
                { client_id: "https://evil.example/client.json" },
                { client_id: "constructor" }
            ]) {
                const query = await asked(changed);
                expect((await answer(query)).status).toBe(400);
                expect((await answer(query, false)).status).toBe(400);
                // Nor is what's wrong with it said to them
                query.delete("code_challenge");
                expect((await open(query)).origin).toBe(origin);
            }
        });

        it("is told no when its person says so, or it asked wrongly", async () => {
            const { url } = await (
                await answer(await asked(), false)
            ).json<{
                url: string;
            }>();
            const { searchParams } = new URL(url);
            expect(searchParams.get("error")).toBe("access_denied");
            expect(searchParams.has("code")).toBe(false);
            for (const [changed, error] of [
                [{ response_type: "token" }, "unsupported_response_type"],
                [{ code_challenge: "" }, "invalid_request"],
                [{ code_challenge_method: "plain" }, "invalid_request"],
                [{ resource: "https://evil.example" }, "invalid_target"]
            ] as const) {
                const back = await open(await asked(changed));
                expect(back.origin).toBe("https://claude.ai");
                expect(back.searchParams.get("error")).toBe(error);
                expect(back.searchParams.get("iss")).toBe(origin);
            }
        });

        it("needs a signed-in person to allow it", async () => {
            const page = await open(await asked());
            const response = await signedOut.request(
                "/api/agents/sign-in",
                jsonRequest("POST", {
                    request: page.searchParams.get("request"),
                    isAllowed: true
                }),
                env
            );
            expect(response.status).toBe(401);
        });

        it("trades a code once, soon, and only as the app that asked", async () => {
            const refused = { error: "invalid_grant" };
            const code = await codeFor();
            expect((await tradeCode(code)).access_token).toBeDefined();
            expect(await tradeCode(code)).toEqual(refused);
            for (const changed of [
                { code_verifier: "w".repeat(43) },
                { client_id: "https://chatgpt.com/oauth/client.json" },
                { redirect_uri: "https://claude.ai/other" }
            ]) {
                expect(await tradeCode(await codeFor(), changed)).toEqual(
                    refused
                );
            }
            expect(
                await tradeCode(await codeFor(), {
                    resource: "https://evil.example"
                })
            ).toEqual({ error: "invalid_target" });
            const old = await codeFor();
            later(6);
            expect(await tradeCode(old)).toEqual(refused);
        });

        it("stays signed in by refreshing, and is signed out when an old token comes back", async () => {
            const first = await tradeCode(await codeFor());
            later(61);
            expect((await ping(first.access_token)).status).toBe(401);
            expect(
                await refresh(first.refresh_token, {
                    client_id: "https://chatgpt.com/oauth/client.json"
                })
            ).toEqual({ error: "invalid_grant" });
            const second = await refresh(first.refresh_token);
            expect((await ping(second.access_token)).status).toBe(200);
            // Its answer got lost
            const third = await refresh(first.refresh_token);
            expect((await ping(third.access_token)).status).toBe(200);
            expect((await ping(second.access_token)).status).toBe(200);
            later(2);
            expect(await refresh(first.refresh_token)).toEqual({
                error: "invalid_grant"
            });
            expect((await ping(third.access_token)).status).toBe(401);
            expect(await refresh(third.refresh_token)).toEqual({
                error: "invalid_grant"
            });
        });
    });

    it("reaches nothing but its own routes", async () => {
        const { id } = await create();
        await connect("admin", "key");
        for (const [method, path] of [
            ["GET", `designs/${id}`],
            ["GET", `designs/${id}/comments`],
            ["DELETE", `designs/${id}`],
            ["GET", "agents"]
        ]) {
            expect((await ask("key", path, { method })).status).toBe(401);
        }
        // Answered as it would be to anyone signed out
        const list = await ask("key", "designs");
        expect(await list.json()).toMatchObject({ mine: [], shared: [] });
    });

    it("publishes only a robot its person can change", async () => {
        const { id, uploadKey } = await create();
        const other = await create("admin");
        const manifest = await publish(uploadKey);
        const source = await sourceOf(id);
        await connect("maker", "key");
        const send = (robot: string) =>
            ask(
                "key",
                `aster-upload/publish?robot=${robot}`,
                jsonRequest("POST", { ...manifest, source, parts: 4 })
            );
        expect((await send(id)).status).toBe(200);
        expect((await send(other.id)).status).toBe(403);
        const [row] = await db.select().from(designs).where(eq(designs.id, id));
        expect(row.manifest?.parts).toBe(4);
        // A robot's own key can't name another
        const named = await upload(
            uploadKey,
            "POST",
            `publish?robot=${other.id}`,
            JSON.stringify({ ...manifest, source })
        );
        expect(named.status).toBe(401);
    });

    it("sees the versions of its person's robots, and changes those they can", async () => {
        const { id, uploadKey } = await create();
        await publish(uploadKey);
        await connect("maker", "key");
        await connect("member", "theirs");
        const path = `agent/robots/${id}/versions`;
        const save = jsonRequest("POST", { name: "Week 1" });
        expect((await ask("theirs", path)).status).toBe(200);
        expect((await ask("theirs", path, save)).status).toBe(403);
        expect((await ask("key", path, save)).status).toBe(200);
        expect((await versionsOf(id))[0].name).toBe("Week 1");
        const { files } = await sourceOf(id);
        const file = `agent/robots/${id}/files/${files["Robot.yaml"]}`;
        expect((await ask("theirs", file)).status).toBe(200);
    });

    describe("with nothing installed", () => {
        const call = async (key: string, method: string, params: object = {}) =>
            ask(
                key,
                "agent/mcp",
                jsonRequest("POST", { jsonrpc: "2.0", id: 1, method, params })
            );
        const use = async (key: string, name: string, given: object) => {
            const response = await call(key, "tools/call", {
                name,
                arguments: given
            });
            const { result } = await response.json<{
                result: { isError?: true; content: [{ text: string }] };
            }>();
            const [{ text }] = result.content;
            return { isError: result.isError, text };
        };
        const next = async (userId: string, id: string) =>
            (
                await post(userId, `/designs/${id}/jobs/next`, {})
            ).json<NextJobOut>();
        /** Does what's waiting, as an open tab does. */
        const work = async (userId: string, id: string, answer: JobAnswer) => {
            const { job } = await vi.waitFor(async () => {
                const taken = await next(userId, id);
                expect(taken.job).toBeDefined();
                return taken;
            });
            await as(userId).request(
                `/api/designs/${id}/jobs/${job!.id}/answer`,
                jsonRequest("PUT", answer),
                env
            );
            return job!;
        };

        it("is told its tools, and is let in by its key alone", async () => {
            await connect("member", "key");
            expect((await call("wrong", "tools/list")).status).toBe(401);
            const hello = await call("key", "initialize", {
                protocolVersion: "2025-06-18"
            });
            expect(await hello.json()).toMatchObject({
                result: { protocolVersion: "2025-06-18" }
            });
            const { result } = await (
                await call("key", "tools/list")
            ).json<{ result: { tools: { name: string }[] } }>();
            const names = result.tools.map(({ name }) => name);
            expect(names).toContain("check_change");
            expect(names).not.toContain("read_reports");
            expect(names).not.toContain("read_logs");
            for (const name of ["read_reports", "read_logs"]) {
                expect(await use("key", name, {})).toMatchObject({
                    isError: true,
                    text: expect.stringContaining("Only an admin") as string
                });
            }
            const started = await ask(
                "key",
                "agent/mcp",
                jsonRequest("POST", {
                    jsonrpc: "2.0",
                    method: "notifications/initialized"
                })
            );
            expect(started.status).toBe(202);
        });

        it("has its person's tab check a change, then publish that same one", async () => {
            const { id, uploadKey } = await create();
            await publish(uploadKey);
            await connect("maker", "key");
            const files = [{ path: "Robot.yaml", content: "longer" }];
            const checking = use("key", "check_change", {
                robot: id,
                version: 1,
                files
            });
            const checked = await work("maker", id, {
                result: { findings: [] }
            });
            expect(checked.request).toMatchObject({ base: 1, files });
            const { job } = JSON.parse((await checking).text) as {
                job: string;
            };

            const workingUntil = async () =>
                (await getClientRelay(env).presenceOf(id)).workingUntil;
            expect(await workingUntil()).toBeGreaterThan(Date.now());

            const publishing = use("key", "publish_change", {
                robot: id,
                job,
                note: "Longer"
            });
            const { request } = await work("maker", id, {
                result: { version: 2 }
            });
            expect(request).toMatchObject({
                kind: "publish",
                files,
                note: "Longer"
            });
            expect(JSON.parse((await publishing).text)).toMatchObject({
                result: { version: 2 }
            });
            expect(await workingUntil()).toBe(0);
            const counted = loggedEvents().filter(
                ({ type }) => type === EventType.ASTER_AGENT_CHECK
            );
            expect(counted).toMatchObject([{ userId: "maker", teamId: TEAM }]);
            expect(JSON.stringify(counted)).not.toContain("longer");
        });

        it("has its person's tab look at a part of the newest version, for their team alone", async () => {
            const { id, uploadKey } = await create();
            await publish(uploadKey);
            await connect("maker", "key");
            await connect("outsider", "theirs");
            const look = { robot: id, part: "Arm/Pivot Shaft" };
            expect(await use("theirs", "look_at_part", look)).toMatchObject({
                isError: true
            });
            expect(await db.select().from(designJobs)).toHaveLength(0);

            const looking = use("key", "look_at_part", look);
            const { request } = await work("maker", id, {
                result: { touches: [] }
            });
            expect(request).toEqual({
                kind: "near",
                base: 1,
                files: [],
                part: "Arm/Pivot Shaft"
            });
            expect(JSON.parse((await looking).text)).toMatchObject({
                result: { touches: [] }
            });

            const ask = { robot: id, script: "parts.length", only: "Arm.json" };
            expect(await use("theirs", "query_parts", ask)).toMatchObject({
                isError: true
            });
            const asking = use("key", "query_parts", ask);
            const asked = await work("maker", id, { result: { answer: 3 } });
            expect(asked.request).toEqual({
                kind: "query",
                base: 1,
                files: [],
                script: "parts.length",
                only: "Arm.json"
            });
            expect(JSON.parse((await asking).text)).toMatchObject({
                result: { answer: 3 }
            });
            const counted = loggedEvents().filter(
                ({ type }) => type === EventType.ASTER_AGENT_PARTS
            );
            const one = { userId: "maker", teamId: TEAM };
            expect(counted).toMatchObject([one, one]);
            expect(JSON.stringify(counted)).not.toMatch(/Pivot|length/);
        });

        it("gives work to nobody's tab but its person's, and to one of theirs", async () => {
            const { id, uploadKey } = await create();
            await publish(uploadKey);
            await connect("maker", "key");
            const asking = use("key", "find_parts", {
                robot: id,
                words: "bearing"
            });
            await vi.waitFor(async () =>
                expect(await db.select().from(designJobs)).toHaveLength(1)
            );
            expect((await next("member", id)).job).toBeUndefined();
            expect(
                (await post("outsider", `/designs/${id}/jobs/next`, {})).status
            ).toBe(404);
            const both = await Promise.all([
                next("maker", id),
                next("maker", id)
            ]);
            const [{ job }, ...others] = both.filter(({ job }) => job);
            expect(others).toEqual([]);
            await as("maker").request(
                `/api/designs/${id}/jobs/${job!.id}/answer`,
                jsonRequest("PUT", { error: "No such part" }),
                env
            );
            expect(await asking).toEqual({
                isError: true,
                text: "No such part"
            });
            expect(loggedEvents().map(({ type }) => type)).not.toContain(
                EventType.ASTER_AGENT_PARTS
            );
        });

        it("publishes what someone signed in saves from a tab, if they could change the robot", async () => {
            const { id, uploadKey } = await create();
            const manifest = await publish(uploadKey);
            const source = await sourceOf(id);
            const save = (userId: string, base: number) =>
                as(userId).request(
                    `/api/aster-upload/publish?robot=${id}`,
                    jsonRequest("POST", { ...manifest, source, base }),
                    env
                );
            expect((await save("outsider", 1)).status).toBe(404);
            expect((await save("member", 1)).status).toBe(403);
            // Made from a version that isn't the newest
            expect((await save("maker", 0)).status).toBe(409);
            expect((await save("maker", 1)).status).toBe(200);
        });

        it("publishes from a tab only for a job that asks it, while it's under way", async () => {
            const { id } = await create();
            const missing = (userId: string, job: string) =>
                as(userId).request(
                    `/api/aster-upload/missing?robot=${id}&job=${job}`,
                    jsonRequest("POST", { files: [] }),
                    env
                );
            const add = (request: JobRequest) =>
                addJob(db, id, "maker", request);
            const check = await add({ kind: "check", base: 0, files: [] });
            const job = await add({
                kind: "publish",
                base: 0,
                files: [],
                note: "New"
            });
            expect((await missing("maker", check)).status).toBe(403);
            expect((await missing("admin", job)).status).toBe(404);
            expect((await missing("maker", job)).status).toBe(200);
            await as("maker").request(
                `/api/designs/${id}/jobs/${job}/answer`,
                jsonRequest("PUT", { result: {} }),
                env
            );
            expect((await missing("maker", job)).status).toBe(403);
        });

        it("reads the files of its person's robots, and no other team's", async () => {
            const { id, uploadKey } = await create();
            await publish(uploadKey);
            await connect("member", "key");
            await connect("outsider", "theirs");
            const read = { robot: id };
            expect(
                JSON.parse((await use("key", "read_robot", read)).text)
            ).toMatchObject({
                version: 1,
                canPublish: false,
                files: ["Robot.yaml"]
            });
            const about = { topic: "elevator" };
            expect((await use("key", "read_article", about)).text).toContain(
                "/aster/thrifty-elevator?view=rigging"
            );
            expect((await use("theirs", "read_robot", read)).isError).toBe(
                true
            );
            const { isError } = await use("key", "publish_change", {
                robot: id,
                job: "any",
                note: "Mine"
            });
            expect(isError).toBe(true);
        });
    });

    it("stops working once it's long unused, and can be connected again", async () => {
        await connect("member", "key");
        const old = new Date(Date.now() - (AGENT_KEY_DAYS + 1) * 86_400_000);
        await db.update(agentKeys).set({ lastUsedAt: old });
        expect((await ask("key", "agent/robots")).status).toBe(401);
        const listed = await as("member").request("/api/agents", {}, env);
        expect(await listed.json()).toEqual({ agents: [] });
        expect(await connect("member", "key")).toBe(204);
        expect((await ask("key", "agent/robots")).status).toBe(200);
        expect(await connect("outsider", "key")).toBe(409);
        expect(
            (await ask("key", "agent/key", { method: "DELETE" })).status
        ).toBe(204);
        expect(await db.select().from(agentKeys)).toEqual([]);
    });
});

describe("proposals", () => {
    const KEY = "agent-key";
    /** As the agent of whoever it's connected by. */
    const ask = (path: string, init: RequestInit = {}) =>
        createTestApp({ signedIn: false, userId: "nobody" }).request(
            `/api/${path}`,
            {
                ...init,
                headers: { ...init.headers, Authorization: `Bearer ${KEY}` }
            },
            env
        );
    const connect = async (userId: string) =>
        post(userId, "/agents", {
            keyHash: await hashOf(bytesOf(KEY)),
            name: "Laptop"
        });
    const propose = async (
        robot: string,
        about: Partial<NewProposalIn> = {}
    ): Promise<string> => {
        const response = await ask(
            `agent/robots/${robot}/proposals`,
            jsonRequest("POST", {
                name: "Climber",
                description: "Hangs from the cage",
                ...about
            })
        );
        expect(response.status).toBe(200);
        return (await response.json<NewProposalOut>()).id;
    };
    /** Publishes to a proposal as an agent does, and answers the status. */
    const model = async (
        id: string,
        scene: string,
        about: Partial<PublishIn> = {}
    ): Promise<number> => {
        const put = async (text: string) => {
            const bytes = bytesOf(text);
            const hash = await hashOf(bytes);
            await ask(`aster-upload/files/${hash}?robot=${id}`, {
                method: "PUT",
                body: bytes,
                headers: { "Content-Length": String(bytes.length) }
            });
            return hash;
        };
        const publish: PublishIn = {
            documents: [
                {
                    file: "Robot.yaml",
                    name: "Robot",
                    scene: await put(scene),
                    report: await put("report")
                }
            ],
            picture: await put("picture"),
            parts: 4,
            mockups: 1,
            massGrams: 1500,
            isMassPartial: false,
            units: "in",
            source: {
                top: "Robot.yaml",
                files: { "Robot.yaml": await put(`${scene} design`) }
            },
            ...about
        };
        const path = `aster-upload/publish?robot=${id}`;
        return (await ask(path, jsonRequest("POST", publish))).status;
    };
    const see = async <T = DesignOut>(path: string, userId = "member") =>
        (
            await as(userId).request(
                `/api/designs/${path}`.replace(/\/$/, ""),
                {},
                env
            )
        ).json<T>();
    const merge = async (userId: string, id: string) =>
        (await post(userId, `/designs/${id}/proposal/merge`, {})).status;
    const decide = async (id: string, status: string) =>
        (await post("member", `/designs/${id}/proposal/status`, { status }))
            .status;

    afterEach(() => {
        vi.useRealTimers();
    });

    /** A published robot, and a member's agent, who can't change it. */
    const setUp = async () => {
        const robot = await create();
        await publish(robot.uploadKey, "one");
        await connect("member");
        return robot;
    };

    it("leave the robot as it is until a manager merges them, which only a person can", async () => {
        const { id: robot } = await setUp();
        const id = await propose(robot);
        const before = await see(robot);
        expect(await merge("maker", id)).toBe(409);
        expect(await model(id, "climber", { base: 1 })).toBe(200);
        expect(await see(robot)).toEqual(before);
        expect((await see(id)).proposal).toMatchObject({
            robot: { id: robot, name: "Robot" },
            status: "open",
            isModeled: true,
            isBlocks: true,
            isBehind: false,
            canMerge: false
        });

        expect(await merge("member", id)).toBe(403);
        expect(
            (await ask(`agent/robots/${id}/proposal/merge`, { method: "POST" }))
                .status
        ).toBe(404);
        expect(
            (await ask(`designs/${id}/proposal/merge`, { method: "POST" }))
                .status
        ).toBe(401);
        expect(await merge("maker", id)).toBe(200);
        const merged = await see(robot);
        expect(merged.version).toBe(2);
        expect(merged.documents).toEqual((await see(id)).documents);
        const { versions } = await see<DesignVersionsOut>(`${robot}/versions`);
        expect(versions[0]).toMatchObject({
            name: "Climber",
            note: "Hangs from the cage"
        });
        expect((await see(id)).proposal).toMatchObject({
            status: "merged",
            mergedVersion: 2
        });
        // What's decided on doesn't change
        expect(await merge("maker", id)).toBe(409);
        expect(await decide(id, "open")).toBe(409);
        expect(await model(id, "more")).toBe(409);
        expect(loggedEvents().map(({ type }) => type)).toEqual(
            expect.arrayContaining([
                EventType.ASTER_PROPOSAL,
                EventType.ASTER_MERGE
            ])
        );
    });

    it("are the only way to change a robot its team protects, but for a person restoring one", async () => {
        const robot = await create();
        const protect = (userId: string, protectsRobots: boolean) =>
            post(userId, `/teams/${TEAM}/settings`, { protectsRobots });
        expect((await protect("maker", true)).status).toBe(403);
        expect((await protect("admin", true)).status).toBe(200);
        // There's nothing to propose a change to yet
        await publish(robot.uploadKey, "one");
        expect((await see(robot.id)).isProtected).toBe(true);
        await connect("maker");
        const refused = await tryPublish(robot.uploadKey, "two", {});
        expect(refused.response.status).toBe(403);
        expect(await model(robot.id, "two", { base: 1 })).toBe(403);

        const id = await propose(robot.id);
        expect((await see(id)).isProtected).toBeUndefined();
        expect(await model(id, "climber", { base: 1 })).toBe(200);
        expect(await merge("maker", id)).toBe(200);
        expect((await see(robot.id)).version).toBe(2);

        const restore = jsonRequest("POST", { from: 1 });
        const versions = `agent/robots/${robot.id}/versions`;
        expect((await ask(versions, restore)).status).toBe(403);
        const named = jsonRequest("POST", { name: "Week 1" });
        expect((await ask(versions, named)).status).toBe(200);
        expect(
            (await post("maker", `/designs/${robot.id}/versions`, { from: 1 }))
                .status
        ).toBe(200);

        const { robots } = await (
            await ask("agent/robots")
        ).json<AgentRobotsOut>();
        expect(robots[0].isProtected).toBe(true);
        const comments = async (path: string) =>
            (
                await ask(`agent/robots/${path}/comments`)
            ).json<DesignCommentsOut>();
        expect((await comments(robot.id)).isProtected).toBe(true);
        expect((await comments(id)).isProtected).toBeUndefined();
        const app = createTestApp({ userId: "maker", userName: "Sam Lee" });
        await app.request(`/api/designs/${robot.id}/comments`, {}, env);
        const authors = ({ versions }: DesignVersionsOut) =>
            new Set(versions.map(({ author }) => author));
        expect(authors(await see(`${robot.id}/versions`))).toEqual(
            new Set(["Sam Lee"])
        );
        expect(authors(await (await ask(versions)).json())).toEqual(
            new Set([undefined])
        );

        await protect("admin", false);
        expect(await model(robot.id, "two")).toBe(200);
    });

    it("are made by anyone on the team, and listed beside their robot", async () => {
        const { id: robot, uploadKey } = await setUp();
        const make = async (userId: string) =>
            post(userId, `/designs/${robot}/proposals`, { name: "Intake" });
        expect((await make("outsider")).status).toBe(404);
        const { id } = await (await make("member")).json<NewProposalOut>();
        const list = async () =>
            (await see<DesignsOut>("")).mine.map(({ id, workspace }) => [
                id,
                workspace?.isBehind
            ]);
        expect(await list()).toEqual([
            [robot, undefined],
            [id, false]
        ]);

        // Nobody has changed it, so main's newest goes in as it is
        await publish(uploadKey, "two");
        expect(await list()).toEqual([
            [robot, undefined],
            [id, true]
        ]);
        const update = async () =>
            (await post("member", `/designs/${id}/proposal/update`, {})).status;
        expect(await update()).toBe(204);
        expect((await see(id)).documents).toEqual((await see(robot)).documents);
        expect((await see(id)).proposal).toMatchObject({
            isModeled: false,
            isBehind: false,
            base: 2
        });
        expect(await merge("maker", id)).toBe(409);
        // Files pulled before that would undo it
        expect(await model(id, "intake on one", { base: 1 })).toBe(409);

        const note = "Lowered the rollers";
        expect(await model(id, "intake on two", { base: 2, note })).toBe(200);
        await publish(uploadKey, "three");
        expect(await update()).toBe(409);
        await model(id, "intake on three", { onto: 3, note: "Wider" });
        expect(await merge("maker", id)).toBe(200);
        const { versions } = await see<DesignVersionsOut>(`${robot}/versions`);
        expect(versions[0]).toMatchObject({
            name: "Intake",
            note: `${note}\nWider`
        });
        expect(await list()).toEqual([[robot, undefined]]);
    });

    it("never undo what the robot has changed since", async () => {
        const { id: robot, uploadKey } = await setUp();
        const id = await propose(robot);
        await model(id, "climber");
        await publish(uploadKey, "two");
        expect((await see(id)).proposal?.isBehind).toBe(true);
        expect(await merge("maker", id)).toBe(409);
        expect(await model(id, "climber on two", { onto: 9 })).toBe(404);
        expect(
            await model(id, "climber on two", { onto: 2, about: "Lighter" })
        ).toBe(200);
        expect((await see(id)).proposal).toMatchObject({
            base: 2,
            isBehind: false,
            description: "Lighter"
        });
        expect(await merge("maker", id)).toBe(200);
        for (const change of [{ onto: 1 }, { about: "Lighter" }]) {
            const { response } = await tryPublish(uploadKey, "three", change);
            expect(response.status).toBe(400);
        }
    });

    it("are their team's alone, even where the robot is public", async () => {
        const { id: robot } = await setUp();
        await settings("maker", robot, { isPublic: true });
        const id = await propose(robot);
        const { documents } = await see(id);
        const scene = `/designs/${id}/files/${documents[0].scene}`;
        for (const [path, answer] of [
            [`/designs/${id}`, 404],
            [scene, 404],
            [`/designs/${robot}/proposals`, 403]
        ] as const) {
            expect(await status("outsider", path)).toBe(answer);
            expect(await status("member", path)).toBe(200);
        }
        for (const body of [{ isPublic: true }, { link: "new" }]) {
            expect((await settings("maker", id, body)).status).toBe(400);
        }
        const { shared } = await see<DesignsOut>("", "outsider");
        expect(shared.map((each) => each.id)).toEqual([robot]);
        const agents = await ask("agent/robots");
        const { robots } = await agents.json<AgentRobotsOut>();
        expect(robots).toMatchObject([{ id: robot, proposals: [{ id }] }]);
        expect(await decide(id, "closed")).toBe(204);
        const later = await ask("agent/robots");
        expect(
            (await later.json<AgentRobotsOut>()).robots[0].proposals
        ).toEqual([]);
        expect(await model(id, "climber")).toBe(409);
        expect(await decide(id, "open")).toBe(204);
        expect(await model(id, "climber")).toBe(200);
    });

    it("are compared with the robot they were made from, unless told", async () => {
        const { id: robot, uploadKey } = await setUp();
        const id = await propose(robot);
        await model(id, "climber");
        await model(id, "smaller climber");
        await publish(uploadKey, "two");
        const [first] = (await see<DesignVersionOut>(`${robot}/versions/1`))
            .documents;
        const { from, to } = await see<ComparedVersionsOut>(`${id}/compare`);
        expect(from.document).toEqual(first);
        expect(to.number).toBe(3);
        for (const { document } of [from, to]) {
            const path = `/designs/${id}/files/${document.scene}`;
            expect(await status("member", path)).toBe(200);
        }
        const revisions = await see<ComparedVersionsOut>(
            `${id}/compare?from=2&to=3`
        );
        expect(revisions.from.number).toBe(2);
        expect(await status("member", `/designs/${robot}/compare`)).toBe(400);
    });

    it("move comments to what they rename once merged, and back when that's undone", async () => {
        const { id: robot } = await setUp();
        await post("member", `/designs/${robot}/comments`, {
            file: "Robot.yaml",
            text: "Thicker",
            parts: ["Arm/Plate#2", "Base"],
            pin: [0, 0, 1],
            tagged: [
                { part: "Arm/Plate#2", kind: "face", at: [0, 0, 1] },
                {
                    part: "Arm/Plate#2",
                    kind: "tie",
                    at: [0, 0, 1],
                    name: "Arm/Plate#2.trunk1"
                },
                {
                    part: "Arm/Plate#2",
                    kind: "path",
                    at: [0, 0, 1],
                    name: "Arm/trunk",
                    path: {
                        units: "in",
                        at: [
                            [0, 1],
                            [2, 1]
                        ]
                    }
                }
            ]
        });
        const seen = async () => {
            const [{ file, parts, pin }] = await commentsFor("member", robot);
            return { file, parts, pin };
        };
        const was = await seen();
        const id = await propose(robot);
        const renames = [
            {
                file: "Robot.yaml",
                parts: { Arm: "Lift", "Arm/Plate": "Lift/Rib" },
                isSameShape: true
            }
        ];
        await model(id, "renamed", { renames });
        expect(await seen()).toEqual(was);
        await merge("maker", id);
        const now = { ...was, parts: ["Lift/Rib#2", "Base"] };
        expect(await seen()).toEqual(now);
        const [{ tagged }] = await commentsFor("member", robot);
        expect(tagged).toMatchObject([
            { part: "Lift/Rib#2" },
            { part: "Lift/Rib#2", name: "Lift/Rib#2.trunk1" },
            { part: "Lift/Rib#2", name: "Lift/trunk" }
        ]);

        // What only an agent could tell goes back too
        const links = `agent/robots/${robot}/comment-links`;
        const said = { file: "Robot.yaml", parts: { Base: "Foot" } };
        await ask(links, jsonRequest("POST", said));
        expect((await seen()).parts).toEqual(["Lift/Rib#2", "Foot"]);
        await post("maker", `/designs/${robot}/versions`, { from: 1 });
        expect(await seen()).toEqual(was);
    });

    it("say which comments a version answers, and that an agent made it", async () => {
        const { id: robot } = await setUp();
        const other = await create();
        await publish(other.uploadKey);
        await db.delete(agentKeys);
        await connect("maker");
        for (const id of [robot, other.id]) {
            await post("member", `/designs/${id}/comments`, {
                file: "Robot.yaml",
                text: "Thicker",
                parts: []
            });
        }
        const [{ id: mine }] = await commentsFor("member", robot);
        const [{ id: theirs }] = await commentsFor("member", other.id);
        expect(await model(robot, "two", { comments: [theirs] })).toBe(404);
        expect(await model(robot, "two", { comments: [mine] })).toBe(200);
        const { versions } = await see<DesignVersionsOut>(`${robot}/versions`);
        expect(versions[0]).toMatchObject({ by: "ai", comments: [mine] });
        expect(versions[1].by).toBeUndefined();
    });

    it("answer a comment, which merging resolves", async () => {
        const { id: robot } = await setUp();
        const other = await create();
        await publish(other.uploadKey);
        const about = { type: "proposal", detail: "blocks", parts: [] };
        await post("member", `/designs/${robot}/comments`, {
            ...about,
            file: "Robot.yaml",
            text: "Add a climber"
        });
        const [comment] = await commentsFor("member", robot);
        expect(comment).toMatchObject({ ...about, status: "open" });
        const elsewhere = await ask(
            `agent/robots/${other.id}/proposals`,
            jsonRequest("POST", {
                name: "Climber",
                description: "Hangs",
                commentId: comment.id
            })
        );
        expect(elsewhere.status).toBe(404);
        const id = await propose(robot, { commentId: comment.id });
        await model(id, "climber");
        const { proposals } = await see<DesignProposalsOut>(
            `${robot}/proposals`
        );
        expect(proposals).toMatchObject([{ id, commentId: comment.id }]);
        await merge("maker", id);
        expect((await commentsFor("member", robot))[0].status).toBe("resolved");
    });

    it("take only their own files with them, and go with their robot", async () => {
        vi.useFakeTimers({ toFake: ["Date"] });
        const { id: robot, uploadKey } = await setUp();
        const [kept, dropped] = [await propose(robot), await propose(robot)];
        await model(kept, "kept");
        await model(dropped, "dropped");
        const [keptScene, droppedScene] = await Promise.all(
            [kept, dropped].map(
                async (id) => (await see(id)).documents[0].scene
            )
        );
        await post("member", `/designs/${kept}/comments`, {
            file: "Robot.yaml",
            text: "Lower",
            parts: [],
            picture: PNG
        });
        const remove = async (userId: string, id: string) =>
            (
                await as(userId).request(
                    `/api/designs/${id}`,
                    { method: "DELETE" },
                    env
                )
            ).status;
        // Past the time that an unfinished publish's files are kept for
        vi.setSystemTime(Date.now() + 2 * 60 * 60 * 1000);
        // Its own, which the robot's creator made none of
        const made = await post("maker", `/designs/${robot}/proposals`, {
            name: "Mine"
        });
        const { id: others } = await made.json<NewProposalOut>();
        expect(await remove("member", others)).toBe(403);
        expect(await remove("member", dropped)).toBe(204);
        const files = await listFiles(env.BLOB, robot);
        expect(files.has(droppedScene)).toBe(false);
        expect(files.has(keptScene)).toBe(true);
        for (const id of [robot, kept]) {
            const { documents } = await see(id);
            const path = `/designs/${id}/files/${documents[0].scene}`;
            expect(await status("member", path)).toBe(200);
        }
        // Publishing the robot clears what's stale too
        await upload(
            uploadKey,
            "POST",
            "missing",
            JSON.stringify({ files: [] })
        );
        expect((await listFiles(env.BLOB, robot)).has(keptScene)).toBe(true);

        expect(await remove("maker", robot)).toBe(204);
        expect(await db.select().from(designs)).toEqual([]);
        expect(await db.select().from(designCommentMessages)).toEqual([]);
        expect((await env.BLOB.list()).objects).toEqual([]);
    });
});

describe("an example", () => {
    const manifest: DesignManifest = {
        documents: [
            {
                file: "Robot.assembly.json",
                name: "Robot",
                scene: "a".repeat(64),
                report: "b".repeat(64)
            }
        ],
        picture: "c".repeat(64),
        parts: 3,
        massGrams: 100,
        isMassPartial: false,
        units: "in"
    };
    const get = (path: string) =>
        as("outsider").request(`/api${path}`, {}, env);

    beforeEach(() => {
        assets[EXAMPLES_PATH] = Response.json([
            {
                id: "reefscape",
                name: "Reefscape robot",
                manifest
            },
            {
                id: "played",
                name: "Played robot",
                record: { season: 2022, builtBy: 9999 },
                manifest
            },
            { id: "drawn", name: "Plates", isLesson: true, manifest }
        ]);
        assets[exampleFilePath(manifest.picture)] = new Response(PICTURE);
    });

    it("is listed and opened by anyone, and changed by nobody", async () => {
        const { examples }: DesignsOut = await (await get("/designs")).json();
        expect(examples.map(({ id }) => id)).toEqual(["reefscape"]);
        expect((await get("/designs/drawn")).status).toBe(200);
        const design: DesignOut = await (
            await get("/designs/reefscape")
        ).json();
        expect(design.documents).toEqual(manifest.documents);
        expect(design.manage).toBeUndefined();
        const deleted = await as("admin").request(
            "/api/designs/reefscape",
            { method: "DELETE" },
            env
        );
        expect(deleted.status).toBe(404);
    });

    it("is apart from the library's, which teams played with", async () => {
        const { library }: DesignsOut = await (await get("/designs")).json();
        expect(library).toMatchObject([
            { id: "played", isExample: true, record: { builtBy: 9999 } }
        ]);
        const opened: DesignOut = await (await get("/designs/played")).json();
        expect(opened.record).toEqual({ season: 2022, builtBy: 9999 });
    });

    it("is only looked at by somebody signed out", async () => {
        const app = createTestApp({ signedIn: false, isAuthenticated: false });
        const ask = (path: string, init?: RequestInit) =>
            app.request(`/api${path}`, init, env);
        const list: DesignsOut = await (await ask("/designs")).json();
        expect(list.examples.map(({ id }) => id)).toEqual(["reefscape"]);
        const opened: DesignOut = await (
            await ask("/designs/reefscape")
        ).json();
        expect(opened).toMatchObject({
            documents: manifest.documents,
            canComment: false
        });
        const picture = `/designs/reefscape/picture/${manifest.picture}`;
        expect((await ask(picture)).status).toBe(200);
        const comments = "/designs/reefscape/comments";
        const comment = { file: "Robot.assembly.json", text: "Hm", parts: [] };
        expect((await ask(comments)).status).toBe(401);
        expect((await ask(comments, jsonRequest("POST", comment))).status).toBe(
            401
        );
    });

    it("is commented on by the app's admins alone, and their agents", async () => {
        const path = "/designs/reefscape/comments";
        const comment = { file: "Robot.assembly.json", text: "Hm", parts: [] };
        const at = (accessLevel: AccessLevel) => {
            const app = createTestApp({ userId: "owner", accessLevel });
            return {
                send: () =>
                    app.request(
                        `/api${path}`,
                        jsonRequest("POST", comment),
                        env
                    ),
                read: () => app.request(`/api${path}`, {}, env),
                open: async (): Promise<DesignOut> =>
                    (
                        await app.request("/api/designs/reefscape", {}, env)
                    ).json()
            };
        };
        for (const level of [AccessLevel.USER, AccessLevel.EDITOR]) {
            expect((await at(level).send()).status).toBe(403);
            expect((await at(level).read()).status).toBe(403);
            expect((await at(level).open()).canComment).toBe(false);
        }
        for (const level of [AccessLevel.ADMIN, AccessLevel.OWNER]) {
            expect((await at(level).send()).status).toBe(200);
            expect((await at(level).open()).canComment).toBe(true);
        }

        for (const userId of ["owner", "outsider"]) {
            const keyHash = await hashOf(bytesOf(userId));
            await post(userId, "/agents", { keyHash, name: "Laptop" });
        }
        const robotsOf = async (key: string): Promise<AgentRobotsOut> =>
            (
                await as("nobody").request(
                    "/api/agent/robots",
                    { headers: { Authorization: `Bearer ${key}` } },
                    { ...env, OWNER_USER_ID: "owner" }
                )
            ).json();
        expect((await robotsOf("owner")).robots).toMatchObject([
            { id: "reefscape", openComments: 2 },
            { id: "played", openComments: 0 }
        ]);
        expect((await robotsOf("outsider")).robots).toEqual([]);
    });

    it("has articles beside it, searched by any words in a section", async () => {
        const search = async (q: string) => {
            const response = await as("nobody").request(
                `/api/articles/search?q=${encodeURIComponent(q)}`,
                {},
                env
            );
            return (await response.json<ArticleHitsOut>()).hits;
        };
        expect(await search("Brass spins")).toMatchObject([
            { topic: "2910-2025", section: "weight" }
        ]);
        expect(await search("tightening")).toContainEqual(
            expect.objectContaining({ topic: "elevator", section: "tension" })
        );
        expect(await search("brass zzz")).toEqual([]);
        expect(await search(" ")).toEqual([]);
    });

    it("has articles beside it, whose comments an admin's agent answers by changing them", async () => {
        const app = (accessLevel: AccessLevel) =>
            createTestApp({ userId: "owner", accessLevel });
        const comments = "/api/designs/articles/comments";
        const comment = {
            file: "elevator#tension",
            quote: "Rope",
            text: "Say why",
            parts: []
        };
        const send = (level: AccessLevel, said: object) =>
            app(level).request(comments, jsonRequest("POST", said), env);
        expect((await send(AccessLevel.USER, comment)).status).toBe(403);
        const gone = { ...comment, file: "elevator#nowhere" };
        expect((await send(AccessLevel.ADMIN, gone)).status).toBe(409);
        expect((await send(AccessLevel.ADMIN, comment)).status).toBe(200);

        for (const userId of ["owner", "outsider"]) {
            const keyHash = await hashOf(bytesOf(userId));
            await post(userId, "/agents", { keyHash, name: "Laptop" });
        }
        const use = async (key: string, name: string, given: object) => {
            const response = await as("nobody").request(
                "/api/agent/mcp",
                {
                    ...jsonRequest("POST", {
                        jsonrpc: "2.0",
                        id: 1,
                        method: "tools/call",
                        params: { name, arguments: given }
                    }),
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${key}`
                    }
                },
                { ...env, OWNER_USER_ID: "owner" }
            );
            const { result } = await response.json<{
                result: { isError?: true; content: [{ text: string }] };
            }>();
            return { isError: result.isError, text: result.content[0].text };
        };
        const { found } = JSON.parse(
            (await use("owner", "wait_for_comments", { robot: "articles" }))
                .text
        ) as { found: DesignCommentsOut[] };
        const [asked] = found[0].comments;
        expect(asked.quote).toBe("Rope");
        const onTitle = { ...comment, file: "elevator#intro" };
        expect((await send(AccessLevel.ADMIN, onTitle)).status).toBe(200);
        const onFrontPage = { ...comment, file: "wiki#intro" };
        expect((await send(AccessLevel.ADMIN, onFrontPage)).status).toBe(200);

        const file = await use("owner", "read_article", {
            topic: "elevator",
            isForEditing: true
        });
        const { version, title } = JSON.parse(file.text) as Article;
        const change = {
            topic: "elevator",
            base: version,
            edits: [{ old: `"${title}"`, new: '"Lifts"' }],
            note: "A better title",
            comment: asked.id
        };
        expect((await use("outsider", "publish_article", change)).isError).toBe(
            true
        );
        const unsound = {
            ...change,
            edits: [{ old: '"tension"', new: '"x"' }]
        };
        expect((await use("owner", "publish_article", unsound)).text).toContain(
            "none can go: tension"
        );
        expect(
            (await use("owner", "publish_article", change)).isError
        ).toBeUndefined();
        const late = await use("owner", "publish_article", change);
        expect(late.text).toContain("changed since");

        const read = async (): Promise<Article> =>
            (await get("/articles/elevator")).json();
        expect(await read()).toMatchObject({
            version: version + 1,
            title: "Lifts"
        });
        const { changes } = await (
            await app(AccessLevel.ADMIN).request(
                "/api/articles/elevator/changes",
                {},
                env
            )
        ).json<ArticleChangesOut>();
        expect(changes).toMatchObject([
            { number: version + 1, commentId: asked.id, by: "ai" }
        ]);
        const undo = (level: AccessLevel) =>
            app(level).request(
                "/api/articles/elevator/undo",
                jsonRequest("POST", { number: version + 1 }),
                env
            );
        expect((await undo(AccessLevel.USER)).status).toBe(403);
        expect((await undo(AccessLevel.ADMIN)).status).toBe(200);
        expect(await read()).toMatchObject({ version: version + 2, title });
    });

    it("has articles an admin marks, whose green no agent changes unasked", async () => {
        const admin = createTestApp({
            userId: "owner",
            accessLevel: AccessLevel.ADMIN
        });
        const { version, intro }: Article = await (
            await get("/articles/elevator")
        ).json();
        const put = async (path: string, body: object) => {
            const url = `/api/articles/elevator/${path}`;
            const response = await admin.request(
                url,
                jsonRequest("PUT", body),
                env
            );
            return response.json<ReviewedPiece[]>();
        };
        const mark = (target: string, mark: string | null, at = version) =>
            put("mark", { version: at, target, mark });
        const on = (pieces: ReviewedPiece[], id: string) =>
            pieces.find((piece) => piece.id === id);
        const green = async () => {
            const found: GreenPiecesOut = await (
                await get("/articles/green")
            ).json();
            return found.green.elevator ?? [];
        };

        const user = createTestApp({
            userId: "outsider",
            accessLevel: AccessLevel.USER
        });
        const refused = await user.request(
            "/api/articles/elevator/mark",
            jsonRequest("PUT", { version, target: "intro", mark: "green" }),
            env
        );
        expect(refused.status).toBe(403);
        const hidden = await user.request("/api/articles/reviews", {}, env);
        expect(hidden.status).toBe(403);

        await mark("tension", "yellow");
        const marked = await mark("*", "green");
        expect(on(marked, "tension")).toMatchObject({
            mark: "yellow",
            isOwn: true
        });
        expect(on(marked, "intro")).toMatchObject({
            mark: "green",
            isOwn: false
        });
        expect(await green()).toContain("intro");
        expect(await green()).not.toContain("tension");

        const keyHash = await hashOf(bytesOf("owner"));
        await post("owner", "/agents", { keyHash, name: "Laptop" });
        const publish = async (given: object) => {
            const params = {
                name: "publish_article",
                arguments: {
                    topic: "elevator",
                    base: version,
                    edits: [{ old: intro, new: "Changed" }],
                    note: "Shorter",
                    ...given
                }
            };
            const response = await as("nobody").request(
                "/api/agent/mcp",
                {
                    ...jsonRequest("POST", {
                        jsonrpc: "2.0",
                        id: 1,
                        method: "tools/call",
                        params
                    }),
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: "Bearer owner"
                    }
                },
                { ...env, OWNER_USER_ID: "owner" }
            );
            return response.text();
        };
        expect(await publish({})).toContain("marked green: intro.");
        expect(await publish({ green: "asked" })).not.toContain("isError");

        const now = version + 1;
        const { reviews }: ArticleReviewsOut = await (
            await admin.request("/api/articles/reviews", {}, env)
        ).json();
        expect(on(reviews.elevator!, "intro")).toMatchObject({
            mark: "green",
            since: "changed"
        });
        const since = await admin.request(
            "/api/articles/elevator/since?piece=intro",
            {},
            env
        );
        expect(await since.json()).toMatchObject({
            before: { intro },
            after: { intro: "Changed" }
        });
        const kept = await put("seen", { version: now, piece: "intro" });
        expect(on(kept, "intro")).not.toHaveProperty("since");
        const cleared = await mark("*", null, now);
        expect(on(cleared, "intro")).toEqual({ id: "intro" });
        expect(on(cleared, "tension")?.mark).toBe("yellow");
    });

    it("has checks an admin marks and comments on, with all that each says", async () => {
        const admin = createTestApp({
            userId: "owner",
            accessLevel: AccessLevel.ADMIN
        });
        const user = createTestApp({
            userId: "outsider",
            accessLevel: AccessLevel.USER
        });
        const path = "/api/articles/checks";
        expect((await user.request(path, {}, env)).status).toBe(403);
        const { version, checks }: ChecksOut = await (
            await admin.request(path, {}, env)
        ).json();
        // One whose words can't be read would never be reviewed
        const unread = checks.filter(
            ({ findings }) =>
                !findings.length ||
                findings.some(
                    ({ severity, message }) =>
                        !["error", "warning", "consideration"].includes(
                            severity
                        ) || /^(\[[^\]]*\])?$/.test(message)
                )
        );
        expect(unread.map(({ id }) => id)).toEqual([]);
        expect(checks.find(({ id }) => id === "single-screw")).toMatchObject({
            findings: [{ severity: "warning", fix: "Add a second screw." }]
        });

        const mark = (app: typeof admin, at: number) =>
            app.request(
                `${path}/mark`,
                jsonRequest("PUT", {
                    version: at,
                    target: "single-screw",
                    mark: "red"
                }),
                env
            );
        expect((await mark(user, version)).status).toBe(403);
        expect((await mark(admin, version + 1)).status).toBe(409);
        const marked: ReviewedPiece[] = await (
            await mark(admin, version)
        ).json();
        expect(marked.filter((each) => each.mark)).toMatchObject([
            { id: "single-screw", mark: "red" }
        ]);

        const commented = await admin.request(
            "/api/designs/articles/comments",
            jsonRequest("POST", {
                file: "checks#guide:plates",
                text: "Too long",
                type: "note",
                parts: []
            }),
            env
        );
        expect(commented.ok).toBe(true);
    });

    it("serves only the files it names", async () => {
        const picture = await get(
            `/designs/reefscape/picture/${manifest.picture}`
        );
        expect(new Uint8Array(await picture.arrayBuffer())).toEqual(PICTURE);
        const other = "d".repeat(64);
        assets[exampleFilePath(other)] = new Response("{}");
        expect((await get(`/designs/reefscape/files/${other}`)).status).toBe(
            404
        );
    });

    it("is missing, not an error, from a build without any", async () => {
        delete assets[EXAMPLES_PATH];
        const { examples }: DesignsOut = await (await get("/designs")).json();
        expect(examples).toEqual([]);
        expect((await get("/designs/reefscape")).status).toBe(404);
    });
});

describe("what's read in Aster", () => {
    const KEPT = "private, max-age=31536000, immutable";
    const comment = { file: "Robot.yaml", text: "Move it", parts: ["Plate"] };

    /** What someone's own reads are kept under now. */
    async function versionFor(userId: string, accessLevel = AccessLevel.USER) {
        const app = createTestApp({ userId, accessLevel });
        const response = await app.request("/api/reader-versions", {}, env);
        expect(response.headers.get("Cache-Control")).toBe("private, no-store");
        return readerVersion(await response.json());
    }

    async function read(userId: string, path: string, version: string) {
        const response = await createTestApp({
            userId,
            accessLevel: AccessLevel.USER
        }).request(`/api${path}?v=build.${version}`, {}, env);
        return {
            status: response.status,
            cached: response.headers.get("Cache-Control")
        };
    }

    it("is kept for good by whoever is on the team, under their version alone", async () => {
        const { id, uploadKey } = await create();
        await publish(uploadKey);
        const mine = await versionFor("member");
        const own = await addOwnArticle("member");
        for (const path of [
            `/designs/${id}`,
            `/designs/${id}/comments`,
            `/designs/${id}/versions`,
            `/designs/${id}/versions/1`,
            `/designs/${id}/proposals`,
            `/articles/${own}`,
            "/articles",
            "/team-setups"
        ]) {
            const now = await versionFor("member");
            expect(await read("member", path, now), path).toEqual({
                status: 200,
                cached: KEPT
            });
            // One that's over, a teammate's and one yet to come
            const others = [mine, await versionFor("maker"), `${now}1`, ""];
            for (const other of others) {
                expect(await read("member", path, other), path).toEqual({
                    status: 200,
                    cached: "private, no-store"
                });
            }
        }
    });

    it("is never kept by a visitor, whose browser can't be told it's private now", async () => {
        const { id, uploadKey } = await create();
        await publish(uploadKey);
        await settings("maker", id, { isPublic: true });
        const path = `/designs/${id}`;
        const theirs = await versionFor("outsider");
        expect(await read("outsider", path, theirs)).toEqual({
            status: 200,
            cached: "private, no-store"
        });
        await settings("maker", id, { isPublic: false });
        expect((await read("outsider", path, theirs)).status).toBe(404);
    });

    it("isn't asked for as before by someone who has left the team, or joined one", async () => {
        const before = await versionFor("member");
        await db.delete(teamMembers).where(eq(teamMembers.userId, "member"));
        const left = await versionFor("member");
        expect(left).not.toBe(before);
        await seedTeam("team-b", { member: TeamRole.MEMBER });
        const joined = await versionFor("member");
        expect([before, left]).not.toContain(joined);
    });

    it("differs for a reader who becomes the wiki's admin", async () => {
        expect(await versionFor("member", AccessLevel.ADMIN)).not.toBe(
            await versionFor("member")
        );
    });

    it("is read again after anything the team changes, and after nothing another team does", async () => {
        await seedTeam("team-b", { stranger: TeamRole.ADMIN });
        const { id, uploadKey } = await create();
        const article = await addOwnArticle("maker");
        const path = `/designs/${id}`;
        const changes: Record<string, () => unknown> = {
            publish: () => publish(uploadKey),
            comment: () => post("maker", `${path}/comments`, comment),
            reply: async () => {
                const [{ id: to }] = await commentsFor("maker", id);
                return post("maker", `${path}/comments/${to}`, { text: "No" });
            },
            settings: () => settings("maker", id, { name: "Renamed" }),
            "version's name": () =>
                as("maker").request(
                    `/api${path}/versions/1`,
                    jsonRequest("PUT", { name: "First" }),
                    env
                ),
            setup: () =>
                as("maker").request(
                    "/api/team-setups",
                    jsonRequest("PUT", {
                        teamId: TEAM,
                        setup: { tools: [TeamTool.LASER] }
                    }),
                    env
                ),
            "article's comment": () =>
                post("maker", `/designs/${article}/comments`, {
                    ...comment,
                    file: `${article}#layout`
                }),
            "someone's role": () =>
                db
                    .update(teamMembers)
                    .set({ role: TeamRole.ADMIN })
                    .where(eq(teamMembers.userId, "maker")),
            "someone's name": () =>
                db
                    .insert(designCommenters)
                    .values({ userId: "maker", name: "Ada" }),
            workspace: () =>
                post("member", `${path}/proposals`, { name: "Intake" }),
            "name of who made it": () =>
                db
                    .insert(designCommenters)
                    .values({ userId: "member", name: "Sam" })
        };
        const stranger = await versionFor("stranger");
        for (const [name, change] of Object.entries(changes)) {
            const before = await versionFor("member");
            const response = await change();
            if (response instanceof Response) {
                expect(response.ok, name).toBe(true);
            }
            expect(await versionFor("member"), name).not.toBe(before);
        }
        expect(await versionFor("stranger")).toBe(stranger);

        const before = await versionFor("member");
        await as("admin").request(`/api${path}`, { method: "DELETE" }, env);
        expect(await versionFor("member")).not.toBe(before);
    });

    // A change to one without them would never be seen by whoever had read it
    it("is on tables that all raise a version as they change", async () => {
        const { results } = await env.DB.prepare(
            "SELECT name FROM sqlite_master WHERE type = 'trigger'"
        ).all<{ name: string }>();
        const triggers = results.map(({ name }) => name);
        const tables = [
            ...Object.values(asterSchema),
            teamMembers,
            teamInvitedMembers,
            teamInvites,
            teamFavorites,
            teamRecentInserts,
            savedParts,
            recentInserts
        ].map(getTableName);
        const missing = tables.flatMap((table) =>
            ["insert", "update", "delete"]
                .map((change) => `${table}_${change}_version`)
                .filter((name) => !triggers.includes(name))
        );
        expect(missing).toEqual([
            // Only ever asked for by the tab that does it
            "design_jobs_insert_version",
            "design_jobs_update_version",
            "design_jobs_delete_version"
        ]);
    });

    it("keeps Aster's own articles for everyone, under no version but the wiki's own", async () => {
        const admin = createTestApp({ userId: "admin" });
        const visitor = createTestApp({ signedIn: false });
        const wiki = async () => {
            const response = await visitor.request(
                "/api/reader-versions",
                {},
                env
            );
            return Number(wikiVersion(await response.json()));
        };
        const cached = async (version: number) => {
            const response = await visitor.request(
                `/api/articles/frames?v=build.${version}`,
                {},
                env
            );
            expect(response.status).toBe(200);
            return response.headers.get("Cache-Control");
        };
        expect(await cached(0)).toBe("public, max-age=31536000, immutable");
        // Or anyone could have the next one's readers given this one
        expect(await cached(1)).toBe("private, no-store");
        const { version }: Article = await (
            await admin.request("/api/articles/frames", {}, env)
        ).json();
        const marked = await admin.request(
            "/api/articles/frames/mark",
            jsonRequest("PUT", { version, target: "*", mark: "green" }),
            env
        );
        expect(marked.status).toBe(200);
        const raised = await wiki();
        // The time, as one that came up again would be given what was kept under it
        expect(raised).toBeGreaterThan(Date.now() - 60_000);
        expect(await cached(raised)).toBe(
            "public, max-age=31536000, immutable"
        );
        expect(await cached(0)).toBe("private, no-store");
    });

    it("has its new version pushed to the team's open pages, and nobody else's", async () => {
        const listen = async (userId: string) => {
            const response = await as(userId).request(
                // What a client says of itself isn't believed
                "/api/push?reader&user=maker",
                { headers: { Upgrade: "websocket" } },
                env
            );
            const socket = response.webSocket!;
            socket.accept();
            const heard: PushMessage[] = [];
            socket.addEventListener("message", ({ data }) => {
                heard.push(JSON.parse(data as string) as PushMessage);
            });
            return heard;
        };
        const member = await listen("member");
        const outsider = await listen("outsider");
        await create();
        await vi.waitFor(() =>
            expect(member).toContainEqual({
                type: PushType.CACHE_VERSION,
                scope: `team:${TEAM}`,
                version: expect.any(Number) as number
            })
        );
        expect(
            outsider.filter(
                (each) => "scope" in each && each.scope === `team:${TEAM}`
            )
        ).toEqual([]);
    });
});

/** Adds the team an article with one section, and gives its id. */
async function addOwnArticle(userId: string): Promise<string> {
    const response = await post(userId, "/articles", {
        teamId: TEAM,
        content: JSON.stringify({
            title: "Ours",
            intro: "How we do it",
            sections: [{ id: "layout", title: "Layout", text: ["As it is"] }],
            links: []
        })
    });
    expect(response.status).toBe(200);
    return (await response.json<NewArticleOut>()).id;
}

describe("a team's own article", () => {
    const content = (title: string, sections = ["layout"]) =>
        JSON.stringify({
            title,
            intro: "What we do",
            sections: sections.map((id) => ({
                id,
                title: "Layout",
                text: ["Zebra wood"]
            })),
            links: []
        });
    const send = (userId: string, method: string, path: string, body = {}) =>
        as(userId).request(`/api${path}`, jsonRequest(method, body), env);
    const add = async (userId = "maker", teamId: string | undefined = TEAM) => {
        const given = { teamId, content: content("Our intakes") };
        const response = await send(userId, "POST", "/articles", given);
        expect(response.status).toBe(200);
        return (await response.json<NewArticleOut>()).id;
    };
    const list = async (userId: string) => {
        const response = await as(userId).request("/api/articles", {}, env);
        return response.json<ArticlesOut>();
    };

    it("has the picture of the robot it shows, but not of another team's", async () => {
        const manifest = {
            documents: [],
            picture: "c".repeat(64),
            parts: 3,
            massGrams: 100,
            isMassPartial: false,
            units: "in"
        };
        assets[EXAMPLES_PATH] = Response.json([
            { id: "reefscape", name: "Reefscape robot", manifest }
        ]);
        const { id: ours, uploadKey } = await create();
        const { picture } = await publish(uploadKey);
        const showing = (robot: string) =>
            JSON.stringify({
                title: robot,
                intro: "What we do",
                sections: [
                    {
                        id: "layout",
                        title: "Layout",
                        text: ["Words"],
                        examples: [
                            { title: "All", text: "Of it", model: { robot } }
                        ]
                    }
                ],
                links: []
            });
        const picturesOf = async (userId: string, teamId?: string) => {
            for (const robot of ["reefscape", ours]) {
                const added = await post(userId, "/articles", {
                    teamId,
                    content: showing(robot)
                });
                expect(added.status).toBe(200);
            }
            const { mine }: ArticlesOut = await (
                await as(userId).request("/api/articles", {}, env)
            ).json();
            return Object.fromEntries(
                mine!.map(({ title, picture }) => [title, picture])
            );
        };
        const example = `/api/designs/reefscape/picture/${manifest.picture}`;
        expect(await picturesOf("maker", TEAM)).toEqual({
            reefscape: example,
            [ours]: `/api/designs/${ours}/picture/${picture}`
        });
        expect(await picturesOf("outsider")).toEqual({ reefscape: example });
    });

    it("is seen only by the team, wherever articles are read", async () => {
        const id = await add();
        const comment = {
            file: `${id}#layout`,
            text: "Why wood?",
            parts: []
        };
        const comments = `/designs/${id}/comments`;
        const statusFor = async (userId: string) => {
            const get = (path: string) =>
                as(userId).request(`/api${path}`, {}, env);
            const found = await get("/articles/search?q=zebra");
            return {
                read: (await get(`/articles/${id}`)).status,
                changes: (await get(`/articles/${id}/changes`)).status,
                comments: (await get(comments)).status,
                comment: (await send(userId, "POST", comments, comment)).status,
                replace: (
                    await send(userId, "PUT", `/articles/${id}`, {
                        base: 1,
                        content: content("Theirs")
                    })
                ).status,
                hits: (await found.json<ArticleHitsOut>()).hits.length,
                mine: (await list(userId)).mine?.length
            };
        };
        expect(await statusFor("outsider")).toEqual({
            read: 404,
            changes: 404,
            comments: 404,
            comment: 404,
            replace: 404,
            hits: 0,
            mine: 0
        });
        expect(await statusFor("member")).toEqual({
            read: 200,
            changes: 200,
            comments: 200,
            comment: 200,
            replace: 200,
            hits: 1,
            mine: 1
        });
        const { articles } = await list("member");
        expect(articles.map(({ topic }) => topic)).not.toContain(id);

        const visitor = createTestApp({ signedIn: false, userId: "member" });
        const read = await visitor.request(`/api/articles/${id}`, {}, env);
        expect(read.status).toBe(401);
        const seen = await visitor.request("/api/articles", {}, env);
        expect(await seen.json()).not.toHaveProperty("mine");
        expect(
            (
                await send("outsider", "POST", "/articles", {
                    teamId: TEAM,
                    content: content("Theirs")
                })
            ).status
        ).toBe(403);
    });

    it("is changed by anyone on the team, which can be undone, and deleted by whoever added it", async () => {
        const id = await add();
        const path = `/articles/${id}`;
        const replace = (base: number) =>
            send("member", "PUT", path, {
                base,
                // Unlike Aster's own, a section can go
                content: content("Our arms", ["pivot"])
            });
        expect((await replace(1)).status).toBe(200);
        expect((await replace(1)).status).toBe(409);
        const unsound = { base: 2, content: "{}" };
        expect((await send("member", "PUT", path, unsound)).status).toBe(400);
        const title = async () =>
            (await list("maker")).mine?.map(({ title }) => title);
        expect(await title()).toEqual(["Our arms"]);
        const undo = { number: 2 };
        const undone = await send("maker", "POST", `${path}/undo`, undo);
        expect(await undone.json()).toMatchObject({ version: 3 });
        expect(await title()).toEqual(["Our intakes"]);

        expect((await send("member", "DELETE", path)).status).toBe(403);
        expect((await send("maker", "DELETE", path)).status).toBe(204);
        expect(await title()).toEqual([]);
    });

    it("is added and answered by a connected agent", async () => {
        const use = async (name: string, given: object) => {
            const response = await as("nobody").request(
                "/api/agent/mcp",
                {
                    ...jsonRequest("POST", {
                        jsonrpc: "2.0",
                        id: 1,
                        method: "tools/call",
                        params: { name, arguments: given }
                    }),
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: "Bearer member"
                    }
                },
                env
            );
            const { result } = await response.json<{
                result: { content: [{ text: string }] };
            }>();
            return result.content[0].text;
        };
        const keyHash = await hashOf(bytesOf("member"));
        await send("member", "POST", "/agents", { keyHash, name: "Laptop" });
        const { topic } = JSON.parse(
            await use("add_article", { content: content("Our intakes") })
        ) as { topic: string };
        await send("maker", "POST", `/designs/${topic}/comments`, {
            file: `${topic}#layout`,
            text: "Say why",
            parts: []
        });
        const robots = JSON.parse(
            await use("list_robots", {})
        ) as AgentRobotsOut;
        expect(robots.teamArticles).toMatchObject([
            { id: topic, name: "Our intakes", openComments: 1 }
        ]);
        const { comments } = JSON.parse(
            await use("read_comments", { robot: topic })
        ) as DesignCommentsOut;
        const changed = await use("publish_article", {
            topic,
            base: 1,
            edits: [{ old: "Zebra wood", new: "Zebra wood, as it's light" }],
            note: "Says why",
            comment: comments[0].id
        });
        expect(JSON.parse(changed)).toMatchObject({ version: 2 });
        expect(await use("read_article", { topic })).toContain("it's light");
    });
});

describe("a team's setup", () => {
    const send = (userId: string, method: string, path: string, body = {}) =>
        as(userId).request(`/api${path}`, jsonRequest(method, body), env);
    const setupsOf = async (userId: string) => {
        const response = await as(userId).request("/api/team-setups", {}, env);
        return (await response.json<TeamSetupsOut>()).setups;
    };
    const addPdf = async (userId: string) => {
        const query = new URLSearchParams({
            teamId: TEAM,
            title: "Binder",
            name: "binder.pdf"
        });
        const response = await as(userId).request(
            `/api/team-references/file?${query}`,
            {
                method: "POST",
                body: "%PDF",
                headers: {
                    "Content-Type": "application/pdf",
                    "Content-Length": "4"
                }
            },
            env
        );
        expect(response.status).toBe(200);
        return (await response.json<NewReferenceOut>()).id;
    };

    it("is changed by anyone on the team a part at a time, and seen by nobody else", async () => {
        const save = (userId: string, setup: TeamSetupIn["setup"]) =>
            send(userId, "PUT", "/team-setups", { teamId: TEAM, setup });
        await save("maker", { tools: [TeamTool.LATHE], motors: "Kraken X60" });
        await save("member", { motors: "", materials: "1/8 in sheet" });
        expect(await setupsOf("maker")).toMatchObject([
            {
                teamId: TEAM,
                setup: { tools: [TeamTool.LATHE], materials: "1/8 in sheet" }
            }
        ]);
        expect((await setupsOf("maker"))[0].setup.motors).toBeUndefined();
        expect((await save("outsider", { motors: "None" })).status).toBe(403);
        expect(await setupsOf("outsider")).toEqual([]);
    });

    it("needs no team, and then is its maker's alone", async () => {
        const given = { setup: { motors: "NEO" } };
        expect((await send("outsider", "PUT", "/team-setups", given)).ok).toBe(
            true
        );
        const [own] = await setupsOf("outsider");
        expect(own).toMatchObject(given);
        expect(own.team).toBeUndefined();
    });

    it("has references that only the team opens, and that go with their files", async () => {
        const id = await addPdf("maker");
        const open = (userId: string, kind: string) =>
            as(userId).request(`/api/team-references/${id}/${kind}`, {}, env);
        const put = (userId: string) =>
            as(userId).request(
                `/api/team-references/${id}/text`,
                { method: "PUT", body: "Ratio 8:1" },
                env
            );
        expect((await put("member")).status).toBe(403);
        expect((await put("maker")).status).toBe(204);
        expect(await (await open("member", "file")).text()).toBe("%PDF");
        expect(await (await open("member", "text")).text()).toBe("Ratio 8:1");
        expect((await open("outsider", "file")).status).toBe(404);

        const remove = (userId: string) =>
            send(userId, "DELETE", `/team-references/${id}`);
        expect((await remove("outsider")).status).toBe(404);
        expect((await remove("member")).status).toBe(403);
        expect((await remove("maker")).status).toBe(204);
        const left = await env.BLOB.list({ prefix: `team-references/${id}/` });
        expect(left.objects).toEqual([]);
    });

    it("refuses a file that isn't a PDF or a picture, and a link that isn't to a website", async () => {
        const html = await as("maker").request(
            `/api/team-references/file?teamId=${TEAM}&title=Page&name=a.html`,
            {
                method: "POST",
                body: "<b>",
                headers: { "Content-Type": "text/html", "Content-Length": "3" }
            },
            env
        );
        expect(html.status).toBe(400);
        const script = { teamId: TEAM, title: "Link", url: "javascript:1" };
        const link = await send("maker", "POST", "/team-references", script);
        expect(link.status).toBe(400);
    });

    it("is read, added to and searched by a connected agent, for its person's team alone", async () => {
        const id = await addPdf("maker");
        await as("maker").request(
            `/api/team-references/${id}/text`,
            { method: "PUT", body: "Cover\fThe elevator runs 8:1\fClimber" },
            env
        );
        await send("maker", "PUT", "/team-setups", {
            teamId: TEAM,
            setup: { tools: [TeamTool.ROUTER] }
        });
        for (const userId of ["member", "outsider"]) {
            const keyHash = await hashOf(bytesOf(userId));
            await send(userId, "POST", "/agents", { keyHash, name: "Laptop" });
        }
        const ask = async (key: string, name: string, given: object) => {
            const response = await as("nobody").request(
                "/api/agent/mcp",
                {
                    ...jsonRequest("POST", {
                        jsonrpc: "2.0",
                        id: 1,
                        method: "tools/call",
                        params: { name, arguments: given }
                    }),
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${key}`
                    }
                },
                env
            );
            const { result } = await response.json<{
                result: { content: [{ text: string }]; isError?: boolean };
            }>();
            return result;
        };
        const answer = async (name: string, given: object) =>
            JSON.parse(
                (await ask("member", name, given)).content[0].text
            ) as unknown;

        expect(
            await answer("save_team_setup", { setup: { motors: "Kraken X60" } })
        ).toEqual({ tools: [TeamTool.ROUTER], motors: "Kraken X60" });
        await answer("add_reference", { title: "Notes", text: "Belts slip" });
        const { teams } = (await answer("read_team", {})) as AgentTeamsOut;
        expect(teams).toMatchObject([
            {
                teamId: TEAM,
                settings: { format: 1, allow: ["pocketed"] },
                references: [
                    { title: "Notes", hasText: true },
                    { title: "Binder", hasText: true }
                ]
            }
        ]);
        expect(teams[0].notSaid).toContain("materials");
        expect(teams[0].notSaid).not.toContain("motors");

        expect(
            await answer("read_reference", { id, words: "elevator 8:1" })
        ).toMatchObject({ pages: 3, found: [{ page: 2 }] });
        const page = await ask("member", "read_reference", { id, page: 2 });
        expect(page.content[0].text).toContain("runs 8:1");
        expect(page.content[0].text).not.toContain("Cover");
        expect((await ask("outsider", "read_reference", { id })).isError).toBe(
            true
        );
    });
});

describe("a past robot", () => {
    it("has the season its team says it played, and links only to websites", async () => {
        const { id } = await create();
        const save = (by: string, record: object) =>
            as(by).request(
                `/api/designs/${id}/record`,
                jsonRequest("PUT", record),
                env
            );
        const record = { season: 2023, builtBy: 9999, cadUrl: "https://a.com" };
        expect((await save("member", record)).status).toBe(403);
        expect((await save("maker", { ...record, builtBy: 0 })).status).toBe(
            400
        );
        for (const cadUrl of ["javascript:alert(1)", "http://a.com"]) {
            expect((await save("maker", { ...record, cadUrl })).status).toBe(
                400
            );
        }
        const saved = await save("maker", record);
        expect(await saved.json()).toMatchObject({ record });
        expect(loggedEvents()).toContainEqual(
            expect.objectContaining({ type: EventType.ASTER_RECORD })
        );
    });
});

describe("receiving a robot from a CAD program", () => {
    const ID = "3f0e8a52-7c1b-4f7e-9a5d-2b6c1d0e4f33";
    const send = (userId: string, method: string, path = "", body?: BodyInit) =>
        as(userId).request(
            `/api/cad-transfer/${ID}${path}`,
            {
                method,
                body,
                headers: body ? { "Content-Length": "4" } : undefined
            },
            env
        );
    const state = async () => (await send("panel", "GET")).json();

    it("takes a file only once someone asked for it, and hands it to them alone", async () => {
        const first = "/pieces/0?pieces=2";
        expect((await send("panel", "PUT", first, "ab12")).status).toBe(404);
        expect(await state()).toEqual({ isClaimed: false });

        expect((await send("maker", "POST", "/claim")).status).toBe(200);
        expect((await send("other", "POST", "/claim")).status).toBe(403);
        await send("panel", "PUT", first, "ab12");
        expect(await state()).toEqual({ isClaimed: true });
        await send("panel", "PUT", "/pieces/1?pieces=2", "cd34");
        expect(await state()).toEqual({ isClaimed: true, pieces: 2 });

        expect((await send("other", "GET", "/pieces/0")).status).toBe(403);
        expect(await (await send("maker", "GET", "/pieces/1")).text()).toBe(
            "cd34"
        );
        expect((await send("other", "DELETE")).status).toBe(403);
        await send("maker", "DELETE");
        expect(await state()).toEqual({ isClaimed: false });
    });

    it("deletes what nobody came back for after a day", async () => {
        await send("maker", "POST", "/claim");
        await deleteStaleTransfers(env.BLOB);
        expect(await state()).toEqual({ isClaimed: true });
        const day = 24 * 60 * 60 * 1000;
        await deleteStaleTransfers(env.BLOB, Date.now() + day + 1000);
        expect(await state()).toEqual({ isClaimed: false });
    });
});

describe("importing from Onshape", () => {
    afterEach(() => vi.restoreAllMocks());

    const ID = "0123456789abcdef01234567";
    const assembly = {
        documentId: ID,
        instanceType: "w",
        instanceId: ID,
        elementId: ID
    };
    const start = (body: object) =>
        createTestApp().request(
            "/api/aster-import",
            jsonRequest("POST", body),
            env
        );
    const translation = (requestState: OnshapeTranslationState) => ({
        id: "tr",
        requestState,
        documentId: ID,
        resultExternalDataIds: ["file"]
    });

    it("exports the assembly, then hands over its file", async () => {
        const begin = vi
            .spyOn(TranslationEndpoints, "startStepExport")
            .mockResolvedValue(translation(OnshapeTranslationState.ACTIVE));
        expect(await (await start(assembly)).json()).toEqual({
            translationId: "tr"
        });
        expect(begin.mock.calls[0].slice(1, 3)).toEqual([
            assembly,
            ElementType.ASSEMBLY
        ]);

        const look = vi
            .spyOn(TranslationEndpoints, "getTranslation")
            .mockResolvedValue(translation(OnshapeTranslationState.ACTIVE));
        const get = (path: string) =>
            createTestApp().request(`/api/aster-import/tr${path}`, {}, env);
        expect((await get("/file")).status).toBe(409);
        look.mockResolvedValue(translation(OnshapeTranslationState.DONE));
        vi.spyOn(
            TranslationEndpoints,
            "downloadExternalData"
        ).mockResolvedValue(new Response("ISO-10303-21;"));
        expect(await (await get("")).json()).toEqual({ state: "done" });
        expect(await (await get("/file")).text()).toBe("ISO-10303-21;");
    });

    it("says so when the link isn't to an assembly", async () => {
        vi.spyOn(TranslationEndpoints, "startStepExport").mockRejectedValue(
            new OnshapeApiError("Not found", 404)
        );
        const response = await start(assembly);
        expect(response.status).toBe(400);
        expect(await response.json()).toMatchObject({
            message: "Onshape has no assembly at that link that you can open."
        });
    });
});

it("says which robots were imported, and counts one as an import once", async () => {
    const { id, uploadKey } = await create();
    await publish(uploadKey, "scene", { isImported: true });
    await publish(uploadKey, "scene two", { isImported: true });
    const response = await as("maker").request(`/api/designs/${id}`, {}, env);
    const { published }: DesignOut = await response.json();
    expect(published?.isImported).toBe(true);
    expect(loggedEvents().map(({ type }) => type)).toEqual([
        EventType.ASTER_IMPORT,
        EventType.ASTER_PUBLISH
    ]);
});

it("lists the plugin for anyone to install, at the site they asked", async () => {
    const list = () =>
        createTestApp({}).request(
            `https://app.test${PLUGIN_MARKETPLACE_PATH}`,
            {},
            env
        );
    expect((await list()).status).toBe(404);
    assets[PLUGIN_RELEASE_PATH] = Response.json({ version: "abc" });
    const listed = await list();
    delete assets[PLUGIN_RELEASE_PATH];
    // Installs hold these, so a change here strands them
    expect(await listed.json()).toMatchObject({
        name: "frcdesign",
        plugins: [
            {
                name: "frcdesign",
                version: "abc",
                source: {
                    source: "archive",
                    url: "https://app.test/agent-plugin/frcdesign.zip"
                }
            }
        ]
    });
});
