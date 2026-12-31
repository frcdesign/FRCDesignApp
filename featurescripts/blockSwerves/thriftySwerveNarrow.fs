FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "blockSwerves/blockSwerveTables.gen.fs", version : "");
import(path : "blockSwerves/plateOutline.fs", version : "");
import(path : "blockSwerves/thriftySwerve.fs", version : "");

// As it's drawn, an A side module, off the origin
const CORNER = at(-1.4017, -5.9895);
const CORNER_RADIUS = 0.125 * inch;
const WHEEL_CENTER = at(-3.9017, -3.4895);
const DRIVE_CENTER = at(-3.6128, 0.2494);
const STEER_CENTER = at(-5.5356, -0.5928);

const BOTTOM_PLATE_BOTTOM = -2.8042 * inch;
const BOTTOM_PLATE_TOP = -2.4292 * inch;
const FRAME_PLATE_BOTTOM = -0.4292 * inch;
const FRAME_PLATE_TOP = -0.0542 * inch;
const TURNTABLE_TOP = 0.3208 * inch;
const TOP_PLATE_BOTTOM = 1.6958 * inch;
const TOP_PLATE_TOP = 2.0708 * inch;
const COVER_FLANGE_TOP = 2.1708 * inch;
const COVER_TOP = 2.6333 * inch;

const TURNTABLE_DIAMETER = 3.6 * inch;
const TAPPED_HOLE_DIAMETER = TAPPED_HOLE_10_32.holeDiameter;
const COUNTERBORE_DIAMETER = 0.375 * inch;
const COUNTERBORE_DEPTH = 0.1875 * inch;
const CORNER_SPACER_DIAMETER = 0.3125 * inch;
const FRAME_EDGE_HOLE_DEPTH = 0.25 * inch;
const TOP_EDGE_HOLE_DEPTH = 0.281 * inch;

// The encoder cover's screws are this far from the wheel's center in X and Y
const COVER_SCREW_OFFSET = 0.75 * inch;
// Its back, toward the motors, is cut flat
const COVER_FLAT = 0.915 * inch;

/**
 * Builds a Thrifty Swerve Narrow module as one block part, placed as FRCDesignLib's Block Swerves places it: an A side
 * module's frame corner is at (-1.4017, -5.9895) in, and a B side module is its mirror image about that corner.
 *
 * @param definition {{
 *      @field moduleSide {ThriftySwerveNarrowSide}
 *      @field driveMotor {ThriftySwerveMotor}
 *      @field steerMotor {ThriftySwerveMotor}
 *      @field bottomPlate {boolean}
 *      @field encoderCover {boolean}
 *      @field wheelAngle {ValueWithUnits} : From X to the way the wheel rolls.
 * }}
 */
export function buildThriftySwerveNarrow(context is Context, id is Id, definition is map) returns Query
{
    const side = definition.moduleSide == ThriftySwerveNarrowSide.B ? mirroredAbout(CORNER) : undefined;

    var holeGroups = [];

    // 1. The plates and the housing between them
    if (definition.bottomPlate)
    {
        holeGroups = buildBottomPlate(context, id + "bottomPlate", side);
        extrudeCylinders(context, id + "cornerSpacer", side, [CORNER + at(-0.5, 0.5)], CORNER_SPACER_DIAMETER, BOTTOM_PLATE_TOP, FRAME_PLATE_BOTTOM);
    }
    holeGroups = append(holeGroups, buildFramePlate(context, id + "framePlate", side));
    extrudeCylinders(context, id + "turntable", side, [WHEEL_CENTER], TURNTABLE_DIAMETER, FRAME_PLATE_TOP, TURNTABLE_TOP);
    extrudeOutline(context, id + "housing", side, housingOutline(), FRAME_PLATE_TOP, TOP_PLATE_BOTTOM);
    holeGroups = append(holeGroups, buildTopPlate(context, id + "topPlate", side));
    if (definition.encoderCover)
    {
        extrudeOutline(context, id + "coverFlange", side, coverFlange(), TOP_PLATE_TOP, COVER_FLANGE_TOP);
        extrudeOutline(context, id + "cover", side, coverBody(), COVER_FLANGE_TOP, COVER_TOP);
    }

    // 2. The motors, hanging from the top plate, and the wheel
    hangThriftyMotor(context, id + "driveMotor", side, definition.driveMotor, DRIVE_CENTER, vector(0, 1), TOP_PLATE_BOTTOM);
    hangThriftyMotor(context, id + "steerMotor", side, definition.steerMotor, STEER_CENTER, vector(0, 1), TOP_PLATE_BOTTOM);
    buildWheel(context, id + "wheel", side,
        thriftyWheel(vector(WHEEL_CENTER[0], WHEEL_CENTER[1], -2.1167 * inch), definition.wheelAngle, FRAME_PLATE_BOTTOM));

    return finishModule(context, id, {
                "name" : "Thrifty Swerve Narrow Module",
                "vendor" : "The Thrifty Bot",
                "url" : "https://www.thethriftybot.com/products/thrifty-swerve-narrow-module",
                "frameCorner" : vector(CORNER[0], CORNER[1], FRAME_PLATE_BOTTOM),
                "holeGroups" : holeGroups
            });
}

