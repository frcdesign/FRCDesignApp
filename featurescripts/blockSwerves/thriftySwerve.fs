FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "blockMotors/blockMotor.fs", version : "");
import(path : "blockSwerves/blockSwerveTables.gen.fs", version : "");
import(path : "blockSwerves/plateOutline.fs", version : "");

// The top plate's frame corner is over the origin; the bottom plate and the corner block stand out past it
const CORNER = vector(0, 0) * inch;
const OUTER_CORNER = at(0.0197, -0.0197);
const CORNER_RADIUS = 0.1875 * inch;
const WHEEL_CENTER = at(-2.4803, 2.4803);
const DRIVE_CENTER = at(-2.2303, 5.826);
const STEER_CENTER = at(-5.826, 2.2303);
const MOTOR_CLEARANCE_RADIUS = 1.2697 * inch;

const BOTTOM_PLATE_TOP = 0.3125 * inch;
const FRAME_PLATE_BOTTOM = 2.3125 * inch;
const FRAME_PLATE_TOP = 2.5625 * inch;
const TURNTABLE_TOP = 2.9325 * inch;
const TOP_PLATE_BOTTOM = 4.3125 * inch;
const TOP_PLATE_TOP = 4.5625 * inch;
const ENCODER_TOP = 4.9375 * inch;

const TURNTABLE_DIAMETER = 3.7 * inch;
const ENCODER_DIAMETER = 1 * inch;
const TAPPED_HOLE_DIAMETER = TAPPED_HOLE_10_32.holeDiameter;
const FRAME_HOLE_DIAMETER = 0.196 * inch;
/** The holes under the frame in the Thrifty Swerves' bottom plates. */
export const THRIFTY_CLEARANCE_HOLE = mergeMaps(CLEARANCE_HOLE_10, { "holeDiameter" : FRAME_HOLE_DIAMETER });
const COUNTERBORE_DIAMETER = 0.328 * inch;
const COUNTERBORE_DEPTH = 0.19 * inch;
const CORNER_SPACER_DIAMETER = 0.3125 * inch;

// The centers of the arcs joining the plates' motor clearances to their back edges
const CLEARANCE_END = at(-2.7158, 4.8809);
const BACK_CORNER = at(-4.7134, 4.7134);

/** Between a motor's mounting face and the plate above it. */
export const MOTOR_SPACER_LENGTH = 1 * inch;
// Round a steer Kraken X60's bump, from the motor's center
const BUMP_NOTCH_LENGTH = 1.36 * inch;
const BUMP_NOTCH_WIDTH = 1 * inch;
const MOTOR_SPACER_DIAMETER = 2.3 * inch;
const SMALL_MOTOR_SPACER_DIAMETER = 1.7 * inch;
const SMALL_MOTORS = [ThriftySwerveMotor.KRAKEN_X44, ThriftySwerveMotor.THRIFTY_PULSAR];

const MOTORS = {
        ThriftySwerveMotor.KRAKEN_X60 : BlockMotorType.KRAKEN_X60,
        ThriftySwerveMotor.KRAKEN_X44 : BlockMotorType.KRAKEN_X44,
        ThriftySwerveMotor.NEO_VORTEX : BlockMotorType.NEO_VORTEX,
        ThriftySwerveMotor.NEO_1_1 : BlockMotorType.NEO,
        ThriftySwerveMotor.NEO_1_0 : BlockMotorType.NEO,
        ThriftySwerveMotor.NEO_2_0 : BlockMotorType.NEO_2_0,
        ThriftySwerveMotor.THRIFTY_PULSAR : BlockMotorType.THRIFTY_PULSAR
    };

/**
 * Builds a Thrifty Swerve module as one block part, the frame corner of its top plate over the origin and the bottom of
 * its bottom plate on the XY plane.
 *
 * @param definition {{
 *      @field driveMotor {ThriftySwerveMotor}
 *      @field steerMotor {ThriftySwerveMotor}
 *      @field cornerBlock {boolean} : The billet block between the plates, in place of the spacers a bottom plate has.
 *      @field bottomPlate {boolean}
 *      @field wheelAngle {ValueWithUnits} : From X to the way the wheel rolls.
 * }}
 */
