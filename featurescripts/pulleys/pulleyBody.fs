FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/bore.fs", version : "");
import(path : "core/coreUtils.fs", version : "");
import(path : "core/libraryPart.fs", version : "");
import(path : "core/tappedHole.fs", version : "");
import(path : "pulleys/pulleyTables.gen.fs", version : "");
import(path : "released/belt/robotBeltCommon.fs", version : "");
import(path : "released/belt/robotPulleyCommon.fs", version : "");

// Each belt's teeth, as vendors cut them
export const BELT_TYPES = {
        PulleyBelt.HTD_5MM : BeltType._5_MM_HTD,
        PulleyBelt.GT2_3MM : BeltType._3_MM_GT2,
        PulleyBelt.RT25 : BeltType.RT25
    };

// How far inside the teeth's roots the hub reaches, and twice as far, where the teeth start: they overlap between
const ROOT_CLEARANCE = 0.25 * millimeter;

/**
 * A library pulley (an entry of `PULLEYS`), centered on the origin along Z: its hub and flanges revolved in one profile,
 * with its bore, holes and windows cut through them, united with a ring of its teeth. The teeth go on last, as cutting
 * a part with so many faces is slow offline.
 */
export function buildPulley(context is Context, id is Id, pulley is map) returns Query
{
    const hub = revolvePolygon(context, id + "hub", hubProfile(pulley), hubEdges(pulley));
    const past = pulley.halfWidth + 1 * millimeter;
    var cuts = [pulleyBoreTool(context, id + "bore", pulley.bore, past)];
    for (var i, holes in pulley.holes ?? [])
    {
        cuts = append(cuts, holeTools(context, id + ("holes" ~ i), holes, past));
    }
    for (var i, windows in pulley.windows ?? [])
    {
        cuts = append(cuts, windowTools(context, id + ("windows" ~ i), windows, past));
    }
    subtract(context, id + "cut", hub, qUnion(cuts));

    // Not `sketchPulleyProfile`, whose grooves are a little big, for printing
    sketchPulleyGrooves(context, id + "profile", XY_PLANE, BELT_TYPES[pulley.belt], pulley.teeth, 0 * meter, 0 * meter);
    // Halfway into its flanges, so they overlap rather than meet face to face
    const teeth = extrudeBothWays(context, id + "teeth", qCreatedBy(id + "profile", EntityType.FACE), 0 * meter,
        pulley.teethHalfWidth + (pulley.flange == undefined ? 0 * meter : pulley.flange.thickness / 2));
    const inside = pulley.rootDiameter / 2 - 2 * ROOT_CLEARANCE;
    var rings = [[vector(0 * meter, -past), vector(inside, -past), vector(inside, past), vector(0 * meter, past)]];
    if (pulley.tipDiameter != undefined)
    {
        const tip = pulley.tipDiameter / 2;
        const outside = tip + 1 * millimeter;
        rings = append(rings, [vector(tip, -past), vector(outside, -past), vector(outside, past), vector(tip, past)]);
    }
    subtract(context, id + "ring", teeth, revolvePolygons(context, id + "core", rings));
    opBoolean(context, id + "union", {
                "tools" : qUnion([hub, teeth]),
                "operationType" : BooleanOperationType.UNION
            });
    cleanup(context, id + "deleteSketches", qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES));
    const body = qUnion([hub, teeth]);
    for (var i, holes in pulley.holes ?? [])
    {
        markHoles(context, id + ("markHoles" ~ i), body, holes, pulley.halfWidth);
    }
    return body;
}

