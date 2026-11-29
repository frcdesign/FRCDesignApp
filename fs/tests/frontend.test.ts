// Port of fs/tests/frontend_test.py: what a release keeps in the frontend document for FRCDesignApp.

import { describe, expect, it } from "vitest";
import {
    FrontendTab,
    featureDescription,
    findExample,
    supportsAutoAssembly,
    supportsSimplification,
    tabsInOrder
} from "../src/cli/frontend.ts";

const FS = "FEATURESTUDIO";
const PS = "PARTSTUDIO";

function tab(elementId: string, elementType: string, name?: string, folders: string[] = [], placed = true): FrontendTab {
    return new FrontendTab(elementId, name ?? elementId, elementType, folders, placed);
}

function example(tabs: FrontendTab[], studio: string, name: string): string | undefined {
    return findExample(tabs, studio, name)?.elementId;
}

describe("frontend", () => {
    it("takes the part studio named for the feature in any case", () => {
        const tabs = [tab("extrude", FS), tab("other", PS), tab("ex", PS, "multi extrude")];
        expect(example(tabs, "extrude", "Multi Extrude")).toBe("ex");
    });

    it("shares the example after several features in their folder", () => {
        const folder = ["Basic operations"];
        const tabs = [
            tab("extrude", FS, undefined, folder),
            tab("revolve", FS, undefined, folder),
            tab("ex", PS, "Multi extrude", folder)
        ];
        expect(example(tabs, "extrude", "Multi extrude")).toBe("ex");
        expect(example(tabs, "revolve", "Multi revolve")).toBe("ex");
    });

    it("prefers a named part studio after the feature in its folder", () => {
        const folder = ["Basic operations"];
        const tabs = [tab("early", PS, "Multi extrude"), tab("extrude", FS, undefined, folder), tab("late", PS, "Multi extrude", folder)];
        expect(example(tabs, "extrude", "Multi extrude")).toBe("late");
    });

    it("looks only after the feature and only in its own folder", () => {
        const folder = ["Basic operations"];
        const tabs = [
            tab("before", PS, undefined, folder),
            tab("extrude", FS, undefined, folder),
            tab("nested", PS, undefined, [...folder, "Inner"])
        ];
        expect(example(tabs, "extrude", "Multi extrude")).toBeUndefined();
    });

    it("skips deprecated part studios", () => {
        const tabs = [tab("extrude", FS), tab("old", PS, "DEPRECATED Multi extrude"), tab("gone", PS, undefined, ["Deprecated"])];
        expect(example(tabs, "extrude", "Multi extrude")).toBeUndefined();
    });

    it("an unplaced studio finds its example by name alone", () => {
        const tabs = [tab("next", PS), tab("ex", PS, "Multi extrude"), tab("extrude", FS, undefined, [], false)];
        expect(example(tabs, "extrude", "Multi extrude")).toBe("ex");
    });

    it("tabs in order follows the folder tree and leaves out none", () => {
        const elements = [
            { id: "a", name: "A", elementType: FS },
            { id: "b", name: "B", elementType: PS },
            { id: "c", name: "C", elementType: PS }
        ];
        const root = { groups: [{ groupName: "Parts", groups: [{ elementId: "b" }] }, { elementId: "a" }] };
        expect(tabsInOrder(elements, root).map((t) => [t.elementId, t.folders, t.placed])).toEqual([
            ["b", ["Parts"], true],
            ["a", [], true],
            ["c", [], false]
        ]);
        expect(tabsInOrder(elements, undefined).map((t) => t.placed)).toEqual([false, false, false]);
    });

    it("the description is its literal without the credit", () => {
        const code = '"Feature Type Description" : "Add \\"tube\\".<br><br>Or channel." ~ CREDIT,';
        expect(featureDescription(code)).toBe('Add "tube".\n\nOr channel.');
    });

    it("support comes from the feature's own annotation keys", () => {
        const code = '"Feature Type Name" : "Robot motor", "Auto Assembly" : true, "Simplification" : false,';
        expect(supportsAutoAssembly(code)).toBe(true);
        expect(supportsSimplification(code)).toBe(false);
        expect(supportsAutoAssembly('"Feature Type Name" : "Robot grid",')).toBe(false);
    });
});
