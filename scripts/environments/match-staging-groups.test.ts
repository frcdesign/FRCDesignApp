import { describe, expect, it } from "vitest";
import { matchStagingSql } from "./match-staging-groups.ts";

describe("matching staging's groups to production's", () => {
    it("adds only the groups staging lacks, unloaded, and production's library settings", () => {
        const sql = matchStagingSql(
            [
                {
                    library_id: "frc-design-lib",
                    document_id: "a",
                    name: "Gears",
                    sort_order: 2,
                    sort_alphabetically: 1
                },
                {
                    library_id: "frc-design-lib",
                    document_id: "b",
                    name: "Team's parts",
                    sort_order: 3
                }
            ],
            [{ id: "frc-design-lib", hold_new_versions: 0 }],
            [{ library_id: "frc-design-lib", document_id: "a" }],
            () => "new-id"
        );
        expect(sql.trim().split("\n")).toEqual([
            "INSERT INTO libraries (id, hold_new_versions) VALUES ('frc-design-lib', 0) " +
                "ON CONFLICT (id) DO UPDATE SET hold_new_versions = excluded.hold_new_versions;",
            "INSERT INTO groups (id, library_id, name, document_id, version_id, sort_order, sort_alphabetically, build_issues) " +
                "VALUES ('new-id', 'frc-design-lib', 'Team''s parts', 'b', 'placeholder', 3, 0, '[{\"type\":\"not-loaded\"}]');"
        ]);
    });
});
