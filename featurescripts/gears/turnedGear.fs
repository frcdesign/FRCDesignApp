FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/coreUtils.fs", version : "");
import(path : "core/bore.fs", version : "");
// SPLINE_XS_BORE_CLEARANCES, its close fit
import(path : "core/boreProfiles.gen.fs", version : "");
import(path : "released/gear/gearCommon.fs", version : "");

/**
 * Gears turned about their axis (gears/lib/turned.ts): their teeth, and what's round about the axis, revolved from a
 * section through it, then their bore, notches and holes cut through. Every length is from the teeth's middle along Z.
 *
 * Along the axis the teeth are `faceWidth` wide, and the gear reaches from `bottom` to `top`. Each side may have:
 * - a hub past the teeth's face out to its end (`hubs`), `diameter` across, its edge chamfered `chamfer` at 45 degrees;
 * - a pocket in from the face to `floor` (`pockets`), between `inner` and `outer`;
 * - a chamfer on the teeth's tips (`tipChamfers`), `axial` along the axis and `radial` in from the tips;
 * - a 45 degree countersink at the bore's end (`countersinks`), `diameter` across and `depth` deep.
 *
 * The bore is round (`diameter`, in the section, with a `counterbore` from the bottom up to `top` and its drill point
 * at `point`), a hex, a round bore with a key's slot, a Falcon spline's grooves, or SplineXS or SplineXL. A notch is a
 * slot `width` wide from the axis out to `outerRadius`, `depth` into an end. Holes are cut between two heights, each
 * shape a circle or the hull of two, `[x, y, radius]` in millimeters, or an outline of lines and arcs.
 */
export function buildTurnedGear(context is Context, id is Id, gear is map, form is map) returns Query
{
    // Cut before the teeth are added, from a body with few faces
    const body = revolvedBody(context, id + "body", gear);
    for (var i, notch in gear.notches)
    {
        cutNotch(context, id + ("notch" ~ i), body, gear, notch);
    }
    for (var i, holes in gear.holes)
    {
        cutHoles(context, id + ("holes" ~ i), body, holes);
    }
    if (gear.bore.shape != "round")
    {
        cutBores(context, id + "bore", turnedBore(gear.bore), [rotatedPlane(gear.bore.angle ?? 0 * degree)], [undefined], [body],
            function(rebuildId is Id)
            {
                addTeeth(context, rebuildId, revolvedBody(context, rebuildId + "body", gear), gear, form);
            });
    }
    return addTeeth(context, id + "teeth", body, gear, form);
}

// How far the section reaches past the teeth's tips, so only the teeth make them
const TIP_CLEARANCE = 1 * millimeter;

/** The XY plane, turned `angle` about Z. */
function rotatedPlane(angle is ValueWithUnits) returns Plane
{
    return plane(WORLD_ORIGIN, Z_DIRECTION, vector(cos(angle), sin(angle), 0));
}

/** The section revolved about the axis. */
function revolvedBody(context is Context, id is Id, gear is map) returns Query
{
    const sketch = newSketchOnPlane(context, id + "section", { "sketchPlane" : plane(WORLD_ORIGIN, -Y_DIRECTION, X_DIRECTION) });
    const section = turnedSection(gear);
    var at = sectionEnd(section[size(section) - 1]);
    for (var i, entry in section)
    {
        if (entry is map)
        {
            skLineSegment(sketch, "line" ~ i, { "start" : at, "end" : entry.start });
            skArc(sketch, "arc" ~ i, entry);
        }
        else
        {
            skLineSegment(sketch, "line" ~ i, { "start" : at, "end" : entry });
        }
        at = sectionEnd(entry);
    }
    skSolve(sketch);
    opRevolve(context, id + "revolve", {
                "entities" : qSketchRegion(id + "section"),
                "axis" : line(WORLD_ORIGIN, Z_DIRECTION),
                "angleForward" : 360 * degree
            });
    cleanup(context, id + "deleteSection", qCreatedBy(id + "section", EntityType.BODY));
    return qCreatedBy(id + "revolve", EntityType.BODY);
}

