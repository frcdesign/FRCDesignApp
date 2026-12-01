import { describe, expect, it } from "vitest";
import type { ElementPath } from "@backend/lib/onshape/path";
import { PresetId, presetCall } from "./presets";
import { limitHeaderLines } from "./rate-limit";
import { copyElementCall, moveElementCall, type CopyTarget } from "./copy-tab";
import { toCallBody, toDraft } from "./call-draft";

const PART_STUDIO: ElementPath = {
    documentId: "d1",
    instanceType: "w",
    instanceId: "w1",
    elementId: "ps"
};
const ASSEMBLY: ElementPath = { ...PART_STUDIO, elementId: "asm" };

describe("presetCall", () => {
    it("evaluates the script in the Part Studio, as Auto Assembly does", () => {
        expect(
            presetCall(
                PresetId.EVALUATE_FEATURESCRIPT,
                { partStudio: PART_STUDIO, assembly: ASSEMBLY },
                "script"
            )
        ).toEqual({
            method: "POST",
            version: 17,
            path: "/partstudios/d/d1/w/w1/e/ps/featurescript",
            body: { script: "script" }
        });
    });

    it("reads the assembly from the assembly's url", () => {
        expect(
            presetCall(
                PresetId.ASSEMBLY_FEATURES,
                { partStudio: PART_STUDIO, assembly: ASSEMBLY },
                ""
            )?.path
        ).toBe("/assemblies/d/d1/w/w1/e/asm/features");
    });

    it("needs the url its call is against, but session info needs none", () => {
        expect(
            presetCall(
                PresetId.ASSEMBLY_DEFINITION,
                { partStudio: PART_STUDIO },
                ""
            )
        ).toBeUndefined();
        expect(presetCall(PresetId.SESSION_INFO, {}, "")?.path).toBe(
            "/users/sessioninfo"
        );
        expect(
            presetCall(PresetId.DOCUMENT_ELEMENTS, { assembly: ASSEMBLY }, "")
                ?.path
        ).toBe("/documents/d/d1/w/w1/elements");
    });
});

describe("limitHeaderLines", () => {
    it("keeps the headers that look like a limit's, sorted by name", () => {
        expect(
            limitHeaderLines({
                "x-rate-limit-remaining": "99",
                "content-type": "application/json",
                "retry-after": "30",
                "x-rate-limit-limit": "100"
            })
        ).toEqual([
            "retry-after: 30",
            "x-rate-limit-limit: 100",
            "x-rate-limit-remaining: 99"
        ]);
    });
});

describe("copying a tab", () => {
    const TARGET: CopyTarget = {
        workspace: { documentId: "d2", instanceType: "w", instanceId: "w2" },
        anchorElementId: "after"
    };
    const IN_VERSION: ElementPath = {
        ...PART_STUDIO,
        instanceType: "v",
        instanceId: "v1"
    };
    const FLAGS = { isCopy: true, isDeepCopy: false };

    it("moves a copy out of a version, calling on the target", () => {
        expect(moveElementCall(IN_VERSION, TARGET, FLAGS)).toEqual({
            method: "POST",
            version: 17,
            path: "/documents/d/d2/w/w2/moveelement",
            body: {
                elements: ["ps"],
                sourceDocumentId: "d1",
                sourceVersionId: "v1",
                targetDocumentId: "d2",
                targetWorkspaceId: "w2",
                anchorElementId: "after",
                isCopy: true,
                isDeepCopy: false
            }
        });
    });

    it("names a workspace source as one, and refuses a microversion", () => {
        expect(moveElementCall(PART_STUDIO, TARGET, FLAGS)?.body).toMatchObject(
            { sourceWorkspaceId: "w1" }
        );
        expect(
            moveElementCall(
                { ...PART_STUDIO, instanceType: "m", instanceId: "m1" },
                TARGET,
                FLAGS
            )
        ).toBeUndefined();
    });

    it("copies an element only from a workspace", () => {
        expect(copyElementCall(PART_STUDIO, TARGET)).toEqual({
            method: "POST",
            version: 17,
            path: "/elements/copyelement/d2/workspace/w2",
            body: {
                documentIdSource: "d1",
                workspaceIdSource: "w1",
                elementIdSource: "ps",
                anchorElementId: "after"
            }
        });
        expect(copyElementCall(IN_VERSION, TARGET)).toBeUndefined();
    });

    it("opens a built call in the raw request as it would be sent", () => {
        const call = copyElementCall(PART_STUDIO, TARGET)!;
        expect(toCallBody(toDraft(call))).toEqual({ ...call, query: {} });
    });
});
