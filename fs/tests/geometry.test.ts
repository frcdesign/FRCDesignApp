/**
 * The evaluator's geometry (`fs/src/eval/geometry.ts`, on OpenCascade): operations, queries, evaluations and feature
 * rollback, on FeatureScript written here, so they don't depend on what's in the features.
 */

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, expect, it } from "vitest";
import { buildFeature, BuildError } from "../src/eval/build-part.ts";
import { meshPart } from "../src/cli/part-mesh.ts";
import { stepFile } from "../src/cli/part-step.ts";
import { png, render } from "../src/cli/raster.ts";
import { geometryType, occ, shapeBounds, toPlain, volumeProperties, type GeometryModel } from "../src/eval/geometry.ts";
import { loadGeometryKernel } from "../src/eval/geometry-node.ts";
import { fontsModule } from "../src/cli/gen-fonts.ts";
import { Evaluator, FSError } from "../src/eval/index.ts";
import { fontFor, layOutText, type TextOptions } from "../src/eval/text.ts";
import { nodeFiles } from "../src/util/node-files.ts";
import { tempRepo, writeFile } from "./cli-helpers.ts";

const STD = fileURLToPath(new URL("../std", import.meta.url)).replace(/\\/g, "/");
const start = process.cwd();
let repo: string;
let evaluator: Evaluator;

