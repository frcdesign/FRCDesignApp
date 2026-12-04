FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/bore.fs", version : "");
import(path : "core/coreUtils.fs", version : "");
import(path : "core/libraryPart.fs", version : "");
import(path : "released/belt/robotBeltCommon.fs", version : "");
import(path : "released/belt/robotPulleyCommon.fs", version : "");

// How far a turned pulley's teeth reach into its core, so they unite
// fs check: ignore small-constant: an overlap, so the bodies unite
const CORE_OVERLAP = 0.025 * millimeter;

/**
 * A turned pulley (`lib/turned.ts`): Robot pulley's teeth for its belt from `teethBottom` to `teethTop`, round its
 * core (`coreRadius`), and beyond each end of them its side (`sides`, -Z then +Z): its flange, its rings (hubs, bosses
 * and shoulders), the recess turned into its face, and the counterbore or countersink round its bore. Then its rings
 * of `posts` and `holes` parallel to the axis, its `pockets`, and its `bore` cut through.
 */
export function buildTurnedPulley(context is Context, id is Id, pulley is map, beltType is BeltType) returns Query
{
    const body = turnedBody(context, id + "body", pulley, beltType);
    cutBores(context, id + "bore", turnedBore(pulley.bore), [XY_PLANE], [undefined], [body], function(errorId is Id)
        {
            turnedBody(context, errorId, pulley, beltType);
        });
    return body;
}

function turnedBody(context is Context, id is Id, pulley is map, beltType is BeltType) returns Query
{
    sketchPulleyProfile(context, id + "profile", plane(vector(0 * meter, 0 * meter, pulley.teethBottom), Z_DIRECTION, X_DIRECTION), beltType, pulley.teeth, 0 * meter);
    opExtrude(context, id + "teeth", {
                "entities" : qCreatedBy(id + "profile", EntityType.FACE),
                "direction" : Z_DIRECTION,
                "endBound" : BoundingType.BLIND,
                "endDepth" : pulley.teethTop - pulley.teethBottom
            });
    const body = qCreatedBy(id + "teeth", EntityType.BODY);
    const core = newSketchOnPlane(context, id + "core", { "sketchPlane" : XY_PLANE });
    skCircle(core, "core", { "center" : vector(0, 0) * meter, "radius" : pulley.coreRadius - CORE_OVERLAP });
    skSolve(core);
    opExtrude(context, id + "coreCut", {
                "entities" : qSketchRegion(id + "core"),
                "direction" : Z_DIRECTION,
                "endBound" : BoundingType.THROUGH_ALL,
                "startBound" : BoundingType.THROUGH_ALL
            });
    subtract(context, id + "ring", body, qCreatedBy(id + "coreCut", EntityType.BODY));

    const coreBottom = pulley.coreBottom ?? pulley.teethBottom;
    const coreTop = pulley.coreTop ?? pulley.teethTop;
    var bodies = [revolvePolygons(context, id + "turnedCore", [[vector(0 * meter, coreBottom), vector(pulley.coreRadius, coreBottom), vector(pulley.coreRadius, coreTop), vector(0 * meter, coreTop)]])];
    var cuts = [];
    for (var i, side in pulley.sides)
    {
        const sign = i == 0 ? -1 : 1;
        const edge = i == 0 ? -pulley.teethBottom : pulley.teethTop;
        const sideId = id + ("side" ~ i);
        const at = function(r is ValueWithUnits, z is ValueWithUnits) returns Vector
            {
                return vector(r, z * sign);
            };
        var end = edge;
        if (side.flange != undefined)
        {
            bodies = append(bodies, revolveAboutZ(context, sideId + "flange", function(sketch is Sketch)
                    {
                        sketchFlange(sketch, side.flange, edge, pulley.coreRadius - CORE_OVERLAP, at);
                    }));
            end = edge + side.flange.thickness;
        }
        for (var k, ring in side.rings)
        {
            bodies = append(bodies, revolvePolygons(context, sideId + ("ring" ~ k), [[at(0 * meter, edge), at(ring.diameter / 2, edge), at(ring.diameter / 2, ring.end), at(0 * meter, ring.end)]]));
            end = max(end, ring.end);
        }
        // Cuts reach this far past the side's end
        const past = end + 1 * millimeter;
        if (side.recess != undefined)
        {
            const recess = side.recess;
            const fillet = recess.fillet;
            const corner = fillet * (1 - sqrt(0.5));
            cuts = append(cuts, revolveAboutZ(context, sideId + "recess", function(sketch is Sketch)
                    {
                        if (fillet == 0 * meter)
                        {
                            skPolyline(sketch, "walls", { "points" : [at(recess.inner, recess.floor), at(recess.outer, recess.floor), at(recess.outer, past), at(recess.inner, past), at(recess.inner, recess.floor)] });
                            return;
                        }
                        skPolyline(sketch, "walls", { "points" : [at(recess.inner + fillet, recess.floor), at(recess.outer - fillet, recess.floor)] });
                        skArc(sketch, "outerFillet", { "start" : at(recess.outer - fillet, recess.floor), "mid" : at(recess.outer - corner, recess.floor + corner), "end" : at(recess.outer, recess.floor + fillet) });
                        skPolyline(sketch, "open", { "points" : [at(recess.outer, recess.floor + fillet), at(recess.outer, past), at(recess.inner, past), at(recess.inner, recess.floor + fillet)] });
                        skArc(sketch, "innerFillet", { "start" : at(recess.inner, recess.floor + fillet), "mid" : at(recess.inner + corner, recess.floor + corner), "end" : at(recess.inner + fillet, recess.floor) });
                    }));
        }
        if (side.counterbore != undefined)
        {
            const radius = side.counterbore.diameter / 2;
            const floor = side.counterbore.end - side.counterbore.depth;
            cuts = append(cuts, revolvePolygons(context, sideId + "counterbore", [[at(0 * meter, floor), at(radius, floor), at(radius, past), at(0 * meter, past)]]));
        }
        if (side.countersink != undefined)
        {
            // 45°: as deep as it narrows
            const radius = side.countersink.diameter / 2;
            const depth = side.countersink.depth;
            const face = side.countersink.end;
            cuts = append(cuts, revolvePolygons(context, sideId + "countersink", [[at(0 * meter, face - depth), at(radius - depth, face - depth), at(radius + 1 * millimeter, face + 1 * millimeter), at(0 * meter, face + 1 * millimeter)]]));
        }
    }
    for (var i, ring in pulley.posts ?? [])
    {
        for (var k, angle in ring.angles)
        {
            bodies = append(bodies, revolveHole(context, id + ("post" ~ i ~ "_" ~ k), ring, angle));
        }
    }
    opBoolean(context, id + "union", {
                "tools" : qUnion(concatenateArrays([[body], bodies])),
                "operationType" : BooleanOperationType.UNION
            });

    for (var i, ring in pulley.holes)
    {
        for (var k, angle in ring.angles)
        {
            cuts = append(cuts, revolveHole(context, id + ("hole" ~ i ~ "_" ~ k), ring, angle));
        }
    }
    for (var i, pockets in pulley.pockets ?? [])
    {
        cuts = append(cuts, cutPockets(context, id + ("pockets" ~ i), pockets));
    }
    subtract(context, id + "cuts", body, qUnion(cuts));
    cleanup(context, id + "deleteSketches", qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES));
    return body;
}

