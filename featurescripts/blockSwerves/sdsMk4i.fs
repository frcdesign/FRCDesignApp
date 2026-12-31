FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "blockSwerves/sdsShapes.fs", version : "");
import(path : "blockSwerves/sdsAccessories.fs", version : "");

// The module's frame corner, from the world origin: the origin is on top of its plate
const ORIGIN = vector(0, 0, -0.1875) * inch;

const CENTER = vector(-2.625, 2.625) * inch;
const STEP_LENGTH = 4.1875 * inch;

// The motor along each of the plate's legs. The one that steers is along Y
const Y_LEG_MOTOR = vector(-2.225, 6.25) * inch;
const X_LEG_MOTOR = mirrorPoint(Y_LEG_MOTOR);
// Radius of the top plate over each motor, and of the clearance round it below
const MOTOR_HOUSING_RADIUS = 1.225 * inch;
// Just inside the top plate's, so their sides don't coincide
const OVER_MOTOR_RADIUS = 1.2 * inch;
const MOTOR_FACE = 0.9375 * inch;

const TOP = 2.3125 * inch;
const INSIDE_CORNER_RADIUS = 1.625 * inch;
// Where the housing's sides below the top plate meet the motors' circles, and its corner between them
const Y_LEG_SIDE = { "start" : vector(-1.102, 5.7605) * inch, "end" : vector(-2.9574, 5.268) * inch };
const X_LEG_SIDE = { "start" : vector(-5.4525, 3.1549) * inch, "end" : vector(-5.7605, 1.102) * inch };
const HOUSING_CORNER = vector(-5.0578, 5.0762) * inch;
const HOUSING_LEG_LENGTH = 5.75 * inch;

const BEARING_RADIUS = 1.9258 * inch;
const BEARING_TOP = 0.8604 * inch;

const TOP_SCREWS = [
        vector(-1.285, 4.5) * inch,
        vector(-1.359, 5.75) * inch,
        vector(-1.359, 6.75) * inch,
        vector(-1.725, 7.116) * inch,
        vector(-2.225, 7.25) * inch,
        vector(-3.091, 6.75) * inch
    ];
const TOP_CORNER_SCREW = vector(-4.9022, 4.9022) * inch;

/**
 * Builds SDS's MK4i, as one part, both motors hanging beside its wheel.
 * @param definition {{
 *      @field driveMotor {BlockMotorType}
 *      @field drivePowerpoleBoard {boolean}
 *      @field steerMotor {BlockMotorType}
 *      @field steerPowerpoleBoard {boolean}
 *      @field lPlate {SdsLPlate}
 *      @field lPlateSpacing {ValueWithUnits} : @requiredif {`lPlate` is `CUSTOM`.}
 *      @field wheelAngle {ValueWithUnits} : From X to the way the wheel rolls.
 * }}
 */
export function buildSdsMk4i(context is Context, id is Id, definition is map)
{
    // 1. The plate on the frame's corner
    const frameHoles = buildSdsFramePlate(context, id + "framePlate", ORIGIN, { "center" : CENTER, "stepLength" : STEP_LENGTH, "cornerHole" : true });

    // 2. The housing, its top plate reaching over both motors, with its bearing and encoder
    const insideStart = CENTER + vector(INSIDE_CORNER_RADIUS, 0 * meter);

    const outward = vector(-1, 1) / sqrt(2) * MOTOR_HOUSING_RADIUS;
    // Below their mounting faces the housing goes round the motors, and above, across to the cylinders over them
    const lower = housingOutline(insideStart, arcTo(Y_LEG_MOTOR, Y_LEG_SIDE.end), arcTo(X_LEG_MOTOR, X_LEG_SIDE.end));
    const middle = housingOutline(insideStart, Y_LEG_SIDE.end, X_LEG_SIDE.end);
    const upper = [
            insideStart,
            vector(insideStart[0], Y_LEG_MOTOR[1]),
            arcTo(Y_LEG_MOTOR, Y_LEG_MOTOR + outward)
        ];
    extrudeOutline(context, id + "housing" + "lower", ORIGIN, lower, -SDS_STEP_DEPTH, MOTOR_FACE);
    extrudeOutline(context, id + "housing" + "middle", ORIGIN, middle, MOTOR_FACE, TOP - TOP_PLATE_THICKNESS);
    extrudeOutline(context, id + "housing" + "top", ORIGIN, symmetricOutline(upper, { "close" : { "center" : CENTER } }), TOP - TOP_PLATE_THICKNESS, TOP);
    extrudeCylinders(context, id + "housing" + "overMotors", ORIGIN, [Y_LEG_MOTOR, X_LEG_MOTOR], OVER_MOTOR_RADIUS, MOTOR_FACE, TOP - TOP_PLATE_THICKNESS);
    uniteSolids(context, id + "uniteHousing", solidsOf(id + "housing"));
    cutSdsTopScrews(context, id + "topScrews", solidsOf(id + "housing"), ORIGIN, append(withMirrored(TOP_SCREWS), TOP_CORNER_SCREW), TOP);
    extrudeCylinders(context, id + "bearing", ORIGIN, [CENTER], BEARING_RADIUS, SDS_PLATE_THICKNESS, BEARING_TOP);
    buildSdsEncoder(context, id + "encoder", ORIGIN, CENTER, TOP);

    // 3. The motors, the wheel, and what's on the frame
    buildSdsMotor(context, id + "driveMotor", ORIGIN, {
                "motor" : definition.driveMotor,
                "powerpoleBoard" : definition.drivePowerpoleBoard,
                "center" : X_LEG_MOTOR,
                "height" : MOTOR_FACE,
                "upright" : false,
                "bump" : vector(0, 1)
            });
    buildSdsMotor(context, id + "steerMotor", ORIGIN, {
                "motor" : definition.steerMotor,
                "powerpoleBoard" : definition.steerPowerpoleBoard,
                "center" : Y_LEG_MOTOR,
                "height" : MOTOR_FACE,
                "upright" : false,
                "bump" : vector(-1, 0)
            });
    buildSdsWheel(context, id + "wheel", ORIGIN, CENTER, definition.wheelAngle);
    const accessoryHoles = buildSdsAccessories(context, id + "accessories", {
                "origin" : ORIGIN,
                "lPlate" : definition.lPlate,
                "customSpacing" : definition.lPlateSpacing
            });
    finishSdsModule(context, id, ORIGIN, { "name" : "MK4i Swerve Module", "url" : "https://www.swervedrivespecialties.com/products/mk4i-swerve-module" }, concatenateArrays([[frameHoles], accessoryHoles]));
}

// The housing's outline below the top plate, its side by each motor an arc or straight
function housingOutline(insideStart is Vector, yLegSide, xLegSide) returns array
{
    const legEnd = vector(-SDS_LEG_WIDTH, HOUSING_LEG_LENGTH);
    return [
            insideStart,
            legEnd,
            Y_LEG_SIDE.start,
            yLegSide,
            HOUSING_CORNER,
            X_LEG_SIDE.start,
            xLegSide,
            mirrorPoint(legEnd),
            mirrorPoint(insideStart),
            arcTo(CENTER, insideStart)
        ];
}
