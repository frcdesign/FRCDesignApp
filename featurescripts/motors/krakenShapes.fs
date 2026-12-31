FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "color/colorTables.gen.fs", version : "");
import(path : "core/decals.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "core/tappedHole.fs", version : "");
import(path : "elevatorBlocks/blockShapes.fs", version : "");
import(path : "motors/motorShapes.fs", version : "");
import(path : "released/splineProfile/splineProfileCommon.fs", version : "");

/** What the Krakens share, in millimeters: each sits with its mounting face on the XY plane, its shaft up, its bump toward +X. */

// Its bump's sides face this far from +X
const BUMP_ANGLE = 42.5 * degree;
const MOUNTING_ANGLES = mapArray(range(1, 11), i => i * 30 * degree);
const MOUNTING_DEPTH = 6.35;
// How far off +X its wires leave its terminals: clear of its screws, and of a motor beside it
export const X60_RING_ANGLE = 12 * degree;
export const X44_RING_ANGLE = 20 * degree;
// From a ring's screw to its wire's end, in millimeters
export const POWER_RING_LENGTH = 21.5;
export const CAN_RING_LENGTH = 21;

/** A Kraken's outline around its shaft: round, with its bump on +X. */
export function krakenOutline(radius is number, bump is number) returns array
{
    const tangent = [radius * cos(BUMP_ANGLE), radius * sin(BUMP_ANGLE)];
    const corner = (radius - bump * cos(BUMP_ANGLE)) / sin(BUMP_ANGLE);
    return [[tangent[0], -tangent[1], -radius, 0], [bump, -corner], [bump, corner], tangent];
}

/**
 * The body up to its cap at `back`, with its mounting holes `mountingRadius` out, and the boss its shaft turns in: neither,
 * where that's undefined.
 */
export function buildKrakenBody(context is Context, id is Id, outline is array, back is number, chamfer is number, mountingRadius)
{
    buildPiece(context, id + "body", BLACK, [[prism(Z_DIRECTION, back, 0, [outline])]], millimeter);
    const body = qCreatedBy(id + "body", EntityType.BODY)->qBodyType(BodyType.SOLID);
    opChamfer(context, id + "chamfer", {
                "entities" : qOwnedByBody(body, EntityType.FACE)->qCoincidesWithPlane(XY_PLANE)->qAdjacent(AdjacencyType.EDGE, EntityType.EDGE),
                "chamferType" : ChamferType.EQUAL_OFFSETS,
                "width" : chamfer * millimeter
            });
    if (mountingRadius == undefined)
    {
        return;
    }
    const holes = mapArray(MOUNTING_ANGLES, angle => circle([mountingRadius * cos(angle), mountingRadius * sin(angle)], TAPPED_HOLE_10_32.holeDiameter / millimeter));
    buildPiece(context, id + "holes", BLACK, [[prism(Z_DIRECTION, -MOUNTING_DEPTH, 1, holes)]], millimeter);
    cutPieces(context, id + "cutHoles", id + "holes", body);

    buildPiece(context, id + "boss", BLACK, [[turned([0, 0, 0], Z_DIRECTION, [[0, -1], [9.525, -1], [9.525, 4.36], [9.125, 4.7625], [0, 4.7625]])],
                [tube([0, 0, 4.1], Z_DIRECTION, 9, 14, 1)]], millimeter);
}

/** An 8 mm SplineXS shaft between two heights, tapped. */
export function buildKrakenShaft(context is Context, id is Id, from is number, to is number)
{
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : plane(vector(0, 0, from) * millimeter, Z_DIRECTION, X_DIRECTION) });
    skSplineProfile(sketch, "spline", { "splineType" : SplineType.SPLINE_XS });
    skSolve(sketch);
    opExtrude(context, id + "extrude", {
                "entities" : qSketchRegion(id + "sketch", true),
                "direction" : Z_DIRECTION,
                "endBound" : BoundingType.BLIND,
                "endDepth" : (to - from) * millimeter
            });
    const shaft = qCreatedBy(id + "extrude", EntityType.BODY);
    // The screw that holds its pinion on goes in its end
    buildPiece(context, id + "tapped", STEEL_GRAY, [[cylinder(Z_DIRECTION, [0, 0], 4.04, to - 15.36, to + 1)]], millimeter);
    cutPieces(context, id + "cut", id + "tapped", shaft);
    colorFaces(context, shaft, STEEL_GRAY);
}