/**
 * A flange's half section, from the axis and the teeth's end `edge` out: flat, or flared beyond its flat diameter; or
 * a molded one's, its rim chamfered toward the teeth and rounded on its face; annular where it has an inner diameter.
 * It reaches into the core, inside `core`, or an annular one into the teeth, so they overlap rather than meet face to
 * face. `at` places a radius and height.
 */
function sketchFlange(sketch is Sketch, flange is map, edge is ValueWithUnits, core is ValueWithUnits, at is function)
{
    const rim = flange.diameter / 2;
    const face = edge + flange.thickness;
    const inner = flange.innerDiameter == undefined ? 0 * meter : flange.innerDiameter / 2;
    const into = flange.innerDiameter == undefined ? [at(0 * meter, edge - CORE_OVERLAP), at(core, edge - CORE_OVERLAP), at(core, edge)] : [at(inner, edge - CORE_OVERLAP)];
    if (flange.chamfer != undefined)
    {
        const round = flange.round;
        const corner = round * (1 - sqrt(0.5));
        const outline = concatenateArrays([[at(rim - round, face), at(inner, face)], into, [at(rim - flange.chamfer, edge), at(rim, edge + flange.chamfer), at(rim, face - round)]]);
        skPolyline(sketch, "outline", { "points" : outline });
        skArc(sketch, "round", { "start" : at(rim, face - round), "mid" : at(rim - corner, face - corner), "end" : at(rim - round, face) });
        return;
    }
    var points = into;
    if (flange.flatDiameter != undefined)
    {
        const flat = flange.flatDiameter / 2;
        points = concatenateArrays([points, [at(flat, edge), at(rim, edge + flange.rise), at(rim, edge + flange.rise + flange.rimThickness), at(flat, face)]]);
    }
    else
    {
        points = concatenateArrays([points, [at(rim, edge), at(rim, face)]]);
    }
    points = append(points, at(inner, face));
    skPolyline(sketch, "outline", { "points" : append(points, points[0]) });
}

