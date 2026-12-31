FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "blockSwerves/sdsShapes.fs", version : "");
import(path : "blockSwerves/sdsAccessories.fs", version : "");
import(path : "blockSwerves/blockSwerveTables.gen.fs", version : "");

// The module's frame corner, from the world origin
const ORIGIN = vector(0.015, -0.015, 0) * inch;

const CENTER = vector(-2.625, 2.625) * inch;
const STEP_LENGTH = 4.196 * inch;

// Everything here is type A's, which type B mirrors across the module's diagonal
const DRIVE_MOTOR = { "center" : vector(-3.8, 6.0367) * inch, "bump" : vector(-0.6531, 0.7572) };
const STEER_MOTOR = { "center" : vector(-2.2, 7.8) * inch, "bump" : vector(-0.8169, 0.5767) };
// Radius of the housing over each motor, and of the clearance round it below
const MOTOR_HOUSING_RADIUS = 1.2 * inch;
const MOTOR_FACE = 0.9375 * inch;

const TOP = 2.3125 * inch;
const INSIDE_CORNER_RADIUS = 1.625 * inch;
const FAR_X = -5 * inch;
const FAR_CORNER_CENTER = vector(-4.75, 1.25) * inch;
const FAR_CORNER_RADIUS = 0.25 * inch;
const LEG_BLEND_RADIUS = 0.625 * inch;
// The housing below the motors' mounting faces, round their clearances, from the end of its leg to beside the drive motor
const LOWER_CORNERS = [
        vector(-1, 6.6875) * inch,
        vector(-1.4337, 6.6875) * inch,
        vector(-2.0492, 6.6095) * inch,
        arcTo(STEER_MOTOR.center, vector(-2.3853, 6.6144) * inch),
        arcTo(vector(-2.42, 6.3921) * inch, vector(-2.6379, 6.336) * inch),
        arcTo(DRIVE_MOTOR.center, DRIVE_MOTOR.center - vector(0 * meter, MOTOR_HOUSING_RADIUS)),
        vector(FAR_X, DRIVE_MOTOR.center[1] - MOTOR_HOUSING_RADIUS)
    ];

const BEARING_RADIUS = 1.9298 * inch;
const BEARING_TOP = 0.8662 * inch;
// The cover over the belt beside the bearing, from the bearing to the housing's side
const BELT_COVER = [
        vector(-0.7042, 2.8113) * inch,
        vector(-1, 5.8605) * inch,
        vector(-1.5, 5.8605) * inch,
        vector(-1.5, 2.8113) * inch
    ];
const STEER_GEAR = { "center" : vector(-1.4122, 6.3468) * inch, "radius" : 1.3 * inch, "bottom" : 1.1581 * inch, "top" : 1.4706 * inch };

const TOP_SCREWS = [
        vector(-4.715, 4.5517) * inch,
        vector(-4.7443, 6.3659) * inch,
        vector(-3.0169, 8.3767) * inch,
        vector(-2.6191, 8.7079) * inch,
        vector(-1.6233, 8.6169) * inch,
        vector(-3.1959, 7.891) * inch,
        vector(-3.987, 7.0191) * inch,
        vector(-4.5572, 5.3836) * inch,
        vector(-4.4531, 6.7939) * inch,
        vector(-4.75, 1.25) * inch,
        vector(-2.7767, 6.9831) * inch,
        vector(-1.24, 4.23) * inch,
        vector(-3.0428, 6.6899) * inch
    ];
const TOP_HOLES = [
        vector(-1.6351, 1.6351) * inch,
        vector(-4.775, 1.6351) * inch,
        vector(-3.4018, 1.9953) * inch,
        vector(-3.2547, 3.4018) * inch,
        vector(-1.8482, 3.2547) * inch,
        vector(-4.775, 5.8511) * inch,
        vector(-1.225, 7.8) * inch
    ];

/**
 * Builds SDS's MK4n, as one part, both motors hanging along one leg of the frame.
 * @param definition {{
 *      @field moduleType {SdsMk4nType}
 *      @field driveMotor {BlockMotorType}
 *      @field drivePowerpoleBoard {boolean}
 *      @field steerMotor {BlockMotorType}
 *      @field steerPowerpoleBoard {boolean}
 *      @field lPlate {SdsLPlate}
 *      @field lPlateSpacing {ValueWithUnits} : @requiredif {`lPlate` is `CUSTOM`.}
 *      @field wheelAngle {ValueWithUnits} : From X to the way the wheel rolls.
 * }}
 */
