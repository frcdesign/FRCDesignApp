FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/coreUtils.fs", version : "");
import(path : "core/tappedHole.fs", version : "");
// Also exports BlockMotorType, which definition.motor is
export import(path : "blockMotors/blockMotorTables.gen.fs", version : "");

// The plane through the axis which the turned shapes are sketched on: x is the radius, y is Z
const SECTION_PLANE = plane(WORLD_ORIGIN, -Y_DIRECTION, X_DIRECTION);
// A Kraken's bump's sides face this far from +X
const BUMP_ANGLE = 42.5 * degree;
const PINION_PITCH = 20 / inch;

// The Krakens' powerpole board, on their back: x is measured from the bump's end
const BOARD_THICKNESS = 0.3 * inch;
// Its outline's corners above X, from its back edge round to the powerpole's end
const BOARD_CORNERS = [
        vector(-21.0029, 21.59) * millimeter,
        vector(-5.5089, 21.59) * millimeter,
        vector(5.3019, 9.7921) * millimeter,
        vector(11.43, 8.128) * millimeter
    ];
const POWERPOLE_START = 0.12 * inch;
const POWERPOLE_END = 0.45 * inch;
const POWERPOLE_HALF_WIDTH = 0.32 * inch;
const POWERPOLE_HEIGHT = 1 * inch;
// Molex connectors, beside the bump's sides: each runs back from its `corner`, along the side
const MOLEX_CONNECTORS = [
        { "corner" : vector(0.2539, 7.4057) * millimeter, "length" : 0.5 * inch },
        { "corner" : vector(1.0261, -6.563) * millimeter, "length" : 0.29 * inch },
        { "corner" : vector(-4.1219, -12.1811) * millimeter, "length" : 0.29 * inch }
    ];
const MOLEX_DEPTH = 0.21 * inch;
const MOLEX_HEIGHT = 0.46 * inch;

/**
 * Builds a block motor: one solid body, with no properties.
 *
 * Its mounting face lies on the XY plane, centered on the origin. Its shaft points up, along +Z, and its body is below.
 * A Kraken's bump and powerpole board are on +X. Flats face ±Y on the NEO 2.0 and NEO Vortex, and 30, 150 and 270
 * degrees from +X on the Falcon 500s.
 *
 * @param definition {{
 *      @field motor {BlockMotorType}
 *      @field powerpoleBoard {boolean} : Adds a powerpole board to a Kraken. Other motors have none.
 *      @field spacer {boolean} : Whether a spacer covers the shaft, from its boss to its end, with a screw's head on it.
 *      @field pinion {map} : `undefined` for none. Its `offset` {ValueWithUnits} from the mounting face, its effective
 *          `teeth` {number} (20 DP: it's as wide as their addendum circle), and its `length` {ValueWithUnits}.
 *      @field nose {boolean} : @optional Whether its boss and shaft are there, by default. Leave them out of a motor
 *          inside what it's bolted to.
 *      @field mountingHoles {boolean} : @optional Whether to cut and mark the tapped holes in its mounting face. Leave
 *          them out of a motor that's bolted on already.
 * }}
 */
export function buildBlockMotor(context is Context, id is Id, definition is map) returns Query
{
    const motor = BLOCK_MOTORS[definition.motor];
    const frontLength = motor.frontLength;

    // 1. The body behind the mounting face
    extrudeUp(context, id + "front", -frontLength, frontLength, function(sketch)
        {
            sketchFront(sketch, motor);
        });
    const body = qCreatedBy(id + "front", EntityType.BODY)->qBodyType(BodyType.SOLID);
    if (motor.slantRise != undefined)
    {
        cutSlant(context, id + "slant", body, motor);
    }
    const mountingHoles = definition.mountingHoles ?? false ? motor.mountingHoles : [];
    if (mountingHoles != [])
    {
        cutMountingHoles(context, id + "mountingHoles", body, mountingHoles);
    }

    // 2. What's turned behind and in front of it
    if (motor.backLength != undefined)
    {
        const end = -frontLength - motor.backLength;
        turn(context, id + "back", [
                    vector(0 * meter, end),
                    vector(motor.backEndDiameter / 2, end),
                    vector(motor.backDiameter / 2, -frontLength),
                    vector(0 * meter, -frontLength)
                ]);
    }
    if (definition.nose ?? true)
    {
        turn(context, id + "nose", noseProfile(motor, definition.spacer));
    }

    // 3. What's added to it
    const board = definition.powerpoleBoard && motor.bumpDistance != undefined;
    if (board)
    {
        extrudeBoard(context, id + "board", motor);
    }
    const pinion = definition.pinion;
    if (pinion != undefined && pinion.length > TOLERANCE.zeroLength * meter)
    {
        if (pinion.offset > motor.shaftEnd)
        {
            throw regenError("Pinion is past the end of the shaft, reduce its offset.", ["pinionOffset"]);
        }
        extrudeUp(context, id + "pinion", pinion.offset, pinion.length, function(sketch)
            {
                skCircle(sketch, "pinion", { "center" : vector(0, 0) * meter, "radius" : (pinion.teeth + 2) / PINION_PITCH / 2 });
            });
    }

    opBoolean(context, id + "union", {
                "tools" : qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID),
                "operationType" : BooleanOperationType.UNION
            });
    cleanup(context, id + "deleteSketches", qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES));
    const united = qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID);
    for (var i, group in mountingHoles)
    {
        const holes = mapArray(group.angles, function(angle)
                {
                    const center = onCircle(group.radius, angle);
                    return { "start" : vector(center[0], center[1], 0 * meter), "direction" : -Z_DIRECTION, "length" : group.depth, "blind" : true };
                });
        markHolesAt(context, id + ("markMountingHoles" ~ i), united, holes, group.spec);
    }
    return united;
}

