import { env } from "cloudflare:workers";
import { and, eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getDb } from "../../db/client";
import { groups, insertables, releases } from "../../db/schema";
import {
    createTestApp,
    FAKE_STEP,
    jsonRequest,
    resetDb,
    seedGroup,
    TEST_GROUP_ID,
    TEST_LIBRARY_ID
} from "../../../__test_utils__";
import { NUT_MANIFEST } from "../../../__test_utils__/generated-fixtures";
import {
    featureScriptRecord,
    RELEASE_FRONTEND
} from "../../../__test_utils__/release-fixtures";
import { createLimiter } from "../../lib/limiter";
import { saveSession } from "../auth/session";
import { BACKEND_DOCUMENT_ID } from "../environments/settings";
import { OAuthApi } from "../../lib/onshape/client";
import type { ConfiguredStudioFields } from "../../../../fs/src/cli/configured-studios.ts";
import { storeFeatureScript } from "../featurescripts/release";
import { featureScripts } from "../featurescripts/schema";
import { renderSourceKey } from "../generated-parts/render-contract";
import type { LoadContext } from "../load/context";
import * as Jobs from "../load/jobs";
import type { ReloadParams } from "../load/jobs";
import { placeReleasedSets } from "../releases/place";
import {
    branchPartFiles,
    type BundledPartSet,
    type FeatureScriptBundle
} from "./bundle";
import { runPushBranch } from "./workflow";

const db = getDb(env.DB);
const DOCUMENT = "c".repeat(24);
const WORKSPACE = "d".repeat(24);
const FEATURE_STUDIO = "fasteners-fs";
const EXTRUDE_STUDIO = "extrude-fs";
const BRANCH = "contributor/nuts";
const COMMIT = "0123456789abcdef0123456789abcdef01234567";
const PART_FILES = branchPartFiles("fasteners", BRANCH, COMMIT);

// As JSON carries it: reviveStudio makes the classes.
const NUT_STUDIO = {
    name: "nut",
    feature: "fastenerNut",
    mateConnector: "mateConnector",
    inputs: [
        {
            id: "size",
            name: "Size",
            parameter: "size",
            enumName: "NutSize",
            options: [
                { id: "NO_10_32", name: "#10-32", value: "NO_10_32" },
                { id: "QUARTER_20", name: "1/4-20", value: "QUARTER_20" }
            ]
        }
    ]
} as unknown as ConfiguredStudioFields;

const PART_SET: BundledPartSet = {
    set: "fasteners",
    title: "Fasteners",
    frontend: RELEASE_FRONTEND,
    partFiles: PART_FILES,
    studios: {
        nut: {
            name: "Nylock Nut",
            feature: "fastenerNut",
            mateConnector: "mateConnector",
            records: NUT_MANIFEST.studios.nut.records
        }
    },
    catalog: { sizes: [{ id: "NO_10_32" }] },
    renderSource: {
        release: PART_FILES,
        codeDir: "featurescripts",
        stdDir: "std",
        files: ["featurescripts/fasteners/fasteners.fs"],
        studios: {
            nut: {
                featureModule: "featurescripts/fasteners/fasteners.fs",
                studio: NUT_STUDIO
            }
        }
    }
};

function pushBundle(
    overrides: Partial<FeatureScriptBundle> = {}
): FeatureScriptBundle {
    return {
        branch: BRANCH,
        commit: COMMIT,
        files: [],
        paths: ["fasteners/fasteners.fs", "released/multiExtrude.fs"],
        partSets: [PART_SET],
        sourceFiles: {
            "featurescripts/fasteners/fasteners.fs": "// fasteners"
        },
        features: [],
        ...overrides
    };
}

interface Tab {
    id: string;
    name: string;
    elementType: string;
    microversionId: string;
    features: { featureId: string; featureType: string }[];
}

