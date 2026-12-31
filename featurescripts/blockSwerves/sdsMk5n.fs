FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "blockMotors/blockMotor.fs", version : "");
export import(path : "blockSwerves/sdsMk5.fs", version : "");
import(path : "blockSwerves/sdsShapes.fs", version : "");

// The plate's corner hole is at the origin, its pad's bottom face at z 0
const ORIGIN = vector(0.5, -0.5, 0.125) * inch;
// Side A's: side B's are their mirror images across the module's diagonal
const DRIVE_CENTER = vector(-2.183, 6.317) * inch;
const STEER_CENTER = vector(-4.13386, 5.69) * inch;
const DRIVE_DIRECTION = vector(cos(110 * degree), sin(110 * degree));
const STEER_DIRECTION = vector(cos(113 * degree), sin(113 * degree));
const STEER_MOTORS = { SdsMk5nSteerMotor.KRAKEN_X44 : BlockMotorType.KRAKEN_X44, SdsMk5nSteerMotor.THRIFTY_PULSAR : BlockMotorType.THRIFTY_PULSAR };

/** Builds an MK5n. `definition` holds its feature's parameters (blockSwerves.fs). */
export function buildSdsMk5n(context is Context, id is Id, definition is map)
{
    const armEnd = vector(-6.25, 1) * inch;
    // Just outside the housing's walls, so their faces don't coincide
    const wall = vector(-5.01, 4.83) * inch;
    const plate = concatenateArrays([
                [vector(0, 6.25) * inch, vector(0, 0.25) * inch, arcTo(vector(-0.25, 0.25) * inch, vector(-0.25, 0) * inch), vector(-6.25, 0) * inch, armEnd],
                roundCorner(armEnd, vector(-5.01, 1) * inch, wall, 0.375 * inch),
                [wall, vector(STEER_CENTER[0], wall[1]), STEER_CENTER, DRIVE_CENTER, vector(DRIVE_CENTER[0], 6.25 * inch)]
            ]);

    const armRailStart = vector(-4.25, -1) * inch;
    const armRailInner = vector(-4.25, 1.09375) * inch;
    const armRailEnd = vector(-8, 1.09375) * inch;
    const armRail = concatenateArrays([
                [armRailStart],
                roundCorner(armRailStart, armRailInner, armRailEnd, 0.25 * inch),
                [armRailEnd, vector(-8, -1) * inch]
            ]);
    const motorRailStart = vector(1, 4.25) * inch;
    const motorRailInner = vector(-1.09375, 4.25) * inch;
    const motorRailOuter = vector(-1.09375, 5.34375) * inch;
    const motorRailEnd = vector(-1.9, 5.34375) * inch;
    const motorRail = concatenateArrays([
                [motorRailStart],
                roundCorner(motorRailStart, motorRailInner, motorRailOuter, 0.25 * inch),
                roundCorner(motorRailInner, motorRailOuter, motorRailEnd, 0.21875 * inch),
                [motorRailEnd, vector(-1.9, 8) * inch, vector(1, 8) * inch]
            ]);

    const opening = [
            vector(1, 5.375) * inch,
            vector(1, 9) * inch,
            vector(-7, 9) * inch,
            vector(-7, 4.82) * inch,
            vector(STEER_CENTER[0], 4.82 * inch),
            STEER_CENTER,
            DRIVE_CENTER,
            vector(DRIVE_CENTER[0], 5.375 * inch)
        ];

    const motors = [
            { "center" : DRIVE_CENTER, "clearanceRadius" : 1.193 * inch, "direction" : DRIVE_DIRECTION, "motorType" : MK5_DRIVE_MOTORS[definition.driveMotor], "powerpoleBoard" : definition.drivePowerpoleBoard, "name" : "drive" },
            { "center" : STEER_CENTER, "clearanceRadius" : 0.87614 * inch, "direction" : STEER_DIRECTION, "motorType" : STEER_MOTORS[definition.steerMotor], "powerpoleBoard" : definition.steerPowerpoleBoard, "name" : "steer" }
        ];
    const housing = [
            [WHEEL_CENTER, 1.625 * inch],
            [DRIVE_CENTER, 1.183 * inch],
            [STEER_CENTER, 0.8661 * inch],
            [vector(-4.655, 1.345) * inch, 0.345 * inch]
        ];
    const electronicsBoss = [
            vector(-2.52481, 4.51842) * inch,
            vector(-2.52481, 5.34462) * inch,
            vector(-2.90186, 5.57836) * inch,
            vector(-3.25429, 5.47762) * inch,
            vector(-3.25429, 4.51842) * inch
        ];
    const mirrored = definition.moduleType == SdsMk5nType.B;
    const sided = outline => mirrored ? mirrorOutline(outline) : outline;
    buildMk5(context, id, {
                "name" : "MK5n Swerve Module",
                "url" : "https://www.swervedrivespecialties.com/products/mk5n-swerve-module",
                "origin" : ORIGIN,
                "plate" : sided(plate),
                "rails" : [sided(armRail), sided(motorRail)],
                "housing" : mirrored ? reverse(mapArray(housing, circle => [mirrorPoint(circle[0]), circle[1]])) : housing,
                "motorOpenings" : [sided(opening)],
                "electronicsBoss" : mirrored ? reverse(mapArray(electronicsBoss, mirrorPoint)) : electronicsBoss,
                "lidHoles" : sided([vector(-4.375, 1.625) * inch, vector(-4.375, 4.125) * inch, vector(-1.625, 4.125) * inch]),
                "lidHoleDepth" : 0.325 * inch,
                "postTips" : false,
                "forkDrop" : 0.875 * inch,
                "cornerHole" : true,
                "motors" : !mirrored ? motors : mapArray(motors, function(motor)
                    {
                        return mergeMaps(motor, { "center" : mirrorPoint(motor.center), "direction" : mirrorPoint(motor.direction) });
                    })
            }, definition);
}
