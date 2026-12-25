import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { CutKind } from "../../../features/bom/contract";
import { CUT_SCAN } from "../../../features/bom/cut-scan";
import { toMeasuredParts } from "../../../features/bom/measure";
import { ApiError } from "../../api-error";
import { OnshapeApi, OnshapeApiError, setOnshapeEmulator } from "../client";
import {
    addElementToAssembly,
    getAssembly,
    getAssemblyBom
} from "../endpoints/assemblies";
import { getConfiguration } from "../endpoints/configurations";
import { getDocument, getElements } from "../endpoints/documents";
import { createVersion, getVersions } from "../endpoints/versions";
import { evaluateFeatureScript } from "../endpoints/part-studios";
import { createWebhook } from "../endpoints/webhooks";
import { getWorkspaceThumbnail } from "../endpoints/thumbnails";
import { ElementType } from "../element-type";
import { type ElementPath } from "../path";
import { toMassReport } from "../../../features/mass-analysis/bom";
import { parseOnshapeConfiguration } from "../../../features/load/parse-configuration";
import {
    decodeFeatureScriptValue,
    parseStudioScan,
    scanScript
} from "../../../features/auto-assembly/scan";
import { EmulatedOnshape } from "./emulated-onshape";
import { EMULATED_CHILD, EMULATED_DOCUMENT, EMULATED_PARENT } from "./ids";
import { INSTANCES, PARTS } from "./document";

/** Fails any call that would reach Onshape. */
class OfflineApi extends OnshapeApi {
    protected _request(_method: string, url: string): Promise<Response> {
        throw new Error(`Sent to Onshape: ${url}`);
    }
}

const api = new OfflineApi();
const WORKSPACE = {
    documentId: EMULATED_DOCUMENT.documentId,
    instanceType: "w",
    instanceId: EMULATED_DOCUMENT.workspaceId
} as const;
const ASSEMBLY: ElementPath = {
    ...WORKSPACE,
    elementId: EMULATED_DOCUMENT.assemblyId
};
const PART_STUDIO: ElementPath = {
    ...WORKSPACE,
    elementId: EMULATED_DOCUMENT.partStudioId
};

beforeEach(() => setOnshapeEmulator(new EmulatedOnshape()));
afterEach(() => setOnshapeEmulator(undefined));

describe("EmulatedOnshape", () => {
    it("answers the document, its tabs and its versions", async () => {
        expect((await getDocument(api, WORKSPACE)).defaultWorkspace).toEqual({
            id: EMULATED_DOCUMENT.workspaceId
        });
        expect(
            (await getElements(api, WORKSPACE)).map((tab) => tab.id)
        ).toEqual([
            EMULATED_DOCUMENT.partStudioId,
            EMULATED_DOCUMENT.assemblyId
        ]);
        expect((await getVersions(api, WORKSPACE)).at(-1)?.name).toBe("V2");
    });

    it("answers the parent and child that Add links links", async () => {
        const names = await Promise.all(
            [EMULATED_PARENT, EMULATED_CHILD].map(
                async ({ documentId }) =>
                    (await getDocument(api, { documentId })).name
            )
        );
        expect(names).toEqual(["Emulated parts", "Emulated practice robot"]);
        await expect(
            getWorkspaceThumbnail(api, {
                documentId: EMULATED_PARENT.documentId,
                instanceType: "w",
                instanceId: EMULATED_PARENT.workspaceId
            })
        ).rejects.toMatchObject({ status: 404 });
    });

    it("answers a configuration the load's parser reads", async () => {
        const parameters = parseOnshapeConfiguration(
            await getConfiguration(api, PART_STUDIO)
        );
        expect(parameters.map((parameter) => parameter.name)).toEqual([
            "Length",
            "Material"
        ]);
    });

    it("answers the assembly, and a BOM Mass Analysis reads", async () => {
        const definition = await getAssembly(api, ASSEMBLY);
        expect(definition.rootAssembly.instances).toHaveLength(
            INSTANCES.length
        );
        const report = toMassReport(
            await getAssemblyBom(api, ASSEMBLY, { includeHidden: true }),
            new Set()
        );
        const quantities = report.children.map((node) => node.quantity);
        expect(quantities.reduce((sum, each) => sum + each)).toBe(
            INSTANCES.length
        );
        expect(
            report.children.every(
                (node) => "mass" in node && node.mass !== undefined
            )
        ).toBe(true);
    });

    it("answers the hole scan with every part and no holes", async () => {
        const response = await evaluateFeatureScript(
            api,
            PART_STUDIO,
            scanScript({ edges: [], faces: [], planes: [] })
        );
        const scan = parseStudioScan(decodeFeatureScriptValue(response.result));
        expect(Object.keys(scan.parts)).toEqual(
            PARTS.map((part) => part.partId)
        );
    });

    it("answers the cut scan with each part as long as it's configured", async () => {
        const response = await evaluateFeatureScript(
            api,
            PART_STUDIO,
            CUT_SCAN,
            { configuration: "length=10 in" }
        );
        const [part] = toMeasuredParts(
            decodeFeatureScriptValue(response.result)
        );
        expect(part).toMatchObject({
            kind: CutKind.SHEET,
            length: expect.closeTo(10 * 0.0254, 6)
        });
    });

    it("answers writes as Onshape would, changing nothing", async () => {
        const inserted = await addElementToAssembly(
            api,
            ASSEMBLY,
            { ...PART_STUDIO, instanceType: "v", instanceId: "1".repeat(24) },
            ElementType.PART_STUDIO
        );
        expect(
            inserted.insertInstanceResponses?.[0]?.occurrences?.[0]?.path
        ).toHaveLength(1);
        const version = await createVersion(api, WORKSPACE, "V3");
        expect(version.name).toBe("V3");
        expect(await getVersions(api, WORKSPACE)).toHaveLength(3);
        expect(
            (await getAssembly(api, ASSEMBLY)).rootAssembly.instances
        ).toHaveLength(INSTANCES.length);
    });

    it("answers a webhook on the document without registering one", async () => {
        const webhook = await createWebhook(api, {
            documentId: EMULATED_DOCUMENT.documentId,
            events: ["onshape.model.lifecycle.changed"],
            url: "https://example.com",
            name: "",
            description: "",
            options: { collapseEvents: true },
            isTransient: true
        });
        expect(webhook.id).toMatch(/^e0e0/);
    });

    it("answers 404 for a tab the document doesn't have", async () => {
        await expect(
            getAssembly(api, { ...ASSEMBLY, elementId: "f".repeat(24) })
        ).rejects.toThrow(OnshapeApiError);
    });

    it("refuses a call it doesn't cover, naming the endpoint", async () => {
        const call = api.get(`/drawings/d/${EMULATED_DOCUMENT.documentId}/x`);
        await expect(call).rejects.toThrow(ApiError);
        await expect(call).rejects.toThrow(
            "Emulated Onshape has no answer for GET /drawings/d/:id/x"
        );
    });

    it("leaves other documents to Onshape", async () => {
        await expect(
            getDocument(api, { documentId: "a".repeat(24) })
        ).rejects.toThrow("Sent to Onshape");
    });
});

describe("without EmulatedOnshape", () => {
    it("sends even the emulated document's calls", async () => {
        setOnshapeEmulator(undefined);
        await expect(getDocument(api, WORKSPACE)).rejects.toThrow(
            "Sent to Onshape"
        );
    });
});