/** The contributor's document, as Onshape answers the calls a push makes. */
class FakeDocument extends OAuthApi {
    tabs: Tab[] = [
        {
            id: FEATURE_STUDIO,
            name: "fasteners.fs",
            elementType: "FEATURESTUDIO",
            microversionId: "fs-mv",
            features: []
        },
        {
            id: EXTRUDE_STUDIO,
            name: "multiExtrude.fs",
            elementType: "FEATURESTUDIO",
            microversionId: "extrude-mv",
            features: []
        }
    ];
    versions: { id: string; name: string; description: string }[] = [];
    calls: string[] = [];
    /** What the inserted feature regenerates as. */
    status = "OK";

    constructor() {
        super("token", () => Promise.resolve("token"));
    }

    private tab(id: string): Tab {
        const found = this.tabs.find((tab) => tab.id === id);
        if (!found) throw new Error(`No tab ${id}`);
        return found;
    }

    protected override _request(
        method: string,
        url: string,
        init: RequestInit
    ): Promise<Response> {
        const path = new URL(url).pathname.replace(/^\/api\/v\d+/, "");
        const body =
            typeof init.body === "string"
                ? (JSON.parse(init.body) as Record<string, unknown>)
                : {};
        this.calls.push(`${method} ${path}`);
        return Promise.resolve(Response.json(this.answer(method, path, body)));
    }

    private answer(
        method: string,
        path: string,
        body: Record<string, unknown>
    ): unknown {
        const route = `${method} ${path}`;
        let match: RegExpExecArray | null;
        if (route === `GET /documents/${DOCUMENT}`) {
            return {
                id: DOCUMENT,
                name: "FRCDesign FeatureScripts (Ada)",
                public: false,
                defaultWorkspace: { id: WORKSPACE }
            };
        }
        if (
            (match = /^GET \/documents\/d\/\w+\/[wv]\/\w+\/elements$/.exec(
                route
            ))
        ) {
            return this.tabs.map((tab) => ({
                id: tab.id,
                name: tab.name,
                elementType: tab.elementType,
                microversionId: tab.microversionId
            }));
        }
        if (route === `POST /partstudios/d/${DOCUMENT}/w/${WORKSPACE}`) {
            const tab: Tab = {
                id: `ps-${this.tabs.length}`,
                name: body.name as string,
                elementType: "PARTSTUDIO",
                microversionId: "ps-mv",
                features: []
            };
            this.tabs.push(tab);
            return { id: tab.id };
        }
        if (
            (match =
                /^(GET|POST|DELETE) \/partstudios\/d\/\w+\/[wv]\/\w+\/e\/([\w-]+)\/features(?:\/featureid\/([\w-]+))?$/.exec(
                    route
                ))
        ) {
            const tab = this.tab(match[2]);
            if (match[1] === "DELETE") {
                tab.features = tab.features.filter(
                    (feature) => feature.featureId !== match![3]
                );
                return {};
            }
            if (match[1] === "GET") {
                return { features: tab.features, sourceMicroversion: "smv" };
            }
            if (match[3] === undefined) {
                const feature = {
                    ...(body.feature as { featureType: string }),
                    featureId: `F${tab.id}`,
                    parameters: []
                };
                tab.features.push(feature);
                return { feature };
            }
            return { featureState: { featureStatus: this.status } };
        }
        if (
            (match =
                /^(GET|POST) \/elements\/d\/\w+\/[wv]\/\w+\/e\/[\w-]+\/configuration$/.exec(
                    route
                ))
        ) {
            return match[1] === "POST"
                ? body
                : NUT_MANIFEST.studios.nut.configuration;
        }
        if (route === `GET /documents/d/${DOCUMENT}/versions`) {
            return this.versions;
        }
        if (route === `POST /documents/d/${DOCUMENT}/versions`) {
            const version = {
                id: `v${this.versions.length + 1}`,
                name: body.name as string,
                description: body.description as string,
                createdAt: "2026-12-01T10:00:00Z"
            };
            this.versions.push(version);
            return version;
        }
        throw new Error(`Unexpected ${route}`);
    }
}