/**
 * Where a motor's own leads leave it, each with the way its wire goes: a Kraken's ring terminals on its back, power
 * then CAN, each lead running flat along the back past its edge at the bump (+X). Other motors have none.
 */
export function motorLeads(motor is map) returns array
{
    if (motor.bumpDistance == undefined)
    {
        return [];
    }
    // Estimated from a photo of one: the X60's and X44's are the same
    const back = -motor.frontLength - 3 * millimeter;
    return [
            { "id" : "power", "at" : vector(8 * millimeter, 0 * millimeter, back), "out" : X_DIRECTION },
            { "id" : "can", "at" : vector(13.6 * millimeter, 1 * millimeter, back), "out" : X_DIRECTION }
        ];
}

/**
 * The section of what's in front of the mounting face, as (radius, z) points: the boss, then the shaft, or the spacer
 * over it and its screw's head.
 */
export function noseProfile(motor is map, spacer is boolean) returns array
{
    const boss = motor.bossHeight != undefined;
    const bossHeight = boss ? motor.bossHeight : 0 * meter;
    const radius = (spacer ? MOTOR_SPACER.diameter : motor.shaftDiameter) / 2;
    var points = [vector(0 * meter, 0 * meter)];
    if (boss)
    {
        points = concatenateArrays([points, [vector(motor.bossDiameter / 2, 0 * meter), vector(motor.bossDiameter / 2, bossHeight)]]);
    }
    points = concatenateArrays([points, [vector(radius, bossHeight), vector(radius, motor.shaftEnd)]]);
    var end = motor.shaftEnd;
    if (spacer)
    {
        end += MOTOR_SPACER.headHeight;
        points = concatenateArrays([points, [vector(MOTOR_SPACER.headDiameter / 2, motor.shaftEnd), vector(MOTOR_SPACER.headDiameter / 2, end)]]);
    }
    return append(points, vector(0 * meter, end));
}

/**
 * The straight edges of the front's outline, counterclockwise, each an array of the points it goes through: a flat's
 * two ends, or a bump's four corners. Arcs of the body join them.
 */
export function frontEdges(motor is map) returns array
{
    const radius = motor.frontDiameter / 2;
    if (motor.bumpDistance != undefined)
    {
        const tangent = vector(cos(BUMP_ANGLE), sin(BUMP_ANGLE)) * radius;
        // Where the tangent meets the bump's end
        const corner = vector(motor.bumpDistance, (radius - motor.bumpDistance * cos(BUMP_ANGLE)) / sin(BUMP_ANGLE));
        return [[mirrored(tangent), mirrored(corner), corner, tangent]];
    }
    if (motor.flatDistance != undefined)
    {
        const half = acos(motor.flatDistance / radius);
        return mapArray(motor.flatAngles, angle => [onCircle(radius, angle - half), onCircle(radius, angle + half)]);
    }
    return [];
}

function sketchFront(sketch is Sketch, motor is map)
{
    const radius = motor.frontDiameter / 2;
    const edges = frontEdges(motor);
    if (edges == [])
    {
        skCircle(sketch, "front", { "center" : vector(0, 0) * meter, "radius" : radius });
        return;
    }
    for (var i, points in edges)
    {
        for (var j = 1; j < size(points); j += 1)
        {
            skLineSegment(sketch, "edge" ~ i ~ "_" ~ j, { "start" : points[j - 1], "end" : points[j] });
        }
        const start = points[size(points) - 1];
        const end = edges[(i + 1) % size(edges)][0];
        const startAngle = atan2(start[1], start[0]);
        var sweep = atan2(end[1], end[0]) - startAngle;
        if (sweep <= 0 * degree)
        {
            sweep += 360 * degree;
        }
        skArc(sketch, "arc" ~ i, { "start" : start, "mid" : onCircle(radius, startAngle + sweep / 2), "end" : end });
    }
}