/** A pulley without teeth (an entry of `PLAIN_PULLEYS`), centered on the origin along Z: turned, then bored. */
export function buildPlainPulley(context is Context, id is Id, pulley is map) returns Query
{
    const half = pulley.length / 2;
    const outline = concatenateArrays([
                [vector(0 * meter, 0 * meter)],
                pulley.outline,
                [vector(0 * meter, pulley.length)]
            ]);
    const body = revolvePolygons(context, id + "turned", [mapArray(outline, point => point - vector(0 * meter, half))]);
    const past = half + 1 * millimeter;
    var cuts = [pulleyBoreTool(context, id + "bore", { "shape" : "hex", "across" : pulley.across }, past)];
    if (pulley.holes != undefined)
    {
        const sketch = newSketchOnPlane(context, id + "holes", { "sketchPlane" : XY_PLANE });
        for (var side in [-1, 1])
        {
            skCircle(sketch, "hole" ~ side, { "center" : vector(side * pulley.holes.circle / 2, 0 * meter), "radius" : pulley.holes.diameter / 2 });
        }
        skSolve(sketch);
        opExtrude(context, id + "extrudeHoles", {
                    "entities" : qSketchRegion(id + "holes"),
                    "direction" : -Z_DIRECTION,
                    "endBound" : BoundingType.BLIND,
                    "endDepth" : past
                });
        cuts = append(cuts, qCreatedBy(id + "extrudeHoles", EntityType.BODY)->qBodyType(BodyType.SOLID));
    }
    subtract(context, id + "cut", body, qUnion(cuts));
    cleanup(context, id + "deleteSketches", qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES));
    return body;
}

/** Marks a ring of holes, each a #10 screw's clearance. */
function markHoles(context is Context, id is Id, body is Query, holes is map, halfWidth is ValueWithUnits)
{
    const centers = mapArray(holes.angles, function(angle)
        {
            return { "start" : vector(cos(angle) * holes.radius, sin(angle) * holes.radius, -halfWidth), "direction" : Z_DIRECTION, "length" : 2 * halfWidth };
        });
    markHolesAt(context, id, body, centers, mergeMaps(CLEARANCE_HOLE_10, { "holeDiameter" : holes.diameter }));
}

/**
 * A pulley's hub's half section, as points (radius, height) round it from its axis: up its +Z side, across its faces
 * and out round its flange, down inside its teeth, and back along its -Z side, the same.
 */
export function hubProfile(pulley is map) returns array
{
    const inner = pulley.teethHalfWidth;
    const core = pulley.rootDiameter / 2 - ROOT_CLEARANCE;
    const flange = pulley.flange;
    if (flange == undefined)
    {
        return [vector(0 * meter, inner), vector(core, inner), vector(core, -inner), vector(0 * meter, -inner)];
    }
    const outer = inner + flange.thickness;
    const rise = flange.rise ?? 0 * meter;
    var points = [];
    var radius = 0 * meter;
    for (var face in pulley.faces)
    {
        points = concatenateArrays([points, [vector(radius, face.height), vector(face.diameter / 2, face.height)]]);
        radius = face.diameter / 2;
    }
    points = append(points, vector(radius, outer));
    if (flange.flatDiameter != undefined)
    {
        points = append(points, vector(flange.flatDiameter / 2, outer));
    }
    points = concatenateArrays([points, [vector(flange.diameter / 2, outer + rise), vector(flange.diameter / 2, inner + rise)]]);
    if (flange.flatDiameter != undefined)
    {
        points = append(points, vector(flange.flatDiameter / 2, inner));
    }
    points = append(points, vector(core, inner));
    return concatenateArrays([points, mapArray(reverse(points), function(point)
                {
                    return vector(point[0], -point[1]);
                })]);
}

/** What each of `hubProfile`'s edges is: a side's faces are numbered out from the axis, as the table has them. */
function hubEdges(pulley is map) returns array
{
    const flange = pulley.flange;
    var side = ["Side"];
    if (flange != undefined)
    {
        side = [];
        for (var i, _ in pulley.faces)
        {
            side = concatenateArrays([side, ["Face" ~ i, "Step" ~ i]]);
        }
        side = concatenateArrays([side, flange.flatDiameter == undefined ?
                        ["FlangeOutside", "Flange", "FlangeInside"] :
                        ["FlangeFlat", "FlangeOutside", "Flange", "FlangeInside", "FlangeInsideFlat"]]);
    }
    return concatenateArrays([mapArray(side, name => "top" ~ name), ["core"], mapArray(reverse(side), name => "bottom" ~ name), ["axis"]]);
}

