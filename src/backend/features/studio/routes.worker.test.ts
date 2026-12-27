import { env as bindings } from "cloudflare:workers";
import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
    createTestApp,
    jsonRequest,
    loggedEvents
} from "../../../__test_utils__";
import { getDb } from "../../db/client";
import { teamMembers, teams } from "../../db/schema";
import { EventType } from "../analytics/usage";
import { Program, TeamRole } from "../teams/contract";
import { AGENT_KEY_DAYS, type AgentsOut } from "../agents/contract";
import { agentKeys } from "../agents/schema";
import {
    type AgentRobotsOut,
    exampleFilePath,
    EXAMPLES_PATH,
    type MissingFilesOut,
    type StudioCommentsOut,
    type StudioManifest,
    type StudioOut,
    type StudiosOut,
    type UploadKeyOut
} from "./contract";
import { listFiles } from "./files";
import { studioCommentMessages, studios } from "./schema";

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

async function create(userId = "maker", teamId = TEAM): Promise<UploadKeyOut> {
    const response = await as(userId).request(
        "/api/studios",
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
        `/api/studio-upload/${path}`,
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

async function publish(key: string, scene = "scene"): Promise<StudioManifest> {
    const manifest: StudioManifest = {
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
    const response = await upload(
        key,
        "POST",
        "publish",
        JSON.stringify(manifest)
    );
    expect(response.status).toBe(200);
    return manifest;
}

const status = async (userId: string, path: string) =>
    (await as(userId).request(`/api${path}`, {}, env)).status;

const settings = (userId: string, id: string, body: object) =>
    as(userId).request(
        `/api/studios/${id}/settings`,
        jsonRequest("POST", body),
        env
    );

beforeEach(async () => {
    await seedTeam(TEAM, {
        admin: TeamRole.ADMIN,
        maker: TeamRole.MEMBER,
        member: TeamRole.MEMBER
    });
});

describe("a robot", () => {
    it("is only made by someone on the team it's for", async () => {
        const response = await as("outsider").request(
            "/api/studios",
            jsonRequest("POST", { teamId: TEAM, name: "Robot" }),
            env
        );
        expect(response.status).toBe(403);
        expect(await db.select().from(studios)).toHaveLength(0);
    });

    it("needs Onshape for everything, even a public one", async () => {
        const { id, uploadKey } = await create();
        const { documents } = await publish(uploadKey);
        await settings("maker", id, { isPublic: true });
        const app = createTestApp({ signedIn: false, isAuthenticated: false });
        for (const path of [
            "/studios",
            `/studios/${id}`,
            `/studios/${id}/files/${documents[0].scene}`
        ]) {
            const response = await app.request(`/api${path}`, {}, env);
            expect(response.status).toBe(401);
        }
    });

    it("is private to its team until it's shared", async () => {
        const { id, uploadKey } = await create();
        const { documents, packs, picture } = await publish(uploadKey);
        const paths = [
            `/studios/${id}`,
            `/studios/${id}/files/${documents[0].scene}`,
            `/studios/${id}/packs/${packs![0]}`,
            `/studios/${id}/picture/${picture}`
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
            const out: StudioOut = await response.json();
            return out.manage?.linkToken;
        };
        const first = await linkOf("new");
        expect(await status("outsider", `/studios/${id}?link=${first}`)).toBe(
            200
        );
        expect(await status("outsider", `/studios/${id}?link=wrong`)).toBe(404);

        const second = await linkOf("new");
        expect(await status("outsider", `/studios/${id}?link=${first}`)).toBe(
            404
        );
        await linkOf("none");
        for (const path of [`?link=${second}`, "?link=", ""]) {
            expect(await status("outsider", `/studios/${id}${path}`)).toBe(404);
        }
    });

    it("lists a team's own, and others' only while public", async () => {
        const { id, uploadKey } = await create();
        const listFor = async (userId: string): Promise<StudiosOut> =>
            (await as(userId).request("/api/studios", {}, env)).json();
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

    it("is changed only by whoever made it and the team's admins", async () => {
        const { id } = await create();
        await settings("maker", id, { isPublic: true, link: "new" });
        for (const userId of ["member", "outsider"]) {
            const seen: StudioOut = await (
                await as(userId).request(`/api/studios/${id}`, {}, env)
            ).json();
            expect(seen.manage).toBeUndefined();
            const responses = [
                await settings(userId, id, { name: "Theirs" }),
                await as(userId).request(
                    `/api/studios/${id}/upload-key`,
                    { method: "POST" },
                    env
                ),
                await as(userId).request(
                    `/api/studios/${id}`,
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
        await status("member", `/studios/${id}`);
        await status("outsider", `/studios/${id}`);
        const events = loggedEvents().map(({ type, userId, teamId }) => [
            type,
            userId,
            teamId
        ]);
        expect(events).toEqual([
            [EventType.STUDIO_PUBLISH, "maker", TEAM],
            [EventType.STUDIO_OPEN, "member", TEAM],
            [EventType.STUDIO_OPEN, "outsider", null]
        ]);
    });
});

describe("publishing", () => {
    it("takes only the robot's own key, which a new one replaces", async () => {
        const first = await create();
        const other = await create();
        await publish(first.uploadKey);
        const rows = await db.select().from(studios);
        expect(rows.find(({ id }) => id === other.id)?.manifest).toBeNull();
        expect((await listFiles(env.BLOB, other.id)).size).toBe(0);
        expect(JSON.stringify(rows)).not.toContain(first.uploadKey);

        const renewed: UploadKeyOut = await (
            await as("admin").request(
                `/api/studios/${first.id}/upload-key`,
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
            JSON.stringify({ ...manifest, packs: ["0".repeat(64)] })
        );
        expect(response.status).toBe(409);
        const [row] = await db.select().from(studios).where(eq(studios.id, id));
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

    it("no longer serves what it replaced", async () => {
        const { id, uploadKey } = await create();
        const old = await publish(uploadKey, "old");
        const now = await publish(uploadKey, "new");
        const paths = (each: StudioManifest) => [
            `/studios/${id}/files/${each.documents[0].scene}`,
            `/studios/${id}/packs/${each.packs![0]}`
        ];
        for (const path of paths(old)) {
            expect(await status("member", path)).toBe(404);
        }
        for (const path of paths(now)) {
            expect(await status("member", path)).toBe(200);
        }
    });

    it("leaves no files behind a deleted robot, and none of another's gone", async () => {
        const { id, uploadKey } = await create();
        const other = await create();
        await publish(uploadKey);
        await publish(other.uploadKey);
        const response = await as("maker").request(
            `/api/studios/${id}`,
            { method: "DELETE" },
            env
        );
        expect(response.status).toBe(204);
        expect((await listFiles(env.BLOB, id)).size).toBe(0);
        expect((await listFiles(env.BLOB, other.id)).size).toBe(4);
    });
});

const PNG = btoa("\x89PNG\r\n\x1a\nrest");

const post = (userId: string, path: string, body: object) =>
    as(userId).request(`/api${path}`, jsonRequest("POST", body), env);

async function commentsFor(userId: string, id: string) {
    const response = await as(userId).request(
        `/api/studios/${id}/comments`,
        {},
        env
    );
    const { comments }: StudioCommentsOut = await response.json();
    return comments;
}

describe("comments", () => {
    const comment = { file: "Robot.yaml", text: "Move it", parts: ["Plate"] };

    it("are read and written by the robot's team alone, however it's shared", async () => {
        const { id, uploadKey } = await create();
        await publish(uploadKey);
        const path = `/studios/${id}/comments`;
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
        const seen = async (userId: string): Promise<StudioOut> =>
            (await as(userId).request(`/api/studios/${id}`, {}, env)).json();
        expect((await seen("member")).canComment).toBe(true);
        expect((await seen("outsider")).canComment).toBe(false);
    });

    it("keep their replies, and a robot's stay with it as it's published again", async () => {
        const { id, uploadKey } = await create();
        await publish(uploadKey);
        const path = `/studios/${id}/comments`;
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
        // Nobody is shown a team's members
        expect(JSON.stringify(comments)).not.toContain("member");
        const picture = await as("member").request(
            `/api${path}/${first}/picture`,
            {},
            env
        );
        expect(btoa(String.fromCharCode(...(await picture.bytes())))).toBe(PNG);
    });

    it("are refused on what isn't there, and one robot's aren't another's", async () => {
        const { id, uploadKey } = await create();
        const other = await create();
        await publish(uploadKey);
        await publish(other.uploadKey);
        const path = `/studios/${id}/comments`;
        await post("member", path, comment);
        const [{ id: commentId }] = await commentsFor("member", id);
        for (const [to, body, answer] of [
            [path, { ...comment, file: "Other.yaml" }, 409],
            [path, { ...comment, text: " " }, 400],
            [path, { ...comment, picture: btoa("<svg>") }, 400],
            [path, { ...comment, parts: ["x".repeat(200_000)] }, 400],
            [`/studios/${other.id}/comments/${commentId}`, { text: "a" }, 404]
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
            const path = `/studios/${id}/comments`;
            await post("member", path, { ...comment, picture: PNG });
        }
        await as("maker").request(
            `/api/studios/${robots[0].id}`,
            { method: "DELETE" },
            env
        );
        const { objects } = await env.BLOB.list({ prefix: "studio-comments/" });
        expect(objects).toHaveLength(1);
        expect(objects[0].key).toContain(robots[1].id);
        expect(await db.select().from(studioCommentMessages)).toHaveLength(1);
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
        await post("maker", `/studios/${id}/comments`, {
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

    it("reaches nothing but its own routes", async () => {
        const { id } = await create();
        await connect("admin", "key");
        for (const [method, path] of [
            ["GET", "studios"],
            ["GET", `studios/${id}/comments`],
            ["DELETE", `studios/${id}`],
            ["GET", "agents"]
        ]) {
            expect((await ask("key", path, { method })).status).toBe(401);
        }
    });

    it("publishes only a robot its person can change", async () => {
        const { id, uploadKey } = await create();
        const other = await create("admin");
        const manifest = await publish(uploadKey);
        await connect("maker", "key");
        const send = (robot: string) =>
            ask(
                "key",
                `studio-upload/publish?robot=${robot}`,
                jsonRequest("POST", { ...manifest, parts: 4 })
            );
        expect((await send(id)).status).toBe(200);
        expect((await send(other.id)).status).toBe(403);
        const [row] = await db.select().from(studios).where(eq(studios.id, id));
        expect(row.manifest?.parts).toBe(4);
        // A robot's own key can't name another
        const named = await upload(
            uploadKey,
            "POST",
            `publish?robot=${other.id}`,
            JSON.stringify(manifest)
        );
        expect(named.status).toBe(401);
    });

    it("stops working once it's long unused, and can be connected again", async () => {
        await connect("member", "key");
        const old = new Date(Date.now() - (AGENT_KEY_DAYS + 1) * 86_400_000);
        await db.update(agentKeys).set({ lastUsedAt: old });
        expect((await ask("key", "agent/robots")).status).toBe(401);
        expect(await connect("member", "key")).toBe(204);
        expect((await ask("key", "agent/robots")).status).toBe(200);
        expect(await connect("outsider", "key")).toBe(409);
        expect(
            (await ask("key", "agent/key", { method: "DELETE" })).status
        ).toBe(204);
        expect(await db.select().from(agentKeys)).toEqual([]);
    });
});

describe("an example", () => {
    afterEach(() => {
        for (const path of Object.keys(assets)) delete assets[path];
    });

    const manifest: StudioManifest = {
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
            { id: "reefscape", name: "Reefscape robot", manifest }
        ]);
        assets[exampleFilePath(manifest.picture)] = new Response(PICTURE);
    });

    it("is listed and opened by anyone, and changed by nobody", async () => {
        const { examples }: StudiosOut = await (await get("/studios")).json();
        expect(examples.map(({ id }) => id)).toEqual(["reefscape"]);
        const studio: StudioOut = await (
            await get("/studios/reefscape")
        ).json();
        expect(studio.documents).toEqual(manifest.documents);
        expect(studio.manage).toBeUndefined();
        const deleted = await as("admin").request(
            "/api/studios/reefscape",
            { method: "DELETE" },
            env
        );
        expect(deleted.status).toBe(404);
    });

    it("serves only the files it names", async () => {
        const picture = await get(
            `/studios/reefscape/picture/${manifest.picture}`
        );
        expect(new Uint8Array(await picture.arrayBuffer())).toEqual(PICTURE);
        const other = "d".repeat(64);
        assets[exampleFilePath(other)] = new Response("{}");
        expect((await get(`/studios/reefscape/files/${other}`)).status).toBe(
            404
        );
    });

    it("is missing, not an error, from a build without any", async () => {
        delete assets[EXAMPLES_PATH];
        const { examples }: StudiosOut = await (await get("/studios")).json();
        expect(examples).toEqual([]);
        expect((await get("/studios/reefscape")).status).toBe(404);
    });
});