/** `body` where it meets the teeth, extruded end to end. */
function addTeeth(context is Context, id is Id, body is Query, gear is map, form is map) returns Query
{
    sketchGearProfile(context, id + "profile", rotatedPlane(gear.toothAngle), form, undefined);
    opExtrude(context, id + "extrude", {
                "entities" : qCreatedBy(id + "profile", EntityType.FACE),
                "direction" : Z_DIRECTION,
                "endBound" : BoundingType.BLIND,
                "endDepth" : gear.top,
                "startBound" : BoundingType.BLIND,
                "startDepth" : -gear.bottom
            });
    const pieces = qUnion([qCreatedBy(id + "extrude", EntityType.BODY), body]);
    opBoolean(context, id + "intersect", {
                "tools" : pieces,
                "operationType" : BooleanOperationType.INTERSECTION
            });
    cleanup(context, id + "deleteProfile", qCreatedBy(id + "profile", EntityType.BODY));
    // The one solid left, whichever of its pieces, or the intersection, it's kept as
    return qUnion([pieces, qCreatedBy(id + "intersect", EntityType.BODY)])->qBodyType(BodyType.SOLID);
}

/**
 * The section through the axis a gear is revolved from (x out from the axis, y along it): up from its bottom end's bore,
 * out along that side to past its tips, and back along its top side to its bore. Each entry is a corner, or an arc
 * (`{ "start", "mid", "end" }`) the line from the entry before it reaches; no two corners in a row are alike.
 */
export function turnedSection(gear is map) returns array
{
    const bore = gear.bore.shape == "round" ? gear.bore.diameter / 2 : 0 * meter;
    const counterbore = gear.counterbore;
    var points = concatenateArrays([
            sideSection(gear, "bottom", counterbore == undefined ? bore : counterbore.diameter / 2),
            mapArray(reverse(sideSection(gear, "top", bore)), function(entry)
                {
                    return entry is map ? { "start" : entry.end, "mid" : entry.mid, "end" : entry.start } : entry;
                })
        ]);
    if (counterbore != undefined)
    {
        points = concatenateArrays([points, [vector(bore, counterbore.point), vector(counterbore.diameter / 2, counterbore.top)]]);
    }
    var distinct = [];
    for (var entry in points)
    {
        if (size(distinct) == 0 || entry is map || !tolerantEquals(entry, sectionEnd(distinct[size(distinct) - 1])))
        {
            distinct = append(distinct, entry);
        }
    }
    const last = distinct[size(distinct) - 1];
    if (!(last is map) && !(distinct[0] is map) && tolerantEquals(distinct[0], last))
    {
        distinct = resize(distinct, size(distinct) - 1);
    }
    return distinct;
}

/** Where a section's entry ends: a corner, or an arc's end. */
export function sectionEnd(entry) returns Vector
{
    return entry is map ? entry.end : entry;
}

/** One side's section, from `inner` at its end out to past the tips, its points' y along the axis. */
function sideSection(gear is map, side is string, inner is ValueWithUnits) returns array
{
    const sign = side == "top" ? 1 : -1;
    // Out from the middle, on this side
    const end = sign * gear[side];
    const face = gear.faceWidth / 2;

    var points = [vector(inner, end)];
    const countersink = gear.countersinks[side];
    if (countersink != undefined)
    {
        const wide = countersink.diameter / 2;
        const depth = min(countersink.depth, wide - inner);
        points = [vector(inner, end - depth), vector(wide - depth, end - depth), vector(wide, end)];
    }
    const hub = gear.hubs[side];
    if (hub != undefined)
    {
        const radius = hub.diameter / 2;
        points = concatenateArrays([points, [vector(radius - hub.chamfer, end), vector(radius, end - hub.chamfer), vector(radius, face)]]);
    }
    const pocket = gear.pockets[side];
    if (pocket != undefined)
    {
        const floor = sign * pocket.floor;
        const fillet = pocket.fillet;
        if (fillet == undefined)
        {
            points = concatenateArrays([points, [vector(pocket.inner, face), vector(pocket.inner, floor), vector(pocket.outer, floor), vector(pocket.outer, face)]]);
        }
        else
        {
            // Each corner's arc, a quarter round its center a fillet in from the wall and up from the floor
            const bend = fillet * (1 - sqrt(0.5));
            points = concatenateArrays([points, [
                        vector(pocket.inner, face),
                        { "start" : vector(pocket.inner, floor + fillet), "mid" : vector(pocket.inner + bend, floor + bend), "end" : vector(pocket.inner + fillet, floor) },
                        { "start" : vector(pocket.outer - fillet, floor), "mid" : vector(pocket.outer - bend, floor + bend), "end" : vector(pocket.outer, floor + fillet) },
                        vector(pocket.outer, face)
                    ]]);
        }
    }
    const beyond = gear.tipRadius + TIP_CLEARANCE;
    const chamfer = gear.tipChamfers[side];
    if (chamfer == undefined)
    {
        points = append(points, vector(beyond, face));
    }
    else
    {
        // Along the chamfer's cone, on past the tips
        const slope = chamfer.axial / chamfer.radial;
        points = concatenateArrays([points, [vector(gear.tipRadius - chamfer.radial, face), vector(beyond, face - chamfer.axial - TIP_CLEARANCE * slope)]]);
    }
    const flip = function(point is Vector) returns Vector
        {
            return vector(point[0], sign * point[1]);
        };
    return mapArray(points, function(entry)
        {
            return entry is map ? { "start" : flip(entry.start), "mid" : flip(entry.mid), "end" : flip(entry.end) } : flip(entry);
        });
}

