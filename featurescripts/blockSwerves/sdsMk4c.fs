FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "blockSwerves/sdsShapes.fs", version : "");
import(path : "blockSwerves/sdsAccessories.fs", version : "");

// The module's frame corner, from the world origin
const ORIGIN = vector(0.015, -0.015, 0) * inch;

const CENTER = vector(-2.625, 2.625) * inch;
const PLATE_ARC_CENTER = vector(-2.8125, 2.8125) * inch;
const PLATE_ARC_RADIUS = 2.1875 * inch;
const STEP_LENGTH = 4.25 * inch;
// The near holes go through the step too
const NEAR_HOLES = inches([1, 1.5, 2]);
const FAR_HOLES = inches([4.5, 5, 5.5, 6, 6.5]);

const STEER_MOTOR = vector(-1.43, 3.7671) * inch;
const DRIVE_MOTOR = mirrorPoint(STEER_MOTOR);
const MOTOR_RADIUS = 1.18 * inch;
// Just inside the motors', so their sides don't coincide
const MOTOR_PAD_RADIUS = 1.17 * inch;
const MOTOR_PAD_HEIGHT = 0.5 * inch;

const GEARBOX_TOP = 2.3125 * inch;
// A screw in the gearbox's corner, which its outline rounds
const GEARBOX_SCREW = vector(-0.43, 2.7306) * inch;
const GEARBOX_SCREW_BOSS_RADIUS = 0.18 * inch;
const GEARBOX_SCREW_RADIUS = 0.155 * inch;
const GEARBOX_SCREW_HEIGHT = 0.19 * inch;

const BEARING_RADIUS = 1.9329 * inch;
const BEARING_TOP = 0.9412 * inch;
const STEER_GEAR = { "radius" : 1.3 * inch, "bottom" : 1.4435 * inch, "top" : 1.9435 * inch };
const IDLER_GEAR = { "center" : vector(-0.6943, 3.8663) * inch, "radius" : 0.5312 * inch, "bottom" : 1.5135 * inch, "top" : 1.8885 * inch };

const ENCODER_RADIUS = 0.3322 * inch;
const ENCODER_LENGTH = 0.6425 * inch;
const ENCODER_HEIGHT = 0.5 * inch;

/**
 * Builds SDS's MK4c, as one part, both motors standing on its gearbox.
 * @param definition {{
 *      @field driveMotor {BlockMotorType}
 *      @field steerMotor {BlockMotorType}
 *      @field lPlate {SdsLPlate}
 *      @field lPlateSpacing {ValueWithUnits} : @requiredif {`lPlate` is `CUSTOM`.}
 *      @field wheelAngle {ValueWithUnits} : From X to the way the wheel rolls.
 * }}
 */
export function buildSdsMk4c(context is Context, id is Id, definition is map)
{
    // 1. The plate on the frame's corner, and its step inside it
    const joints = { "join" : SDS_CORNER_ARC, "close" : { "center" : PLATE_ARC_CENTER } };
    const arcStart = PLATE_ARC_CENTER + vector(0 * meter, PLATE_ARC_RADIUS);
    const plateSide = [arcStart, vector(-SDS_LEG_WIDTH, arcStart[1])];
    const plateOutline = concatenateArrays([plateSide, sdsLegEnd(SDS_LEG_LENGTH, SDS_LEG_WIDTH)]);
    const stepOutline = concatenateArrays([plateSide, [vector(-SDS_LEG_WIDTH, STEP_LENGTH), vector(0 * meter, STEP_LENGTH), vector(0 * meter, SDS_CORNER_RADIUS)]]);
    extrudeOutline(context, id + "plate" + "top", ORIGIN, symmetricOutline(plateOutline, joints), 0 * meter, SDS_PLATE_THICKNESS);
    extrudeOutline(context, id + "plate" + "step", ORIGIN, symmetricOutline(stepOutline, joints), -SDS_STEP_DEPTH, 0 * meter);
    uniteSolids(context, id + "unitePlate", solidsOf(id + "plate"));
    const frameHoles = sdsLegPoints(concatenateArrays([NEAR_HOLES, FAR_HOLES]));
    extrudeCylinders(context, id + "holes", ORIGIN, frameHoles, SDS_FRAME_HOLE_RADIUS, -SDS_STEP_DEPTH, SDS_PLATE_THICKNESS);
    subtractSolids(context, id + "cutHoles", solidsOf(id + "plate"), id + "holes");

    // 2. The gearbox, round its motors, with its bearing, gears and encoder
    const outward = vector(-1, 1) / sqrt(2);
    const sideX = STEER_MOTOR[0] + MOTOR_RADIUS;
    const gearbox = [
            STEER_MOTOR + outward * MOTOR_RADIUS,
            arcTo(STEER_MOTOR, vector(sideX, STEER_MOTOR[1])),
            vector(sideX, GEARBOX_SCREW[1]),
            arcTo(GEARBOX_SCREW, GEARBOX_SCREW - outward * GEARBOX_SCREW_BOSS_RADIUS)
        ];
    extrudeOutline(context, id + "gearbox", ORIGIN, symmetricOutline(gearbox, {}), SDS_PLATE_THICKNESS, GEARBOX_TOP);
    extrudeCylinders(context, id + "screws", ORIGIN, withMirrored([GEARBOX_SCREW]), GEARBOX_SCREW_RADIUS, GEARBOX_TOP, GEARBOX_TOP + GEARBOX_SCREW_HEIGHT);
    extrudeCylinders(context, id + "bearing", ORIGIN, [CENTER], BEARING_RADIUS, SDS_PLATE_THICKNESS, BEARING_TOP);
    extrudeCylinders(context, id + "steerGear", ORIGIN, [CENTER], STEER_GEAR.radius, STEER_GEAR.bottom, STEER_GEAR.top);
    extrudeCylinders(context, id + "idlerGear", ORIGIN, [IDLER_GEAR.center], IDLER_GEAR.radius, IDLER_GEAR.bottom, IDLER_GEAR.top);
    const across = vector(1, 1) / sqrt(2) * ENCODER_RADIUS;
    const encoder = [
            CENTER + across + outward * ENCODER_LENGTH,
            CENTER + across,
            arcThrough(CENTER - outward * ENCODER_RADIUS, CENTER - across),
            CENTER - across + outward * ENCODER_LENGTH
        ];
    extrudeOutline(context, id + "encoder", ORIGIN, encoder, GEARBOX_TOP, GEARBOX_TOP + ENCODER_HEIGHT);

    // 3. The motors on their pads, the wheel, and what's under the frame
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
    const accessoryHoles = buildSdsAccessories(context, id + "accessories", {
                "origin" : ORIGIN,
                "lPlate" : definition.lPlate,
                "customSpacing" : definition.lPlateSpacing
            });
    finishSdsModule(context, id, ORIGIN, { "name" : "MK4c Swerve Module", "url" : "https://www.swervedrivespecialties.com/products/mk4c-swerve-module" }, append(accessoryHoles, sdsFrameHoles(ORIGIN, frameHoles)));
}
