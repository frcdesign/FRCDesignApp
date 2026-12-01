/** Tests for drawing icons (icons.ts, with GEOS from icons-geos.ts) and generating them from definitions. */

import * as fs from "node:fs";
import * as os from "node:os";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { generate } from "../src/cli/gen.ts";
import {
    FACE,
    GeometryUnavailable,
    Icon,
    OUTLINE,
    SIDE,
    WHITE,
    circle,
    difference,
    geometry,
    path,
    previewPage,
    roundCorners,
    roundedRectangle,
    setGeometryEngine,
    svgNumber,
    sweep
} from "../src/cli/icons.ts";
import { loadGeosEngine, useGeos } from "../src/cli/icons-geos.ts";
import { iconEntries } from "../src/cli/icons-node.ts";
import { nodeFiles } from "../src/util/node-files.ts";
import { toPosix } from "../src/util/path.ts";

const ICONS = new URL("../src/cli/icons.ts", import.meta.url).href;
const ROOT = new URL("../../", import.meta.url);

let tmp: string;

beforeEach(async () => {
    await useGeos();
    tmp =toPosix(fs.realpathSync(fs.mkdtempSync(`${os.tmpdir()}/fs-icons-`)));
});

afterEach(() => {
    fs.rmSync(tmp, { recursive: true, force: true });
});

describe("drawing", () => {
    it("path is compact", () => {
        const data = path(roundedRectangle(2, 2, 18, 18, 0));
        expect(data.startsWith("M") && data.endsWith("Z")).toBe(true);
        // Whole numbers lose their decimals, and a square has just its corners
        expect(data).toMatch(/^M[\d. L]+Z$/);
        expect(data.split("L").length - 1).toBe(3);
        expect(data).not.toContain(".00");
    });

    it("sweep goes back up and to the left", () => {
        expect(geometry().bounds(sweep(roundedRectangle(4, 4, 10, 10, 0), 2))).toEqual([2, 2, 10, 10]);
    });

    it("round corners rounds only convex corners", () => {
        const square = roundedRectangle(0, 0, 10, 10, 0);
        const notched = difference(square, roundedRectangle(5, 5, 10, 10, 0));
        const rounded = roundCorners(notched, 1);
        // The outside corners are rounded off, the inside one isn't
        expect(geometry().area(rounded)).toBeLessThan(geometry().area(notched));
        expect(geometry().covers(rounded, roundedRectangle(4, 4, 5, 5, 0))).toBe(true);
    });

    it("icon draws in Onshape's colors", () => {
        const svg = new Icon().extrusion(roundedRectangle(3, 3, 19, 19, 2), 2).through(circle([11, 11], 3)).render();
        expect(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">')).toBe(true);
        for (const color of [OUTLINE, FACE, SIDE, WHITE]) expect(svg).toContain(`fill="${color}"`);
        // A cut's wall and opening are clipped to it
        expect(svg).toContain('clip-path="url(#c1)"');
    });

    it("needs a geometry engine to draw", () => {
        setGeometryEngine(null);
        expect(() => circle([10, 10], 5)).toThrow(GeometryUnavailable);
    });

    it("draws the committed icons as shapely did", async () => {
        for (const icon of [
            "gear/robotGearIcon",
            "lighten/quickRibIcon",
            "lighten/robotLightenIcon",
            "shaft/robotShaftIcon",
            "spacer/robotSpacerIcon"
        ]) {
            const source = new URL(`featurescripts/released/${icon}`, ROOT);
            const { ICON } = (await import(`${source.href}.ts`)) as { ICON: () => Icon };
            const committed = fs.readFileSync(new URL(`${source.href}.svg`), "utf8").replace(/\r\n/g, "\n");
            expect(ICON().render(), icon).toBe(committed);
        }
    });

    it("writes numbers as Python's .2f, trimmed", () => {
        expect([svgNumber(2), svgNumber(2.5), svgNumber(0.125), svgNumber(0.375), svgNumber(-0.001)]).toEqual(["2", "2.5", "0.12", "0.38", "-0"]);
    });
});

it("icon definitions generate SVGs", async () => {
    fs.writeFileSync(
        `${tmp}/icon.ts`,
        `import { Icon, circle, WHITE } from "${ICONS}";\nexport const ICON = () => new Icon().fill(circle([10, 10], 5), WHITE);\n`
    );
    // Without a geometry engine, it's left as it is, and said so
    setGeometryEngine(null);
    let [result] = await generate(nodeFiles, tmp, null);
    expect(result!.output).toBe(`${tmp}/icon.svg`);
    expect(result!.changed).toBe(false);
    expect(result!.skipped).toMatch(/geometry engine/);
    setGeometryEngine(await loadGeosEngine());
    [result] = await generate(nodeFiles, tmp, null);
    expect(result!.code.startsWith("<svg") && result!.changed).toBe(true);
    fs.writeFileSync(result!.output, result!.code);
    [result] = await generate(nodeFiles, tmp, null);
    expect(result!.changed).toBe(false);
});

it("preview page shows each icon big and small", () => {
    const icon = `${tmp}/a.svg`;
    fs.writeFileSync(icon, new Icon().render());
    const [entry] = iconEntries([icon]);
    const page = previewPage([entry!]);
    expect(page.split(entry!.uri).length - 1).toBe(3);
    expect(page).toContain("width:20px");
});