/** A bore that isn't round, as `cutBores` cuts it in the XY plane turned to its angle. */
function turnedBore(bore is map) returns Bore
{
    if (bore.shape == "hex")
    {
        return {
                    "shape" : BoreShape.HEX,
                    "across" : bore.across,
                    "clearance" : 0 * meter,
                    "roundedDiameter" : bore.roundedDiameter,
                    "parameters" : ["bore"],
                    "chamferParameters" : []
                } as Bore;
    }
    if (bore.shape == "splineXs")
    {
        return {
                    "shape" : BoreShape.SPLINE,
                    "across" : splineDiameter(SplineType.SPLINE_XS),
                    "splineType" : SplineType.SPLINE_XS,
                    "clearance" : SPLINE_XS_BORE_CLEARANCES[Fit.CLOSE],
                    "fit" : Fit.CLOSE,
                    "parameters" : ["bore"],
                    "chamferParameters" : []
                } as Bore;
    }
    if (bore.shape == "splineXl")
    {
        return {
                    "shape" : BoreShape.SPLINE,
                    "across" : splineDiameter(SplineType.SPLINE_XL),
                    "splineType" : SplineType.SPLINE_XL,
                    "clearance" : 0 * meter,
                    "parameters" : ["bore"],
                    "chamferParameters" : []
                } as Bore;
    }
    return {
                "shape" : BoreShape.ROUND,
                "across" : bore.shape == "key" ? bore.diameter : 2 * bore.minor,
                "clearance" : 0 * meter,
                "outline" : bore.shape == "key" ? keyOutline(bore) : falconOutline(bore),
                "parameters" : ["bore"],
                "chamferParameters" : []
            } as Bore;
}

/** A keyed bore's outline, as `skSection` draws it: its circle, and its key's slot along X. */
export function keyOutline(bore is map) returns array
{
    const r = bore.diameter / 2 / millimeter;
    const side = bore.width / 2 / millimeter;
    const reach = bore.reach / millimeter;
    const meets = sqrt(r ^ 2 - side ^ 2);
    return [
            [1, meets, side, -r, 0, meets, -side],
            [0, meets, -side, reach, -side],
            [0, reach, -side, reach, side],
            [0, reach, side, meets, side]
        ];
}

/** A Falcon spline bore's outline, as `skSection` draws it: its grooves, the first along X, between its minor arcs. */
export function falconOutline(bore is map) returns array
{
    const minor = bore.minor / millimeter;
    const major = bore.major / millimeter;
    const pitch = 360 * degree / bore.count;
    // Each groove's half width at the minor circle
    const half = (pitch - bore.minorWidth) / 2;
    const at = function(radius is number, angle is ValueWithUnits) returns array
        {
            return [radius * cos(angle), radius * sin(angle)];
        };
    var entities = [];
    for (var k = 0; k < bore.count; k += 1)
    {
        const middle = k * pitch;
        const start = at(minor, middle - half);
        const end = at(minor, middle + half);
        if (bore.majorWidth > 0 * degree)
        {
            const flankStart = at(major, middle - bore.majorWidth / 2);
            const flankEnd = at(major, middle + bore.majorWidth / 2);
            entities = concatenateArrays([entities, [
                            concatenateArrays([[0], start, flankStart]),
                            concatenateArrays([[1], flankStart, at(major, middle), flankEnd]),
                            concatenateArrays([[0], flankEnd, end])
                        ]]);
        }
        else
        {
            entities = append(entities, concatenateArrays([[1], start, at(major, middle), end]));
        }
        entities = append(entities, concatenateArrays([[1], end, at(minor, middle + pitch / 2), at(minor, middle + pitch - half)]));
    }
    return entities;
}