export function buildThriftySwerve(context is Context, id is Id, definition is map) returns Query
{
    var holeGroups = [];

    // 1. What's under the frame plate
    if (definition.bottomPlate)
    {
        holeGroups = buildBottomPlate(context, id + "bottomPlate");
    }
    if (definition.cornerBlock)
    {
        buildCornerBlock(context, id + "cornerBlock");
    }
    else if (definition.bottomPlate)
    {
        extrudeCylinders(context, id + "cornerSpacers", undefined, cornerScrews(), CORNER_SPACER_DIAMETER, BOTTOM_PLATE_TOP, FRAME_PLATE_BOTTOM);
    }

    // 2. The plates and the housing between them
    holeGroups = append(holeGroups, buildFramePlate(context, id + "framePlate"));
    extrudeCylinders(context, id + "turntable", undefined, [WHEEL_CENTER], TURNTABLE_DIAMETER, FRAME_PLATE_TOP, TURNTABLE_TOP);
    extrudeOutline(context, id + "housing", undefined, housingOutline(), FRAME_PLATE_TOP, TOP_PLATE_BOTTOM);
    if (definition.steerMotor == ThriftySwerveMotor.KRAKEN_X60)
    {
        extrudeOutline(context, id + "bumpNotch" + "tools", undefined, bumpNotch(), FRAME_PLATE_BOTTOM, TOP_PLATE_BOTTOM - MOTOR_SPACER_LENGTH);
        cutTools(context, id + "bumpNotch", qUnion([solidsOf(id + "framePlate"), solidsOf(id + "housing")]));
    }
    buildTopPlate(context, id + "topPlate");
    extrudeCylinders(context, id + "encoder", undefined, [WHEEL_CENTER], ENCODER_DIAMETER, TOP_PLATE_TOP, ENCODER_TOP);

    // 3. The motors, hanging from the top plate, and the wheel
    hangThriftyMotor(context, id + "driveMotor", undefined, definition.driveMotor, DRIVE_CENTER, vector(-1, 0), TOP_PLATE_BOTTOM);
    hangThriftyMotor(context, id + "steerMotor", undefined, definition.steerMotor, STEER_CENTER, vector(1, 0), TOP_PLATE_BOTTOM);
    buildWheel(context, id + "wheel", undefined,
        thriftyWheel(vector(WHEEL_CENTER[0], WHEEL_CENTER[1], 0.485 * inch), definition.wheelAngle, FRAME_PLATE_BOTTOM));

    const module = finishModule(context, id, {
                "name" : "Thrifty Swerve Module",
                "vendor" : "The Thrifty Bot",
                "url" : "https://www.thethriftybot.com/products/thrifty-swerve",
                "frameCorner" : vector(0 * inch, 0 * inch, FRAME_PLATE_BOTTOM),
                "holeGroups" : holeGroups
            });
    if (definition.cornerBlock)
    {
        drillCornerBlock(context, id + "cornerBlockHoles", module);
    }
    return module;
}

/** The Thrifty Swerves' 4 in wheel and its forks, which hang from `top`. */
export function thriftyWheel(center is Vector, angle is ValueWithUnits, top is ValueWithUnits) returns map
{
    const axleRadius = 0.375 * inch;
    const tangent = axleRadius * sqrt(0.5);
    const legTop = top - center[2];
    const legHalfWidth = 1.125 * inch;
    // The legs taper at 45 degrees to a round about the axle
    const taperStart = legHalfWidth - 2 * tangent;
    return {
            "center" : center,
            "angle" : angle,
            "diameter" : 4 * inch,
            "width" : 1.725 * inch,
            "legInset" : 0.8625 * inch,
            "legThickness" : 0.5 * inch,
            "legOutline" : [
                    vector(-legHalfWidth, legTop),
                    vector(-legHalfWidth, taperStart),
                    arcThrough(vector(-tangent, -tangent), vector(0 * inch, -axleRadius), vector(tangent, -tangent)),
                    vector(legHalfWidth, taperStart),
                    vector(legHalfWidth, legTop)
                ]
        };
}

