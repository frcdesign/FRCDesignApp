import { describe, expect, it } from "vitest";
import { colorText, parseColor, parseRgba } from "./colors";

describe("parseColor", () => {
    it.each([
        ["4DD188", "4DD188"],
        ["#4dd188", "4DD188"],
        [" #4DD188 ", "4DD188"],
        ["#4D8", "44DD88"],
        ["#4DD18880", "4DD18880"],
        ["#4D88", "44DD8888"],
        ["#4DD188FF", "4DD188"]
    ])("reads the hex code %s", (text, color) => {
        expect(parseColor(text)).toBe(color);
    });

    it.each([
        "77, 209, 136",
        "77 209 136",
        "rgb(77, 209, 136)",
        "RGB(77 209 136)",
        "rgba(77, 209, 136, 1)"
    ])("reads the channels %s", (text) => {
        expect(parseColor(text)).toBe("4DD188");
    });

    it.each(["77, 209, 136, 0.5", "rgba(77, 209, 136, .5)"])(
        "reads the opacity in %s",
        (text) => {
            expect(parseColor(text)).toBe("4DD18880");
        }
    );

    it.each([
        "",
        "#",
        "4DD18",
        "4DD1888",
        "#GGGGGG",
        "256, 0, 0",
        "77, 77",
        "77, 77, 77, 2",
        "green"
    ])("reads no color in %s", (text) => {
        expect(parseColor(text)).toBeUndefined();
    });
});

describe("colorText", () => {
    it("spells an opacity only when there is one", () => {
        expect(colorText([77, 209, 136, 1])).toBe("4DD188");
        expect(colorText([230, 230, 230, 0.8])).toBe("E6E6E6CC");
    });

    it("spells what parseRgba reads", () => {
        expect(parseRgba("E6E6E6CC")).toEqual([230, 230, 230, 0.8]);
    });
});