const FEATURES = `FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

annotation { "Feature Type Name" : "Ring" }
export const ring = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Outer" }
        isLength(definition.outer, LENGTH_BOUNDS);
        annotation { "Name" : "Inner" }
        isLength(definition.inner, LENGTH_BOUNDS);
        annotation { "Name" : "Inner loops" }
        definition.filter is boolean;
    }
    {
        const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : XY_PLANE });
        skCircle(sketch, "outer", { "center" : vector(0, 0) * meter, "radius" : definition.outer });
        skCircle(sketch, "inner", { "center" : vector(0, 0) * meter, "radius" : definition.inner });
        skSolve(sketch);
        opExtrude(context, id + "extrude", {
                    "entities" : qSketchRegion(id + "sketch", definition.filter),
                    "direction" : Z_DIRECTION,
                    "endBound" : BoundingType.BLIND,
                    "endDepth" : 1 * millimeter
                });
        opDeleteBodies(context, id + "delete", { "entities" : qCreatedBy(id + "sketch", EntityType.BODY) });
        setProperty(context, { "entities" : qCreatedBy(id + "extrude", EntityType.BODY), "propertyType" : PropertyType.NAME, "value" : "Ring" });
    });

annotation { "Feature Type Name" : "Label" }
export const label = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
    }
    {
        const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : XY_PLANE });
        skText(sketch, "text", { "text" : "TOP", "fontName" : "OpenSans-Bold.ttf", "firstCorner" : vector(0, 0) * millimeter, "secondCorner" : vector(100, 10) * millimeter });
        skSolve(sketch);
        opExtrude(context, id + "extrude", {
                    "entities" : qSketchRegion(id + "sketch", true),
                    "direction" : Z_DIRECTION,
                    "endBound" : BoundingType.BLIND,
                    "endDepth" : 1 * millimeter
                });
        const top = qCreatedBy(id + "sketch", EntityType.EDGE)->qConstructionFilter(ConstructionObject.YES)->qNthElement(1);
        setProperty(context, { "entities" : qCreatedBy(id + "extrude", EntityType.BODY), "propertyType" : PropertyType.NAME, "value" : "" ~ evLength(context, { "entities" : top }) / millimeter });
    });

annotation { "Feature Type Name" : "Drilled block" }
export const drilledBlock = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
    }
    {
        const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : XY_PLANE });
        skRectangle(sketch, "block", { "firstCorner" : vector(-10, -10) * millimeter, "secondCorner" : vector(10, 10) * millimeter });
        skSolve(sketch);
        opExtrude(context, id + "block", {
                    "entities" : qSketchRegion(id + "sketch"),
                    "direction" : Z_DIRECTION,
                    "endBound" : BoundingType.BLIND,
                    "endDepth" : 5 * millimeter
                });
        // A pin revolved through it, from a profile in the XZ plane, then cut out
        const profile = newSketchOnPlane(context, id + "profile", { "sketchPlane" : plane(WORLD_ORIGIN, -Y_DIRECTION, X_DIRECTION) });
        skPolyline(profile, "pin", { "points" : [vector(0, -1) * millimeter, vector(3, -1) * millimeter, vector(3, 6) * millimeter,
                    vector(0, 6) * millimeter, vector(0, -1) * millimeter] });
        skSolve(profile);
        opRevolve(context, id + "pin", {
                    "entities" : qSketchRegion(id + "profile"),
                    "axis" : line(WORLD_ORIGIN, Z_DIRECTION),
                    "angleForward" : 2 * PI * radian
                });
        opBoolean(context, id + "drill", {
                    "tools" : qCreatedBy(id + "pin", EntityType.BODY),
                    "targets" : qCreatedBy(id + "block", EntityType.BODY),
                    "operationType" : BooleanOperationType.SUBTRACTION
                });
        const block = qCreatedBy(id + "block", EntityType.BODY);
        const hole = qOwnedByBody(block, EntityType.FACE)->qGeometry(GeometryType.CYLINDER)->qContainsPoint(vector(3, 0, 2.5) * millimeter);
        if (size(evaluateQuery(context, hole)) != 1)
            throw regenError("Expected the hole's face");
        const cylinder = evSurfaceDefinition(context, { "face" : hole });
        if (abs(cylinder.radius - 3 * millimeter) > 1e-9 * meter)
            throw regenError("Expected a 3 mm radius");
        if (abs(evVolume(context, { "entities" : block }) - (2000 - 45 * PI) * millimeter ^ 3) > 1e-12 * meter ^ 3)
            throw regenError("Expected the drilled block's volume");
        setAttribute(context, { "entities" : hole, "name" : "hole", "attribute" : { "diameter" : 6 * millimeter } });
        opMateConnector(context, id + "mate", { "coordSystem" : coordSystem(WORLD_ORIGIN, X_DIRECTION, Z_DIRECTION), "owner" : block });
        opDeleteBodies(context, id + "delete", { "entities" : qSketchFilter(qCreatedBy(id, EntityType.BODY), SketchObject.YES) });
    });

annotation { "Feature Type Name" : "Frustum" }
export const frustum = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
    }
    {
        // A 10 mm square, lofted 5 mm up to a 6 mm one drawn clockwise
        const bottom = newSketchOnPlane(context, id + "bottom", { "sketchPlane" : XY_PLANE });
        skRectangle(bottom, "square", { "firstCorner" : vector(-5, -5) * millimeter, "secondCorner" : vector(5, 5) * millimeter });
        skSolve(bottom);
        const top = newSketchOnPlane(context, id + "top", { "sketchPlane" : plane(vector(0, 0, 5) * millimeter, Z_DIRECTION, X_DIRECTION) });
        skPolyline(top, "square", { "points" : [vector(-3, -3) * millimeter, vector(-3, 3) * millimeter, vector(3, 3) * millimeter,
                    vector(3, -3) * millimeter, vector(-3, -3) * millimeter] });
        skSolve(top);
        opLoft(context, id + "loft", { "profileSubqueries" : [qSketchRegion(id + "bottom"), qSketchRegion(id + "top")], "bodyType" : ToolBodyType.SOLID });
        opDeleteBodies(context, id + "delete", { "entities" : qSketchFilter(qCreatedBy(id, EntityType.BODY), SketchObject.YES) });
    });

annotation { "Feature Type Name" : "Slot" }
export const slot = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
    }
    {
        // A stadium: two half circles joined by lines, then intersected with a 4 mm square centered on it
        const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : XY_PLANE });
        skLineSegment(sketch, "bottom", { "start" : vector(-5, -2) * millimeter, "end" : vector(5, -2) * millimeter });
        skArc(sketch, "right", { "start" : vector(5, -2) * millimeter, "mid" : vector(7, 0) * millimeter, "end" : vector(5, 2) * millimeter });
        skLineSegment(sketch, "top", { "start" : vector(5, 2) * millimeter, "end" : vector(-5, 2) * millimeter });
        skArc(sketch, "left", { "start" : vector(-5, 2) * millimeter, "mid" : vector(-7, 0) * millimeter, "end" : vector(-5, -2) * millimeter });
        skSolve(sketch);
        opExtrude(context, id + "slot", {
                    "entities" : qSketchRegion(id + "sketch"),
                    "direction" : Z_DIRECTION,
                    "endBound" : BoundingType.BLIND,
                    "endDepth" : 1 * millimeter
                });
        if (definition.intersect)
        {
            const square = newSketchOnPlane(context, id + "square", { "sketchPlane" : XY_PLANE });
            skRectangle(square, "square", { "firstCorner" : vector(-2, -3) * millimeter, "secondCorner" : vector(2, 3) * millimeter });
            skSolve(square);
            opExtrude(context, id + "box", {
                        "entities" : qSketchRegion(id + "square"),
                        "direction" : Z_DIRECTION,
                        "endBound" : BoundingType.BLIND,
                        "endDepth" : 2 * millimeter
                    });
            opBoolean(context, id + "common", {
                        "tools" : qUnion([qCreatedBy(id + "slot", EntityType.BODY), qCreatedBy(id + "box", EntityType.BODY)]),
                        "operationType" : BooleanOperationType.INTERSECTION
                    });
        }
        opDeleteBodies(context, id + "delete", { "entities" : qSketchFilter(qCreatedBy(id, EntityType.BODY), SketchObject.YES) });
    });

annotation { "Feature Type Name" : "Patterned" }
export const patterned = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
    }
    {
        const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : XY_PLANE });
        skRectangle(sketch, "block", { "firstCorner" : vector(10, -1) * millimeter, "secondCorner" : vector(12, 1) * millimeter });
        skSolve(sketch);
        opExtrude(context, id + "block", {
                    "entities" : qSketchRegion(id + "sketch"),
                    "direction" : Z_DIRECTION,
                    "endBound" : BoundingType.BLIND,
                    "endDepth" : 3 * millimeter
                });
        setProperty(context, { "entities" : qCreatedBy(id + "block", EntityType.BODY), "propertyType" : PropertyType.APPEARANCE, "value" : color(1, 0, 0) });
        setProperty(context, { "entities" : qCreatedBy(id + "block", EntityType.FACE)->qNthElement(0), "propertyType" : PropertyType.APPEARANCE, "value" : color(0, 0, 1) });
        // A quarter turn about Z, and a shift up
        opPattern(context, id + "pattern", {
                    "entities" : qCreatedBy(id + "block", EntityType.BODY),
                    "transforms" : [rotationAround(Z_AXIS, 90 * degree), transform(vector(0, 0, 5) * millimeter)],
                    "instanceNames" : ["turned", "raised"]
                });
        opDeleteBodies(context, id + "delete", { "entities" : qCreatedBy(id + "sketch", EntityType.BODY) });
    });

annotation { "Feature Type Name" : "Broken" }
export const broken = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
    }
    {
        const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : XY_PLANE });
        skCircle(sketch, "c", { "center" : vector(0, 0) * meter, "radius" : 1 * millimeter });
        skSolve(sketch);
        opExtrude(context, id + "extrude", {
                    "entities" : qSketchRegion(id + "sketch"),
                    "direction" : Z_DIRECTION,
                    "endBound" : BoundingType.BLIND,
                    "endDepth" : 1 * millimeter
                });
        throw regenError("On purpose");
    });

annotation { "Feature Type Name" : "Moved" }
export const moved = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
    }
    {
        const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : XY_PLANE });
        skRectangle(sketch, "r", { "firstCorner" : vector(0, 0) * millimeter, "secondCorner" : vector(2, 3) * millimeter });
        skSolve(sketch);
        opExtrude(context, id + "extrude", {
                    "entities" : qSketchRegion(id + "sketch"),
                    "direction" : Z_DIRECTION,
                    "endBound" : BoundingType.BLIND,
                    "endDepth" : 4 * millimeter
                });
        const body = qCreatedBy(id + "extrude", EntityType.BODY);
        setProperty(context, { "entities" : qCreatedBy(id + "extrude", EntityType.FACE)->qNthElement(0), "propertyType" : PropertyType.APPEARANCE, "value" : color(0, 0, 1) });
        opMateConnector(context, id + "mate", { "coordSystem" : coordSystem(WORLD_ORIGIN, X_DIRECTION, Z_DIRECTION), "owner" : body });
        opDeleteBodies(context, id + "delete", { "entities" : qCreatedBy(id + "sketch", EntityType.BODY) });
        // Its Z onto X, and 10 mm along Y
        opTransform(context, id + "transform", {
                    "bodies" : body,
                    "transform" : toWorld(coordSystem(vector(0, 10, 0) * millimeter, Y_DIRECTION, X_DIRECTION))
                });
    });

annotation { "Feature Type Name" : "Unmodeled" }
export const unmodeled = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
    }
    {
        opFitSpline(context, id + "spline", { "points" : [vector(0, 0, 0) * meter, vector(1, 1, 0) * millimeter] });
    });

annotation { "Feature Type Name" : "Recovered" }
export const recovered = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
    }
    {
        try silent
        {
            opFitSpline(context, id + "spline", { "points" : [vector(0, 0, 0) * meter, vector(1, 1, 0) * millimeter] });
        }
        throw regenError("Later");
    });
`;