/** A ring of holes' tools, out to `past` each way, with any nuts' pockets. */
function holeTools(context is Context, id is Id, holes is map, past is ValueWithUnits) returns Query
{
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : XY_PLANE });
    for (var i, angle in holes.angles)
    {
        skCircle(sketch, "hole" ~ i, { "center" : vector(cos(angle), sin(angle)) * holes.radius, "radius" : holes.diameter / 2 });
    }
    skSolve(sketch);
    const through = extrudeBothWays(context, id + "extrude", qSketchRegion(id + "sketch"), 0 * meter, past);
    if (holes.nutAcross == undefined)
    {
        return through;
    }
    const nuts = newSketchOnPlane(context, id + "nutSketch", { "sketchPlane" : XY_PLANE });
    const corner = vector(holes.nutAcross / 2 / cos(30 * degree), 0 * meter);
    for (var i, angle in holes.angles)
    {
        const center = vector(cos(angle), sin(angle)) * holes.radius;
        skRegularPolygon(nuts, "nut" ~ i, { "center" : center, "firstVertex" : center + corner, "sides" : 6 });
    }
    skSolve(nuts);
    return qUnion([through, extrudeBothWays(context, id + "nuts", qSketchRegion(id + "nutSketch"), holes.nutFloor, past)]);
}

/** A ring of windows' tools: through, or on each side from `floor` out to `past`. */
function windowTools(context is Context, id is Id, windows is map, past is ValueWithUnits) returns Query
{
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : XY_PLANE });
    const at = function(radius is ValueWithUnits, angle is ValueWithUnits) returns Vector
        {
            return vector(cos(angle), sin(angle)) * radius;
        };
    for (var i, angle in windows.angles)
    {
        const from = angle - windows.sweep / 2;
        const to = angle + windows.sweep / 2;
        skArc(sketch, "inner" ~ i, { "start" : at(windows.inner, from), "mid" : at(windows.inner, angle), "end" : at(windows.inner, to) });
        skLineSegment(sketch, "to" ~ i, { "start" : at(windows.inner, to), "end" : at(windows.outer, to) });
        skArc(sketch, "outer" ~ i, { "start" : at(windows.outer, to), "mid" : at(windows.outer, angle), "end" : at(windows.outer, from) });
        skLineSegment(sketch, "from" ~ i, { "start" : at(windows.outer, from), "end" : at(windows.inner, from) });
    }
    skSolve(sketch);
    return extrudeBothWays(context, id + "extrude", qSketchRegion(id + "sketch"), windows.floor ?? 0 * meter, past);
}

/** Extrudes `faces`, on the XY plane, from `floor` out to `past` each way: in one body where `floor` is 0. */
function extrudeBothWays(context is Context, id is Id, faces is Query, floor is ValueWithUnits, past is ValueWithUnits) returns Query
{
    const through = tolerantEqualsZero(floor);
    for (var side in (through ? [1] : [1, -1]))
    {
        opExtrude(context, id + ("side" ~ (side + 1)), {
                    "entities" : faces,
                    "direction" : side * Z_DIRECTION,
                    "endBound" : BoundingType.BLIND,
                    "endDepth" : past,
                    "startBound" : BoundingType.BLIND,
                    "startDepth" : through ? past : -floor
                });
    }
    return qCreatedBy(id, EntityType.BODY);
}

