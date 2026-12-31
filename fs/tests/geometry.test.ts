/**
 * The evaluator's geometry (`fs/src/eval/geometry.ts`, on brepkit): operations, queries, evaluations and feature
 * rollback, on FeatureScript written here, so they don't depend on what's in the features.
 */

import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, expect, it } from "vitest";
import { buildFeature, BuildError, featureStatus } from "../src/eval/build-part.ts";
import { highlightMesh, highlightsOf, meshPart, type PartMesh } from "../src/cli/part-mesh.ts";
import { stepFile } from "../src/cli/part-step.ts";
import { png, render } from "../src/cli/raster.ts";
import { geometryType, type Body, type GeometryModel } from "../src/eval/geometry.ts";
import { loadGeometryKernel } from "../src/eval/geometry-node.ts";
import { toPlain } from "../src/eval/geometry-values.ts";
import { Evaluator, FSError } from "../src/eval/index.ts";
import type { Piece } from "../src/eval/regions.ts";
import { Solids } from "../src/eval/solids.ts";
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

/** A block with a white top, slotted across it. */
annotation { "Feature Type Name" : "Slotted" }
export const slotted = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
    }
    {
        fCuboid(context, id + "block", { "corner1" : vector(0, 0, 0) * millimeter, "corner2" : vector(10, 10, 5) * millimeter });
        setProperty(context, { "entities" : qCreatedBy(id + "block", EntityType.FACE)->qParallelPlanes(XY_PLANE)->qFarthestAlong(Z_DIRECTION),
                    "propertyType" : PropertyType.APPEARANCE, "value" : color(1, 1, 1) });
        fCuboid(context, id + "slot", { "corner1" : vector(4, -1, 3) * millimeter, "corner2" : vector(6, 11, 6) * millimeter });
        opBoolean(context, id + "cut", { "tools" : qCreatedBy(id + "slot", EntityType.BODY), "targets" : qCreatedBy(id + "block", EntityType.BODY),
                    "operationType" : BooleanOperationType.SUBTRACTION });
    });

/** A cog of many edges sitting on a disc, bored through both: \`teeth\` fits the disc, or hangs past it. */
annotation { "Feature Type Name" : "Cog" }
export const cog = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Radius" }
        isLength(definition.radius, LENGTH_BOUNDS);
    }
    {
        var points = [];
        for (var i = 0; i < 40; i += 1)
        {
            points = append(points, vector(cos(i * 9 * degree), sin(i * 9 * degree)) * (i % 2 == 0 ? definition.radius : definition.radius - 1 * millimeter));
        }
        const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : XY_PLANE });
        skPolyline(sketch, "teeth", { "points" : append(points, points[0]) });
        skSolve(sketch);
        opExtrude(context, id + "cog", { "entities" : qCreatedBy(id + "sketch", EntityType.FACE), "direction" : Z_DIRECTION,
                    "endBound" : BoundingType.BLIND, "endDepth" : 5 * millimeter });
        fCylinder(context, id + "disc", { "bottomCenter" : vector(0, 0, -2) * millimeter, "topCenter" : vector(0, 0, 0) * millimeter, "radius" : 12 * millimeter });
        opBoolean(context, id + "union", { "tools" : qUnion(qCreatedBy(id + "cog", EntityType.BODY), qCreatedBy(id + "disc", EntityType.BODY)),
                    "operationType" : BooleanOperationType.UNION });
        fCylinder(context, id + "bore", { "bottomCenter" : vector(0, 0, -3) * millimeter, "topCenter" : vector(0, 0, 6) * millimeter, "radius" : 2 * millimeter });
        opBoolean(context, id + "cut", { "tools" : qCreatedBy(id + "bore", EntityType.BODY), "targets" : qCreatedBy(id + "cog", EntityType.BODY),
                    "operationType" : BooleanOperationType.SUBTRACTION });
        opDeleteBodies(context, id + "delete", { "entities" : qCreatedBy(id + "sketch", EntityType.BODY) });
        reportFeatureInfo(context, id, evaluateQueryCount(context, qCreatedBy(id + "cut", EntityType.EDGE)) ~ " edges cut");
    });

