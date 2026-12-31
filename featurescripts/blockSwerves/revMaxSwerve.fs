FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "blockMotors/blockMotor.fs", version : "");
import(path : "blockSwerves/blockSwerveTables.gen.fs", version : "");
import(path : "blockSwerves/plateOutline.fs", version : "");

// As it's drawn, a Left module: its frame corner is the origin, and the bottom of its plate Z = 0
const CORNER = vector(0, 0) * inch;
const CORNER_RADIUS = 0.125 * inch;
const ARM_WIDTH = 1 * inch;
const ARM_LENGTH = 5.24 * inch;
// Between the plates, the arms are clear for the frame's tubes past here
const TUBE_START = 3.5 * inch;
const TUBE_START_Y = 3.4606 * inch;
const CHAMFERED_EDGE = 3.9586 * inch;
const CHAMFER_START = 3.357 * inch;

const BOTTOM_PLATE_TOP = 0.1687 * inch;
const HOUSING_TOP = 1.8754 * inch;
const TOP_PLATE_BOTTOM = 2.1687 * inch;
const TOP_PLATE_TOP = 2.3129 * inch;

const ARM_HOLE_DIAMETER = 0.1969 * inch;

const DRIVE_CENTER = at(-1.75, 1.75);
const DRIVE_RECESS_DIAMETER = 2.5 * inch;
const KRAKEN_RISER = 2 * millimeter;
const STEER_CENTER = at(-3.1289, 3.1289);
const STEER_MOUNT_RADIUS = 0.8637 * inch;
const STEER_MOUNT_TOP = 2.3774 * inch;

const LEG_TOP = 1.0813 * inch;
const WHEEL = {
        "center" : vector(-1.7677, 1.7324, -1.0813) * inch,
        "diameter" : 3 * inch,
        "width" : 1.25 * inch,
        "legInset" : 0.625 * inch,
        "legThickness" : 0.6323 * inch,
        "legOutline" : [
                vector(-0.9989 * inch, LEG_TOP),
                at(-0.9989, 0.9063),
                at(-0.3125, -0.2499),
                at(0.3125, -0.2499),
                at(0.9989, 0.9063),
                vector(0.9989 * inch, LEG_TOP)
            ],
        "legChamfer" : 0.45 * inch
    };

// The motor controller bracket wraps the arm along X: a channel with a shelf outside it
const SHEET = 0.0625 * inch;
const BRACKET_END = -7.75 * inch;
const BRACKET_START = -4.035 * inch;
const BRACKET_DEPTH = 1.6875 * inch;
const BRACKET_FLANGE = [
        at(-5.24, 0),
        at(-5.24, 1.02),
        at(-5.48, 1.26),
        vector(BRACKET_END, 1.26 * inch),
        vector(BRACKET_END, BRACKET_DEPTH),
        vector(BRACKET_START, BRACKET_DEPTH),
        vector(BRACKET_START, 1.435 * inch),
        at(-3.47, 1.435),
        at(-3.15, 1.12),
        at(-3.15, 0.69),
        at(-3.84, 0)
    ];
const SHELF_START = -5 * inch;
const SHELF_DEPTH = 3.825 * inch;
const SHELF_BOTTOM = 1.09 * inch;
const SHELF_TOP = 1.2275 * inch;

const MOTORS = {
        RevMaxSwerveDriveMotor.NEO_VORTEX : BlockMotorType.NEO_VORTEX,
        RevMaxSwerveDriveMotor.NEO : BlockMotorType.NEO,
        RevMaxSwerveDriveMotor.KRAKEN_X60 : BlockMotorType.KRAKEN_X60,
        RevMaxSwerveDriveMotor.FALCON_500_V1_V2 : BlockMotorType.FALCON_500_V1_V2
    };

/**
 * Builds REV's 3 in MAXSwerve module as one block part, its frame corner at the origin and the bottom of its plate on
 * the XY plane.
 *
 * @param definition {{
 *      @field driveMotor {RevMaxSwerveDriveMotor}
 *      @field assemblyDirection {RevMaxSwerveDirection}
 *      @field motorControllerBracket {boolean}
 *      @field wheelAngle {ValueWithUnits} : From X to the way the wheel rolls.
 * }}
 */
