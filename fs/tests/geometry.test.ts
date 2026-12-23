/**
 * The evaluator's geometry (`fs/src/eval/geometry.ts`, on brepkit): operations, queries, evaluations and feature
 * rollback, on FeatureScript written here, so they don't depend on what's in the features.
 */

import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, expect, it } from "vitest";
import { buildFeature, BuildError } from "../src/eval/build-part.ts";
import { meshPart } from "../src/cli/part-mesh.ts";
import { stepFile } from "../src/cli/part-step.ts";
import { png, render } from "../src/cli/raster.ts";
import { geometryType, type Body, type GeometryModel } from "../src/eval/geometry.ts";
import { loadGeometryKernel } from "../src/eval/geometry-node.ts";
import { Evaluator, FSError } from "../src/eval/index.ts";
import { nodeFiles } from "../src/util/node-files.ts";
import { tempRepo, writeFile } from "./cli-helpers.ts";
import { readStep, readStepParts } from "./step-reader.ts";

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
        setAttribute(context, { "entities" : hole, "name" : "hole", "attribute" : { "diameter" : 6 * millimeter } });
        opMateConnector(context, id + "mate", { "coordSystem" : coordSystem(WORLD_ORIGIN, X_DIRECTION, Z_DIRECTION), "owner" : block });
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

annotation { "Feature Type Name" : "Painted" }
export const painted = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
    }
    {
        for (var i in [0, 1])
        {
            const sketch = newSketchOnPlane(context, id + i + "sketch", { "sketchPlane" : XY_PLANE });
            skCircle(sketch, "c", { "center" : vector(10 * i, 0) * millimeter, "radius" : 2 * millimeter });
            skSolve(sketch);
            opExtrude(context, id + i + "extrude", {
                        "entities" : qSketchRegion(id + i + "sketch"),
                        "direction" : Z_DIRECTION,
                        "endBound" : BoundingType.BLIND,
                        "endDepth" : 1 * millimeter
                    });
        }
        opDeleteBodies(context, id + "delete", { "entities" : qSketchFilter(qCreatedBy(id, EntityType.BODY), SketchObject.YES) });
        const first = qCreatedBy(id + 0 + "extrude", EntityType.BODY);
        setProperty(context, { "entities" : first, "propertyType" : PropertyType.NAME, "value" : "Bob's 1/4\\" \\\\ Ø5 材" });
        setProperty(context, { "entities" : first, "propertyType" : PropertyType.APPEARANCE, "value" : color(32 / 255, 64 / 255, 96 / 255) });
        setProperty(context, { "entities" : qCapEntity(id + 0 + "extrude", CapType.END, EntityType.FACE), "propertyType" : PropertyType.APPEARANCE, "value" : color(1, 1, 1) });
        setProperty(context, { "entities" : qCreatedBy(id + 1 + "extrude", EntityType.BODY), "propertyType" : PropertyType.NAME, "value" : "Plain" });
    });

annotation { "Feature Type Name" : "Shaped" }
export const shaped = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        definition.draft is boolean;
    }
    {
        const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : XY_PLANE });
        if (definition.draft)
            skRectangle(sketch, "r", { "firstCorner" : vector(0, 0) * millimeter, "secondCorner" : vector(20, 10) * millimeter });
        else
            skCircle(sketch, "c", { "center" : vector(0, 0) * millimeter, "radius" : 5 * millimeter });
        skSolve(sketch);
        opExtrude(context, id + "extrude", {
                    "entities" : qSketchRegion(id + "sketch"),
                    "direction" : Z_DIRECTION,
                    "endBound" : BoundingType.BLIND,
                    "endDepth" : 10 * millimeter
                });
        opDeleteBodies(context, id + "delete", { "entities" : qSketchFilter(qCreatedBy(id, EntityType.BODY), SketchObject.YES) });
        const body = qCreatedBy(id + "extrude", EntityType.BODY);
        opMateConnector(context, id + "mate", { "coordSystem" : coordSystem(vector(1, 0, 0) * millimeter, X_DIRECTION, Z_DIRECTION), "owner" : body });
        if (definition.draft)
        {
            const caps = qCapEntity(id + "extrude", CapType.EITHER, EntityType.FACE);
            opDraft(context, id + "draft", {
                        "draftType" : DraftType.REFERENCE_SURFACE,
                        "draftFaces" : qSubtraction(qCreatedBy(id + "extrude", EntityType.FACE), caps),
                        "referenceSurface" : XY_PLANE,
                        "pullVec" : Z_DIRECTION,
                        "angle" : 45 * degree / 9
                    });
        }
        else
        {
            opChamfer(context, id + "chamfer", {
                        "entities" : qCapEntity(id + "extrude", CapType.END, EntityType.EDGE),
                        "chamferType" : ChamferType.EQUAL_OFFSETS,
                        "width" : 1 * millimeter
                    });
        }
        opTransform(context, id + "transform", {
                    "bodies" : body,
                    "transform" : toWorld(coordSystem(vector(100, 0, 0) * millimeter, Y_DIRECTION, Z_DIRECTION))
                });
        setAttribute(context, { "entities" : qCapEntity(id + "extrude", CapType.END, EntityType.FACE), "name" : "top", "attribute" : true });
    });

