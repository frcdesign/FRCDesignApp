import { describe, expect, it } from "vitest";
import { checkLayout, pack } from "nest-pack";
import {
    type Layout,
    readSheetLayoutExport,
    toLayoutText
} from "./sheet-layout";

// Sheet layout's own sample: a plate with a teardrop hole (an arc of 280 degrees), which may be turned over.
const TEARDROP =
    '{"format":"nest-layout 3","units":"mm","settings":{"sheet":{"width":1000,"height":600,"margin":10},"distance":10,"grain":"width"},' +
    '"parts":[{"id":"Teardrop plate","copies":2,"w":120,"h":80,"t":6,"up":"any","check":"120000,80000,901674",' +
    '"outline":[120,80,0,0,80,0,0,0,0,120,0,0],"holes":[[50,40,0,70.807,47.713,-2.747477,70.807,32.287,0]]}]}';

describe("readSheetLayoutExport", () => {
    it("reads Sheet layout's export", () => {
        const read = readSheetLayoutExport(TEARDROP);
        expect("data" in read && read.data.parts[0].id).toBe("Teardrop plate");
    });

    it("says what is wrong with other text", () => {
        expect(readSheetLayoutExport("hello")).toEqual({
            error: expect.stringMatching(/not the export/)
        });
        expect(readSheetLayoutExport('{"format":"nest-layout 2"}')).toEqual({
            error: expect.stringMatching(/nest-layout 3/)
        });
    });
});

describe("toLayoutText", () => {
    it("gives a packed layout as text Sheet layout takes", async () => {
        const read = readSheetLayoutExport(TEARDROP);
        if (!("data" in read)) throw new Error(read.error);
        const { best } = await pack(read.data, { maxTries: 10 });
        const text = best && toLayoutText(best.layout);
        expect(text).toBeDefined();
        const layout = JSON.parse(text ?? "") as Layout;
        expect(layout.settings).toEqual(read.data.settings);
        expect(checkLayout(read.data, layout).problems).toEqual([]);
        expect(layout.placements).toHaveLength(2);
    });

    it("refuses a layout too long for the parameter", () => {
        const placement = {
            id: "x".repeat(200),
            copy: 0,
            sheet: 0,
            x: 0,
            y: 0,
            angle: 0,
            check: ""
        };
        const layout = {
            settings: {
                sheet: { width: 1, height: 1, margin: 0 },
                distance: 0
            },
            placements: Array.from({ length: 600 }, () => placement)
        };
        expect(toLayoutText(layout)).toBeUndefined();
    });
});