export function buildRevMaxSwerve(context is Context, id is Id, definition is map) returns Query
{
    const side = definition.assemblyDirection == RevMaxSwerveDirection.RIGHT ? mirroredAbout(CORNER) : undefined;

    // 1. The plates and the housing between them
    const corner = frameCornerArc(CORNER, CORNER_RADIUS);
    const arms = [vector(0 * inch, ARM_LENGTH), vector(-ARM_WIDTH, ARM_LENGTH)];
    const armsMirrored = outlineOnSide(arms, mirroredAbout(CORNER));
    const chamfer = [vector(-CHAMFER_START, CHAMFERED_EDGE), vector(-CHAMFERED_EDGE, CHAMFER_START)];
    // Round the drive motor's recess, clear of the steer motor
    const recess = [
            vector(-ARM_WIDTH, 3.4509 * inch),
            at(-1.1875, 3.4509),
            longArcAbout(DRIVE_CENTER, at(-1.1875, 2.8663), at(-2.8663, 1.1875)),
            at(-3.4509, 1.1875),
            vector(-3.4509 * inch, ARM_WIDTH)
        ];
    extrudeOutline(context, id + "bottomPlate", side, concatenateArrays([
                    [corner],
                    arms,
                    [vector(-ARM_WIDTH, CHAMFERED_EDGE)],
                    chamfer,
                    [vector(-CHAMFERED_EDGE, ARM_WIDTH)],
                    armsMirrored
                ]), 0 * inch, BOTTOM_PLATE_TOP);
    extrudeOutline(context, id + "housing", side, concatenateArrays([
                    [corner, vector(0 * inch, TUBE_START_Y), vector(-ARM_WIDTH, TUBE_START_Y), at(-1, 3.4747), vector(-1.4839 * inch, CHAMFERED_EDGE)],
                    chamfer,
                    [vector(-CHAMFERED_EDGE, 1.4839 * inch), vector(-TUBE_START, 1.0253 * inch), vector(-TUBE_START, 0 * inch)]
                ]), BOTTOM_PLATE_TOP, HOUSING_TOP);
    extrudeOutline(context, id + "rim", side, concatenateArrays([
                    [corner, vector(0 * inch, TUBE_START_Y), vector(-ARM_WIDTH, TUBE_START_Y)],
                    recess,
                    [vector(-TUBE_START, ARM_WIDTH), vector(-TUBE_START, 0 * inch)]
                ]), HOUSING_TOP, TOP_PLATE_BOTTOM);
    extrudeOutline(context, id + "topPlate", side, concatenateArrays([[corner], arms, recess, armsMirrored]), TOP_PLATE_BOTTOM, TOP_PLATE_TOP);

    // 2. The bracket, and the holes through it all
    if (definition.motorControllerBracket)
    {
        buildBracket(context, id + "bracket", side);
    }
    const armHoles = withMirrored(CORNER, [at(-0.5, 4), at(-0.5, 4.5), at(-0.5, 5)]);
    extrudeCylinders(context, id + "holes" + "tools" + "arms", side, armHoles, ARM_HOLE_DIAMETER, -SHEET, TOP_PLATE_TOP + SHEET);
    const bracketHoles = withMirrored(CORNER, [at(-0.9001, 3.375)]);
    extrudeCylinders(context, id + "holes" + "tools" + "bracket", side, bracketHoles, TAPPED_HOLE_10_32.holeDiameter, -SHEET, TOP_PLATE_TOP + SHEET);
    extrudeCylinders(context, id + "holes" + "tools" + "blind", side, [at(-0.375, 0.375), at(-0.375, 3.125), at(-3.125, 0.375)],
        ARM_HOLE_DIAMETER, 0 * inch, BOTTOM_PLATE_TOP);
    cutTools(context, id + "holes", solidsOf(id));

    // 3. The motors, standing on it
    extrudeOutline(context, id + "steerMount", side, steerMount(), HOUSING_TOP, STEER_MOUNT_TOP);
    placeMotor(context, id + "steerMotor", side, BlockMotorType.NEO_550, STEER_CENTER, STEER_MOUNT_TOP);
    var driveMount = HOUSING_TOP;
    if (definition.driveMotor == RevMaxSwerveDriveMotor.KRAKEN_X60)
    {
        driveMount += KRAKEN_RISER;
        extrudeCylinders(context, id + "riser", side, [DRIVE_CENTER], DRIVE_RECESS_DIAMETER, HOUSING_TOP, driveMount);
    }
    placeMotor(context, id + "driveMotor", side, MOTORS[definition.driveMotor], DRIVE_CENTER, driveMount);

    // 4. The wheel
    buildWheel(context, id + "wheel", side, mergeMaps(WHEEL, { "angle" : definition.wheelAngle }));

    var holeGroups = [{
            "holes" : concatenateArrays([holesThrough(side, armHoles, 0 * inch, BOTTOM_PLATE_TOP), holesThrough(side, armHoles, TOP_PLATE_BOTTOM, TOP_PLATE_TOP)]),
            "spec" : mergeMaps(CLEARANCE_HOLE_10, { "holeDiameter" : ARM_HOLE_DIAMETER })
        }];
    // The bracket's own screws are in them
    if (!definition.motorControllerBracket)
    {
        holeGroups = append(holeGroups, { "holes" : holesThrough(side, bracketHoles, 0 * inch, TOP_PLATE_TOP), "spec" : TAPPED_HOLE_10_32 });
    }
    return finishModule(context, id, {
                "name" : "MAXSwerve Module",
                "vendor" : "REV Robotics",
                "url" : "https://www.revrobotics.com/rev-21-3005/",
                "frameCorner" : vector(0 * inch, 0 * inch, TOP_PLATE_BOTTOM),
                "holeGroups" : holeGroups
            });
}

