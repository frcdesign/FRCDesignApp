FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "blockSwerves/sdsShapes.fs", version : "");
import(path : "blockSwerves/sdsAccessories.fs", version : "");

// The module's frame corner, from the world origin
const ORIGIN = vector(0.2405, -0.2553, 0) * inch;

const CENTER = vector(-3, 3) * inch;
const PLATE_LENGTH = 5.5 * inch;
const PLATE_ARC_RADIUS = 2.5 * inch;
// From the corner of the frame to where the plate's cut off across it
const PLATE_CHAMFER = 2.1464 * inch;
const STEP_INSET = 0.75 * inch;
const STEP_CHAMFER = 2.1564 * inch;
const HOLE_INSET = 0.25 * inch;
const HOLES = inches([2.25, 3.25, 4.25, 5.25]);
const HOLE_RADIUS = 0.1005 * inch;

const STEER_MOTOR = vector(-1.935, 4.198) * inch;
const DRIVE_MOTOR = mirrorPoint(STEER_MOTOR);
const MOTOR_RADIUS = 1.18 * inch;
// Just inside the motors', so their sides don't coincide
const MOTOR_PAD_RADIUS = 1.17 * inch;
const MOTOR_PAD_HEIGHT = 0.485 * inch;

const GEARBOX_TOP = 2.3125 * inch;
// Where the gearbox's side by the steer motor is cut off across its corner
const GEARBOX_CHAMFER_X = -2.9187 * inch;
const GEARBOX_SCREW = vector(-2.8441, 5.198) * inch;
const GEARBOX_SCREW_RADIUS = 0.156 * inch;
const GEARBOX_SCREW_HEIGHT = 0.19 * inch;

const BEARING_RADIUS = 1.9258 * inch;
const BEARING_TOP = 0.9407 * inch;

/**
 * Builds SDS's MK4, as one part, both motors standing on its gearbox.
 * @param definition {{
 *      @field driveMotor {BlockMotorType}
 *      @field steerMotor {BlockMotorType}
 *      @field wheelAngle {ValueWithUnits} : From X to the way the wheel rolls.
 * }}
 */
export function buildSdsMk4(context is Context, id is Id, definition is map)
{
    // 1. The plate over the frame's corner, and its step inside it
    const joints = { "close" : { "center" : CENTER } };
    const arcStart = CENTER + vector(0 * meter, PLATE_ARC_RADIUS);
    const plateOutline = [arcStart, vector(0 * meter, PLATE_LENGTH), vector(0 * meter, PLATE_CHAMFER)];
    const stepOutline = [arcStart, vector(-STEP_INSET, PLATE_LENGTH), vector(-STEP_INSET, STEP_CHAMFER)];
    extrudeOutline(context, id + "plate", ORIGIN, symmetricOutline(plateOutline, joints), 0 * meter, SDS_PLATE_THICKNESS);
    const frameHoles = withMirrored(mapArray(HOLES, distance => vector(-HOLE_INSET, distance)));
    extrudeCylinders(context, id + "holes", ORIGIN, frameHoles, HOLE_RADIUS, 0 * meter, SDS_PLATE_THICKNESS);
    subtractSolids(context, id + "cutHoles", solidsOf(id + "plate"), id + "holes");
    extrudeOutline(context, id + "step", ORIGIN, symmetricOutline(stepOutline, joints), -SDS_STEP_DEPTH, 0 * meter);

    // 2. The gearbox, round its motors, with its bearing
    const outward = vector(-1, 1) / sqrt(2);
    const farY = STEER_MOTOR[1] + MOTOR_RADIUS;
    const gearbox = [
            vector(GEARBOX_CHAMFER_X, farY),
            vector(STEER_MOTOR[0], farY),
            arcTo(STEER_MOTOR, STEER_MOTOR - outward * MOTOR_RADIUS)
        ];
    extrudeOutline(context, id + "gearbox", ORIGIN, symmetricOutline(gearbox, {}), SDS_PLATE_THICKNESS, GEARBOX_TOP);
    extrudeCylinders(context, id + "screws", ORIGIN, withMirrored([GEARBOX_SCREW]), GEARBOX_SCREW_RADIUS, GEARBOX_TOP, GEARBOX_TOP + GEARBOX_SCREW_HEIGHT);
    extrudeCylinders(context, id + "bearing", ORIGIN, [CENTER], BEARING_RADIUS, SDS_PLATE_THICKNESS, BEARING_TOP);

    // 3. The motors on their pads, and the wheel
    const motorHeight = GEARBOX_TOP + MOTOR_PAD_HEIGHT;
    extrudeCylinders(context, id + "motorPads", ORIGIN, [DRIVE_MOTOR, STEER_MOTOR], MOTOR_PAD_RADIUS, GEARBOX_TOP, motorHeight);
    buildSdsMotor(context, id + "driveMotor", ORIGIN, {
                "motor" : definition.driveMotor,
                "powerpoleBoard" : false,
                "center" : DRIVE_MOTOR,
                "height" : motorHeight,
                "upright" : true,
                "bump" : vector(0, 1)
            });
    buildSdsMotor(context, id + "steerMotor", ORIGIN, {
                "motor" : definition.steerMotor,
                "powerpoleBoard" : false,
                "center" : STEER_MOTOR,
                "height" : motorHeight,
                "upright" : true,
                "bump" : vector(-1, 0)
            });
    buildSdsWheel(context, id + "wheel", ORIGIN, CENTER, definition.wheelAngle);
    finishSdsModule(context, id, ORIGIN, { "name" : "MK4 Swerve Module", "url" : "https://www.swervedrivespecialties.com/products/mk4-swerve-module" }, [{
                    "holes" : verticalHoles(ORIGIN, frameHoles, 0 * meter, SDS_PLATE_THICKNESS),
                    "spec" : mergeMaps(CLEARANCE_HOLE_10, { "holeDiameter" : 2 * HOLE_RADIUS })
                }]);
}