export function buildSdsMk4n(context is Context, id is Id, definition is map)
{
    const mirrored = definition.moduleType == SdsMk4nType.B;
    const placePoint = function(point is Vector) returns Vector
        {
            return mirrored ? mirrorPoint(point) : point;
        };
    const placeOutline = function(outline is array) returns array
        {
            return mirrored ? mirrorOutline(outline) : outline;
        };

    // 1. The plate on the frame's corner, blended into the housing's far side
    const frameHoles = buildSdsFramePlate(context, id + "framePlate", ORIGIN, { "center" : CENTER, "stepLength" : STEP_LENGTH, "cornerHole" : false });
    const blendCenter = vector(FAR_X - LEG_BLEND_RADIUS, SDS_LEG_WIDTH + LEG_BLEND_RADIUS);
    const blend = [
            vector(FAR_X, blendCenter[1]),
            arcTo(blendCenter, vector(blendCenter[0], SDS_LEG_WIDTH)),
            vector(FAR_CORNER_CENTER[0], SDS_LEG_WIDTH),
            vector(FAR_CORNER_CENTER[0], blendCenter[1])
        ];
    extrudeOutline(context, id + "blend", ORIGIN, placeOutline(blend), -SDS_STEP_DEPTH, SDS_PLATE_THICKNESS);

    // 2. The housing, reaching over both motors, with its bearing, belt and encoder
    const insideStart = CENTER + vector(INSIDE_CORNER_RADIUS, 0 * meter);
    const farSide = [
            vector(FAR_X, FAR_CORNER_CENTER[1]),
            arcTo(FAR_CORNER_CENTER, FAR_CORNER_CENTER - vector(0 * meter, FAR_CORNER_RADIUS)),
            mirrorPoint(insideStart),
            arcTo(CENTER, insideStart)
        ];
    const between = normalize(STEER_MOTOR.center - DRIVE_MOTOR.center);
    const outward = vector(-between[1], between[0]) * MOTOR_HOUSING_RADIUS;
    const upper = concatenateArrays([
                [
                    vector(insideStart[0], STEER_MOTOR.center[1]),
                    arcTo(STEER_MOTOR.center, STEER_MOTOR.center + outward),
                    DRIVE_MOTOR.center + outward,
                    arcTo(DRIVE_MOTOR.center, vector(FAR_X, DRIVE_MOTOR.center[1]))
                ],
                farSide
            ]);
    extrudeOutline(context, id + "housing" + "lower", ORIGIN, placeOutline(concatenateArrays([LOWER_CORNERS, farSide])), -SDS_STEP_DEPTH, MOTOR_FACE);
    extrudeOutline(context, id + "housing" + "upper", ORIGIN, placeOutline(upper), MOTOR_FACE, TOP);
    uniteSolids(context, id + "uniteHousing", solidsOf(id + "housing"));
    cutSdsTopScrews(context, id + "topScrews", solidsOf(id + "housing"), ORIGIN, mapArray(TOP_SCREWS, placePoint), TOP);
    extrudeCylinders(context, id + "topHoles", ORIGIN, mapArray(TOP_HOLES, placePoint), SDS_FRAME_HOLE_RADIUS, TOP - TOP_PLATE_THICKNESS, TOP);
    subtractSolids(context, id + "cutTopHoles", solidsOf(id + "housing"), id + "topHoles");
    extrudeCylinders(context, id + "bearing", ORIGIN, [CENTER], BEARING_RADIUS, SDS_PLATE_THICKNESS, BEARING_TOP);
    extrudeOutline(context, id + "beltCover", ORIGIN, placeOutline(BELT_COVER), SDS_PLATE_THICKNESS, BEARING_TOP);
    extrudeCylinders(context, id + "steerGear", ORIGIN, [placePoint(STEER_GEAR.center)], STEER_GEAR.radius, STEER_GEAR.bottom, STEER_GEAR.top);
    buildSdsEncoder(context, id + "encoder", ORIGIN, CENTER, TOP);

    // 3. The motors, the wheel, and what's under the frame
    buildSdsMotor(context, id + "driveMotor", ORIGIN, {
                "motor" : definition.driveMotor,
                "powerpoleBoard" : definition.drivePowerpoleBoard,
                "center" : placePoint(DRIVE_MOTOR.center),
                "height" : MOTOR_FACE,
                "upright" : false,
                "bump" : placePoint(DRIVE_MOTOR.bump)
            });
    buildSdsMotor(context, id + "steerMotor", ORIGIN, {
                "motor" : definition.steerMotor,
                "powerpoleBoard" : definition.steerPowerpoleBoard,
                "center" : placePoint(STEER_MOTOR.center),
                "height" : MOTOR_FACE,
                "upright" : false,
                "bump" : placePoint(STEER_MOTOR.bump)
            });
    buildSdsWheel(context, id + "wheel", ORIGIN, CENTER, definition.wheelAngle);
    const accessoryHoles = buildSdsAccessories(context, id + "accessories", {
                "origin" : ORIGIN,
                "lPlate" : definition.lPlate,
                "customSpacing" : definition.lPlateSpacing
            });
    finishSdsModule(context, id, ORIGIN, { "name" : "MK4n Swerve Module", "url" : "https://www.swervedrivespecialties.com/products/mk4n-swerve-module" }, concatenateArrays([[frameHoles, { "holes" : verticalHoles(ORIGIN, mapArray(TOP_HOLES, placePoint), TOP - TOP_PLATE_THICKNESS, TOP), "spec" : TAPPED_HOLE_10_32 }], accessoryHoles]));
}