beforeAll(async () => {
    repo = tempRepo();
    writeFile(`${repo}/fs.toml`, `documents.backend = { role = "backend", url = "https://cad.onshape.com/documents/d/w/w" }\nstd = "${STD}"\n`);
    writeFile(`${repo}/featurescripts/parts.fs`, FEATURES);
    await loadGeometryKernel();
    evaluator = new Evaluator(nodeFiles, repo, { geometry: true });
}, 60_000);

afterAll(() => {
    process.chdir(start);
});

function onlyPart(model: GeometryModel) {
    const parts = model.parts();
    expect(parts).toHaveLength(1);
    return parts[0]!;
}

it.each([
    [true, 10 ** 2 - 4 ** 2],
    [false, 10 ** 2]
])("extrudes a sketch's regions, leaving out those inside its holes when it filters inner loops (%s)", (filter, expected) => {
    const model = buildFeature(evaluator, "parts.fs", "ring", { outer: "10 * millimeter", inner: "4 * millimeter", filter: String(filter) });
    const part = onlyPart(model);
    expect(volumeProperties(part.shape!).volume).toBeCloseTo(Math.PI * expected * 1e-9, 15);
    expect([...model.bodies.values()].filter((body) => body.sketch !== undefined)).toEqual([]);
    expect(part.properties.get("NAME")).toBe("Ring");
});