// Its shaft down, with a Kraken's bump out along the arm
function placeMotor(context is Context, id is Id, side, motor is BlockMotorType, center is Vector, z is ValueWithUnits)
{
    const place = onSide(center, side);
    const out = onSide(vector(motor == BlockMotorType.KRAKEN_X60 ? -1 : 1, 0), side);
    const body = buildBlockMotor(context, id, { "motor" : motor, "powerpoleBoard" : false, "spacer" : false });
    opTransform(context, id + "place", {
                "bodies" : body,
                "transform" : toWorld(coordSystem(vector(place[0], place[1], z), vector(out[0], out[1], 0), -Z_DIRECTION))
            });
}

// A hexagon, a corner toward the frame corner's diagonal
function steerMount() returns array
{
    var points = [];
    for (var i = 0; i < 6; i += 1)
    {
        const angle = 45 * degree + i * 60 * degree;
        points = append(points, STEER_CENTER + vector(cos(angle), sin(angle)) * STEER_MOUNT_RADIUS);
    }
    return points;
}

function buildBracket(context is Context, id is Id, side)
{
    const web = BRACKET_DEPTH - SHEET;
    extrudeOutline(context, id + "bottomFlange", side, BRACKET_FLANGE, -SHEET, 0 * inch);
    extrudeOutline(context, id + "topFlange", side, BRACKET_FLANGE, TOP_PLATE_TOP, TOP_PLATE_TOP + SHEET);
    extrudeOutline(context, id + "web", side, [
                    vector(BRACKET_END, web),
                    vector(BRACKET_START, web),
                    vector(BRACKET_START, BRACKET_DEPTH),
                    vector(BRACKET_END, BRACKET_DEPTH)
                ], 0 * inch, TOP_PLATE_TOP);
    extrudeOutline(context, id + "shelf", side, [
                    vector(BRACKET_END, BRACKET_DEPTH),
                    vector(SHELF_START, BRACKET_DEPTH),
                    vector(SHELF_START, SHELF_DEPTH),
                    vector(BRACKET_END, SHELF_DEPTH)
                ], SHELF_BOTTOM, SHELF_TOP);
}
