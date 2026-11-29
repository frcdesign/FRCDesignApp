import { afterEach, expect, it, vi } from "vitest";
import { main, search, stdErrors } from "../src/cli/std-errors.ts";

const SOURCE = `FeatureScript 2960;
/**
 * @internal
 * The built-in user-facing errors available within Onshape.
 */
export enum ErrorStringEnum
{
    NO_ERROR,
    /* Could not shell part with selections. */
    SHELL_FAILED,
    /* Selected offset is too large,
       decrease the value. */
    EXTRUDE_OFFSET_TOO_DEEP
}
`;

afterEach(() => {
    vi.restoreAllMocks();
});

it("each error has the comment above it as its message", () => {
    expect(Object.fromEntries(stdErrors(SOURCE))).toEqual({
        SHELL_FAILED: "Could not shell part with selections.",
        EXTRUDE_OFFSET_TOO_DEEP: "Selected offset is too large, decrease the value."
    });
});

it("search needs every word in the message or name", () => {
    const errors = stdErrors(SOURCE);
    expect(search(["shell"], errors)).toEqual([["SHELL_FAILED", "Could not shell part with selections."]]);
    expect(search(["TOO", "decrease"], errors)).toEqual([
        ["EXTRUDE_OFFSET_TOO_DEEP", "Selected offset is too large, decrease the value."]
    ]);
    expect(search(["shell", "decrease"], errors)).toEqual([]);
});

it("std has its errors' messages", () => {
    const errors = stdErrors();
    expect(errors.size).toBeGreaterThan(1000);
    expect(errors.get("BOOLEAN_NON_MANIFOLD_RESULT")).toBe("Boolean operation would result in non-manifold body.");
});

it("main prints matches", () => {
    const lines: string[] = [];
    vi.spyOn(console, "log").mockImplementation((line: string) => void lines.push(line));
    expect(main(["non-manifold", "boolean"])).toBe(0);
    expect(lines).toContain("BOOLEAN_NON_MANIFOLD_RESULT: Boolean operation would result in non-manifold body.");
});