/** Its bore's tool, out to `past` each way. */
function pulleyBoreTool(context is Context, id is Id, bore is map, past is ValueWithUnits) returns Query
{
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : XY_PLANE });
    if (bore.shape == "hxl")
    {
        const hex = hxlBore(undefined, []);
        skFilletedHex(sketch, hex.across, hex.cornerRadius);
    }
    else if (bore.shape == "hex")
    {
        skRegularPolygon(sketch, "hex", { "center" : vector(0, 0) * meter, "firstVertex" : vector(bore.across / 2 / cos(30 * degree), 0 * meter), "sides" : 6 });
    }
    else if (bore.shape == "splineXs")
    {
        skSplineProfile(sketch, "spline", { "splineType" : SplineType.SPLINE_XS });
    }
    else if (bore.shape == "maxSpline")
    {
        skSplineProfile(sketch, "spline", { "splineType" : SplineType.MAX_SPLINE });
    }
    else if (bore.shape == "falcon")
    {
        skSection(sketch, "falcon", falconOutline());
    }
    else if (bore.shape == "keyed")
    {
        skSection(sketch, "keyed", keyedOutline(bore));
    }
    else
    {
        skCircle(sketch, "round", { "center" : vector(0, 0) * meter, "radius" : bore.diameter / 2 });
    }
    skSolve(sketch);
    return extrudeBothWays(context, id + "extrude", qSketchRegion(id + "sketch"), 0 * meter, past);
}

/** A round bore `diameter` across with a keyway toward +Y, `keyWidth` wide, its floor `keyHeight` from the axis. */
export function keyedOutline(bore is map) returns array
{
    const radius = bore.diameter / 2 / millimeter;
    const half = bore.keyWidth / 2 / millimeter;
    const top = bore.keyHeight / millimeter;
    const side = sqrt(radius ^ 2 - half ^ 2);
    return [[1, -half, side, 0, -radius, half, side], [0, half, side, half, top], [0, half, top, -half, top], [0, -half, top, -half, side]];
}

// A Falcon 500's 14 tooth spline, from WCP-0318's and WCP-0603's STEP files: how far out its roots, its tips' corners
// and their middles are, and how far a root's and a tip's corners are from their middles
const FALCON_TEETH = 14;
const FALCON_ROOT_RADIUS = 3.289;
const FALCON_CORNER_RADIUS = 3.877;
const FALCON_TIP_RADIUS = 3.95;
const FALCON_ROOT_HALF_ANGLE = 4.64 * degree;
const FALCON_TIP_HALF_ANGLE = 2.4 * degree;

/** The Falcon's spline, its flanks straight. */
export function falconOutline() returns array
{
    const pitch = 360 * degree / FALCON_TEETH;
    var entities = [];
    for (var tooth = 0; tooth < FALCON_TEETH; tooth += 1)
    {
        const root = tooth * pitch;
        const tip = root + pitch / 2;
        const at = function(radius is number, angle is ValueWithUnits) returns array
            {
                return [radius * cos(angle), radius * sin(angle)];
            };
        const rootStart = at(FALCON_ROOT_RADIUS, root - FALCON_ROOT_HALF_ANGLE);
        const rootEnd = at(FALCON_ROOT_RADIUS, root + FALCON_ROOT_HALF_ANGLE);
        const tipStart = at(FALCON_CORNER_RADIUS, tip - FALCON_TIP_HALF_ANGLE);
        const tipEnd = at(FALCON_CORNER_RADIUS, tip + FALCON_TIP_HALF_ANGLE);
        const next = at(FALCON_ROOT_RADIUS, root + pitch - FALCON_ROOT_HALF_ANGLE);
        entities = concatenateArrays([entities, [
                        concatenateArrays([[1], rootStart, at(FALCON_ROOT_RADIUS, root), rootEnd]),
                        concatenateArrays([[0], rootEnd, tipStart]),
                        concatenateArrays([[1], tipStart, at(FALCON_TIP_RADIUS, tip), tipEnd]),
                        concatenateArrays([[0], tipEnd, next])
                    ]]);
    }
    return entities;
}