// Where a frame tube's screws go through the arm along Y
function armHoles() returns array
{
    return mapArray([4.25, 4.5, 5.25, 5.5, 6.25, 6.5], distance => CORNER + at(-0.5, distance));
}

// The plates return their mounting holes, as `finishModule` takes them
function buildBottomPlate(context is Context, id is Id, side) returns array
{
    const cutout = 2.15875 * inch;
    extrudeOutline(context, id + "plate", side, [
                frameCornerArc(CORNER, CORNER_RADIUS),
                at(-1.4017, 0.7605),
                at(-2.4017, 0.7605),
                at(-2.4017, -1.7545),
                at(-2.2003, -1.9314),
                arcThrough(at(-1.8978, -2.6866), WHEEL_CENTER + vector(cutout, 0 * inch), at(-1.8699, -4.2186)),
                at(-2.2139, -5.1774),
                arcThrough(at(-3.1726, -5.5214), WHEEL_CENTER - vector(0 * inch, cutout), at(-4.7046, -5.4933)),
                at(-5.4598, -5.1908),
                at(-5.6367, -4.9895),
                at(-8.1517, -4.9895),
                at(-8.1517, -5.9895)
            ], BOTTOM_PLATE_BOTTOM, BOTTOM_PLATE_TOP);
    const holes = armHoles();
    extrudeCylinders(context, id + "holes" + "tools" + "through", side, withMirrored(CORNER, holes), THRIFTY_CLEARANCE_HOLE.holeDiameter, BOTTOM_PLATE_BOTTOM, BOTTOM_PLATE_TOP);
    for (var i = 0; i < size(holes); i += 2)
    {
        const pair = counterborePair(holes[i], holes[i + 1]);
        extrudeOutline(context, id + "holes" + "tools" + ("yCounterbores" ~ i), side, pair, BOTTOM_PLATE_BOTTOM, BOTTOM_PLATE_BOTTOM + COUNTERBORE_DEPTH);
        extrudeOutline(context, id + "holes" + "tools" + ("xCounterbores" ~ i), side, outlineOnSide(pair, mirroredAbout(CORNER)),
            BOTTOM_PLATE_BOTTOM, BOTTOM_PLATE_BOTTOM + COUNTERBORE_DEPTH);
    }
    // Its wheel cutout leaves no room for the hole beside the wheel
    const edgeHoles = drillFrameEdges(context, id + "holes" + "tools" + "edges", side, [0.5, 1.5, 3.5, 4.5, 5.5, 6.5], BOTTOM_PLATE_BOTTOM + COUNTERBORE_DEPTH);
    cutTools(context, id + "holes", solidsOf(id + "plate"));
    return [
            { "holes" : holesThrough(side, withMirrored(CORNER, holes), BOTTOM_PLATE_BOTTOM + COUNTERBORE_DEPTH, BOTTOM_PLATE_TOP), "spec" : THRIFTY_CLEARANCE_HOLE },
            { "holes" : edgeHoles, "spec" : TAPPED_HOLE_10_32 }
        ];
}