/** Hangs a motor from the plate whose bottom is at `z`, on its spacer, a Kraken's bump toward `out`. */
export function hangThriftyMotor(context is Context, id is Id, side, motor is ThriftySwerveMotor, center is Vector, out is Vector, z is ValueWithUnits)
{
    const diameter = isIn(motor, SMALL_MOTORS) ? SMALL_MOTOR_SPACER_DIAMETER : MOTOR_SPACER_DIAMETER;
    const face = z - MOTOR_SPACER_LENGTH;
    extrudeCylinders(context, id + "spacer", side, [center], diameter, face, z);
    const place = onSide(center, side);
    const direction = onSide(out, side);
    const body = buildBlockMotor(context, id + "motor", { "motor" : MOTORS[motor], "powerpoleBoard" : false, "spacer" : true });
    opTransform(context, id + "place", {
                "bodies" : body,
                "transform" : toWorld(coordSystem(vector(place[0], place[1], face), vector(direction[0], direction[1], 0), Z_DIRECTION))
            });
}

// Returns its holes under the frame, as `finishModule` takes them
function buildBottomPlate(context is Context, id is Id) returns array
{
    // Just clear of the wheel's corners
    const cutout = 2.1875 * inch;
    const start = at(-0.9803, 4.0726);
    extrudeOutline(context, id + "plate", undefined, symmetricOutline(CORNER, frameCornerArc(OUTER_CORNER, CORNER_RADIUS),
                [at(0.0197, 6.4803), at(-0.9803, 6.4803)],
                [arcThrough(start, towards(WHEEL_CENTER, CORNER, cutout), onSide(start, mirroredAbout(CORNER)))]),
        0 * inch, BOTTOM_PLATE_TOP);
    const holes = withMirrored(CORNER, [at(-0.4803, 4.2303), at(-0.4803, 5.2303), at(-0.4803, 6.2303)]);
    extrudeCylinders(context, id + "holes" + "tools" + "through", undefined, holes, FRAME_HOLE_DIAMETER, 0 * inch, BOTTOM_PLATE_TOP);
    extrudeCylinders(context, id + "holes" + "tools" + "counterbore", undefined, holes, COUNTERBORE_DIAMETER, 0 * inch, COUNTERBORE_DEPTH);
    cutTools(context, id + "holes", solidsOf(id + "plate"));
    return [{ "holes" : holesThrough(undefined, holes, COUNTERBORE_DEPTH, BOTTOM_PLATE_TOP), "spec" : THRIFTY_CLEARANCE_HOLE }];
}

// What screws the frame plate to the corner block or its spacers
function cornerScrews() returns array
{
    return append(withMirrored(CORNER, [at(-0.2928, 1.4803)]), at(-0.2928, 0.2928));
}

function buildCornerBlock(context is Context, id is Id)
{
    const wall = -0.5428 * inch;
    const insideCorner = at(-0.7303, 0.7303);
    extrudeOutline(context, id + "block", undefined, symmetricOutline(CORNER, frameCornerArc(OUTER_CORNER, CORNER_RADIUS),
                [at(0.0197, 1.7928), vector(wall, 1.7928 * inch)],
                [arcAbout(insideCorner, vector(wall, insideCorner[1]), vector(insideCorner[0], -wall))]),
        BOTTOM_PLATE_TOP, FRAME_PLATE_BOTTOM);
}

function drillCornerBlock(context is Context, id is Id, module is Query)
{
    const starts = [at(0.0197, 0.7303), at(0.0197, 1.2303)];
    const depth = 0.6 * inch;
    var holes = [];
    for (var i, z in [0.8125 * inch, 1.3125 * inch, 1.8125 * inch])
    {
        holes = concatenateArrays([
                    holes,
                    extrudeEdgeHoles(context, id + "tools" + ("x" ~ i), undefined, starts, z, vector(-1, 0), TAPPED_HOLE_DIAMETER, depth),
                    extrudeEdgeHoles(context, id + "tools" + ("y" ~ i), mirroredAbout(CORNER), starts, z, vector(-1, 0), TAPPED_HOLE_DIAMETER, depth)
                ]);
    }
    cutTools(context, id, module);
    markHolesAt(context, id + "mark", module, holes, TAPPED_HOLE_10_32);
}