it("draws text in its font, with its counters, as wide as its box's top", () => {
    const font = fontFor("OpenSans-Bold.ttf");
    const scale = 10 / (font.ascender - font.descender);
    const parts = buildFeature(evaluator, "parts.fs", "label", {}).parts();
    // T, O with its counter, and P with its
    expect(parts).toHaveLength(3);
    const advances = [..."TOP"].reduce((sum, character) => sum + font.glyphs[character]!.advance, 0);
    expect(Number(parts[0]!.properties.get("NAME"))).toBeCloseTo(advances * scale, 9);
    const [lo, hi] = shapeBounds(parts.map((part) => part.shape!));
    expect(hi[1] * 1000).toBeLessThan(10);
    // The T sits on the baseline, the descender above the box's bottom
    const t = parts.reduce((a, b) => (volumeProperties(a.shape!).center[0] < volumeProperties(b.shape!).center[0] ? a : b));
    expect(shapeBounds([t.shape!])[0][1] * 1000).toBeCloseTo(-font.descender * scale, 6);
    const o = parts.find((part) => volumeProperties(part.shape!).center[0] * 1000 > 0.3 * advances * scale && volumeProperties(part.shape!).center[0] * 1000 < 0.6 * advances * scale)!;
    // Its counter is a hole: the middle of the O is empty
    expect(volumeProperties(o.shape!).volume).toBeLessThan(((hi[1] - lo[1]) * (font.glyphs.O!.advance * scale) / 1000) * 1e-3 * 0.6);
});

it("lays a character the font has no glyph for out as nothing", () => {
    const options: Omit<TextOptions, "text"> = { fontName: "OpenSans-Regular.ttf", firstCorner: [0, 0], secondCorner: [1, 0.01], mirrorHorizontal: false, mirrorVertical: false };
    const plain = layOutText({ ...options, text: "TT" });
    const gapped = layOutText({ ...options, text: "T☃T" });
    expect(gapped.outlines).toHaveLength(plain.outlines.length);
    expect(gapped.box).toEqual(plain.box);
});

it("fonts.ts is generated from the fonts it embeds", () => {
    // As checked out, which may have Windows line endings
    const generated = readFileSync(fileURLToPath(new URL("../src/eval/fonts.ts", import.meta.url)), "utf-8").replace(/\r\n/g, "\n");
    expect(generated, "run npx tsx fs/src/cli/gen-fonts.ts").toBe(fontsModule());
});

