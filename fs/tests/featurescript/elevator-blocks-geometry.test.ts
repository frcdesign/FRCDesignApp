/**
 * The elevator blocks, built offline as `fs render` builds them (on OpenCascade): each configuration once, then checked
 * for one part, its vendor's numbers, and its tapped holes.
 */

import { beforeAll, expect, it } from "vitest";
import { MANIFEST_RECORDS, PUBLISHED_WEIGHTS } from "../../../featurescripts/elevatorBlocks/blockTables.ts";
import { loadConfig } from "../../src/cli/config.ts";
import { build, partSetStudios } from "../../src/cli/render.ts";
import { shapeBounds, toPlain, volumeProperties, type Body, type GeometryModel } from "../../src/eval/geometry.ts";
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
}, 600_000);

const built = (name: string): Built => {
    const found = BUILT.get(name);
    if (found === undefined) throw new Error(`No configuration builds ${name}`);
    return found;
};
const part = (name: string): Body => built(name).parts[0]!;
const property = (body: Body, key: string) => toPlain(body.properties.get(key)!);
const kilograms = (body: Body) => (property(body, "MATERIAL") as { density: number }).density * volumeProperties(body.shape!).volume;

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

it.each([
    // What the vendor sells, or the configuration nearest it. A block weighs its own parts, each at its material's
    // density: unmodeled hardware (WCP-2113's alignment pins, REV-21-2634's nuts), plated or plastic parts and bearings'
    // cages make up the rest
    ["Elevator Belt-in-Tube Block (No Pulley, Custom Hardstops)", "WCP-2113", 0.3],
    ["Elevator Bearing Block - Inline (3/4 in Bearings)", "WCP-0199", 0.15],
    ["Elevator Bearing Block - Inline Clamping (WCP)", "WCP-0897", 0.15],
    ["Elevator Corner Bearing Block (Built-in Tube Plug, Long Spacers)", "WCP-1810", 0.15],
    ["Elevator Bearing Block (REV)", "REV-20-2051", 0.15],
    ["Elevator Bearing Block - MAXLift Face-Mount (REV)", "REV-21-2634", 0.15]
])("%s weighs about %s's published weight", (name, partNumber, tolerance) => {
    expect(Math.abs(kilograms(part(name)) / PUBLISHED_WEIGHTS[partNumber]! - 1)).toBeLessThan(tolerance);
});

it("weighs what its configuration holds", () => {
    const smooth = kilograms(part("Elevator Belt-in-Tube Block (Smooth Pulley, Custom Hardstops)"));
    const none = kilograms(part("Elevator Belt-in-Tube Block (No Pulley, Custom Hardstops)"));
    const bare = kilograms(part("Elevator Belt-in-Tube Block (No Pulley, No Hardstops or Fasteners)"));
    const hardstops = kilograms(part("Elevator Belt-in-Tube Block (No Pulley, WCP Hardstops)"));
    expect(smooth).toBeGreaterThan(none);
    expect(none).toBeGreaterThan(bare);
    expect(hardstops).toBeGreaterThan(none);
    const inline = ["1/2", "5/8", "3/4"].map((size) => kilograms(part(`Elevator Bearing Block - Inline (${size} in Bearings)`)));
    expect(new Set(inline).size).toBe(3);
    expect(kilograms(part("Elevator Bearing Block - MAXLift Face-Mount with Mounting Hardware (REV)"))).toBeGreaterThan(
        kilograms(part("Elevator Bearing Block - MAXLift Face-Mount (REV)"))
    );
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