// Round two counterbores which overlap, one above the other
function counterborePair(lower is Vector, upper is Vector) returns array
{
    const radius = COUNTERBORE_DIAMETER / 2;
    const offset = vector(sqrt(radius ^ 2 - (norm(upper - lower) / 2) ^ 2), 0 * inch);
    const middle = (lower + upper) / 2;
    return [longArcAbout(upper, middle + offset, middle - offset), longArcAbout(lower, middle - offset, middle + offset)];
}

function buildFramePlate(context is Context, id is Id, side) returns map
{
    // The arcs joining the motors' clearances to the edges between them
    const radius = 0.125 * inch;
    const driveClearance = 1.1861 * inch;
    const driveEnd = at(-4.1348, -0.9533);
    const steerStart = at(-4.689, -1.1377);
    const steerEnd = at(-5.7263, -1.5814);
    const shoulder = at(-5.3217, -1.8751);
    const driveEndPoint = towards(driveEnd, DRIVE_CENTER, radius);
    const steerStartPoint = towards(steerStart, STEER_CENTER, radius);
    const steerEndPoint = towards(steerEnd, STEER_CENTER, radius);
    const shoulderPoint = towards(shoulder, steerEnd, 0.625 * inch);
    extrudeOutline(context, id + "plate", side, [
                frameCornerArc(CORNER, CORNER_RADIUS),
                at(-1.4017, 0.7605),
                at(-2.4017, 0.7605),
                arcAbout(DRIVE_CENTER, towards(DRIVE_CENTER, at(-2.428, 0.1944), driveClearance), driveEndPoint),
                arcAbout(driveEnd, driveEndPoint, at(-4.1742, -0.8347)),
                arcAbout(steerStart, at(-4.7285, -1.0191), steerStartPoint),
                arcAbout(STEER_CENTER, steerStartPoint, steerEndPoint),
                arcAbout(steerEnd, steerEndPoint, shoulderPoint),
                arcAbout(shoulder, shoulderPoint, at(-5.899, -1.6355)),
                arcAbout(at(-6.2767, -2.8716), at(-6.3922, -2.8236), at(-6.4017, -2.8716)),
                arcAbout(at(-6.6517, -4.7395), at(-6.4017, -4.7395), at(-6.6517, -4.9895)),
                at(-8.1517, -4.9895),
                at(-8.1517, -5.9895)
            ], FRAME_PLATE_BOTTOM, FRAME_PLATE_TOP);
    const mirroredHoles = [CORNER + at(-0.3125, 1), CORNER + at(-0.3125, 1.5)];
    // The arm along X has one hole fewer, as in Block Swerves
    const xArmHoles = mapArray([4.25, 5.25, 5.5, 6.25, 6.5], distance => CORNER + at(-distance, 0.5));
    const holes = concatenateArrays([armHoles(), xArmHoles, withMirrored(CORNER, mirroredHoles), [CORNER + at(-0.3125, 0.3125)]]);
    extrudeCylinders(context, id + "holes" + "tools" + "faces", side, holes, TAPPED_HOLE_DIAMETER, FRAME_PLATE_BOTTOM, FRAME_PLATE_TOP);
    const edgeHeight = (FRAME_PLATE_BOTTOM + FRAME_PLATE_TOP) / 2;
    const edgeHoles = drillFrameEdges(context, id + "holes" + "tools" + "edges", side, [0.5, 1.5, 2.5, 3.5, 4.5, 5.5, 6.5], edgeHeight);
    cutTools(context, id + "holes", solidsOf(id + "plate"));
    // Short of the edges' holes, which cut into some of these
    const wallTop = edgeHeight - TAPPED_HOLE_DIAMETER / 2;
    return {
            "holes" : concatenateArrays([holesThrough(side, holes, FRAME_PLATE_BOTTOM, wallTop), edgeHoles]),
            "spec" : TAPPED_HOLE_10_32
        };
}

// Holes into both of a plate's frame edges, each of `distances` (in inches) from the corner
function drillFrameEdges(context is Context, id is Id, side, distances is array, z is ValueWithUnits) returns array
{
    return concatenateArrays([
                extrudeEdgeHoles(context, id + "y", side, mapArray(distances, distance => CORNER + at(0, distance)), z, vector(-1, 0), TAPPED_HOLE_DIAMETER, FRAME_EDGE_HOLE_DEPTH),
                extrudeEdgeHoles(context, id + "x", side, mapArray(distances, distance => CORNER + at(-distance, 0)), z, vector(0, 1), TAPPED_HOLE_DIAMETER, FRAME_EDGE_HOLE_DEPTH)
            ]);
}

