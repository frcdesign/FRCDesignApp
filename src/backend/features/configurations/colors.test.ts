import * as fs from "node:fs";
import { describe, expect, it } from "vitest";
import {
    parseColor,
    STANDARD_COLORS,
    StandardColor,
    standardColorOf
} from "./colors";

const ROBOT_COLOR = new URL(
    "../../../../featurescripts/color/robotColor.fs",
    import.meta.url
);

describe("parseColor", () => {
    it.each(["4DD188", "#4dd188", " #4DD188 ", "#4D8"])(
        "reads the hex code %s",
        (text) => {
            expect(parseColor(text)).toBe(
                text === "#4D8" ? "44DD88" : "4DD188"
            );
        }
    );

    it.each([
        "77, 209, 136",
        "77 209 136",
        "rgb(77, 209, 136)",
        "RGB(77 209 136)"
    ])("reads the channels %s", (text) => {
        expect(parseColor(text)).toBe("4DD188");
    });

    it.each(["", "#", "4DD18", "#GGGGGG", "256, 0, 0", "77, 77", "green"])(
        "reads no color in %s",
        (text) => {
            expect(parseColor(text)).toBeUndefined();
        }
    );
});

describe("standard colors", () => {
    it("are robotColor.fs's opaque standard colors, after printed green", () => {
        const source = fs.readFileSync(ROBOT_COLOR, "utf8");
        const standards = [
            ...source.matchAll(
                /StandardColor\.([A-Z_]+) : hexColor\("#([0-9A-F]{6})"\)/g
            )
        ].map(([, id, hex]) => [id, hex]);
        expect(Object.entries(STANDARD_COLORS)).toEqual([
            [StandardColor.PRINTED_GREEN, "4DD188"],
            ...standards
        ]);
    });

    it("are found however they're spelled", () => {
        expect(standardColorOf("#c90202")).toBe(StandardColor.RED);
        expect(standardColorOf("201, 2, 2")).toBe(StandardColor.RED);
        expect(standardColorOf("123456")).toBeUndefined();
    });
});