function cutMountingHoles(context is Context, id is Id, body is Query, groups is array)
{
    for (var i, group in groups)
    {
        // From above the face, so the cut shares none with it
        extrudeUp(context, id + ("tools" ~ i), -group.depth, 2 * group.depth, function(sketch)
            {
                for (var j, angle in group.angles)
                {
                    skCircle(sketch, "hole" ~ j, { "center" : onCircle(group.radius, angle), "radius" : group.spec.holeDiameter / 2 });
                }
            });
    }
    opBoolean(context, id + "cut", {
                "tools" : qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID),
                "targets" : body,
                "operationType" : BooleanOperationType.SUBTRACTION
            });
}

// Cuts a Kraken's back on a slant, forward from `slantStart` on -X to the body's edge
function cutSlant(context is Context, id is Id, body is Query, motor is map)
{
    const radius = motor.frontDiameter / 2;
    const start = vector(-motor.slantStart, -motor.frontLength);
    const run = vector(motor.slantStart - radius, motor.slantRise);
    // Past the body at both ends, so the cut goes through its faces
    const inner = start - 0.2 * run;
    const outer = start + 1.2 * run;
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : SECTION_PLANE });
    sketchPolygon(sketch, "slant", [inner, outer, vector(outer[0], inner[1])]);
    skSolve(sketch);
    opExtrude(context, id + "tool", {
                "entities" : qSketchRegion(id + "sketch"),
                "direction" : SECTION_PLANE.normal,
                "endBound" : BoundingType.BLIND,
                "endDepth" : motor.frontDiameter,
                "startBound" : BoundingType.BLIND,
                "startDepth" : motor.frontDiameter
            });
    opBoolean(context, id + "cut", {
                "tools" : qCreatedBy(id + "tool", EntityType.BODY),
                "targets" : body,
                "operationType" : BooleanOperationType.SUBTRACTION
            });
}

function extrudeBoard(context is Context, id is Id, motor is map)
{
    const origin = vector(motor.bumpDistance, 0 * meter);
    const back = -motor.frontLength;
    const corners = mapArray(BOARD_CORNERS, corner => origin + corner);
    extrudeUp(context, id + "plate", back, BOARD_THICKNESS, function(sketch)
        {
            sketchPolygon(sketch, "plate", concatenateArrays([corners, reverse(mapArray(corners, corner => mirrored(corner)))]));
        });
    extrudeUp(context, id + "powerpole", back + BOARD_THICKNESS, POWERPOLE_HEIGHT, function(sketch)
        {
            const near = origin + vector(POWERPOLE_START, POWERPOLE_HALF_WIDTH);
            const far = origin + vector(POWERPOLE_END, POWERPOLE_HALF_WIDTH);
            sketchPolygon(sketch, "powerpole", [near, far, mirrored(far), mirrored(near)]);
        });
    for (var i, connector in MOLEX_CONNECTORS)
    {
        extrudeUp(context, id + ("molex" ~ i), back + BOARD_THICKNESS, MOLEX_HEIGHT, function(sketch)
            {
                const side = connector.corner[1] > 0 * meter ? 1 : -1;
                const along = vector(-sin(BUMP_ANGLE), side * cos(BUMP_ANGLE)) * connector.length;
                const out = vector(cos(BUMP_ANGLE), side * sin(BUMP_ANGLE)) * MOLEX_DEPTH;
                const corner = origin + connector.corner;
                sketchPolygon(sketch, "molex", [corner, corner + out, corner + out + along, corner + along]);
            });
    }
}

// Extrudes what `draw` sketches at `z` up by `depth`, as a new body
function extrudeUp(context is Context, id is Id, z is ValueWithUnits, depth is ValueWithUnits, draw is function)
{
    const sketch = newSketchOnPlane(context, id + "sketch", {
                "sketchPlane" : plane(vector(0 * meter, 0 * meter, z), Z_DIRECTION, X_DIRECTION)
            });
    draw(sketch);
    skSolve(sketch);
    opExtrude(context, id + "extrude", {
                "entities" : qSketchRegion(id + "sketch"),
                "direction" : Z_DIRECTION,
                "endBound" : BoundingType.BLIND,
                "endDepth" : depth
            });
}

// Revolves a section of (radius, z) points about the Z axis, as a new body
function turn(context is Context, id is Id, points is array)
{
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : SECTION_PLANE });
    sketchPolygon(sketch, "section", points);
    skSolve(sketch);
    opRevolve(context, id + "revolve", {
                "entities" : qSketchRegion(id + "sketch"),
                "axis" : line(WORLD_ORIGIN, Z_DIRECTION),
                "angleForward" : 360 * degree
            });
}

function sketchPolygon(sketch is Sketch, name is string, points is array)
{
    for (var i, point in points)
    {
        skLineSegment(sketch, name ~ i, { "start" : point, "end" : points[(i + 1) % size(points)] });
    }
}

function onCircle(radius is ValueWithUnits, angle is ValueWithUnits) returns Vector
{
    return vector(cos(angle), sin(angle)) * radius;
}

// The point on the other side of X
function mirrored(point is Vector) returns Vector
{
    return vector(point[0], -point[1]);
}