function housingOutline() returns array
{
    const driveStart = at(-2.6084, -0.7766);
    const steerEnd = at(-5.7733, -1.6877);
    const driveStartPoint = towards(driveStart, DRIVE_CENTER, 0.15625 * inch);
    const steerEndPoint = towards(steerEnd, STEER_CENTER, 0.1361 * inch);
    return [
            at(-2.1779, -4.0075),
            at(-2.1779, -2.9714),
            at(-2.2376, -1.9973),
            at(-2.4522, -1.8019),
            arcAbout(driveStart, at(-2.4522, -0.7766), driveStartPoint),
            arcAbout(DRIVE_CENTER, driveStartPoint, at(-3.2694, -0.9832)),
            arcAbout(STEER_CENTER, at(-5.2714, -1.541), steerEndPoint),
            arcAbout(steerEnd, steerEndPoint, at(-5.8989, -1.6355)),
            at(-6.3092, -2.6238),
            at(-6.3429, -2.9126),
            at(-5.502, -4.935),
            at(-5.4396, -5.143),
            at(-4.4198, -5.2133),
            at(-3.3837, -5.2133),
            at(-2.2494, -5.1418)
        ];
}

function buildTopPlate(context is Context, id is Id, side) returns map
{
    extrudeOutline(context, id + "plate", side, [
                arcAbout(at(-2.3966, -4.9946), at(-2.3966, -5.2133), at(-2.1779, -4.9946)),
                at(-2.1779, -1.9742),
                at(-2.4167, -1.7545),
                arcAbout(DRIVE_CENTER, at(-2.4167, 0.4832), at(-4.2626, 1.2805)),
                arcAbout(STEER_CENTER, at(-6.0186, 0.1739), at(-6.4017, -0.3262)),
                at(-6.4017, -2.9333),
                arcAbout(at(-5.321, -4.9946), at(-5.5235, -5.0775), at(-5.321, -5.2133))
            ], TOP_PLATE_BOTTOM, TOP_PLATE_TOP);
    extrudeCylinders(context, id + "holes" + "tools" + "faces", side, concatenateArrays([[
                        at(-2.6156, -0.1999),
                        at(-2.6618, -4.7294),
                        at(-2.6695, -2.3274),
                        at(-3.0136, 1.0105),
                        at(-4.1051, -1.3166),
                        at(-5.0401, -1.6274),
                        at(-5.0638, -4.7217),
                        at(-5.6033, -2.1228),
                        at(-5.8203, -2.9855),
                        at(-6.131, -1.2491),
                        at(-6.1517, -0.3669)
                    ], coverScrews()]), TAPPED_HOLE_DIAMETER, TOP_PLATE_BOTTOM, TOP_PLATE_TOP);
    const z = (TOP_PLATE_BOTTOM + TOP_PLATE_TOP) / 2;
    const edges = id + "holes" + "tools" + "edges";
    const edgeHoles = concatenateArrays([
                extrudeEdgeHoles(context, edges + "right", side, [at(-2.1779, -2.4895), at(-2.1779, -3.4895), at(-2.1779, -4.4895)],
                    z, vector(-1, 0), TAPPED_HOLE_DIAMETER, TOP_EDGE_HOLE_DEPTH),
                extrudeEdgeHoles(context, edges + "left", side, [at(-6.4017, -1.4895), at(-6.4017, -2.4895)],
                    z, vector(1, 0), TAPPED_HOLE_DIAMETER, TOP_EDGE_HOLE_DEPTH),
                extrudeEdgeHoles(context, edges + "front", side, [at(-2.9017, -5.2133), at(-3.9017, -5.2133), at(-4.9017, -5.2133)],
                    z, vector(0, 1), TAPPED_HOLE_DIAMETER, TOP_EDGE_HOLE_DEPTH)
            ]);
    cutTools(context, id + "holes", solidsOf(id + "plate"));
    return { "holes" : edgeHoles, "spec" : TAPPED_HOLE_10_32 };
}

