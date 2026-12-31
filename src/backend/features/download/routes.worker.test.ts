import { env } from "cloudflare:workers";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getDb } from "../../db/client";
import * as DocumentEndpoints from "../../lib/onshape/endpoints/documents";
import * as TranslationEndpoints from "../../lib/onshape/endpoints/translations";
import {
    OnshapeTranslationState,
    type OnshapeTranslation
} from "../../lib/onshape/endpoints/translations";
import { ElementType } from "../../lib/onshape/element-type";
import {
    loggedEvents,
    MOCK_ONSHAPE_API,
    TEST_PART_STUDIO_ID,
    TEST_PART_STUDIO_PATH,
    createTestApp,
    jsonRequest,
    resetDb,
    seedConfiguration,
    seedPartStudio
} from "../../../__test_utils__";
import {
    StepExportKind,
    StepExportState,
    stepExportFilePath,
    storedStepFilePath
} from "./contract";
import { exportKey } from "./keys";
import { eq } from "drizzle-orm";
import { insertables } from "../../db/schema";
import {
    AppFeature,
    EventType,
    UseSource,
    UseTarget
} from "../analytics/usage";
import { CadHost, type CadPartOut } from "../cad/contract";
import { storePartSet } from "../releases/store";
import { partSetRecord } from "../../../__test_utils__/release-fixtures";
import { OAuthApi, OnshapeApiError } from "../../lib/onshape/client";
import { sha256Hex } from "../../lib/sha256";
import { agentKeys } from "../agents/schema";
import { AccessLevel } from "../auth/access-level";
import { saveSession } from "../auth/session";
import { installUserId, SIGNED_OUT_USER_ID } from "../analytics/logged-event";
import {
    dailyFeatureUsers,
    dailyInsertableUsers,
    dailyMetrics,
    dailyTargetMetrics,
    dailyUserActivity,
    userStats
} from "../analytics/schema";

const db = getDb(env.DB);

function translation(
    overrides: Partial<OnshapeTranslation> = {}
): OnshapeTranslation {
    return {
        id: "tr-1",
        requestState: OnshapeTranslationState.ACTIVE,
        documentId: TEST_PART_STUDIO_PATH.documentId,
        requestElementId: TEST_PART_STUDIO_PATH.elementId,
        ...overrides
    };
}

function mockTranslation(overrides: Partial<OnshapeTranslation> = {}) {
    return vi
        .spyOn(TranslationEndpoints, "getTranslation")
        .mockResolvedValue(translation(overrides));
}