/** A notch: a slot from the axis out, into an end. */
function cutNotch(context is Context, id is Id, body is Query, gear is map, notch is map)
{
    const up = notch.top ? 1 : -1;
    const along = vector(cos(notch.angle), sin(notch.angle), 0);
    const end = plane(vector(0 * meter, 0 * meter, notch.top ? gear.top : gear.bottom), up * Z_DIRECTION, along);
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : end });
    skRectangle(sketch, "slot", {
                "firstCorner" : vector(0 * meter, -notch.width / 2),
                "secondCorner" : vector(notch.outerRadius, notch.width / 2)
            });
    skSolve(sketch);
    opExtrude(context, id + "tool", {
                "entities" : qCreatedBy(id + "sketch", EntityType.FACE),
                "direction" : -end.normal,
                "endBound" : BoundingType.BLIND,
                "endDepth" : notch.depth,
                "startBound" : BoundingType.BLIND,
                "startDepth" : 0.25 * millimeter
            });
    opBoolean(context, id + "cut", {
                "tools" : qCreatedBy(id + "tool", EntityType.BODY),
                "targets" : body,
                "operationType" : BooleanOperationType.SUBTRACTION
            });
    cleanup(context, id + "deleteSketch", qCreatedBy(id + "sketch", EntityType.BODY));
}

/** Holes between two heights: each shape a circle, the hull of two, or an outline of lines and arcs. */
export function cutHoles(context is Context, id is Id, body is Query, holes is map)
{
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : plane(vector(0 * meter, 0 * meter, holes.bottom), Z_DIRECTION, X_DIRECTION) });
    for (var i, shape in holes.shapes)
    {
        for (var j, entity in shape)
        {
            const name = "entity" ~ i ~ "_" ~ j;
            if (size(entity) == 3)
            {
                skCircle(sketch, name, { "center" : vector(entity[0], entity[1]) * millimeter, "radius" : entity[2] * millimeter });
            }
            else if (size(entity) == 4)
            {
                skLineSegment(sketch, name, { "start" : vector(entity[0], entity[1]) * millimeter, "end" : vector(entity[2], entity[3]) * millimeter });
            }
            else
            {
                skArc(sketch, name, {
                            "start" : vector(entity[0], entity[1]) * millimeter,
                            "mid" : vector(entity[2], entity[3]) * millimeter,
                            "end" : vector(entity[4], entity[5]) * millimeter
                        });
            }
        }
        if (size(shape) == 2 && size(shape[0]) == 3)
        {
            skPolyline(sketch, "hull" ~ i, { "points" : hullPoints(shape[0], shape[1]) });
        }
    }
    skSolve(sketch);
    opExtrude(context, id + "tool", {
                "entities" : qCreatedBy(id + "sketch", EntityType.FACE),
                "direction" : Z_DIRECTION,
                "endBound" : BoundingType.BLIND,
                "endDepth" : holes.top - holes.bottom
            });
    opBoolean(context, id + "cut", {
                "tools" : qCreatedBy(id + "tool", EntityType.BODY),
                "targets" : body,
                "operationType" : BooleanOperationType.SUBTRACTION
            });
    cleanup(context, id + "deleteSketch", qCreatedBy(id + "sketch", EntityType.BODY));
}

/** Where the lines on either side of two circles' hull touch them, round in a loop, closed. */
export function hullPoints(a is array, b is array) returns array
{
    const from = vector(a[0], a[1]);
    const to = vector(b[0], b[1]);
    const apart = norm(to - from);
    const direction = atan2((to - from)[1] * meter, (to - from)[0] * meter);
    // The tangents' normals are turned this far from the line between the centers
    const turn = acos((a[2] - b[2]) / apart);
    var points = [];
    for (var at in [[from, a[2], turn], [to, b[2], turn], [to, b[2], -turn], [from, a[2], -turn]])
    {
        const angle = direction + at[2];
        points = append(points, (at[0] + at[1] * vector(cos(angle), sin(angle))) * millimeter);
    }
    return append(points, points[0]);
}
