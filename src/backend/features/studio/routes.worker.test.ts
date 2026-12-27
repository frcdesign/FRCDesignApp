import { env } from "cloudflare:workers";
import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import {
    createTestApp,
    jsonRequest,
    loggedEvents
} from "../../../__test_utils__";
import { getDb } from "../../db/client";
import { teamMembers, teams } from "../../db/schema";
import { AccessLevel } from "../auth/access-level";
import { EventType } from "../analytics/usage";
import { Program, TeamRole } from "../teams/contract";
import type {
    MissingFilesOut,
    StudioManifest,
    StudioOut,
    StudiosOut,
    UploadKeyOut
} from "./contract";
import { listFiles } from "./files";
import { studios } from "./schema";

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
        const { documents, picture } = await publish(uploadKey);
        const paths = [
            `/studios/${id}`,
            `/studios/${id}/files/${documents[0].scene}`,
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

    it("is an example for everyone when it's no team's", async () => {
        const owner = createTestApp({
            userId: "owner",
            accessLevel: AccessLevel.OWNER
        });
        const make = (app: typeof owner) =>
            app.request(
                "/api/studios",
                jsonRequest("POST", { name: "Example" }),
                env
            );
        const listFor = async (app: typeof owner): Promise<StudiosOut> =>
            (await app.request("/api/studios", {}, env)).json();

        expect((await make(as("maker"))).status).toBe(403);
        const { id, uploadKey }: UploadKeyOut = await (
            await make(owner)
        ).json();
        expect((await listFor(owner)).examples).toHaveLength(1);
        expect((await listFor(as("outsider"))).examples).toEqual([]);

        await publish(uploadKey);
        const { mine, examples, shared } = await listFor(as("outsider"));
        expect(examples.map((each) => each.id)).toEqual([id]);
        expect([...mine, ...shared]).toEqual([]);
        expect(await status("outsider", `/studios/${id}`)).toBe(200);
        expect((await settings("admin", id, { name: "Mine" })).status).toBe(
            403
        );
        const hidden = await owner.request(
            `/api/studios/${id}/settings`,
            jsonRequest("POST", { isPublic: false }),
            env
        );
        expect(hidden.status).toBe(200);
        expect(await status("outsider", `/studios/${id}`)).toBe(404);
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
            JSON.stringify({ ...manifest, picture: "0".repeat(64) })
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
        const path = (each: StudioManifest) =>
            `/studios/${id}/files/${each.documents[0].scene}`;
        expect(await status("member", path(old))).toBe(404);
        expect(await status("member", path(now))).toBe(200);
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
        expect((await listFiles(env.BLOB, other.id)).size).toBe(3);
    });
});