describe("step export routes", () => {
    beforeEach(async () => {
        await resetDb(db);
        await seedPartStudio(db);
    });

    afterEach(() => vi.restoreAllMocks());

    it("starts an export of the version-pinned tab, at the selection", async () => {
        await seedConfiguration(db);
        const start = vi
            .spyOn(TranslationEndpoints, "startStepExport")
            .mockResolvedValue(translation());

        const res = await createTestApp().request(
            `/api/step-export/insertable/${TEST_PART_STUDIO_ID}`,
            jsonRequest("POST", { selection: { boolean: "false" } }),
            env
        );

        expect(res.status).toBe(200);
        expect(await res.json()).toEqual({
            kind: StepExportKind.TRANSLATION,
            translationId: "tr-1"
        });
        expect(start).toHaveBeenCalledWith(
            MOCK_ONSHAPE_API,
            TEST_PART_STUDIO_PATH,
            ElementType.PART_STUDIO,
            {
                configuration: "boolean=false",
                destinationName: `Test ${ElementType.PART_STUDIO}`
            }
        );
    });

    it("records the download as a use, with where it started", async () => {
        await seedConfiguration(db);
        vi.spyOn(TranslationEndpoints, "startStepExport").mockResolvedValue(
            translation()
        );

        await createTestApp().request(
            `/api/step-export/insertable/${TEST_PART_STUDIO_ID}`,
            jsonRequest("POST", {
                selection: { boolean: "false" },
                isSaved: true,
                source: UseSource.SAVED
            }),
            env
        );

        expect(loggedEvents()).toMatchObject([
            {
                type: EventType.DOWNLOAD,
                insertableId: TEST_PART_STUDIO_ID,
                selection: { boolean: "false" },
                isSaved: true,
                source: UseSource.SAVED
            }
        ]);
    });

    it("records nothing when Onshape refuses the export", async () => {
        vi.spyOn(TranslationEndpoints, "startStepExport").mockRejectedValue(
            new OnshapeApiError("Forbidden", 403)
        );

        const res = await createTestApp().request(
            `/api/step-export/insertable/${TEST_PART_STUDIO_ID}`,
            jsonRequest("POST", {}),
            env
        );

        expect(res.status).toBe(403);
        expect(loggedEvents()).toEqual([]);
    });

    describe("a generated part", () => {
        async function generated(): Promise<string> {
            await db
                .update(insertables)
                .set({ partSet: "fasteners", studioKey: "screw" })
                .where(eq(insertables.id, TEST_PART_STUDIO_ID));
            const row = await db
                .select({ microversionId: insertables.microversionId })
                .from(insertables)
                .where(eq(insertables.id, TEST_PART_STUDIO_ID))
                .get();
            return row!.microversionId;
        }

        it("answers with its stored file at once, asking Onshape nothing", async () => {
            const microversionId = await generated();
            await env.BLOB.put(
                exportKey(TEST_PART_STUDIO_PATH.elementId, microversionId),
                "ISO-10303-21;"
            );
            const start = vi.spyOn(TranslationEndpoints, "startStepExport");

            const res = await createTestApp().request(
                `/api/step-export/insertable/${TEST_PART_STUDIO_ID}`,
                jsonRequest("POST", {}),
                env
            );

            const url = storedStepFilePath(
                TEST_PART_STUDIO_ID,
                microversionId,
                ""
            );
            expect(await res.json()).toEqual({
                kind: StepExportKind.STORED,
                url
            });
            expect(start).not.toHaveBeenCalled();
            expect(loggedEvents()).toMatchObject([
                { type: EventType.DOWNLOAD, insertableId: TEST_PART_STUDIO_ID }
            ]);

            const file = await createTestApp().request(url, {}, env);
            expect(file.status).toBe(200);
            expect(file.headers.get("Content-Type")).toBe("model/step");
            expect(await file.text()).toBe("ISO-10303-21;");
        });

        it("is rendered by the browser when no file is stored for it, never exported by Onshape", async () => {
            const microversionId = await generated();
            const start = vi.spyOn(TranslationEndpoints, "startStepExport");

            const res = await createTestApp().request(
                `/api/step-export/insertable/${TEST_PART_STUDIO_ID}`,
                jsonRequest("POST", {}),
                env
            );

            expect(await res.json()).toEqual({
                kind: StepExportKind.RENDER,
                url: storedStepFilePath(TEST_PART_STUDIO_ID, microversionId, "")
            });
            expect(start).not.toHaveBeenCalled();
            expect(loggedEvents()).toMatchObject([
                { type: EventType.DOWNLOAD, insertableId: TEST_PART_STUDIO_ID }
            ]);
        });

        it("downloads signed out, counted as a use but as nobody among the users", async () => {
            const microversionId = await generated();
            await env.BLOB.put(
                exportKey(TEST_PART_STUDIO_PATH.elementId, microversionId),
                "ISO-10303-21;"
            );
            const app = createTestApp({ signedIn: false });

            const res = await app.request(
                `/api/step-export/insertable/${TEST_PART_STUDIO_ID}`,
                jsonRequest("POST", {}),
                env
            );
            const answer = await res.json<{ kind: string; url: string }>();
            const file = await app.request(answer.url, {}, env);

            expect(answer.kind).toBe(StepExportKind.STORED);
            expect(await file.text()).toBe("ISO-10303-21;");
            expect(loggedEvents()).toMatchObject([
                { type: EventType.DOWNLOAD, userId: SIGNED_OUT_USER_ID }
            ]);
            expect(await db.select().from(dailyMetrics)).toMatchObject([
                { type: EventType.DOWNLOAD, count: 1 }
            ]);
            expect(await db.select().from(dailyUserActivity)).toEqual([]);
            expect(await db.select().from(userStats)).toEqual([]);
            expect(await db.select().from(dailyInsertableUsers)).toEqual([]);
        });

        describe("in SOLIDWORKS or Fusion", () => {
            const installId = "7f9c24e8-3b12-4d1f-9a56-0c8d2f1b6e3a";
            const cadPart = async (selection?: Record<string, string>) => {
                const res = await createTestApp({ signedIn: false }).request(
                    `/api/cad-part/insertable/${TEST_PART_STUDIO_ID}`,
                    jsonRequest("POST", { selection }),
                    env
                );
                return res.json<CadPartOut>();
            };
            const recordInsert = () =>
                createTestApp({ signedIn: false }).request(
                    `/api/cad-insert/insertable/${TEST_PART_STUDIO_ID}`,
                    jsonRequest("POST", { host: CadHost.FUSION, installId }),
                    env
                );

            it("names each configuration, the same in every release", async () => {
                await seedConfiguration(db);
                await generated();
                await storePartSet(db, env.PARTS, partSetRecord());
                const first = await cadPart();
                const other = await cadPart({ boolean: "false" });
                await db
                    .update(insertables)
                    .set({ microversionId: "mv-next" })
                    .where(eq(insertables.id, TEST_PART_STUDIO_ID));
                const next = await cadPart();

                expect(other.fileKey).not.toBe(first.fileKey);
                expect(next.fileKey).toBe(first.fileKey);
                expect(next.stepUrl).not.toBe(first.stepUrl);
            });

            it("records an insert as one use, by one copy of the add-in", async () => {
                await generated();

                expect((await recordInsert()).status).toBe(200);

                expect(loggedEvents()).toMatchObject([
                    {
                        type: EventType.CAD_INSERT,
                        cadHost: CadHost.FUSION,
                        userId: installUserId(installId),
                        teamId: null
                    }
                ]);
                expect(
                    await db.select().from(dailyTargetMetrics)
                ).toMatchObject([
                    { targetElementType: UseTarget.FUSION, count: 1 }
                ]);
                expect(await db.select().from(dailyFeatureUsers)).toMatchObject(
                    [{ feature: AppFeature.FUSION }]
                );
                expect(await db.select().from(userStats)).toMatchObject([
                    { userId: installUserId(installId), useCount: 1 }
                ]);
            });

            it("offers and records no part Onshape alone holds", async () => {
                const res = await createTestApp({ signedIn: false }).request(
                    `/api/cad-part/insertable/${TEST_PART_STUDIO_ID}`,
                    jsonRequest("POST", {}),
                    env
                );
                expect(res.status).toBe(404);
                expect((await recordInsert()).status).toBe(404);
                expect(loggedEvents()).toEqual([]);
            });
        });

        it("serves only a file that's stored", async () => {
            const url = storedStepFilePath(TEST_PART_STUDIO_ID, "mv-x", "");
            expect(
                (await createTestApp({ signedIn: false }).request(url, {}, env))
                    .status
            ).toBe(404);
        });
    });

    it("names the defaults, which Onshape can miss when they're left out", async () => {
        await seedConfiguration(db);
        const start = vi
            .spyOn(TranslationEndpoints, "startStepExport")
            .mockResolvedValue(translation());

        await createTestApp().request(
            `/api/step-export/insertable/${TEST_PART_STUDIO_ID}`,
            jsonRequest("POST", {}),
            env
        );

        expect(start.mock.calls[0][3].configuration).toBe("boolean=true");
    });

    it("refuses a signed-out caller before asking Onshape", async () => {
        const start = vi.spyOn(TranslationEndpoints, "startStepExport");

        const res = await createTestApp({ signedIn: false }).request(
            `/api/step-export/insertable/${TEST_PART_STUDIO_ID}`,
            jsonRequest("POST", {}),
            env
        );

        expect(res.status).toBe(401);
        expect(start).not.toHaveBeenCalled();
    });

    it.each([
        [OnshapeTranslationState.ACTIVE, StepExportState.ACTIVE],
        [OnshapeTranslationState.DONE, StepExportState.DONE],
        [OnshapeTranslationState.FAILED, StepExportState.FAILED]
    ])("reports Onshape's %s as %s", async (requestState, state) => {
        mockTranslation({ requestState });
        vi.spyOn(console, "error").mockImplementation(() => undefined);

        const res = await createTestApp().request(
            "/api/step-export/tr-1",
            {},
            env
        );

        expect(await res.json()).toEqual({ state });
    });

    it("won't report on an export of a document outside the library", async () => {
        mockTranslation({ documentId: "someone-elses" });

        const res = await createTestApp().request(
            "/api/step-export/tr-1",
            {},
            env
        );

        expect(res.status).toBe(404);
    });

    it("streams the finished file as an attachment named after the tab", async () => {
        mockTranslation({
            requestState: OnshapeTranslationState.DONE,
            resultExternalDataIds: ["file-1"]
        });
        const download = vi
            .spyOn(TranslationEndpoints, "downloadExternalData")
            .mockResolvedValue(new Response("ISO-10303-21;"));

        const res = await createTestApp().request(
            stepExportFilePath("tr-1"),
            {},
            env
        );

        expect(res.status).toBe(200);
        expect(new TextDecoder().decode(await res.arrayBuffer())).toBe(
            "ISO-10303-21;"
        );
        expect(res.headers.get("Content-Disposition")).toContain(
            `filename="Test ${ElementType.PART_STUDIO}.step"`
        );
        expect(download).toHaveBeenCalledWith(
            MOCK_ONSHAPE_API,
            TEST_PART_STUDIO_PATH.documentId,
            "file-1"
        );
    });

    it("refuses the file before Onshape has it", async () => {
        mockTranslation();
        const download = vi.spyOn(TranslationEndpoints, "downloadExternalData");

        const res = await createTestApp().request(
            stepExportFilePath("tr-1"),
            {},
            env
        );

        expect(res.status).toBe(409);
        expect(download).not.toHaveBeenCalled();
    });

    describe("by an AI agent", () => {
        const KEY = "agent-key";
        const EXPORT = "/api/agent/step-export";
        const PART = `${EXPORT}/insertable/${TEST_PART_STUDIO_ID}`;

        beforeEach(async () => {
            await db.delete(agentKeys);
            await saveSession(env.KV, "session", {
                accessToken: "theirs",
                refreshToken: "refresh",
                expiresAt: Date.now() + 3_600_000
            });
        });

        const connect = async (
            canDownload: boolean,
            accessLevel = AccessLevel.ADMIN
        ) => {
            const { headers, ...request } = jsonRequest("POST", {
                keyHash: await sha256Hex(KEY),
                name: "Laptop",
                canDownload
            });
            return createTestApp({ userId: "admin", accessLevel }).request(
                "/api/agents",
                {
                    ...request,
                    headers: {
                        ...headers,
                        Cookie: "__Host-frc-design-app-session=session"
                    }
                },
                env
            );
        };
        const ask = (path: string, body?: object, owner = "admin") => {
            const request = jsonRequest(body ? "POST" : "GET", body);
            return createTestApp({ signedIn: false }).request(
                path,
                {
                    ...request,
                    headers: {
                        ...request.headers,
                        Authorization: `Bearer ${KEY}`
                    }
                },
                { ...env, OWNER_USER_ID: owner }
            );
        };
        const mockStart = () =>
            vi
                .spyOn(TranslationEndpoints, "startStepExport")
                .mockResolvedValue(translation());

        it("exports as whoever allowed it, as a use of theirs", async () => {
            await seedConfiguration(db);
            const start = mockStart();
            expect((await connect(true)).status).toBe(204);

            const res = await ask(PART, { selection: { boolean: "false" } });

            expect(await res.json()).toEqual({
                kind: StepExportKind.TRANSLATION,
                translationId: "tr-1"
            });
            const [api, path, , { configuration }] = start.mock.calls[0];
            expect(api).toBeInstanceOf(OAuthApi);
            expect(path).toEqual(TEST_PART_STUDIO_PATH);
            expect(configuration).toBe("boolean=false");
            expect(loggedEvents()).toMatchObject([
                {
                    type: EventType.DOWNLOAD,
                    userId: "admin",
                    source: UseSource.AGENT
                }
            ]);

            mockTranslation({
                requestState: OnshapeTranslationState.DONE,
                resultExternalDataIds: ["file-1"]
            });
            vi.spyOn(
                TranslationEndpoints,
                "downloadExternalData"
            ).mockResolvedValue(new Response("ISO-10303-21;"));
            const status = await ask(`${EXPORT}/tr-1`);
            expect(await status.json()).toEqual({
                state: StepExportState.DONE
            });
            const file = await ask(`${EXPORT}/tr-1/file`);
            expect(await file.text()).toBe("ISO-10303-21;");

            mockTranslation({ documentId: "someone-elses" });
            expect((await ask(`${EXPORT}/tr-1`)).status).toBe(404);
        });

        it("asks Onshape nothing unless it's allowed to, and still signed in", async () => {
            const start = mockStart();
            const statuses = async () => [
                (await ask(PART, {})).status,
                (await ask(`${EXPORT}/tr-1`)).status,
                (await ask(`${EXPORT}/tr-1/file`)).status
            ];
            expect(await statuses()).toEqual([401, 401, 401]);
            await connect(false);
            expect(await statuses()).toEqual([401, 401, 401]);

            await connect(true);
            expect((await ask(PART, {})).status).toBe(200);
            // Its key reaches nothing else of theirs in Onshape
            expect((await ask("/api/step-export/tr-1")).status).toBe(401);
            await env.KV.delete("session:session");
            expect((await ask(PART, {})).status).toBe(401);

            await connect(true);
            await connect(false);
            expect((await ask(PART, {})).status).toBe(401);
            expect(start).toHaveBeenCalledTimes(1);
        });

        it("exports an assembly from a link, only of a document anyone can open", async () => {
            const start = mockStart();
            const isOpen = vi
                .spyOn(DocumentEndpoints, "isOpenToAnyone")
                .mockResolvedValue(true);
            const LINKED = "/api/agent/assembly-export";
            const id = "0123456789abcdef01234567";
            const assembly = {
                documentId: id,
                instanceType: "w",
                instanceId: id,
                elementId: id
            };
            expect((await ask(LINKED, assembly)).status).toBe(401);
            await connect(true);
            expect((await ask(LINKED, assembly, "another")).status).toBe(403);
            expect(start).not.toHaveBeenCalled();
            expect(await (await ask(LINKED, assembly)).json()).toEqual({
                translationId: "tr-1"
            });

            mockTranslation({
                requestState: OnshapeTranslationState.DONE,
                resultExternalDataIds: ["file-1"]
            });
            vi.spyOn(
                TranslationEndpoints,
                "downloadExternalData"
            ).mockResolvedValue(new Response("ISO-10303-21;"));
            const file = await ask(`${LINKED}/tr-1/file`);
            expect(await file.text()).toBe("ISO-10303-21;");

            isOpen.mockResolvedValue(false);
            expect((await ask(LINKED, assembly)).status).toBe(403);
            expect((await ask(`${LINKED}/tr-1`)).status).toBe(403);
            expect((await ask(`${LINKED}/tr-1/file`)).status).toBe(403);
            expect(start).toHaveBeenCalledTimes(1);
        });

        it("is refused for anyone but an admin, and once they no longer are one", async () => {
            const start = mockStart();
            expect((await connect(true, AccessLevel.EDITOR)).status).toBe(403);
            expect(await db.select().from(agentKeys)).toEqual([]);

            await connect(true);
            const get = vi.spyOn(TranslationEndpoints, "getTranslation");
            const statuses = [
                (await ask(PART, {}, "another")).status,
                (await ask(`${EXPORT}/tr-1`, undefined, "another")).status,
                (await ask(`${EXPORT}/tr-1/file`, undefined, "another")).status
            ];
            expect(statuses).toEqual([403, 403, 403]);
            expect(start).not.toHaveBeenCalled();
            expect(get).not.toHaveBeenCalled();
        });

        it("is told to build a generated part itself", async () => {
            await connect(true);
            await db
                .update(insertables)
                .set({ partSet: "fasteners", studioKey: "screw" })
                .where(eq(insertables.id, TEST_PART_STUDIO_ID));
            const res = await ask(PART, {});
            expect(res.status).toBe(400);
            expect(loggedEvents()).toEqual([]);
        });
    });
});