it("cuts with a revolved tool, keeping the target's identity, and finds and measures the hole", () => {
    const model = buildFeature(evaluator, "parts.fs", "drilledBlock", {});
    const part = onlyPart(model);
    expect(volumeProperties(part.shape!).volume).toBeCloseTo((20 * 20 * 5 - Math.PI * 9 * 5) * 1e-9, 15);
    expect(part.createdBy).toEqual(["drilledBlock", "block"]);
    const [mate] = model.mateConnectors();
    expect(mate?.owner).toBe(part.tid);
    const hole = model.attributes.filter((each) => each.name === "hole");
    expect(hole).toHaveLength(1);
    expect(geometryType(model, hole[0]!.entity)).toBe("CYLINDER");
});

it("lofts straight between profiles, whichever way round they're drawn", () => {
    const frustum = onlyPart(buildFeature(evaluator, "parts.fs", "frustum", {}));
    // A square frustum's volume: h / 3 (A1 + A2 + sqrt(A1 A2))
    expect(volumeProperties(frustum.shape!).volume).toBeCloseTo(((5 / 3) * (100 + 36 + 60)) * 1e-9, 15);
    const [lo, hi] = shapeBounds([frustum.shape!]);
    expect(hi[2] - lo[2]).toBeCloseTo(5e-3, 6);
});

it("builds arcs as arcs, and intersects bodies", () => {
    const slot = onlyPart(buildFeature(evaluator, "parts.fs", "slot", { intersect: "false" }));
    // A 10 x 4 mm rectangle and a 2 mm radius circle's halves, 1 mm deep
    expect(volumeProperties(slot.shape!).volume).toBeCloseTo((10 * 4 + Math.PI * 4) * 1e-9, 15);
    const [lo, hi] = shapeBounds([slot.shape!]);
    expect(hi[0] - lo[0]).toBeCloseTo(14e-3, 9);

    const common = onlyPart(buildFeature(evaluator, "parts.fs", "slot", { intersect: "true" }));
    expect(volumeProperties(common.shape!).volume).toBeCloseTo(4 * 4 * 1 * 1e-9, 15);
    expect(common.createdBy).toEqual(["slot", "common"]);
});

it("transforms a body and the mate connectors it owns, keeping its identity and its faces' properties", () => {
    const model = buildFeature(evaluator, "parts.fs", "moved", {});
    const part = onlyPart(model);
    expect(part.faces.filter((face) => model.faceProperties.get(face)?.has("APPEARANCE"))).toHaveLength(1);
    const [lo, hi] = shapeBounds([part.shape!]);
    // Its 2 x 3 x 4 mm box: X onto Y, Y onto Z, Z onto X, then 10 mm along Y
    expect(lo.map((v) => v * 1e3)).toEqual([expect.closeTo(0, 6), expect.closeTo(10, 6), expect.closeTo(0, 6)]);
    expect(hi.map((v) => v * 1e3)).toEqual([expect.closeTo(4, 6), expect.closeTo(12, 6), expect.closeTo(3, 6)]);
    expect(part.createdBy).toEqual(["moved", "extrude"]);
    const [mate] = model.mateConnectors();
    expect(mate?.owner).toBe(part.tid);
    expect(mate?.coordSystem?.map((v) => v.map((x) => Math.round(x * 1e6) / 1e6 + 0))).toEqual([
        [0, 0.01, 0],
        [0, 1, 0],
        [1, 0, 0]
    ]);
});

it("writes a part as STEP, in millimeters, named as it is", () => {
    const model = buildFeature(evaluator, "parts.fs", "ring", { outer: "10 * millimeter", inner: "4 * millimeter", filter: "true" });
    const bytes = stepFile(model);
    expect(new TextDecoder().decode(bytes)).toContain("PRODUCT('Ring'");
    const oc = occ();
    oc.FS.writeFile("/ring.step", bytes);
    const reader = new oc.STEPControl_Reader_1();
    reader.ReadFile("/ring.step");
    reader.TransferRoots(new oc.Message_ProgressRange_1());
    const shape = reader.OneShape();
    oc.FS.unlink("/ring.step");
    // Read back in millimeters, as written
    expect(volumeProperties(shape).volume).toBeCloseTo(Math.PI * (10 ** 2 - 4 ** 2), 6);
});

