import { describe, expect, it, vi } from "vitest";
import { MockOnshapeApi } from "../../../__test_utils__/mock-onshape-api";
import { type ElementPath } from "../../lib/onshape/path";
import { type OnshapeFeatureListResponse } from "../../lib/onshape/types";
import {
    readSheetLayoutExports,
    SHEET_LAYOUT_SCRIPT,
    withLayout,
    writeSheetLayout
} from "./sheet-layout";

const STUDIO: ElementPath = {
    documentId: "doc",
    instanceType: "w",
    instanceId: "work",
    elementId: "studio"
};

const fsString = (value: string) => ({ btType: "BTFSValueString-1422", value });
const fsMap = (entries: Record<string, string>) => ({
    btType: "BTFSValueMap-2062",
    value: Object.entries(entries).map(([key, value]) => ({
        key: fsString(key),
        value: fsString(value)
    }))
});

const SHEET_LAYOUT = {
    featureType: "sheetLayout",
    featureId: "FsheetA",
    name: "Sheet layout 1",
    suppressed: false,
    parameters: [
        { btType: "BTMParameterQuantity-147", parameterId: "distance" },
        { btType: "BTMParameterString-149", parameterId: "layout", value: "" }
    ]
};

const LISTING: OnshapeFeatureListResponse = {
    features: [
        {
            featureType: "extrude",
            featureId: "Fextrude",
            name: "Extrude 1",
            suppressed: false
        },
        SHEET_LAYOUT
    ],
    sourceMicroversion: "mv1",
    serializationVersion: "1.2.3"
};

describe("readSheetLayoutExports", () => {
    it("reads each feature's export from one FeatureScript call", async () => {
        const api = new MockOnshapeApi();
        const post = vi.spyOn(api, "post").mockResolvedValue({
            result: {
                btType: "BTFSValueArray-1499",
                value: [
                    fsMap({
                        feature: "FsheetA",
                        export: '{"format":"nest-layout 3"}'
                    })
                ]
            }
        });
        await expect(readSheetLayoutExports(api, STUDIO)).resolves.toEqual([
            { featureId: "FsheetA", exportText: '{"format":"nest-layout 3"}' }
        ]);
        expect(post).toHaveBeenCalledOnce();
        expect(post.mock.calls[0][0]).toBe(
            "/partstudios/d/doc/w/work/e/studio/featurescript"
        );
        expect(post.mock.calls[0][1]?.body).toEqual({
            script: SHEET_LAYOUT_SCRIPT
        });
    });

    it("reads values typed by their full class names, as Onshape answers", async () => {
        const api = new MockOnshapeApi();
        const full = (name: string) =>
            `com.belmonttech.serialize.fsvalue.${name}`;
        vi.spyOn(api, "post").mockResolvedValue({
            result: {
                btType: full("BTFSValueArray"),
                value: [
                    {
                        btType: full("BTFSValueMap"),
                        value: [
                            ["feature", "FsheetA"],
                            ["export", "{}"]
                        ].map(([key, value]) => ({
                            key: {
                                btType: full("BTFSValueString"),
                                value: key
                            },
                            value: {
                                btType: full("BTFSValueString"),
                                value
                            }
                        }))
                    }
                ]
            }
        });
        await expect(readSheetLayoutExports(api, STUDIO)).resolves.toEqual([
            { featureId: "FsheetA", exportText: "{}" }
        ]);
    });

    it("fails with Onshape's notices when the script fails", async () => {
        const api = new MockOnshapeApi();
        vi.spyOn(api, "post").mockResolvedValue({
            notices: [{ level: "ERROR", message: { message: "Bad script" } }]
        });
        await expect(readSheetLayoutExports(api, STUDIO)).rejects.toThrow(
            /Bad script/
        );
    });
});

describe("writeSheetLayout", () => {
    it("sets only the layout parameter and posts with the listing's versions", async () => {
        const api = new MockOnshapeApi();
        vi.spyOn(api, "get").mockResolvedValue(LISTING);
        const post = vi.spyOn(api, "post").mockResolvedValue({
            feature: { featureId: "FsheetA" },
            featureState: { featureStatus: "WARNING" }
        });
        await expect(
            writeSheetLayout(api, STUDIO, "FsheetA", '{"placements":[]}')
        ).resolves.toEqual({
            featureStatus: "WARNING"
        });
        const [path, options] = post.mock.calls[0];
        expect(path).toBe(
            "/partstudios/d/doc/w/work/e/studio/features/featureid/FsheetA"
        );
        expect(options?.body).toEqual({
            btType: "BTFeatureDefinitionCall-1406",
            feature: withLayout(SHEET_LAYOUT, '{"placements":[]}'),
            sourceMicroversion: "mv1",
            serializationVersion: "1.2.3"
        });
        expect(withLayout(SHEET_LAYOUT, "x")?.parameters).toEqual([
            SHEET_LAYOUT.parameters[0],
            { ...SHEET_LAYOUT.parameters[1], value: "x" }
        ]);
    });

    it("refuses a feature that is not there or has no layout", async () => {
        const api = new MockOnshapeApi();
        vi.spyOn(api, "get").mockResolvedValue(LISTING);
        const post = vi.spyOn(api, "post");
        await expect(
            writeSheetLayout(api, STUDIO, "Fextrude", "{}")
        ).rejects.toThrow(/No Sheet layout/);
        await expect(
            writeSheetLayout(api, STUDIO, "Fnone", "{}")
        ).rejects.toThrow(/No Sheet layout/);
        expect(post).not.toHaveBeenCalled();
    });

    it("writes only to a workspace", async () => {
        const api = new MockOnshapeApi();
        vi.spyOn(api, "get").mockResolvedValue(LISTING);
        await expect(
            writeSheetLayout(
                api,
                { ...STUDIO, instanceType: "v" },
                "FsheetA",
                "{}"
            )
        ).rejects.toThrow();
    });
});
