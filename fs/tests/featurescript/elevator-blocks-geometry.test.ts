/**
 * The elevator blocks, built offline as `fs render` builds them (on brepkit): each configuration once, then checked for
 * one part, its vendor's numbers, its size and its tapped holes.
 */

import { beforeAll, expect, it } from "vitest";
import { BLOCKS, RECORDS, type Block } from "../../../featurescripts/elevatorBlocks/blockTables.ts";
import { loadConfig } from "../../src/cli/config.ts";
import { build, partSetStudios } from "../../src/cli/render.ts";
import { toPlain, type Body, type GeometryModel } from "../../src/eval/geometry.ts";
import { loadGeometryKernel } from "../../src/eval/geometry-node.ts";
import { Evaluator } from "../../src/eval/index.ts";
import { nodeFiles } from "../../src/util/node-files.ts";

const INCH = 0.0254;

interface Built {
    model: GeometryModel;
    parts: Body[];
}

// Each configuration, by its block's name
const BUILT = new Map<string, Built>();

beforeAll(async () => {
    const config = loadConfig(nodeFiles, process.cwd());
    await loadGeometryKernel();
    const evaluator = new Evaluator(nodeFiles, config.root, { geometry: true });
    const [ref] = await partSetStudios(config, "elevatorBlocks");
    const records = RECORDS.elevatorBlock!.items().map(([, record]) => record);
    for (const combination of ref!.studio.combinations()) {
        const record = records.find((each) => Object.entries(each.values).every(([id, value]) => combination[id] === value));
        const model = build(evaluator, ref!, combination);
        BUILT.set(record?.name ?? JSON.stringify(combination), { model, parts: model.parts() });
    }
}, 300_000);

function built(name: string): Built {
    const found = BUILT.get(name);
    if (found === undefined) throw new Error(`No configuration builds ${name}`);
    return found;
}

function property(name: string, key: string): unknown {
    const value = built(name).parts[0]!.properties.get(key);
    return value === undefined ? undefined : toPlain(value);
}

/** Its size along X, Y and Z, in inches. */
function size(name: string): number[] {
    const { model, parts } = built(name);
    const [lo, hi] = model.solids.bounds(parts.map((body) => body.shape!.solid!));
    return [0, 1, 2].map((i) => (hi[i]! - lo[i]!) / INCH);
}

it("builds every configuration as one part, named, numbered and weighed as its block", () => {
    expect([...BUILT.keys()].sort()).toEqual(BLOCKS.map((block) => block.name).sort());
    for (const block of BLOCKS) {
        expect(built(block.name).parts, block.name).toHaveLength(1);
        expect(property(block.name, "NAME")).toBe(block.name);
        expect(property(block.name, "PART_NUMBER")).toBe(block.partNumber);
        expect((property(block.name, "MATERIAL") as { name: string }).name).toBe(block.material === "STEEL" ? "Steel" : "Aluminum - 6061");
        expect(property(block.name, "MASS_OVERRIDE")).toBeCloseTo(block.mass, 6);
    }
});

it("has its vendor's short name", () => {
    const vendors = (vendor: Block["vendor"]) => new Set(BLOCKS.filter((block) => block.vendor === vendor).map((block) => property(block.name, "VENDOR")));
    expect(vendors("WCP")).toEqual(new Set(["WCP"]));
    expect(vendors("REV")).toEqual(new Set(["REV"]));
    expect(vendors("SDS")).toEqual(new Set(["SDS"]));
    expect(vendors("TTB")).toEqual(new Set(["ThriftyBot"]));
});

it("is its vendor's size", () => {
    // WCP-2113 plugs into a 2x1 tube's end: its head is the tube's outline, 1.5 in over the end, its plug 1.25 in down
    const bare = size("Elevator Belt-in-Tube Block (No Pulley, No Hardstops or Fasteners)");
    expect(bare).toEqual([2, 1, 2.75].map((length) => expect.closeTo(length, 3)));
    // Its hardstops add 1/4 in to each side
    const hardstops = size("Elevator Belt-in-Tube Block (No Pulley, WCP Hardstops)");
    const custom = size("Elevator Belt-in-Tube Block (No Pulley, Custom Hardstops)");
    expect(hardstops[0]! - custom[0]!).toBeCloseTo(0.5, 3);
});

it("sets its bearings out by its spacers", () => {
    const [long, short] = ["Long", "Short"].map((length) => size(`Elevator Corner Bearing Block (${length} Spacers)`)[2]!);
    expect(long! - short!).toBeCloseTo(0.21875 - 0.0625, 3);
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
    // Seven in its top, and four through each side of its plug
    ["Elevator Belt-in-Tube Block (No Pulley, No Hardstops or Fasteners)", 15, 0],
    // Three blind into its end, and three through each side of its plug
    ["Elevator Corner Bearing Block (Built-in Tube Plug, Long Spacers)", 9, 3],
    ["Elevator Bearing Block - Clamping (REV)", 1, 0]
])("%s has %i tapped holes marked, %i blind", (name, count, blind) => {
    const holes = tappedHoles(name);
    expect(holes).toHaveLength(count);
    for (const hole of holes) expect(hole.majorDiameter).toBeCloseTo(0.19 * INCH, 6);
    expect(holes.filter((hole) => hole.endType === "BLIND")).toHaveLength(blind);
});