/**
 * Pockets between `bottom` and `top`, each a sector of the annulus from `inner` to `outer`, `sweep` wide,
 * centered at each of `angles` about Z.
 */
function cutPockets(context is Context, id is Id, pockets is map) returns Query
{
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : plane(vector(0 * meter, 0 * meter, pockets.bottom), Z_DIRECTION, X_DIRECTION) });
    const at = function(radius is ValueWithUnits, angle is ValueWithUnits) returns Vector
        {
            return vector(cos(angle), sin(angle)) * radius;
        };
    for (var i, angle in pockets.angles)
    {
        const from = angle - pockets.sweep / 2;
        const to = angle + pockets.sweep / 2;
        skArc(sketch, "inner" ~ i, { "start" : at(pockets.inner, from), "mid" : at(pockets.inner, angle), "end" : at(pockets.inner, to) });
        skLineSegment(sketch, "to" ~ i, { "start" : at(pockets.inner, to), "end" : at(pockets.outer, to) });
        skArc(sketch, "outer" ~ i, { "start" : at(pockets.outer, to), "mid" : at(pockets.outer, angle), "end" : at(pockets.outer, from) });
        skLineSegment(sketch, "from" ~ i, { "start" : at(pockets.outer, from), "end" : at(pockets.inner, from) });
    }
    skSolve(sketch);
    opExtrude(context, id + "extrude", {
                "entities" : qSketchRegion(id + "sketch"),
                "direction" : Z_DIRECTION,
                "endBound" : BoundingType.BLIND,
                "endDepth" : pockets.top - pockets.bottom
            });
    return qCreatedBy(id + "extrude", EntityType.BODY);
}

/**
 * One of a ring's holes (or posts), at `angle` about Z, `ring.radius` out: its segments revolved about its own axis,
 * each a cylinder, or a cone from `diameter` at its bottom to `topDiameter` at its top.
 */
function revolveHole(context is Context, id is Id, ring is map, angle is ValueWithUnits) returns Query
{
    const out = vector(cos(angle), sin(angle), 0);
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : plane(WORLD_ORIGIN, cross(out, Z_DIRECTION), out) });
    const at = function(r is ValueWithUnits, z is ValueWithUnits) returns Vector
        {
            return vector(ring.radius + r, z);
        };
    var runs = [];
    var points = [];
    for (var segment in ring.segments)
    {
        if (points != [] && !tolerantEquals(points[size(points) - 1][1], segment.bottom))
        {
            runs = append(runs, points);
            points = [];
        }
        const bottom = at(segment.diameter / 2, segment.bottom);
        if (points == [] || !tolerantEquals(points[size(points) - 1], bottom))
        {
            points = append(points, bottom);
        }
        points = append(points, at((segment.topDiameter ?? segment.diameter) / 2, segment.top));
    }
    runs = append(runs, points);
    for (var i, run in runs)
    {
        const loop = concatenateArrays([[at(0 * meter, run[0][1])], run, [at(0 * meter, run[size(run) - 1][1])]]);
        skPolyline(sketch, "run" ~ i, { "points" : append(loop, loop[0]) });
    }
    skSolve(sketch);
    opRevolve(context, id + "revolve", {
                "entities" : qSketchRegion(id + "sketch"),
                "axis" : line(out * ring.radius, Z_DIRECTION),
                "angleForward" : 2 * PI * radian
            });
    return qCreatedBy(id + "revolve", EntityType.BODY);
}

/** Its bore, as `cutBores` takes it: a hex across its flats, a SplineXS with its tips cut back, round, or its outline. */
function turnedBore(bore is map) returns Bore
{
    if (bore.shape == "hex")
    {
        return { "shape" : BoreShape.HEX, "across" : bore.across, "clearance" : 0 * meter, "cornerRadius" : bore.cornerRadius, "parameters" : ["bore"], "chamferParameters" : [] } as Bore;
    }
    if (bore.shape == "splineXs")
    {
        return {
                    "shape" : BoreShape.SPLINE,
                    "across" : splineDiameter(SplineType.SPLINE_XS),
                    "splineType" : SplineType.SPLINE_XS,
                    "clearance" : 0 * meter,
                    "fit" : Fit.NONE,
                    "tipDiameter" : bore.tipDiameter,
                    "parameters" : ["bore"],
                    "chamferParameters" : []
                } as Bore;
    }
    if (bore.shape == "round")
    {
        return { "shape" : BoreShape.ROUND, "across" : bore.diameter, "clearance" : 0 * meter, "parameters" : ["bore"], "chamferParameters" : [] } as Bore;
    }
    return { "shape" : BoreShape.ROUND, "across" : 0 * meter, "clearance" : 0 * meter, "outline" : bore.outline, "parameters" : ["bore"], "chamferParameters" : [] } as Bore;
}