function coverScrews() returns array
{
    return mapArray([vector(1, 1), vector(-1, 1), vector(-1, -1), vector(1, -1)], corner => WHEEL_CENTER + corner * COVER_SCREW_OFFSET);
}

// Round the wheel's center, with a lug round each screw
function coverFlange() returns array
{
    const radius = 1.125 * inch;
    const lugRadius = 0.165 * inch;
    const filletRadius = 0.125 * inch;
    const lug = vector(COVER_SCREW_OFFSET, COVER_SCREW_OFFSET);
    const lugEdge = COVER_SCREW_OFFSET + lugRadius;
    // It's tangent to the lug's side and to the flange
    const filletX = lugEdge + filletRadius;
    const fillet = vector(filletX, sqrt((radius + filletRadius) ^ 2 - filletX ^ 2));
    const center = vector(0, 0) * inch;
    const roundPoint = towards(center, fillet, radius);
    const intoLug = arcAbout(fillet, roundPoint, vector(lugEdge, fillet[1]));
    const lugArc = arcAbout(lug, vector(lugEdge, lug[1]), vector(lug[0], lugEdge));
    const outOfLug = arcAbout(swapped(fillet), swapped(intoLug.end), swapped(roundPoint));
    const roundArc = arcAbout(center, swapped(roundPoint), vector(-roundPoint[1], roundPoint[0]));
    // The flat runs between the lugs at the back
    return aboutWheel(concatenateArrays([
                    [intoLug, lugArc],
                    turned([lugArc, outOfLug, roundArc], 1),
                    turned([intoLug, lugArc, outOfLug, roundArc], 2),
                    turned([intoLug, lugArc, outOfLug, roundArc], 3)
                ]));
}

// Round the wheel's center, clear of each screw's head
function coverBody() returns array
{
    const radius = 1.0625 * inch;
    const reliefRadius = 0.18565 * inch;
    const filletRadius = 0.125 * inch;
    const relief = vector(COVER_SCREW_OFFSET, COVER_SCREW_OFFSET);
    const fillet = at(0.4482, 0.8235);
    const center = vector(0, 0) * inch;
    const reliefPoint = towards(relief, fillet, reliefRadius);
    const roundPoint = towards(center, fillet, radius);
    const outOfRelief = arcAbout(fillet, reliefPoint, roundPoint);
    const intoRelief = arcAbout(swapped(fillet), swapped(roundPoint), swapped(reliefPoint));
    const reliefArc = arcAbout(relief, swapped(reliefPoint), reliefPoint);
    const roundArc = arcAbout(center, roundPoint, vector(-roundPoint[0], roundPoint[1]));
    // The flat cuts the fillets beside it short
    const flatPoint = vector(fillet[0] + sqrt(filletRadius ^ 2 - (COVER_FLAT - fillet[1]) ^ 2), COVER_FLAT);
    const toFlat = arcAbout(fillet, reliefPoint, flatPoint);
    const fromFlat = arcAbout(swapped(fillet), swapped(flatPoint), swapped(reliefPoint));
    return aboutWheel(concatenateArrays([
                    [intoRelief, reliefArc, toFlat],
                    turned([fromFlat, reliefArc, outOfRelief, roundArc], 1),
                    turned([intoRelief, reliefArc, outOfRelief, roundArc], 2),
                    turned([intoRelief, reliefArc, outOfRelief, roundArc], 3)
                ]));
}

function swapped(point is Vector) returns Vector
{
    return vector(point[1], point[0]);
}

// An outline of arcs about the wheel's center, turned by quarter turns
function turned(arcs is array, quarters is number) returns array
{
    const angle = quarters * 90 * degree;
    const turn = point => vector(point[0] * cos(angle) - point[1] * sin(angle), point[0] * sin(angle) + point[1] * cos(angle));
    return mapArray(arcs, arc => { "start" : turn(arc.start), "mid" : turn(arc.mid), "end" : turn(arc.end) });
}

function aboutWheel(arcs is array) returns array
{
    return mapArray(arcs, arc => { "start" : WHEEL_CENTER + arc.start, "mid" : WHEEL_CENTER + arc.mid, "end" : WHEEL_CENTER + arc.end });
}