const CTX: LoadContext = {
    env,
    libraryId: TEST_LIBRARY_ID,
    step: FAKE_STEP,
    limit: createLimiter(30),
    thumbnailLimit: createLimiter(30)
};

async function push(
    onshape: FakeDocument,
    bundle = pushBundle(),
    instanceId = "run-1"
) {
    return runPushBranch(
        env,
        bundle,
        { sessionId: "session", documentId: DOCUMENT },
        instanceId,
        FAKE_STEP,
        () => Promise.resolve(onshape)
    );
}

describe("Push FeatureScripts' build", () => {
    let reloads: ReloadParams[];

    beforeEach(async () => {
        await resetDb(db);
        await seedGroup(db);
        reloads = [];
        vi.spyOn(Jobs, "requestReload").mockImplementation((_env, params) => {
            reloads.push(params);
            return Promise.resolve();
        });
    });
    afterEach(() => vi.restoreAllMocks());

    it("builds a changed set in the contributor's document, and places it in its group", async () => {
        const onshape = new FakeDocument();

        expect(await push(onshape)).toEqual({
            partSets: ["fasteners"],
            features: 0,
            groups: 1
        });

        const built = onshape.tabs.find(
            (tab) => tab.elementType === "PARTSTUDIO"
        );
        expect(built?.name).toBe("Nut (Fasteners)");
        expect(onshape.versions).toEqual([
            expect.objectContaining({
                name: "contributor/nuts 0123456",
                description: expect.stringContaining("[push run-1]")
            })
        ]);

        const [row] = await db
            .select()
            .from(releases)
            .where(eq(releases.track, "branch"));
        expect(row.record).toMatchObject({
            set: "fasteners",
            version: { branch: BRANCH, commit: COMMIT },
            source: { documentId: DOCUMENT, versionId: "v1" },
            partFiles: PART_FILES
        });
        const source = await env.PARTS.get(renderSourceKey(PART_FILES));
        expect(await source?.json()).toMatchObject({
            files: { "featurescripts/fasteners/fasteners.fs": "// fasteners" }
        });

        const contributor = await db
            .select()
            .from(groups)
            .where(eq(groups.isContributor, true))
            .get();
        expect(contributor).toMatchObject({
            libraryId: TEST_LIBRARY_ID,
            documentId: DOCUMENT,
            name: "FRCDesign FeatureScripts (Ada)",
            versionId: "v1"
        });
        expect(reloads).toEqual([
            expect.objectContaining({
                libraryId: TEST_LIBRARY_ID,
                groupIds: [contributor!.id],
                placeOnly: true
            })
        ]);

        await placeReleasedSets(
            CTX,
            {
                libraryId: TEST_LIBRARY_ID,
                groupId: contributor!.id,
                documentId: DOCUMENT,
                isContributor: true
            },
            { force: true }
        );
        expect(
            await db
                .select({
                    documentId: insertables.documentId,
                    versionId: insertables.versionId,
                    elementId: insertables.elementId,
                    partSet: insertables.partSet,
                    studioKey: insertables.studioKey
                })
                .from(insertables)
                .where(eq(insertables.groupId, contributor!.id))
        ).toEqual([
            {
                documentId: DOCUMENT,
                versionId: "v1",
                elementId: built!.id,
                partSet: "fasteners",
                studioKey: "nut"
            }
        ]);

        // The released set's own group shows no branch set
        await placeReleasedSets(
            CTX,
            {
                libraryId: TEST_LIBRARY_ID,
                groupId: TEST_GROUP_ID,
                documentId: RELEASE_FRONTEND,
                isContributor: false
            },
            { force: true }
        );
        expect(
            await db
                .select()
                .from(insertables)
                .where(
                    and(
                        eq(insertables.groupId, TEST_GROUP_ID),
                        eq(insertables.partSet, "fasteners")
                    )
                )
        ).toEqual([]);
    });

    it("builds in the same tab, and versions the document again, on the next push", async () => {
        const onshape = new FakeDocument();
        await push(onshape);
        await push(onshape, pushBundle(), "run-2");

        expect(
            onshape.tabs.filter((tab) => tab.elementType === "PARTSTUDIO")
        ).toHaveLength(1);
        expect(onshape.versions.map((version) => version.name)).toEqual([
            "contributor/nuts 0123456",
            "contributor/nuts 0123456 (2)"
        ]);
        expect(
            await db.select().from(groups).where(eq(groups.isContributor, true))
        ).toHaveLength(1);
    });

    it("keeps the last push's records when a build fails", async () => {
        const onshape = new FakeDocument();
        await push(onshape);
        onshape.status = "ERROR";

        await expect(push(onshape, pushBundle(), "run-2")).rejects.toThrow(
            /Nut \(Fasteners\) fails to regenerate/
        );
        const [row] = await db
            .select()
            .from(releases)
            .where(eq(releases.track, "branch"));
        expect(row.record).toMatchObject({
            source: { documentId: DOCUMENT, versionId: "v1" }
        });
        expect(onshape.versions).toHaveLength(1);
    });

    it("shows a branch FeatureScript in place of its released one, with its example", async () => {
        await storeFeatureScript(env, "fs-doc", featureScriptRecord());
        const onshape = new FakeDocument();

        await push(
            onshape,
            pushBundle({
                partSets: [],
                features: [
                    {
                        path: "released/multiExtrude.fs",
                        featureType: "multiExtrude",
                        name: "Multi extrude",
                        description: "Extrudes many, better.",
                        autoAssembly: false,
                        simplification: false
                    }
                ]
            })
        );

        const branch = await db
            .select({ record: releases.record })
            .from(releases)
            .where(
                and(
                    eq(releases.kind, "featurescript"),
                    eq(releases.track, "branch")
                )
            );
        expect(branch.map((row) => row.record)).toEqual([
            expect.objectContaining({
                track: "branch",
                description: "Extrudes many, better.",
                frontendElementId: "extrude",
                source: { documentId: DOCUMENT, versionId: "v1" },
                elementId: EXTRUDE_STUDIO
            })
        ]);
        expect(
            await db
                .select({
                    sourceDocumentId: featureScripts.sourceDocumentId,
                    description: featureScripts.description,
                    exampleElementId: featureScripts.exampleElementId
                })
                .from(featureScripts)
        ).toEqual([
            {
                sourceDocumentId: DOCUMENT,
                description: "Extrudes many, better.",
                // A branch's record names no example, so the released one's stays
                exampleElementId: "extrude-example"
            }
        ]);
        expect(reloads).toEqual([]);
    });
});