it("draws a part's thumbnails at the size asked, the part fitted in them", () => {
    const model = buildFeature(evaluator, "parts.fs", "drilledBlock", {});
    const mesh = meshPart(model);
    expect(mesh.edges.length).toBeGreaterThan(0);
    expect(mesh.mateConnectors).toHaveLength(1);
    for (const [width, height] of [[300, 300], [70, 40]] as const) {
        const image = render(mesh, "iso", width, height);
        const bytes = png(image);
        const view = new DataView(bytes.buffer, bytes.byteOffset);
        expect([view.getUint32(16), view.getUint32(20)]).toEqual([width, height]);
        // The middle is the part, the corners background
        const at = (x: number, y: number) => image.pixels[(y * width + x) * 3]!;
        expect(Math.abs(at(width >> 1, height >> 1) - at(0, 0))).toBeGreaterThan(0.1);
        expect(at(width - 1, height - 1)).toBeCloseTo(at(0, 0), 5);
    }
});

it("patterns a body to each transform, each copy with its properties and its faces'", () => {
    const model = buildFeature(evaluator, "parts.fs", "patterned", {});
    const parts = model.parts();
    for (const part of parts) {
        expect(toPlain(part.properties.get("APPEARANCE"))).toMatchObject({ red: 1, green: 0, blue: 0 });
        expect(part.faces.filter((face) => model.faceProperties.get(face)?.has("APPEARANCE"))).toHaveLength(1);
    }
    expect(parts.map((part) => part.createdBy)).toEqual([
        ["patterned", "block"],
        ["patterned", "pattern"],
        ["patterned", "pattern"]
    ]);
    const bounds = parts.map((part) => shapeBounds([part.shape!]).map((corner) => corner.map((value) => Math.round(value * 1e6) / 1e3)));
    expect(bounds[1]).toEqual([
        [-1, 10, 0],
        [1, 12, 3]
    ]);
    expect(bounds[2]).toEqual([
        [10, -1, 5],
        [12, 1, 8]
    ]);
});

it("reports a failing feature's error", () => {
    expect(() => buildFeature(evaluator, "parts.fs", "broken", {})).toThrow(BuildError);
    expect(() => buildFeature(evaluator, "parts.fs", "broken", {})).toThrow(/On purpose/);
});

it("names a built-in the evaluator doesn't have, which a feature reports only as a regen error", () => {
    expect(() => buildFeature(evaluator, "parts.fs", "unmodeled", {})).toThrow(/@opFitSpline isn't available in the evaluator/);
});

it("doesn't blame a missing built-in whose error a try caught", () => {
    expect(() => buildFeature(evaluator, "parts.fs", "recovered", {})).toThrow(/Later/);
    expect(() => buildFeature(evaluator, "parts.fs", "recovered", {})).not.toThrow(/isn't available/);
});

it("bounds entities, in a coordinate system of their own too", () => {
    const context = evaluator.eval("newContextWithDefaults()");
    evaluator.eval('drilledBlock(context, makeId("block"), {})', "parts.fs", { context });
    const corners = (cSys: string) => {
        const box = `evBox3d(context, { "topology" : qCreatedBy(makeId("block"), EntityType.BODY)${cSys} })`;
        return [toPlain(evaluator.eval(`${box}.minCorner / millimeter`, "parts.fs", { context })), toPlain(evaluator.eval(`${box}.maxCorner / millimeter`, "parts.fs", { context }))].map(
            (corner) => (corner as number[]).map((value) => Math.round(value * 1e6) / 1e6)
        );
    };
    expect(corners("")).toEqual([
        [-10, -10, 0],
        [10, 10, 5]
    ]);
    // Seen from a system 10 mm along X, turned a quarter about Z
    expect(corners(', "cSys" : coordSystem(vector(10, 0, 0) * millimeter, Y_DIRECTION, Z_DIRECTION)')).toEqual([
        [-10, 0, 0],
        [10, 20, 5]
    ]);
});

it("rolls a failing feature's geometry back", () => {
    const context = evaluator.eval("newContextWithDefaults()");
    const before = evaluator.eval("evaluateQueryCount(context, qEverything(EntityType.BODY))", "onshape/std/common.fs", { context });
    evaluator.eval('broken(context, makeId("broken"), {})', "parts.fs", { context });
    expect(evaluator.eval("evaluateQueryCount(context, qEverything(EntityType.BODY))", "onshape/std/common.fs", { context })).toBe(before);
});

it("leaves operations an error without geometry", () => {
    const plain = new Evaluator(nodeFiles, repo);
    expect(() => plain.eval('opExtrude(newContext(), newId() + "x", {})')).toThrow(FSError);
    expect(() => plain.eval('opExtrude(newContext(), newId() + "x", {})')).toThrow(/isn't available in the evaluator/);
});
