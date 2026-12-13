/**
 * The elevator blocks, built offline as `fs render` builds them (on OpenCascade): each configuration once, then checked
 * for one part, its vendor's numbers, and its tapped holes.
 */

import { beforeAll, expect, it } from "vitest";
import { MANIFEST_RECORDS, PUBLISHED_WEIGHTS, SOLD_AS } from "../../../featurescripts/elevatorBlocks/blockTables.ts";
import { loadConfig } from "../../src/cli/config.ts";
import { build, partSetStudios } from "../../src/cli/render.ts";
import { shapeBounds, toPlain, type Body, type GeometryModel } from "../../src/eval/geometry.ts";
import { loadGeometryKernel } from "../../src/eval/geometry-node.ts";
import { Evaluator } from "../../src/eval/index.ts";
import { nodeFiles } from "../../src/util/node-files.ts";

const INCH = 0.0254;

interface Built {
    combination: Record<string, string>;
    model: GeometryModel;
    parts: Body[];
}

// Each configuration, by its kit's name
const BUILT = new Map<string, Built>();

beforeAll(async () => {
    const config = loadConfig(nodeFiles, process.cwd());
    await loadGeometryKernel();
    const evaluator = new Evaluator(nodeFiles, config.root, { geometry: true });
    const [ref] = await partSetStudios(config, "elevatorBlocks");
    for (const combination of ref!.studio.combinations()) {
        const record = MANIFEST_RECORDS.find((each) => Object.entries(each.values).every(([id, value]) => combination[id] === value));
        const model = build(evaluator, ref!, combination);
        BUILT.set(record?.name ?? JSON.stringify(combination), { combination, model, parts: model.parts() });
    }
}, 1_200_000);

const built = (name: string): Built => {
    const found = BUILT.get(name);
    if (found === undefined) throw new Error(`No configuration builds ${name}`);
    return found;
};
const part = (name: string): Body => built(name).parts[0]!;
const property = (body: Body, key: string) => toPlain(body.properties.get(key)!);
const kilograms = (body: Body) => property(body, "MASS_OVERRIDE") as number;

it("builds every configuration as one part, named, numbered and made of its kit's", () => {
    expect(BUILT.size).toBe(MANIFEST_RECORDS.length);
    for (const record of MANIFEST_RECORDS) {
        const { parts } = built(record.name);
        expect(parts, record.name).toHaveLength(1);
        expect(property(parts[0]!, "NAME")).toBe(record.name);
        expect(property(parts[0]!, "VENDOR")).toBe(record.vendor);
        if (record.partNumber !== undefined) expect(property(parts[0]!, "PART_NUMBER")).toBe(record.partNumber);
        expect((property(parts[0]!, "MATERIAL") as { name: string }).name).toBe(record.material);
    }
});

it("weighs its vendor's published weight, or else what its parts weigh", () => {
    for (const record of MANIFEST_RECORDS) {
        const sold = SOLD_AS[record.name];
        if (sold !== undefined) expect(kilograms(part(record.name)), record.name).toBe(PUBLISHED_WEIGHTS[sold]);
        else expect(kilograms(part(record.name)), record.name).toBeGreaterThan(0);
    }
});

it("weighs what its configuration holds, where no weight is published", () => {
    const smooth = kilograms(part("Elevator Belt-in-Tube Block (Smooth Pulley, Custom Hardstops)"));
    const bare = kilograms(part("Elevator Belt-in-Tube Block (Smooth Pulley, No Hardstops or Fasteners)"));
    const hardstops = kilograms(part("Elevator Belt-in-Tube Block (Smooth Pulley, WCP Hardstops)"));
    const toothed = kilograms(part("Elevator Belt-in-Tube Block (Toothed Pulley, Custom Hardstops)"));
    expect(smooth).toBeGreaterThan(bare);
    expect(hardstops).toBeGreaterThan(smooth);
    expect(toothed).not.toBe(smooth);
    const inline = ["1/2", "5/8"].map((size) => kilograms(part(`Elevator Bearing Block - Inline (${size} in Bearings)`)));
    expect(inline[0]).not.toBe(inline[1]);
});

it("is its vendor's size", () => {
    // WCP-2113 plugs into a 2x1 tube's end: its head is the tube's outline, 1.5 in over the end, its plug 1.25 in down
    const [lo, hi] = shapeBounds([part("Elevator Belt-in-Tube Block (No Pulley, No Hardstops or Fasteners)").shape!]);
    expect([0, 1, 2].map((i) => (hi[i]! - lo[i]!) / INCH)).toEqual([2, 1, 2.75].map((size) => expect.closeTo(size, 3)));
});

/** The part's tapped holes' attributes: each hole's once. */
function tappedHoles(name: string): Record<string, unknown>[] {
    const { model, parts } = built(name);
    const faces = new Set(parts.flatMap((body) => body.faces));
    const found = new Map<string, Record<string, unknown>>();
    for (const attribute of model.attributes) {
        if (!faces.has(attribute.entity)) continue;
        const value = toPlain(attribute.value) as Record<string, unknown>;
        if (value.isTappedHole === true) found.set(String(value.attributeId), value);
    }
    return [...found.values()];
}

it.each([
    // Seven in its top and four through its plug
    ["Elevator Belt-in-Tube Block (No Pulley, No Hardstops or Fasteners)", 11, 0],
    // Three blind into its end and three through its plug
    ["Elevator Corner Bearing Block (Built-in Tube Plug, Long Spacers)", 6, 3],
    ["Elevator Bearing Block - Clamping (REV)", 1, 0]
])("%s has %i tapped holes marked, %i blind", (name, count, blind) => {
    const holes = tappedHoles(name);
    expect(holes).toHaveLength(count);
    for (const hole of holes) expect(hole.majorDiameter).toBeCloseTo(0.19 * INCH, 6);
    expect(holes.filter((hole) => hole.endType === "BLIND")).toHaveLength(blind);
});