describe("Push FeatureScripts' routes", () => {
    const PREVIEW = { ...env, ENVIRONMENT: "preview", PREVIEW_NAME: "pr-4" };
    const SESSION_ID = "preview-session";

    const request = async (
        featureScriptDocumentId: string | undefined,
        path: string,
        init: RequestInit = {}
    ) => {
        await saveSession(env.KV, SESSION_ID, {
            accessToken: "token",
            refreshToken: "",
            expiresAt: Date.now() + 60_000,
            featureScriptDocumentId
        });
        const get = vi.fn();
        const res = await createTestApp({
            onshapeApi: { get } as never
        }).request(
            `http://localhost/api/featurescripts/${path}`,
            {
                ...init,
                headers: {
                    ...init.headers,
                    Cookie: `__Host-frc-design-app-session=${SESSION_ID}`
                }
            },
            PREVIEW
        );
        return { res, get };
    };

    it.each([
        ["no document is chosen", undefined],
        ["the document is the backend", BACKEND_DOCUMENT_ID]
    ])("refuses to push when %s, asking Onshape nothing", async (_, id) => {
        const target = await request(id, "push-target");
        expect(await target.res.json()).toEqual({
            canEdit: false
        });

        const { res, get } = await request(
            id,
            "push-branch",
            jsonRequest("POST", { overwrite: [] })
        );
        expect(res.status).toBe(403);
        expect(get).not.toHaveBeenCalled();
    });
});
