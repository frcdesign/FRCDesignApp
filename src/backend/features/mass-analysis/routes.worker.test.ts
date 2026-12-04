import { env } from "cloudflare:workers";
import { afterEach, describe, expect, it, vi } from "vitest";
import { loggedEvents } from "../../../__test_utils__/event-log";
import {
    createTestApp,
    MockOnshapeApi,
    seedGroup,
    seedPartStudio,
    TEST_GROUP_ID,
    TEST_LIBRARY_ID
} from "../../../__test_utils__";
import { DEFAULT_CONFIGURATION_KEY } from "../configurations/contract";
import { putPartFile } from "../generated-parts/parts-cache";
import { PartFileKind } from "../generated-parts/render-contract";
import { saveGeneratedSet } from "../generated-parts/store";
import { getDb } from "../../db/client";
import { EventType } from "../analytics/usage";
import type { OnshapeBom } from "../../lib/onshape/types";
import {
    type MassAssembly,
    MassNodeKind,
    type MassReportOut
} from "./contract";

const onshapeApi = new MockOnshapeApi();
const app = createTestApp({ onshapeApi });
const db = getDb(env.DB);

const ASSEMBLY = {
    documentId: "robot",
    instanceType: "w",
    instanceId: "main",
    elementId: "top"
} as const;

/** `seedGroup`'s document. */
const LIBRARY_DOCUMENT = "doc-test-group";

const BOM: OnshapeBom = {
    headers: [
        { id: "name", name: "Name" },
        { id: "mass", name: "Mass" }
    ],
    rows: [
        {
            rowId: "gearbox",
            indentLevel: 0,
            itemSource: {
                documentId: LIBRARY_DOCUMENT,
                wvmType: "v",
                wvmId: "v1",
                elementId: "gearbox-asm"
            },
            headerIdToValue: { name: "Gearbox" }
        },
        {
            rowId: "gear",
            indentLevel: 1,
            itemSource: {
                documentId: LIBRARY_DOCUMENT,
                wvmType: "v",
                wvmId: "v1",
                elementId: "gear-studio",
                partId: "JHD"
            },
            headerIdToValue: { name: "Gear", mass: "1 lb" }
        },
        {
            rowId: "plate",
            indentLevel: 0,
            itemSource: {
                documentId: ASSEMBLY.documentId,
                wvmType: "w",
                wvmId: ASSEMBLY.instanceId,
                elementId: "plate-studio",
                partId: "JFD"
            },
            headerIdToValue: { name: "Plate" }
        }
    ]
};

function loggedTypes(): EventType[] {
    return loggedEvents().map((event) => event.type);
}

afterEach(() => {
    vi.restoreAllMocks();
});

describe("GET /api/mass-analysis", () => {
    it("reads the BOM into a tree, marking a library's assembly", async () => {
        await seedGroup(db);
        const get = vi.spyOn(onshapeApi, "get").mockResolvedValue(BOM);

        const res = await app.request(
            "/api/mass-analysis?documentId=robot&instanceType=w&instanceId=main&elementId=top",
            {},
            env
        );

        expect(res.status).toBe(200);
        expect(get.mock.calls[0][0]).toBe(
            "/assemblies/d/robot/w/main/e/top/bom"
        );
        const report = await res.json<MassReportOut>();
        const gearbox = report.children[0] as MassAssembly;
        expect(gearbox).toMatchObject({
            kind: MassNodeKind.ASSEMBLY,
            isLibrary: true
        });
        expect(gearbox.children[0]).toMatchObject({ name: "Gear" });
        expect(report.children[1]).toMatchObject({ name: "Plate" });
        expect(report.children[1]).not.toHaveProperty("mass");
        expect(loggedTypes()).toEqual([EventType.MASS_REPORT]);
    });

    it("gives a generated part the mass its render measured", async () => {
        await seedPartStudio(db, {
            partSet: "fasteners",
            studioKey: "nut",
            elementId: "nut-studio",
            versionId: "v1"
        });
        await saveGeneratedSet(db, {
            libraryId: TEST_LIBRARY_ID,
            set: "fasteners",
            groupId: TEST_GROUP_ID,
            features: { nut: { elementId: "nut-studio", type: "fastenerNut" } },
            catalog: { partFiles: "fasteners/v1.0.0" }
        });
        const metadata = { parts: [{ name: "Nut", mass: 0.002 }] };
        await putPartFile(
            env.PARTS,
            {
                release: "fasteners/v1.0.0",
                studio: "nut",
                key: DEFAULT_CONFIGURATION_KEY
            },
            PartFileKind.JSON,
            new TextEncoder().encode(JSON.stringify(metadata)),
            "test"
        );
        vi.spyOn(onshapeApi, "get").mockResolvedValue({
            headers: BOM.headers,
            rows: [
                {
                    rowId: "nut",
                    indentLevel: 0,
                    itemSource: {
                        documentId: LIBRARY_DOCUMENT,
                        wvmType: "v",
                        wvmId: "v1",
                        elementId: "nut-studio",
                        partId: "JHD"
                    },
                    headerIdToValue: { name: "Nut", mass: "1 lb" }
                }
            ]
        } satisfies OnshapeBom);

        const res = await app.request(
            "/api/mass-analysis?documentId=robot&instanceType=w&instanceId=main&elementId=top",
            {},
            env
        );

        const report = await res.json<MassReportOut>();
        expect(report.children[0]).toMatchObject({ name: "Nut", mass: 0.002 });
    });
});