/** Button heads, 5.5 mm across, sitting on `seat` and facing -Z. */
export function buildKrakenScrews(context is Context, id is Id, centers is array, seat is number)
{
    const bases = mapArray(centers, center => append(center, seat));
    buildPiece(context, id, STEEL_GRAY, [
                mapArray(bases, base => turned(base, -Z_DIRECTION, [[0, -0.1], [2.75, -0.1], [2.75, 0.5], [1.6, 1.65], [0, 1.65]])),
                mapArray(bases, base => hexSocket(base, -Z_DIRECTION, 2, 1.65, 1.2))
            ], millimeter);
}

/** Its status lights, on both sides of its cap from `x[0]` to `x[1]`, out from `inner` to just past its `radius`, but for `holes`. */
export function buildKrakenLights(context is Context, id is Id, radius is number, x is array, inner is number, from is number, to is number, holes is array)
{
    const outer = radius + 0.02;
    const edge = at => sqrt(outer ^ 2 - at ^ 2);
    const middle = (x[0] + x[1]) / 2;
    const light = [[x[0], inner], [x[1], inner], [x[1], edge(x[1])], [x[0], edge(x[0]), middle, edge(middle)]];
    const lights = [
            prism(Z_DIRECTION, from, to, [light]),
            prism(Z_DIRECTION, from, to, [mapArray(light, point => size(point) == 2 ? [point[0], -point[1]] : [point[0], -point[1], point[2], -point[3]])])
        ];
    buildPiece(context, id, STANDARD_COLORS[StandardColor.PRINTED_GREEN], holes == [] ? [lights] : [lights, [prism(Z_DIRECTION, from - 1, to + 1, holes)]], millimeter);
}

/** Its wires' terminals: phases' washers and screws at `power`, CAN's at `can`, each on both sides, sitting on their seats. */
export function buildKrakenTerminals(context is Context, id is Id, power is array, can is array)
{
    const bothSides = at => [at, [at[0], -at[1], at[2]]];
    const washers = concatenateArrays([
                mapArray(bothSides(power), at => cylinder(Z_DIRECTION, [at[0], at[1]], 7.14, at[2] - 0.5, at[2] + 0.1)),
                mapArray(bothSides(can), at => cylinder(Z_DIRECTION, [at[0], at[1]], 5.56, at[2] - 0.5, at[2] + 0.1))
            ]);
    buildPiece(context, id + "washers", WHITE, [washers], millimeter);
    buildKrakenScrews(context, id + "power", mapArray(bothSides(power), at => [at[0], at[1]]), power[2] - 0.45);
    buildKrakenScrews(context, id + "can", mapArray(bothSides(can), at => [at[0], at[1]]), can[2] - 0.45);
}