annotation { "Feature Type Name" : "Copied" }
export const copied = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
    }
    {
        // A 4 mm square lofted 3 mm up to a 2 mm one, its top painted, moved, then copied beside itself
        for (var i, half in [2, 1])
        {
            const sketch = newSketchOnPlane(context, id + i + "sketch", { "sketchPlane" : plane(vector(0, 0, 3 * i) * millimeter, Z_DIRECTION, X_DIRECTION) });
            skRectangle(sketch, "square", { "firstCorner" : vector(-half, -half) * millimeter, "secondCorner" : vector(half, half) * millimeter });
            skSolve(sketch);
        }
        opLoft(context, id + "loft", { "profileSubqueries" : [qSketchRegion(id + 0 + "sketch"), qSketchRegion(id + 1 + "sketch")] });
        opDeleteBodies(context, id + "delete", { "entities" : qSketchFilter(qCreatedBy(id, EntityType.BODY), SketchObject.YES) });
        const body = qCreatedBy(id + "loft", EntityType.BODY);
        setProperty(context, { "entities" : body, "propertyType" : PropertyType.NAME, "value" : "Frustum" });
        const top = qCapEntity(id + "loft", CapType.END, EntityType.FACE);
        setProperty(context, { "entities" : top, "propertyType" : PropertyType.APPEARANCE, "value" : color(1, 1, 1) });
        opMateConnector(context, id + "mate", { "coordSystem" : coordSystem(vector(0, 0, 3) * millimeter, X_DIRECTION, Z_DIRECTION), "owner" : body });
        // Turned so its top faces +X, 10 mm out
        opTransform(context, id + "move", {
                    "bodies" : body,
                    "transform" : transform(vector(10, 0, 0) * millimeter) * rotationAround(line(WORLD_ORIGIN, Y_DIRECTION), 90 * degree)
                });
        if (abs(evSurfaceDefinition(context, { "face" : top }).normal[0] - 1) > 1e-9)
            throw regenError("Expected the top's query to find it, moved");
        opPattern(context, id + "copy", {
                    "entities" : body,
                    "transforms" : [transform(vector(0, 20, 0) * millimeter)],
                    "instanceNames" : ["1"]
                });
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

function volume(model: GeometryModel, body: Body): number {
    return model.solids.volume(body.shape!.solid!).volume;
}

it.each([
    [true, 10 ** 2 - 4 ** 2],
    [false, 10 ** 2]
])("extrudes a sketch's regions, leaving out those inside its holes when it filters inner loops (%s)", (filter, expected) => {
    const model = buildFeature(evaluator, "parts.fs", "ring", { outer: "10 * millimeter", inner: "4 * millimeter", filter: String(filter) });
    const part = onlyPart(model);
    expect(volume(model, part)).toBeCloseTo(Math.PI * expected * 1e-9, 15);
    expect([...model.bodies.values()].filter((body) => body.sketch !== undefined)).toEqual([]);
    expect(part.properties.get("NAME")).toBe("Ring");
});

it("cuts with a revolved tool, keeping the target's identity, and finds and measures the hole", () => {
    const model = buildFeature(evaluator, "parts.fs", "drilledBlock", {});
    const part = onlyPart(model);
    expect(volume(model, part)).toBeCloseTo((20 * 20 * 5 - Math.PI * 9 * 5) * 1e-9, 15);
    expect(part.createdBy).toEqual(["drilledBlock", "block"]);
    const [mate] = model.mateConnectors();
    expect(mate?.owner).toBe(part.tid);
    const hole = model.attributes.filter((each) => each.name === "hole");
    expect(hole).toHaveLength(1);
    expect(geometryType(model, hole[0]!.entity)).toBe("CYLINDER");
});

it("builds arcs as arcs, and intersects bodies", () => {
    const slotModel = buildFeature(evaluator, "parts.fs", "slot", { intersect: "false" });
    const slot = onlyPart(slotModel);
    // A 10 x 4 mm rectangle and a 2 mm radius circle's halves, 1 mm deep
    expect(volume(slotModel, slot)).toBeCloseTo((10 * 4 + Math.PI * 4) * 1e-9, 15);
    const [lo, hi] = slotModel.solids.bounds([slot.shape!.solid!]);
    expect(hi[0] - lo[0]).toBeCloseTo(14e-3, 9);

    const commonModel = buildFeature(evaluator, "parts.fs", "slot", { intersect: "true" });
    const common = onlyPart(commonModel);
    expect(volume(commonModel, common)).toBeCloseTo(4 * 4 * 1 * 1e-9, 15);
    expect(common.createdBy).toEqual(["slot", "common"]);
});

it("chamfers edges, and turns and moves a body with its mate connector", () => {
    const model = buildFeature(evaluator, "parts.fs", "shaped", { draft: "false" });
    const part = onlyPart(model);
    // A cylinder, and the cone's frustum on it
    expect(volume(model, part)).toBeCloseTo(Math.PI * (25 * 9 + (25 + 20 + 16) / 3) * 1e-9, 15);
    expect(part.faces.map((face) => geometryType(model, face)).sort()).toEqual(["CONE", "CYLINDER", "PLANE", "PLANE"]);
    const [origin, x] = model.mateConnectors()[0]!.coordSystem!;
    expect(origin.map((c) => Math.round(c * 1e6))).toEqual([100000, 1000, 0]);
    expect(x.map(Math.round)).toEqual([0, 1, 0]);
    expect(model.attributes.filter((each) => each.name === "top")).toHaveLength(1);
});

it("drafts faces from a plane, each face keeping its identity", () => {
    const model = buildFeature(evaluator, "parts.fs", "shaped", { draft: "true" });
    const part = onlyPart(model);
    const lean = 2 * Math.tan((5 * Math.PI) / 180);
    expect(volume(model, part)).toBeCloseTo((2000 - (30 * lean * 100) / 2 + (lean ** 2 * 1000) / 3) * 1e-9, 14);
    // Turned a quarter turn, so its 20 mm runs along Y
    const [lo, hi] = model.solids.bounds([part.shape!.solid!]);
    expect([lo, hi].map((p) => p.map((c) => Math.round(c * 1e6)))).toEqual([[90000, 0, 0], [100000, 20000, 10000]]);
    const top = model.attributes.find((each) => each.name === "top")!;
    expect(model.solids.surface(model.entities.get(top.entity)!.handle)).toMatchObject({ type: "plane" });
    expect(model.solids.vertex(model.entities.get(part.vertices[0]!)!.handle)[2]).toBeGreaterThanOrEqual(0);
});

it("writes a part as STEP, in millimeters, that another kernel reads", async () => {
    const model = buildFeature(evaluator, "parts.fs", "ring", { outer: "10 * millimeter", inner: "4 * millimeter", filter: "true" });
    const { volume, isValid } = await readStep(stepFile(model));
    expect(volume).toBeCloseTo(Math.PI * (10 ** 2 - 4 ** 2), 6);
    expect(isValid).toBe(true);
}, 60_000);

it("names and colors a STEP file's parts, and the faces with a color of their own", async () => {
    const model = buildFeature(evaluator, "parts.fs", "painted", {});
    expect(await readStepParts(stepFile(model))).toEqual([
        { name: "Bob's 1/4\" \\ Ø5 \u6750", color: "#204060", faceColors: ["#ffffff"] },
        { name: "Plain", color: undefined, faceColors: [] }
    ]);
}, 60_000);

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
        expect(bytes[25]).toBe(6); // RGBA
        // The middle is the part, the corners transparent
        const alpha = (x: number, y: number) => image.alpha[y * width + x]!;
        expect(alpha(width >> 1, height >> 1)).toBe(1);
        expect([alpha(0, 0), alpha(width - 1, height - 1)]).toEqual([0, 0]);
        // Fitted to its outline: it spans the frame one way, to within the margin
        const rows = Array.from({ length: height }, (_, y) => Array.from({ length: width }, (_, x) => alpha(x, y)).some((a) => a > 0));
        const columns = Array.from({ length: width }, (_, x) => Array.from({ length: height }, (_, y) => alpha(x, y)).some((a) => a > 0));
        const span = (covered: boolean[]) => covered.lastIndexOf(true) - covered.indexOf(true) + 1;
        expect(Math.max(span(rows) / height, span(columns) / width)).toBeGreaterThan(0.88);
    }
});

