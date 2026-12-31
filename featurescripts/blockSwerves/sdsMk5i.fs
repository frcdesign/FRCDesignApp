FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "blockMotors/blockMotor.fs", version : "");
export import(path : "blockSwerves/sdsMk5.fs", version : "");
import(path : "blockSwerves/sdsShapes.fs", version : "");

// The plate's corner at the origin, and the ground at z 0
const ORIGIN = vector(0, 0, 3.75) * inch;
const DRIVE_CENTER = vector(-6.25, 2.225) * inch;
const STEER_CENTER = vector(-2.225, 6.25) * inch;
const MOTOR_DIRECTION = vector(-1, 1) / sqrt(2);
const MOTOR_CLEARANCE_RADIUS = 1.193 * inch;
const STEER_MOTORS = {
        SdsMk5iSteerMotor.KRAKEN_X60 : BlockMotorType.KRAKEN_X60,
        SdsMk5iSteerMotor.KRAKEN_X44 : BlockMotorType.KRAKEN_X44,
        SdsMk5iSteerMotor.NEO_VORTEX : BlockMotorType.NEO_VORTEX,
        SdsMk5iSteerMotor.NEO : BlockMotorType.NEO,
        SdsMk5iSteerMotor.NEO_2_0 : BlockMotorType.NEO_2_0,
        SdsMk5iSteerMotor.FALCON_500_V3 : BlockMotorType.FALCON_500_V3,
        SdsMk5iSteerMotor.FALCON_500_V1_V2 : BlockMotorType.FALCON_500_V1_V2,
        SdsMk5iSteerMotor.THRIFTY_PULSAR : BlockMotorType.THRIFTY_PULSAR
    };

/** Builds an MK5i. `definition` holds its feature's parameters (blockSwerves.fs). */
export function buildSdsMk5i(context is Context, id is Id, definition is map)
{
    // Past the drive motor, the plate and housing go this far toward it from the diagonal between the motors
    const along = vector(1, 1) / sqrt(2);
    const shoulder = DRIVE_CENTER + along * 0.75 * inch;
    const plate = symmetricOutline([
                vector(-0.25, 0) * inch,
                vector(-6.25, 0) * inch,
                DRIVE_CENTER,
                shoulder,
                shoulder + MOTOR_DIRECTION * 1.236 * inch
            ], { "close" : { "center" : vector(-0.25, 0.25) * inch } });

    const railStart = vector(-4.25, -1) * inch;
    const railInner = vector(-4.25, 1.125) * inch;
    const railOuter = vector(-5.3125, 1.125) * inch;
    const railEnd = vector(-5.3125, 2) * inch;
    const rail = concatenateArrays([
                [railStart],
                roundCorner(railStart, railInner, railOuter, 0.25 * inch),
                roundCorner(railInner, railOuter, railEnd, 0.1875 * inch),
                [railEnd, vector(-8, 2) * inch, vector(-8, -1) * inch]
            ]);

    // Inside the plate's edge, so their faces don't coincide
    const openingEnd = shoulder + along * 0.01 * inch;
    const opening = [
            vector(-5.3979, 0.5) * inch,
            vector(-5.3979, 2) * inch,
            openingEnd,
            openingEnd + MOTOR_DIRECTION * 2 * inch,
            vector(-9, 4) * inch,
            vector(-9, 0.5) * inch
        ];
    const lobe = 1.225 * inch;
    buildMk5(context, id, {
                "name" : "MK5i Swerve Module",
                "url" : "https://www.swervedrivespecialties.com/products/mk5i-swerve-module",
                "origin" : ORIGIN,
                "plate" : plate,
                "rails" : [rail, mirrorOutline(rail)],
                "housing" : [[WHEEL_CENTER, 1.625 * inch], [STEER_CENTER, lobe], [DRIVE_CENTER, lobe]],
                "motorOpenings" : [opening, mirrorOutline(opening)],
                "electronicsBoss" : [
                    vector(-4.47097, 2.6916) * inch,
                    vector(-4.47097, 3.1916) * inch,
                    vector(-5.55502, 3.1916) * inch,
                    vector(-5.59978, 2.87303) * inch,
                    vector(-5.45942, 2.6916) * inch
                ],
                "lidHoles" : [vector(-4.375, 4.375) * inch, vector(-4.375, 1.625) * inch, vector(-1.625, 4.375) * inch],
                "lidHoleDepth" : 0.4019 * inch,
                "postTips" : true,
                "forkDrop" : 0 * inch,
                "cornerHole" : false,
                "motors" : [
                    { "center" : DRIVE_CENTER, "clearanceRadius" : MOTOR_CLEARANCE_RADIUS, "direction" : MOTOR_DIRECTION, "motorType" : MK5_DRIVE_MOTORS[definition.driveMotor], "powerpoleBoard" : false, "name" : "drive" },
                    { "center" : STEER_CENTER, "clearanceRadius" : MOTOR_CLEARANCE_RADIUS, "direction" : MOTOR_DIRECTION, "motorType" : STEER_MOTORS[definition.steerMotor], "powerpoleBoard" : false, "name" : "steer" }
                ]
            }, definition);
}
