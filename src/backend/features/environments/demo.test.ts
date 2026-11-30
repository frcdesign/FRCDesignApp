import { describe, expect, it } from "vitest";
import { demoDocumentOf } from "./demo";

const IDS = {
    DEMO_DOCUMENT_ID: "a".repeat(24),
    DEMO_WORKSPACE_ID: "b".repeat(24),
    DEMO_PART_STUDIO_ID: "c".repeat(24),
    DEMO_ASSEMBLY_ID: "d".repeat(24)
};

describe("the demo document", () => {
    it("is offered on staging, PR environments and dev", () => {
        for (const environment of ["staging", "pr", "development", undefined]) {
            expect(
                demoDocumentOf({ ENVIRONMENT: environment, ...IDS })
            ).toEqual({
                documentId: IDS.DEMO_DOCUMENT_ID,
                workspaceId: IDS.DEMO_WORKSPACE_ID,
                partStudioId: IDS.DEMO_PART_STUDIO_ID,
                assemblyId: IDS.DEMO_ASSEMBLY_ID
            });
        }
    });

    it("is never offered in production, or the seed", () => {
        expect(
            demoDocumentOf({ ENVIRONMENT: "production", ...IDS })
        ).toBeUndefined();
        expect(demoDocumentOf({ ENVIRONMENT: "seed", ...IDS })).toBeUndefined();
    });

    it("is off until every id is set", () => {
        expect(
            demoDocumentOf({
                ENVIRONMENT: "staging",
                ...IDS,
                DEMO_ASSEMBLY_ID: ""
            })
        ).toBeUndefined();
    });
});