it("lofts, moves a body with its mate connector, and copies it with its faces' colors", () => {
    const model = buildFeature(evaluator, "parts.fs", "copied", {});
    const parts = model.parts();
    expect(parts.map((part) => part.properties.get("NAME"))).toEqual(["Frustum", "Frustum"]);
    parts.forEach((part, i) => {
        expect(volume(model, part)).toBeCloseTo(((4 ** 2 + 2 ** 2 + 4 * 2) * 3 * 1e-9) / 3, 15);
        const [lo, hi] = model.solids.bounds([part.shape!.solid!]);
        [10, 20 * i - 2, -2].forEach((edge, axis) => expect(lo[axis]).toBeCloseTo(edge / 1000, 9));
        [13, 20 * i + 2, 2].forEach((edge, axis) => expect(hi[axis]).toBeCloseTo(edge / 1000, 9));
        const painted = part.faces.filter((face) => model.faceProperties.has(face));
        expect(painted).toHaveLength(1);
        const surface = model.solids.surface(model.entities.get(painted[0]!)!.handle);
        expect(surface.type === "plane" && surface.origin[0]).toBeCloseTo(13e-3, 9);
    });
    const [mate] = model.mateConnectors();
    expect(mate?.owner).toBe(parts[0]!.tid);
    [13e-3, 0, 0].forEach((value, axis) => expect(mate!.coordSystem![0][axis]).toBeCloseTo(value, 12));
});

it("reports a failing feature's error", () => {
    expect(() => buildFeature(evaluator, "parts.fs", "broken", {})).toThrow(BuildError);
    expect(() => buildFeature(evaluator, "parts.fs", "broken", {})).toThrow(/On purpose/);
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