annotation { "Feature Type Name" : "Refused" }
export const refused = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Warn only" }
        definition.warnOnly is boolean;
    }
    {
        fCuboid(context, id + "part", { "corner1" : vector(0, 0, 0) * millimeter, "corner2" : vector(10, 10, 10) * millimeter });
        fCuboid(context, id + "tool", { "corner1" : vector(4, 4, 4) * millimeter, "corner2" : vector(6, 6, 6) * millimeter });
        const tool = qCreatedBy(id + "tool", EntityType.BODY);
        addDebugEntities(context, qCreatedBy(id + "part", EntityType.BODY), DebugColor.BLUE);
        if (!definition.warnOnly)
        {
            throw regenError("Too big.", ["size", "width"], tool);
        }
        addDebugEntities(context, tool, DebugColor.RED);
        reportFeatureWarning(context, id, "Thin.", ["size"]);
        reportFeatureInfo(context, id, "Less severe.");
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

/** Each returns a number, or an array of them, in millimeters and degrees */
const MEASURES = `FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

function bodies(id is Id) returns Query
{
    return qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID);
}

function mm3(context is Context, body is Query) returns number
{
    return evVolume(context, { "entities" : body }) / millimeter ^ 3;
}

/** A box, from one corner to the other, in millimeters. */
function box(context is Context, id is Id, from is Vector, to is Vector) returns Query
{
    fCuboid(context, id, { "corner1" : from * millimeter, "corner2" : to * millimeter });
    return bodies(id);
}

/** A 20 x 20 x 5 mm plate centered on the origin, with a hexagon 4 mm across its corners' radius cut through it. */
function hexPlate(context is Context, id is Id) returns Query
{
    const plate = box(context, id + "plate", vector(-10, -10, 0), vector(10, 10, 5));
    const sketch = newSketchOnPlane(context, id + "hex", { "sketchPlane" : XY_PLANE });
    skRegularPolygon(sketch, "hex", { "center" : vector(0, 0) * millimeter, "firstVertex" : vector(4, 0) * millimeter, "sides" : 6 });
    skSolve(sketch);
    opExtrude(context, id + "tool", { "entities" : qSketchRegion(id), "direction" : Z_DIRECTION, "endBound" : BoundingType.THROUGH_ALL, "startBound" : BoundingType.THROUGH_ALL });
    opBoolean(context, id + "cut", { "tools" : bodies(id + "tool"), "targets" : plate, "operationType" : BooleanOperationType.SUBTRACTION });
    return plate;
}

/** An L: a 10 mm deep, 10 x 2 mm foot with a 2 x 10 mm leg on it. */
function bracket(context is Context, id is Id) returns Query
{
    const foot = box(context, id + "foot", vector(0, 0, 0), vector(10, 10, 2));
    const leg = box(context, id + "leg", vector(0, 0, 0), vector(2, 10, 10));
    opBoolean(context, id + "join", { "tools" : qUnion([foot, leg]), "operationType" : BooleanOperationType.UNION });
    return foot;
}

function edgeAt(body is Query, point is Vector) returns Query
{
    return qOwnedByBody(body, EntityType.EDGE)->qContainsPoint(point * millimeter);
}

/** How many of the hexagon's walls face its middle, and how many there are. */
export function wallsFacingIn(context is Context, id is Id)
{
    hexPlate(context, id);
    var facing = 0;
    const walls = evaluateQuery(context, qCreatedBy(id + "cut", EntityType.FACE));
    for (var wall in walls)
    {
        const plane = evPlane(context, { "face" : wall });
        facing += dot(plane.normal, plane.origin) < 0 * meter ? 1 : 0;
    }
    return [facing, size(walls)];
}

export function filletedEdge(context is Context, id is Id)
{
    const body = box(context, id + "box", vector(0, 0, 0), vector(10, 10, 10));
    opFillet(context, id + "fillet", { "entities" : edgeAt(body, vector(0, 0, 5)), "radius" : 2 * millimeter });
    return mm3(context, body);
}

export function chamferedEdge(context is Context, id is Id)
{
    const body = box(context, id + "box", vector(0, 0, 0), vector(10, 10, 10));
    opChamfer(context, id + "chamfer", { "entities" : edgeAt(body, vector(0, 0, 5)), "chamferType" : ChamferType.EQUAL_OFFSETS, "width" : 1 * millimeter });
    return mm3(context, body);
}

/** A box's top edges, found as its end cap's, chamfered. */
export function chamferedCap(context is Context, id is Id)
{
    const body = box(context, id + "box", vector(0, 0, 0), vector(10, 10, 10));
    const edges = qCapEntity(id + "box", CapType.END, EntityType.EDGE);
    const count = size(evaluateQuery(context, qCapEntity(id + "box", CapType.EITHER, EntityType.EDGE)));
    opChamfer(context, id + "chamfer", { "entities" : edges, "chamferType" : ChamferType.EQUAL_OFFSETS, "width" : 1 * millimeter });
    return [count, mm3(context, body)];
}

/** A 20 by 10 mm block 10 mm high, its sides leaned in by 5 degrees from its bottom: its volume, its top's size, and that its walls are still found. */
export function drafted(context is Context, id is Id)
{
    const body = box(context, id + "box", vector(0, 0, 0), vector(20, 10, 10));
    const ends = qOwnedByBody(body, EntityType.FACE)->qParallelPlanes(Z_DIRECTION, true);
    const walls = qSubtraction(qOwnedByBody(body, EntityType.FACE), ends);
    const wall = evaluateQuery(context, walls)[0];
    setAttribute(context, { "entities" : wall, "name" : "wall", "attribute" : 7 });
    opDraft(context, id + "draft", {
                "draftType" : DraftType.REFERENCE_SURFACE,
                "draftFaces" : walls,
                "referenceSurface" : XY_PLANE,
                "pullVec" : Z_DIRECTION,
                "angle" : 5 * degree
            });
    const top = evBox3d(context, { "topology" : qOwnedByBody(body, EntityType.FACE)->qParallelPlanes(Z_DIRECTION, false), "tight" : true });
    return [mm3(context, body), (top.maxCorner[0] - top.minCorner[0]) / millimeter, getAttribute(context, { "entity" : wall, "name" : "wall" })];
}

/** With an outside edge too, which is chamfered with the hexagon's top. */
export function chamferedHexagon(context is Context, id is Id)
{
    const plate = hexPlate(context, id);
    const before = mm3(context, plate);
    const topFace = qOwnedByBody(plate, EntityType.FACE)->qParallelPlanes(Z_DIRECTION, false);
    const top = qIntersection([qCreatedBy(id + "cut", EntityType.EDGE), qAdjacent(topFace, AdjacencyType.EDGE, EntityType.EDGE)]);
    opChamfer(context, id + "chamfer", {
                "entities" : qUnion([top, edgeAt(plate, vector(10, 10, 2.5))]),
                "chamferType" : ChamferType.EQUAL_OFFSETS,
                "width" : 1 * millimeter
            });
    return before - mm3(context, plate);
}

export function patterned(context is Context, id is Id)
{
    const body = box(context, id + "box", vector(0, 0, 0), vector(1, 2, 3));
    opPattern(context, id + "pattern", {
                "entities" : body,
                "transforms" : [transform(vector(5, 0, 0) * millimeter), transform(vector(10, 0, 0) * millimeter)],
                "instanceNames" : ["a", "b"]
            });
    const all = qUnion([body, bodies(id + "pattern")]);
    const bounds = evBox3d(context, { "topology" : all, "tight" : true });
    return [size(evaluateQuery(context, all)), mm3(context, all), bounds.maxCorner[0] / millimeter];
}

/** Mirrored across a plane 1 mm off, which takes a number times a matrix. */
export function mirrored(context is Context, id is Id)
{
    const body = box(context, id + "box", vector(2, 0, 0), vector(3, 2, 3));
    opTransform(context, id + "mirror", { "bodies" : body, "transform" : mirrorAcross(plane(vector(1, 0, 0) * millimeter, X_DIRECTION)) });
    const bounds = evBox3d(context, { "topology" : body, "tight" : true });
    return [bounds.minCorner[0] / millimeter, bounds.maxCorner[0] / millimeter, mm3(context, body)];
}

export function split(context is Context, id is Id)
{
    const body = box(context, id + "box", vector(0, 0, 0), vector(10, 10, 10));
    opPlane(context, id + "plane", { "plane" : plane(vector(3, 0, 0) * millimeter, X_DIRECTION) });
    opSplitPart(context, id + "split", { "targets" : body, "tool" : qCreatedBy(id + "plane", EntityType.FACE) });
    const pieces = evaluateQuery(context, qUnion([body, bodies(id + "split")]));
    return sort(mapArray(pieces, function(piece) { return mm3(context, piece); }), function(a, b) { return a - b; });
}

/** From 30 degrees behind the profile's plane to 60 in front: a quarter of a 2 mm high, 3 mm radius disk. */
export function revolvedPartway(context is Context, id is Id)
{
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : plane(WORLD_ORIGIN, -Y_DIRECTION, X_DIRECTION) });
    skRectangle(sketch, "profile", { "firstCorner" : vector(0, 0) * millimeter, "secondCorner" : vector(3, 2) * millimeter });
    skSolve(sketch);
    opRevolve(context, id + "revolve", {
                "entities" : qSketchRegion(id + "sketch"),
                "axis" : line(WORLD_ORIGIN, Z_DIRECTION),
                "angleForward" : 60 * degree,
                "angleBack" : 330 * degree
            });
    return mm3(context, bodies(id + "revolve"));
}

/** A square turned 90 degrees over 9 mm through four profiles: its volume, then its faces, its caps, and those around it. */
export function lofted(context is Context, id is Id)
{
    var profiles = [];
    for (var i = 0; i < 4; i += 1)
    {
        const angle = i * 30 * degree;
        const sketchId = id + "sketch" + i;
        const sketch = newSketchOnPlane(context, sketchId, { "sketchPlane" : plane(vector(0, 0, 3 * i) * millimeter, Z_DIRECTION, vector(cos(angle), sin(angle), 0)) });
        skRectangle(sketch, "square", { "firstCorner" : vector(-5, -5) * millimeter, "secondCorner" : vector(5, 5) * millimeter });
        skSolve(sketch);
        profiles = append(profiles, qSketchRegion(sketchId));
    }
    opLoft(context, id + "loft", { "profileSubqueries" : profiles });
    const faces = qOwnedByBody(bodies(id + "loft"), EntityType.FACE);
    return [
            round(mm3(context, bodies(id + "loft")) / 100) * 100,
            size(evaluateQuery(context, faces)),
            size(evaluateQuery(context, qCapEntity(id + "loft", CapType.EITHER, EntityType.FACE))),
            size(evaluateQuery(context, qNonCapEntity(id + "loft", EntityType.FACE)))
        ];
}

/** Out of the plate, then its other side: past the hexagon, then through it. */
export function raycasts(context is Context, id is Id)
{
    const plate = hexPlate(context, id);
    const cast = function(from is Vector, options is map) returns array
        {
            const hits = evRaycast(context, mergeMaps({ "entities" : plate, "ray" : line(from * millimeter, -Z_DIRECTION) }, options));
            return mapArray(hits, function(hit) { return hit.distance / millimeter; });
        };
    return concatenateArrays([
                cast(vector(8, 8, 9), {}),
                cast(vector(8, 8, 9), { "closest" : false }),
                cast(vector(8, 8, 2), { "closest" : false }),
                cast(vector(8, 8, 2), { "closest" : false, "includeIntersectionsBehind" : true }),
                cast(vector(0, 0, 9), { "closest" : false })
            ]);
}

export function raycastRound(context is Context, id is Id)
{
    fCylinder(context, id + "rod", { "topCenter" : vector(0, 0, 9) * millimeter, "bottomCenter" : WORLD_ORIGIN, "radius" : 5 * millimeter });
    const hits = evRaycast(context, { "entities" : bodies(id + "rod"), "closest" : false, "ray" : line(vector(-10, 3, 4) * millimeter, X_DIRECTION) });
    return mapArray(hits, function(hit) { return hit.distance / millimeter; });
}

export function apart(context is Context, id is Id)
{
    const a = box(context, id + "a", vector(0, 0, 0), vector(1, 1, 1));
    const b = box(context, id + "b", vector(4, 5, 0), vector(6, 6, 1));
    return evDistance(context, { "side0" : a, "side1" : b }).distance / millimeter;
}

/** An edge owns no edges, so it's only its own length. */
export function edgeLengths(context is Context, id is Id)
{
    const body = box(context, id + "box", vector(0, 0, 0), vector(1, 2, 3));
    const edge = edgeAt(body, vector(0, 1, 0));
    return [evLength(context, { "entities" : edge }) / millimeter, evLength(context, { "entities" : body }) / millimeter,
            evaluateQueryCount(context, qOwnedByBody(edge, EntityType.EDGE))];
}

/** The inside corner is concave, and fillets by adding to it. */
export function bracketCorners(context is Context, id is Id)
{
    const body = bracket(context, id);
    const inside = edgeAt(body, vector(2, 5, 2));
    const outside = edgeAt(body, vector(0, 5, 0));
    const before = mm3(context, body);
    const kinds = [evEdgeConvexity(context, { "edge" : inside }) == EdgeConvexityType.CONCAVE, evEdgeConvexity(context, { "edge" : outside }) == EdgeConvexityType.CONVEX];
    const concave = evaluateQueryCount(context, qOwnedByBody(body, EntityType.EDGE)->qEdgeConvexityTypeFilter(EdgeConvexityType.CONCAVE));
    opFillet(context, id + "fillet", { "entities" : inside, "radius" : 1 * millimeter });
    return [kinds == [true, true] ? 1 : 0, concave, mm3(context, body) - before];
}

export function faceQueries(context is Context, id is Id)
{
    const plate = hexPlate(context, id);
    const faces = qOwnedByBody(plate, EntityType.FACE);
    const top = faces->qParallelPlanes(Z_DIRECTION, false);
    const count = function(query is Query) returns number { return evaluateQueryCount(context, query); };
    return [
            count(faces->qParallelPlanes(Z_DIRECTION, true)),
            count(top),
            count(qAdjacent(top, AdjacencyType.EDGE, EntityType.FACE)),
            count(qLoopEdges(top)),
            count(qLargest(faces)),
            count(faces->qFarthestAlong(X_DIRECTION)->qGeometry(GeometryType.PLANE)),
            count(qOwnedByBody(plate, EntityType.EDGE)->qParallelEdges(Z_DIRECTION)),
            count(faces->qClosestTo(vector(0, 20, 2) * millimeter))
        ];
}

/** A face a cut splits, one it leaves, and the first's new half alone, as tracking finds what comes of it but not itself. */
export function tracked(context is Context, id is Id)
{
    const body = box(context, id + "box", vector(0, 0, 0), vector(10, 10, 5));
    const faces = qOwnedByBody(body, EntityType.FACE);
    const top = makeRobustQuery(context, faces->qParallelPlanes(Z_DIRECTION, false));
    const bottom = makeRobustQuery(context, faces->qParallelPlanes(-Z_DIRECTION, false));
    const half = startTracking(context, faces->qParallelPlanes(Z_DIRECTION, false));
    const slot = box(context, id + "slot", vector(4, -1, 3), vector(6, 11, 6));
    opBoolean(context, id + "cut", { "tools" : slot, "targets" : body, "operationType" : BooleanOperationType.SUBTRACTION });
    return [evaluateQueryCount(context, top), evaluateQueryCount(context, bottom), evaluateQueryCount(context, half),
            evaluateQueryCount(context, qCreatedBy(id + "cut", EntityType.FACE))];
}

/** A sketch point's axis is its sketch's normal, only when asked for. */
export function sketchPointAxis(context is Context, id is Id)
{
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : plane(vector(0, 0, 7) * millimeter, Z_DIRECTION) });
    skPoint(sketch, "point", { "position" : vector(1, 2) * millimeter });
    skSolve(sketch);
    const point = sketchEntityQuery(id + "sketch", EntityType.VERTEX, "point");
    const axis = evAxis(context, { "axis" : point, "allowSketchPoints" : true });
    const without = try silent(evAxis(context, { "axis" : point }));
    return concatenateArrays([axis.origin / millimeter, axis.direction, [without == undefined ? 1 : 0]]);
}

/** A 3 mm radius arc and a line on from it, offset 1 mm each way: the band between the offsets, with flat ends. */
export function offsetWire(context is Context, id is Id)
{
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : XY_PLANE });
    skArc(sketch, "arc", { "start" : vector(-3, 3) * millimeter, "mid" : 3 * vector(-sqrt(0.5), 1 - sqrt(0.5)) * millimeter, "end" : vector(0, 0) * millimeter });
    skLineSegment(sketch, "line", { "start" : vector(0, 0) * millimeter, "end" : vector(4, 0) * millimeter });
    skSolve(sketch);
    opOffsetWire(context, id + "offset", {
                "edges" : qCreatedBy(id + "sketch", EntityType.EDGE),
                "normal" : Z_DIRECTION,
                "offset1" : 1 * millimeter,
                "offset2" : 1 * millimeter,
                "makeRegions" : true
            });
    return evArea(context, { "entities" : qCreatedBy(id + "offset", EntityType.FACE) }) / millimeter ^ 2;
}

function offsetBy(context is Context, id is Id, faces is Query, distance is number)
{
    opOffsetFace(context, id, { "moveFaces" : faces, "offsetDistance" : distance * millimeter });
}

/** A hexagonal hole's walls moved in, then what they're still found by: what made them, and an attribute. */
export function offsetHole(context is Context, id is Id)
{
    const plate = hexPlate(context, id);
    const walls = qCreatedBy(id + "cut", EntityType.FACE);
    const wall = evaluateQuery(context, walls)[0];
    setAttribute(context, { "entities" : wall, "name" : "wall", "attribute" : 7 });
    offsetBy(context, id + "offset", walls, 0.5);
    return [mm3(context, plate), size(evaluateQuery(context, walls)), getAttribute(context, { "entity" : wall, "name" : "wall" })];
}

/** A box with a rounded edge: its sides moved out, then its top down. */
export function offsetRounded(context is Context, id is Id)
{
    const body = box(context, id + "box", vector(0, 0, 0), vector(10, 10, 10));
    opFillet(context, id + "fillet", { "entities" : edgeAt(body, vector(0, 0, 5)), "radius" : 2 * millimeter });
    const faces = qOwnedByBody(body, EntityType.FACE);
    const ends = faces->qParallelPlanes(Z_DIRECTION, true);
    offsetBy(context, id + "sides", qSubtraction(faces, ends), 1);
    const sides = mm3(context, body);
    offsetBy(context, id + "top", faces->qParallelPlanes(Z_DIRECTION, false), -4);
    return [sides, mm3(context, body)];
}

/** A 1 mm chamfer moved in until it's 2 mm. */
export function offsetChamfer(context is Context, id is Id)
{
    const body = box(context, id + "box", vector(0, 0, 0), vector(10, 10, 10));
    opChamfer(context, id + "chamfer", { "entities" : edgeAt(body, vector(0, 0, 5)), "chamferType" : ChamferType.EQUAL_OFFSETS, "width" : 1 * millimeter });
    offsetBy(context, id + "offset", qCreatedBy(id + "chamfer", EntityType.FACE), -sqrt(0.5));
    return mm3(context, body);
}

/** The side of a cone from 5 to 2 mm radius, 4 mm high, moved out 0.8 mm: a 3-4-5 triangle's slope, so both grow 1 mm. */
export function offsetCone(context is Context, id is Id)
{
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : plane(WORLD_ORIGIN, -Y_DIRECTION, X_DIRECTION) });
    skPolyline(sketch, "half", { "points" : [vector(0, 0) * millimeter, vector(5, 0) * millimeter, vector(2, 4) * millimeter, vector(0, 4) * millimeter, vector(0, 0) * millimeter] });
    skSolve(sketch);
    opRevolve(context, id + "cone", { "entities" : qSketchRegion(id + "sketch"), "axis" : line(WORLD_ORIGIN, Z_DIRECTION), "angleForward" : 2 * PI * radian });
    const body = bodies(id + "cone");
    offsetBy(context, id + "offset", qOwnedByBody(body, EntityType.FACE)->qGeometry(GeometryType.CONE), 0.8);
    return mm3(context, body);
}

/** Every face of a 5 mm radius, 4 mm high disk whose top edge is rounded by 1 mm, moved out 1 mm. */
export function offsetRoundedDisk(context is Context, id is Id)
{
    fCylinder(context, id + "disk", { "bottomCenter" : vector(0, 0, 0) * millimeter, "topCenter" : vector(0, 0, 4) * millimeter, "radius" : 5 * millimeter });
    const body = bodies(id + "disk");
    opFillet(context, id + "fillet", { "entities" : edgeAt(body, vector(5, 0, 4)), "radius" : 1 * millimeter });
    const before = mm3(context, body);
    offsetBy(context, id + "offset", qOwnedByBody(body, EntityType.FACE), 1);
    return [before, mm3(context, body)];
}

/** A parabola's wall moved in, then the flat top moved up, with the spline going along. */
export function offsetSplineWall(context is Context, id is Id)
{
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : XY_PLANE });
    skFitSpline(sketch, "spline", { "points" : [vector(-3, 0) * millimeter, vector(0, 2) * millimeter, vector(3, 0) * millimeter] });
    skLineSegment(sketch, "line", { "start" : vector(3, 0) * millimeter, "end" : vector(-3, 0) * millimeter });
    skSolve(sketch);
    opExtrude(context, id + "extrude", { "entities" : qSketchRegion(id + "sketch"), "direction" : Z_DIRECTION, "endBound" : BoundingType.BLIND, "endDepth" : 3 * millimeter });
    const body = bodies(id + "extrude");
    const area = mm3(context, body) / 3;
    offsetBy(context, id + "top", qCapEntity(id + "extrude", CapType.END, EntityType.FACE), 2);
    const taller = mm3(context, body) / area;
    const wall = qSubtraction(qNonCapEntity(id + "extrude", EntityType.FACE), qOwnedByBody(body, EntityType.FACE)->qGeometry(GeometryType.PLANE));
    offsetBy(context, id + "wall", wall, -0.5);
    const bounds = evBox3d(context, { "topology" : body, "tight" : true });
    return [taller, bounds.maxCorner[1] / millimeter, bounds.minCorner[1] / millimeter];
}

/** Which offsets fail, leaving the body as it was. */
export function offsetsTooFar(context is Context, id is Id)
{
    const plate = hexPlate(context, id);
    const walls = qCreatedBy(id + "cut", EntityType.FACE);
    const top = qOwnedByBody(plate, EntityType.FACE)->qParallelPlanes(Z_DIRECTION, false);
    const side = qOwnedByBody(plate, EntityType.FACE)->qParallelPlanes(X_DIRECTION, false);
    const block = box(context, id + "block", vector(20, 0, 0), vector(30, 10, 10));
    opFillet(context, id + "fillet", { "entities" : edgeAt(block, vector(20, 0, 5)), "radius" : 2 * millimeter });
    // A blind hole, whose bottom is moved out the far side of the block
    fCylinder(context, id + "drill", { "bottomCenter" : vector(26, 6, 5) * millimeter, "topCenter" : vector(26, 6, 10) * millimeter, "radius" : 1 * millimeter });
    opBoolean(context, id + "blind", { "tools" : bodies(id + "drill"), "targets" : block, "operationType" : BooleanOperationType.SUBTRACTION });
    const bottom = qCreatedBy(id + "blind", EntityType.FACE)->qGeometry(GeometryType.PLANE);
    const before = [mm3(context, plate), mm3(context, block)];
    const attempts = [
            // The hole closes up, grows past the plate, and is passed by the plate's top and side
            [walls, 4], [walls, -7], [top, -6], [side, -7],
            // The rounded edge without the sides it goes into
            [qCreatedBy(id + "fillet", EntityType.FACE), 1],
            [bottom, -6]
        ];
    var failed = [];
    for (var i, attempt in attempts)
    {
        try silent
        {
            offsetBy(context, id + ("offset" ~ i), attempt[0], attempt[1]);
            failed = append(failed, 0);
        }
        catch
        {
            failed = append(failed, 1);
        }
    }
    return append(failed, before == [mm3(context, plate), mm3(context, block)] ? 1 : 0);
}
`;

beforeAll(async () => {
    repo = tempRepo();
    writeFile(`${repo}/fs.toml`, `documents.backend = { role = "backend", url = "https://cad.onshape.com/documents/d/w/w" }\nstd = "${STD}"\n`);
    writeFile(`${repo}/featurescripts/parts.fs`, FEATURES);
    writeFile(`${repo}/featurescripts/measures.fs`, MEASURES);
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

/** The area of a hexagon, from its corners' radius. */
const hexagon = (radius: number) => (3 * Math.sqrt(3) * radius ** 2) / 2;
/** A frustum of 1 mm between areas. */
const frustum = (a: number, b: number) => (a + b + Math.sqrt(a * b)) / 3;
/** The volume of a disk whose top edge is rounded, by Pappus's theorem. */
const roundedDisk = (radius: number, height: number, round: number) => {
    const corner = (1 - Math.PI / 4) * round ** 2;
    return Math.PI * radius ** 2 * height - 2 * Math.PI * corner * (radius - round + round / (6 * (1 - Math.PI / 4)));
};

/** How far a wall leaned by 5 degrees goes in, over its height. */
const LEAN = Math.tan((5 * Math.PI) / 180);

it.each<[string, number | number[]]>([
    ["wallsFacingIn", [6, 6]],
    ["filletedEdge", 1000 - (4 - Math.PI) * 10],
    ["chamferedEdge", 1000 - 5],
    ["chamferedCap", [8, 900 + frustum(100, 64)]],
    ["drafted", [2000 - 3000 * LEAN + (4000 * LEAN ** 2) / 3, 20 - 20 * LEAN, 7]],
    ["chamferedHexagon", frustum(hexagon(4), hexagon(4 + 2 / Math.sqrt(3))) - hexagon(4) + 2.5],
    ["patterned", [3, 18, 11]],
    ["mirrored", [-1, 0, 6]],
    ["split", [300, 700]],
    ["revolvedPartway", (Math.PI * 9 * 2) / 4],
    ["lofted", [900, 6, 2, 4]],
    ["raycasts", [4, 4, 9, 2, -3, 2]],
    ["raycastRound", [6, 14]],
    ["apart", 5],
    ["edgeLengths", [2, 24, 0]],
    ["bracketCorners", [1, 1, (1 - Math.PI / 4) * 10]],
    ["faceQueries", [2, 1, 10, 4, 2, 5, 10, 1]],
    ["tracked", [2, 1, 1, 3]],
    ["sketchPointAxis", [1, 2, 7, 0, 0, 1, 1]],
    ["offsetWire", 2 * ((Math.PI / 2) * 3 + 4)],
    ["offsetHole", [2000 - 5 * hexagon(4 - 1 / Math.sqrt(3)), 6, 7]],
    ["offsetRounded", [1440 - (1 - Math.PI / 4) * 90, (144 - (1 - Math.PI / 4) * 9) * 6]],
    ["offsetChamfer", 980],
    ["offsetCone", 84 * Math.PI],
    ["offsetRoundedDisk", [roundedDisk(5, 4, 1), roundedDisk(6, 6, 2)]],
    ["offsetSplineWall", [5, 1.5, 0]],
    ["offsetsTooFar", [1, 1, 1, 1, 1, 1, 1]]
])("%s measures %j", (name, expected) => {
    const context = evaluator.eval("newContextWithDefaults()");
    const found = toPlain(evaluator.eval(`${name}(context, makeId("test"))`, "measures.fs", { context }));
    const [values, wanted] = [found, expected].map((each) => (Array.isArray(each) ? each : [each]) as number[]) as [number[], number[]];
    expect(values).toHaveLength(wanted.length);
    values.forEach((value, i) => expect(value).toBeCloseTo(wanted[i]!, 5));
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

it("keeps a face's color on each piece it's split into", async () => {
    const [part] = await readStepParts(stepFile(buildFeature(evaluator, "parts.fs", "slotted", {})));
    expect(part!.faceColors).toEqual(["#ffffff", "#ffffff"]);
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

it("draws mate connectors over a part when asked, the size Onshape draws them", () => {
    const mesh = meshPart(buildFeature(evaluator, "parts.fs", "drilledBlock", {}));
    // The rows holding the blue of its Z axis, which runs from 3 to 23 pixels up from its origin
    const blueRows = (mateScale?: number, view = "front") => {
        const { width, height, pixels } = render(mesh, view, 300, 300, 3, mateScale);
        const isBlue = (at: number) => pixels[at]! < 0.01 && pixels[at + 1]! < 0.01 && Math.abs(pixels[at + 2]! - 208 / 255) < 0.01;
        return Array.from({ length: height }, (_, y) => y).filter((y) => Array.from({ length: width }, (_, x) => (y * width + x) * 3).some(isBlue)).length;
    };
    expect(blueRows()).toBe(0);
    expect(Math.abs(blueRows(1) - 21)).toBeLessThanOrEqual(3);
    expect(Math.abs(blueRows(2) - 43)).toBeLessThanOrEqual(4);
});

it("hides a preview inside the part it's in, but shows one on its face", () => {
    const mesh = meshPart(buildFeature(evaluator, "parts.fs", "drilledBlock", {}));
    const [lo, hi] = mesh.bounds;
    const [x, y] = [lo[0] + (hi[0] - lo[0]) * 0.1, lo[1] + (hi[1] - lo[1]) * 0.1];
    // A blue square near the block's corner, facing up
    const square = (z: number, occluded: boolean): PartMesh => {
        const d = (hi[0] - lo[0]) * 0.05;
        const positions = [x - d, y - d, z, x + d, y - d, z, x + d, y + d, z, x - d, y + d, z];
        const primitive = { color: [0, 0, 1, 1] as [number, number, number, number], positions, normals: [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], indices: [0, 1, 2, 0, 2, 3] };
        return { ...mesh, highlights: { primitives: [primitive], lines: [], occluded } };
    };
    const showsBlue = (each: PartMesh) => {
        const { pixels } = render(each, "top", 100);
        return Array.from({ length: 100 * 100 }, (_, i) => i * 3).some((at) => pixels[at + 2]! > pixels[at]! + 0.3);
    };
    const inside = (lo[2] + hi[2]) / 2;
    expect(showsBlue(square(inside, false))).toBe(true);
    expect(showsBlue(square(inside, true))).toBe(false);
    expect(showsBlue(square(hi[2], true))).toBe(true);
});

it("reports a failing feature's error", () => {
    expect(() => buildFeature(evaluator, "parts.fs", "broken", {})).toThrow(BuildError);
    expect(() => buildFeature(evaluator, "parts.fs", "broken", {})).toThrow(/On purpose/);
});

it("keeps what a failing feature shows, though its geometry is rolled back", () => {
    let caught: unknown;
    try {
        buildFeature(evaluator, "parts.fs", "refused", { warnOnly: "false" });
    } catch (error) {
        caught = error;
    }
    const { status, model } = (caught as BuildError).reported!;
    expect(status).toEqual({ type: "ERROR", message: "Too big.", parameters: ["size", "width"] });
    expect(model.parts()).toEqual([]);
    const { primitives } = highlightsOf(model, "refused")!;
    expect(primitives.map(({ color: [red, , blue] }) => (red > blue ? "red" : "blue")).sort()).toEqual(["blue", "red"]);

    // The tool is inside the part, and shows through it
    const mesh = highlightMesh(highlightsOf(model, "refused")!);
    const middle = (each: PartMesh) => {
        const { pixels } = render(each, "iso", 60);
        const at = (30 * 60 + 30) * 3;
        return [pixels[at]!, pixels[at + 2]!] as const;
    };
    const [red, blue] = middle(mesh);
    expect(red).toBeGreaterThan(blue);
    const [partRed, partBlue] = middle({ ...mesh, highlights: { primitives: primitives.filter(({ color }) => color[2] > color[0]), lines: [] } });
    expect(partBlue).toBeGreaterThan(partRed);
});

it("builds a feature that warns, keeping its most severe status and what it highlights", () => {
    const model = buildFeature(evaluator, "parts.fs", "refused", { warnOnly: "true" });
    expect(featureStatus(evaluator, model, "refused")).toEqual({ type: "WARNING", message: "Thin.", parameters: ["size"] });
    expect(model.parts()).toHaveLength(2);
    expect(highlightsOf(model, "refused")!.primitives).toHaveLength(2);
    // A thumbnail draws the part alone
    expect(meshPart(model).highlights).toBeUndefined();
});

it.each([
    ["on a disc wider than it", 11],
    ["past the edge of a disc", 14]
])("joins a face of many edges %s, exactly", (_, radius) => {
    const model = buildFeature(evaluator, "parts.fs", "cog", { radius: `${radius} * millimeter` });
    const [part] = model.parts();
    const { volume } = model.solids.volume(part!.shape!.solid!);
    const teeth = 20 * radius * (radius - 1) * Math.sin(Math.PI / 20);
    expect(volume * 1e9).toBeCloseTo((teeth * 5 + Math.PI * 144 * 2) - Math.PI * 4 * 7, 1);
    // The bore's alone are new: the rest keep what they were made by
    expect(featureStatus(evaluator, model, "cog")!.message).toBe("2 edges cut");
});

it("cuts many tools at once, whether they cross each other or are pieces of one slot", () => {
    const solids = new Solids();
    const mm = (value: number) => value / 1000;
    const block = (from: readonly number[], to: readonly number[], along: 1 | 2): number => {
        // On the plane across `along`, as X and then the other
        const across = along === 2 ? 1 : 2;
        const corner = (x: number, y: number): [number, number] => [mm(x), mm(y)];
        const [x0, x1, y0, y1] = [from[0]!, to[0]!, from[across]!, to[across]!];
        const corners = [corner(x0, y0), corner(x1, y0), corner(x1, y1), corner(x0, y1)];
        return extruded(
            corners.map((start, i) => ({ kind: "line", start, end: corners[(i + 1) % 4]! })),
            along,
            from[along]!,
            to[along]!
        );
    };
    const extruded = (outer: Piece[], along: 1 | 2, from: number, to: number): number => {
        const up = along === 2;
        const frame = up
            ? { origin: [0, 0, 0], x: [1, 0, 0], y: [0, 1, 0], normal: [0, 0, 1] }
            : { origin: [0, 0, 0], x: [1, 0, 0], y: [0, 0, 1], normal: [0, -1, 0] };
        const face = solids.regionFace({ outer, holes: [], nested: false }, frame as Parameters<Solids["regionFace"]>[1]);
        return solids.extrude([face], up ? [0, 0, 1] : [0, 1, 0], mm(-from), mm(to))[0]!;
    };
    const cylinder = (x: number, y: number, radius: number): number => {
        const start: [number, number] = [mm(x + radius), mm(y)];
        return extruded([{ kind: "arc", start, end: start, center: [mm(x), mm(y)], radius: mm(radius), sweep: 2 * Math.PI }], 2, -1, 11);
    };
    const cut = (tools: number[]) => {
        const target = block([0, 0, 0], [250, 10, 10], 2);
        const { solid, origins } = solids.cutAll(target, tools);
        const { faces } = solids.shapeOf(solid);
        expect(faces.every((face) => origins.has(face))).toBe(true);
        return { volume: solids.volume(solid).volume * 1e9, faces: faces.length };
    };
    try {
        const spots = Array.from({ length: 24 }, (_, i) => 10 + i * 10);
        const crossing = spots.flatMap((x) => [block([x - 1, 4, -1], [x + 1, 6, 11], 2), block([x - 1, -1, 4], [x + 1, 11, 6], 1)]);
        // Two pins of 2 by 2 by 10, but for the 2 by 2 by 2 they share. The sides they have in common are one wall each
        const pins = cut(crossing);
        expect(pins.volume).toBeCloseTo(25000 - 24 * (2 * 40 - 8), 3);
        expect(pins.faces).toBe(6 + 24 * (2 + 4 + 4));
        // Round ends that only just touch the sides between them
        const slots = spots.flatMap((x) => [block([x - 2, 4, -1], [x + 2, 6, 11], 2), cylinder(x - 2, 5, 1), cylinder(x + 2, 5, 1)]);
        expect(cut(slots).volume).toBeCloseTo(25000 - 24 * 10 * (8 + Math.PI), 1);
    } finally {
        solids.dispose();
    }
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