// Returns its mounting holes, as `finishModule` takes them
function buildFramePlate(context is Context, id is Id) returns map
{
    const recessCenter = at(-3.1564, 4.5212);
    const recessRadius = 0.3616 * inch;
    const recessEnd = at(-3.3212, 5.0656);
    const clearanceEnd = towards(DRIVE_CENTER, CLEARANCE_END, MOTOR_CLEARANCE_RADIUS);
    const recessStartPoint = towards(recessCenter, CLEARANCE_END, recessRadius);
    const recessEndPoint = towards(recessCenter, recessEnd, recessRadius);
    const back = at(-4.7055, 4.9123);
    extrudeOutline(context, id + "plate", undefined, symmetricOutline(CORNER, frameCornerArc(CORNER, CORNER_RADIUS), [
                    at(0, 6.4606),
                    at(-0.9606, 6.4606),
                    arcAbout(DRIVE_CENTER, DRIVE_CENTER + vector(MOTOR_CLEARANCE_RADIUS, 0 * inch), clearanceEnd),
                    arcAbout(CLEARANCE_END, clearanceEnd, recessStartPoint),
                    arcAbout(recessCenter, recessStartPoint, recessEndPoint),
                    arcAbout(recessEnd, recessEndPoint, at(-3.3293, 4.8586))
                ], [arcAbout(BACK_CORNER, back, onSide(back, mirroredAbout(CORNER)))]), FRAME_PLATE_BOTTOM, FRAME_PLATE_TOP);
    var holes = [at(-0.4803, 4.2303), at(-0.4803, 5.2303), at(-0.4803, 6.2303)];
    for (var y in [0.9803, 1.9803, 2.4803, 2.9803, 3.4803])
    {
        holes = append(holes, at(-0.2928, y));
    }
    holes = withMirrored(CORNER, holes);
    extrudeCylinders(context, id + "holes" + "tools", undefined, concatenateArrays([holes, cornerScrews()]),
        TAPPED_HOLE_DIAMETER, FRAME_PLATE_BOTTOM, FRAME_PLATE_TOP);
    cutTools(context, id + "holes", solidsOf(id + "plate"));
    return { "holes" : holesThrough(undefined, holes, FRAME_PLATE_BOTTOM, FRAME_PLATE_TOP), "spec" : TAPPED_HOLE_10_32 };
}

function housingOutline() returns array
{
    const start = at(-0.6452, 0.8128);
    const clearanceEnd = towards(DRIVE_CENTER, CLEARANCE_END, MOTOR_CLEARANCE_RADIUS);
    const back = at(-4.7055, 4.9123);
    return symmetricOutline(CORNER, arcAbout(at(-0.8009, 0.8009), onSide(start, mirroredAbout(CORNER)), start), [
                at(-0.7277, 1.888),
                at(-1.0116, 3.9803),
                at(-1.0116, 5.3553),
                arcAbout(DRIVE_CENTER, towards(DRIVE_CENTER, at(-1.0511, 5.3553), MOTOR_CLEARANCE_RADIUS), clearanceEnd),
                arcAbout(CLEARANCE_END, clearanceEnd, at(-2.8226, 4.7034))
            ], [arcAbout(BACK_CORNER, back, onSide(back, mirroredAbout(CORNER)))]);
}

function bumpNotch() returns array
{
    const end = vector(BUMP_NOTCH_LENGTH, BUMP_NOTCH_WIDTH / 2);
    return [
            STEER_CENTER + vector(0 * inch, -end[1]),
            STEER_CENTER + vector(end[0], -end[1]),
            STEER_CENTER + end,
            STEER_CENTER + vector(0 * inch, end[1])
        ];
}

function buildTopPlate(context is Context, id is Id)
{
    const start = at(-0.5842, 0.8303);
    extrudeOutline(context, id + "plate", undefined, symmetricOutline(CORNER,
                arcAbout(at(-0.8009, 0.8009), onSide(start, mirroredAbout(CORNER)), start), [
                    at(-1.0116, 3.9803),
                    arcAbout(DRIVE_CENTER, at(-1.0116, 5.826), at(-3.1026, 6.6771))
                ], [at(-4.868, 4.868)]), TOP_PLATE_BOTTOM, TOP_PLATE_TOP);
    const mirroredHoles = withMirrored(CORNER, [at(-1.2038, 4.9161), at(-1.9598, 6.8211), at(-3.2991, 6.1276), at(-2.0384, 2.9223)]);
    extrudeCylinders(context, id + "holes" + "tools", undefined,
        concatenateArrays([mirroredHoles, [at(-1.0661, 1.0661), at(-2.0384, 2.0384), at(-2.9223, 2.9223)]]),
        TAPPED_HOLE_DIAMETER, TOP_PLATE_BOTTOM, TOP_PLATE_TOP);
    cutTools(context, id + "holes", solidsOf(id + "plate"));
}
