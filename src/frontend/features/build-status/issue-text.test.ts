import { describe, expect, it } from "vitest";
import { BuildIssueType } from "@backend/features/build-checker/issues";
import { getIssueDescription, getIssueTitle } from "./issue-text";

describe("getIssueTitle", () => {
    // The count is the difference between "go fix this one" and "go fix forty".
    it.each([
        [1, "A configuration has more than one part"],
        [4, "4 configurations have more than one part"],
        [1200, "1,200 configurations have more than one part"]
    ])("counts %i offending configurations", (count, expected) => {
        expect(
            getIssueTitle({
                type: BuildIssueType.CONFIGURATION_MULTIPLE_PARTS,
                values: { size: "large" },
                configurationCount: count
            })
        ).toBe(expected);
    });

    it("says whether an element or the document failed to load", () => {
        const type = BuildIssueType.LOAD_FAILED;
        expect(getIssueTitle({ type, reason: "boom" })).toBe(
            "Element failed to load"
        );
        expect(getIssueTitle({ type })).toBe("Document failed to load");
    });
});

describe("getIssueDescription", () => {
    it("gives a failed load's error", () => {
        expect(
            getIssueDescription({
                type: BuildIssueType.LOAD_FAILED,
                reason: "no such column: fasten_disabled"
            })
        ).toBe("no such column: fasten_disabled");
        expect(
            getIssueDescription({ type: BuildIssueType.LOAD_FAILED })
        ).toBeUndefined();
    });
});
