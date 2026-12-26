/**
 * The elevator blocks, built offline as `fs render` builds them (on brepkit): each configuration once, then checked for
 * one part, its vendor's numbers, its size and its tapped holes.
 */

import { beforeAll, expect, it } from "vitest";
import { BLOCKS, RECORDS, type Block } from "../../../featurescripts/elevatorBlocks/blockTables.ts";
import { STANDARD_COLORS } from "../../../featurescripts/color/colorTables.ts";
import { loadConfig } from "../../src/cli/config.ts";
import { colorOf, markedHoles } from "../../src/cli/part-mesh.ts";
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
    expect(vendors("THRIFTYBOT")).toEqual(new Set(["ThriftyBot"]));
});

it("is its vendor's size", () => {
    // WCP-2113 plugs into a 2x1 tube's end: its head is the tube's outline, 1.5 in over the end, its plug 1.25 in down
    const bare = size("Elevator Belt-in-Tube Block (No Pulley, No Hardstops or Fasteners)");
    expect(bare).toEqual([2, 1, 2.75].map((length) => expect.closeTo(length, 3)));
    // Its hardstops reach out over the belt's open face
    const hardstops = size("Elevator Belt-in-Tube Block (No Pulley, WCP Hardstops)");
    expect(hardstops[1]! - bare[1]!).toBeCloseTo(0.24, 3);
});

it("sets its bearings out by its spacers", () => {
    const [long, short] = ["Long", "Short"].map((length) => size(`Elevator Corner Bearing Block (${length} Spacers)`)[2]!);
    expect(long! - short!).toBeCloseTo(0.21875 - 0.0625, 3);
});

/** The standard colors its faces have of their own. */
function faceColors(name: string): string[] {
    const { model, parts } = built(name);
    const colors = parts[0]!.faces.map((face) => {
        const color = colorOf(model.faceProperties.get(face)?.get("APPEARANCE"));
        const hex = color?.slice(0, 3).map((channel) => Math.round(channel * 255).toString(16).padStart(2, "0")).join("").toUpperCase();
        return STANDARD_COLORS.find((each) => each.hex === hex)?.name ?? `not standard: ${hex}`;
    });
    return [...new Set(colors)].sort();
}

it.each([
    ["Elevator Bearing Block - Inline (3/4 in Bearings)", ["Bearing recess", "General black", "General white", "Light grey", "Steel & neodymium grey"]],
    ["Elevator Bearing Block (Long Spacers)", ["Bearing recess", "General black", "Light grey", "Steel & neodymium grey"]],
    ["Sliding Elevator Bearing Block V2", ["Bearing recess", "General black", "General white", "Light grey", "Steel & neodymium grey", "Zinc-coated steel (nuts)"]]
])("colors every face of %s by FRCDesignLib's standards", (name, colors) => {
    expect(faceColors(name)).toEqual(colors);
});

/** The block's tapped holes' attributes, each hole's once: not its screws' threads, which are marked alike. */
function tappedHoles(name: string): Record<string, unknown>[] {
    const { model, parts } = built(name);
    const faces = new Set(parts.flatMap((body) => body.faces));
    const found = new Map<string, Record<string, unknown>>();
    for (const attribute of model.attributes) {
        if (!faces.has(attribute.entity)) continue;
        const value = toPlain(attribute.value) as Record<string, unknown>;
        if (value.isTappedHole === true && String(value.attributeId).includes(".tapped.")) found.set(String(value.attributeId), value);
    }
    return [...found.values()];
}

it.each([
    // Seven in its top, and four through each side of its plug
    ["Elevator Belt-in-Tube Block (No Pulley, No Hardstops or Fasteners)", 15, 0],
    // Three blind into its end, and three through each side of its plug
    ["Elevator Corner Bearing Block (Built-in Tube Plug, Long Spacers)", 9, 3],
    ["Elevator Bearing Block - Clamping (REV)", 1, 0],
    // Two through each half, besides its clamping screws'
    ["Plate Bearing Block", 4, 0]
])("%s has %i tapped holes marked, %i blind", (name, count, blind) => {
    const holes = tappedHoles(name);
    expect(holes).toHaveLength(count);
    for (const hole of holes) expect(hole.majorDiameter).toBeCloseTo(0.19 * INCH, 6);
    expect(holes.filter((hole) => hole.endType === "BLIND")).toHaveLength(blind);
});

/** The holes a block's screws hold it on by, by set: how far each opens from its tube's face at the origin, in inches. */
function mountingHoles(name: string): Record<string, number[]> {
    const sets: Record<string, number[]> = {};
    for (const { set, origin } of markedHoles(built(name).model)) {
        if (set !== "tapped") (sets[set] ??= []).push(Math.round((origin[2] / INCH) * 1e4) / 1e4);
    }
    return sets;
}

it.each([
    ["Sliding Elevator Bearing Block V2", { holes: [0.255, 0.255, 0.255, 0.255] }],
    ["Sliding Elevator Bearing Block V1", { holes: [0.255, 0.255, 0.255, 0.255] }],
    ["Elevator Bearing Block (Long Spacers)", { holes: [1.125, 1.125, 1.125], sideHoles: [0.75, 0.75, 0.75] }],
    ["Elevator Bearing Block - Clamping (REV)", { holes: [0.1875] }],
    ["Elevator Corner Bearing Block (Long Spacers)", { holes: [1.15, 1.15, 1.15] }],
    ["Plate Bearing Block", {}]
])("%s has its mounting holes marked", (name, holes) => {
    expect(mountingHoles(name)).toEqual(holes);
});

it("has mounting holes, or tapped ones, on every block but a pin or one with its own screws", () => {
    const bare = BLOCKS.filter(({ name }) => markedHoles(built(name).model).length === 0).map(({ name }) => name);
    expect(bare.every((name) => /Pin|Hardware|Fasteners/i.test(name)), bare.join(", ")).toBe(true);
});