/** The wires crimped to its terminals: power's, `power` as in `buildKrakenTerminals`, and CAN's, all out past its cover toward its bump, `angle` off +X. `drop` is how much lower CAN's leave than they start. */
export function buildKrakenRings(context is Context, id is Id, power is array, can is array, drop is number, angle is ValueWithUnits)
{
    const rings = { "red" : { "at" : power, "ring" : 8.2, "wire" : 4.2, "length" : POWER_RING_LENGTH, "side" : 1, "color" : STANDARD_COLORS[StandardColor.RED] },
            "black" : { "at" : power, "ring" : 8.2, "wire" : 4.2, "length" : POWER_RING_LENGTH, "side" : -1, "color" : BLACK },
            "yellow" : { "at" : can, "ring" : 6.4, "wire" : 2, "length" : CAN_RING_LENGTH, "side" : 1, "color" : WIRE_YELLOW },
            "green" : { "at" : can, "ring" : 6.4, "wire" : 2, "length" : CAN_RING_LENGTH, "side" : -1, "color" : WIRE_GREEN } };
    for (var name, ring in rings)
    {
        const ringId = id + name;
        const radius = ring.wire / 2;
        // Built along +X from its screw, its barrel and wire below its ring
        const axis = -0.9 - radius - (ring.at == can ? drop : 0);
        const barrelStart = ring.ring / 2 + 1.5;
        buildPiece(context, ringId + "ring", STEEL_GRAY, [[
                        prism(Z_DIRECTION, -1.1, -0.2, [circle([0, 0], ring.ring), rectangle([0, -radius], [barrelStart + 1, radius])]),
                        prism(Z_DIRECTION, axis, -0.25, [rectangle([barrelStart + 0.2, -radius * 0.9], [barrelStart + 1.1, radius * 0.9])]),
                        cylinder(X_DIRECTION, [0, axis], ring.wire + 0.6, barrelStart, barrelStart + 5)
                    ]], millimeter);
        buildPiece(context, ringId + "wire", ring.color, [[cylinder(X_DIRECTION, [0, axis], ring.wire, barrelStart + 4.9, ring.length)]], millimeter);
        opTransform(context, ringId + "place", {
                    "bodies" : qCreatedBy(ringId, EntityType.BODY)->qBodyType(BodyType.SOLID),
                    "transform" : toWorld(coordSystem(vector(ring.at[0], ring.side * ring.at[1], ring.at[2]) * millimeter, vector(cos(angle), ring.side * sin(angle), 0), Z_DIRECTION))
                });
    }
}

/** Unites every piece under `id`, and marks its mounting holes, `mountingRadius` out where it has them. */
export function finishKraken(context is Context, id is Id, mountingRadius) returns Query
{
    const body = qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID);
    opBoolean(context, id + "union", { "tools" : body, "operationType" : BooleanOperationType.UNION });
    if (mountingRadius != undefined)
    {
        markHolesAt(context, id + "mountingHoles", body, mapArray(MOUNTING_ANGLES, angle => {
                            "start" : vector(mountingRadius * cos(angle), mountingRadius * sin(angle), 0) * millimeter,
                            "direction" : -Z_DIRECTION,
                            "length" : MOUNTING_DEPTH * millimeter,
                            "blind" : true
                        }), TAPPED_HOLE_10_32);
    }
    return body;
}

export function cutPieces(context is Context, id is Id, tools is Id, targets is Query)
{
    opBoolean(context, id, {
                "tools" : qCreatedBy(tools, EntityType.BODY)->qBodyType(BodyType.SOLID),
                "targets" : targets,
                "operationType" : BooleanOperationType.SUBTRACTION
            });
}

/** Prints a Kraken's logo on both of its round sides, upside down on +Y, so each reads the same way from the bump. */
export function printKrakenLogo(context is Context, id is Id, body is Query, image is map, decal is map, radius is number, place is Transform)
{
    for (var side in [-1, 1])
    {
        const angle = side * (90 * degree - (decal.center[0] / (radius * millimeter)) * radian);
        const system = coordSystem(vector(0 * meter, 0 * meter, decal.center[1]), vector(cos(angle), sin(angle), 0), Z_DIRECTION);
        const on = vector(0, side * radius, decal.center[1] / millimeter) * millimeter;
        printRound(context, id + ("side" ~ side), body, place * on, image, decal, place * system, radius * millimeter, side == 1);
    }
}

/** Across a Kraken's back at `z`, read with up away from its bump. */
export function krakenBack(z is number) returns CoordSystem
{
    return coordSystem(vector(0, 0, z) * millimeter, -Y_DIRECTION, -Z_DIRECTION);
}

/** On the flat of its bump, `x` from the shaft, read with its shaft up. */
export function krakenBump(x is number) returns CoordSystem
{
    return coordSystem(vector(x, 0, 0) * millimeter, Y_DIRECTION, X_DIRECTION);
}
