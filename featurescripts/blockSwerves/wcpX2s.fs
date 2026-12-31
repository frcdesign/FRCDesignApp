FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "blockSwerves/blockSwerveTables.gen.fs", version : "");
import(path : "blockSwerves/turnWheel.fs", version : "");
import(path : "blockSwerves/wcpShapes.fs", version : "");

/**
 * WCP's Swerve X2S and X2St, drawn left handed, about the swerve's axis with the floor at 0. The frame is at +X and -Y,
 * its tubes between the module's two plates.
 */

const CENTER = vector(0, 0) * inch;
const BOTTOM = 3.125 * inch;
const FRAME_BOTTOM = 3.375 * inch;
const FRAME_TOP = 5.375 * inch;
const TOP = 5.625 * inch;

const CORNER_CENTER = vector(1.875, -1.875) * inch;
const PLATE_CORNER = [vector(-3.75, -2) * inch, vector(1.875, -2) * inch, arcTo(CORNER_CENTER, vector(2, -1.875) * inch)];
const PLATE_LEGS = concatenateArrays([PLATE_CORNER, [vector(2, 3.75) * inch, vector(1, 3.75) * inch]]);
const FAR_LEG = [vector(-2.5, -1) * inch, vector(-3.75, -1) * inch];
// Between the plates, the frame's tubes end against it
const HOUSING_CORNER = [vector(-2, -2) * inch, vector(1.875, -2) * inch, arcTo(CORNER_CENTER, vector(2, -1.875) * inch), vector(2, 2) * inch, vector(1, 2) * inch];
const HOUSING_FINISH = [vector(-2.5, -0.1334) * inch, vector(-2, -0.9663) * inch];

const X2S_STEER_MOTOR = vector(-1.6319, 1.6319) * inch;
// Round the X2S's steer motor, whose center it's drawn about
const X2S_FAR_CORNER = [vector(1, 2.5) * inch, vector(-1.6319, 2.5) * inch, arcTo(X2S_STEER_MOTOR, vector(-2.5, 1.6319) * inch)];
// The corner cut out of the housing for an X2St's steer motor, which an X2S's has too
const NOTCH_CENTER = vector(-1.6339, 2.364) * inch;
const NOTCH = [
        vector(-0.7525, 3) * inch,
        vector(-0.7525, 2.2751) * inch,
        arcTo(NOTCH_CENTER, vector(-1.6339, 1.4782) * inch),
        vector(-3, 1.4782) * inch,
        vector(-3, 3) * inch
    ];
const NOTCH_TOP = 5 * inch;
// The top plate's opening round the X2S's motors, which stand below it
const POCKET = [
        vector(-0.7538, 3) * inch,
        vector(-0.7538, 1.9299) * inch,
        vector(-0.5, 1.9299) * inch,
        vector(-0.5, 1.375) * inch,
        vector(1.2656, 1.375) * inch,
        vector(1.2656, 0) * inch,
        arcTo(CENTER, vector(0, -1.2656) * inch),
        vector(-1.312, -1.2656) * inch,
        vector(-1.312, -0.7268) * inch,
        vector(-3, -0.7268) * inch,
        vector(-3, 3) * inch
    ];

// The X2St's motors hang from its deck, under a belt cover
const X2ST_DRIVE_MOTOR = vector(-0.177, 3.834) * inch;
const X2ST_DRIVE_RADIUS = 30 * millimeter;
const X2ST_STEER_RADIUS = 0.8661 * inch;
const X2ST_DECK_BOTTOM = 4.4313 * inch;
const X2ST_STEER_HEIGHT = 4.3063 * inch;
// Its shaft ends inside the housing, below its encoder
const X2ST_STEER_SHAFT_TOP = 5.375 * inch;
const X2ST_STEER_SPACER_DIAMETER = 1.7 * inch;
const X2ST_COVER_RADIUS = 0.786 * inch;
const X2ST_COVER_HEIGHT = 0.375 * inch;
const X2ST_NUT_WIDTH = 0.375 * inch;
const X2ST_NUT_DEPTH = 0.125 * inch;
const X2ST_ENCODER_DIAMETER = 0.84 * inch;
const X2ST_ENCODER_SCREWS = [vector(-1.455, 2.836) * inch, vector(-1.812, 1.896) * inch];
const X2ST_ENCODER_SCREW_DIAMETER = 0.37 * inch;
const X2ST_ENCODER_DEPTH = 0.05 * inch;

const LEG_HOLES = [
        vector(1.5, 2.5) * inch,
        vector(1.5, 3) * inch,
        vector(1.5, 3.5) * inch,
        vector(-2.5, -1.5) * inch,
        vector(-3, -1.5) * inch,
        vector(-3.5, -1.5) * inch
    ];
const TAPS = [
        vector(1.5, -1.5) * inch,
        vector(1.5, 1.5) * inch,
        vector(1.5, 0.5) * inch,
        vector(1.5, -0.5) * inch,
        vector(-1.5, -1.5) * inch,
        vector(-0.5, -1.5) * inch,
        vector(0.5, -1.5) * inch
    ];
// Not on the taps' 1 in pitch, so not for a team's own parts
const CORNER_TAPS = [vector(1.6414, -1.029) * inch, vector(1.029, -1.6414) * inch];
const TAP_DEPTH = 0.625 * inch;

// The lower support's plate, on a spacer
const SUPPORT_BOTTOM = 0.875 * inch;
const SUPPORT_TOP = 1.125 * inch;
const SUPPORT_ARC_CENTER = vector(-0.875, 0.875) * inch;
const SUPPORT_WHEEL_HOLE_DIAMETER = 3.75 * inch;
const SUPPORT_SPACER = vector(1.75, -1.75) * inch;
const SUPPORT_SPACER_DIAMETER = 0.375 * inch;

// The wheel, on its hubs, and its fork
const AXLE_DIRECTION = vector(1, -1) / sqrt(2);
const AXLE_HEIGHT = 1.75 * inch;
const WHEEL_DIAMETER = 3.5 * inch;
const WHEEL_WIDTH = 1.75 * inch;
const HUB_DIAMETER = 3.124 * inch;
const FORK_INNER = 0.9341 * inch;
const FORK_OUTER = 1.5 * inch;
const FORK_HALF_WIDTH = 1.1875 * inch;
const FORK_BRIDGE_BOTTOM = 3.0354 * inch;
const FORK_CORNER_RADIUS = 0.25 * inch;
const FORK_CORNER_HEIGHT = 2.6875 * inch;

/**
 * Builds a Swerve X2S or X2St, as one part.
 * @param definition {{
 *      @field style {WcpX2sStyle}
 *      @field driveMotor {BlockMotorType}
 *      @field steerMotor {BlockMotorType}
 *      @field mounting {WcpX2sMounting} : Whether it has a support plate below the frame.
 *      @field wheelAngle {ValueWithUnits} : From X to the way the wheel rolls.
 * }}
 */
export function buildWcpX2s(context is Context, id is Id, definition is map)
{
    const isX2st = definition.style == WcpX2sStyle.X2ST_LEFT || definition.style == WcpX2sStyle.X2ST_RIGHT;
    const isRight = definition.style == WcpX2sStyle.X2S_RIGHT || definition.style == WcpX2sStyle.X2ST_RIGHT;
    const frame = moduleFrame({ "mirrored" : isRight });
    const housingTop = isX2st ? X2ST_DECK_BOTTOM : FRAME_TOP;

    // 1. The plates and housing
    const housing = concatenateArrays([HOUSING_CORNER, X2S_FAR_CORNER, HOUSING_FINISH]);
    extrudeOutline(context, id + "bottom", frame, concatenateArrays([PLATE_LEGS, X2S_FAR_CORNER, FAR_LEG]), BOTTOM, FRAME_BOTTOM);
    extrudeOutline(context, id + "housing", frame, housing, BOTTOM, housingTop);
    uniteAll(context, id, "uniteHousing");
    const body = qCreatedBy(id + "bottom", EntityType.BODY);
    subtract(context, id + "cutNotch", body, extrudeOutline(context, id + "notch", frame, NOTCH, BOTTOM, isX2st ? housingTop : NOTCH_TOP));
    if (isX2st)
    {
        buildX2stDeck(context, id + "deck", frame);
    }
    else
    {
        const top = extrudeOutline(context, id + "top", frame, concatenateArrays([PLATE_LEGS, X2S_FAR_CORNER, FAR_LEG]), FRAME_TOP, TOP);
        subtract(context, id + "cutPocket", top, extrudeOutline(context, id + "pocket", frame, POCKET, FRAME_TOP, TOP));
    }
    uniteAll(context, id, "uniteTop");
    cutHoles(context, id + "legHoles", frame, body, LEG_HOLES, WCP_CLEARANCE_DIAMETER, BOTTOM, TOP);
    cutHoles(context, id + "taps", frame, body, concatenateArrays([TAPS, CORNER_TAPS]), WCP_TAP_DIAMETER, TOP - TAP_DEPTH, TOP);
    if (isX2st)
    {
        cutX2stDetails(context, id + "details", frame, body);
    }
    var frameHoles = concatenateArrays([
            holesThrough(frame, LEG_HOLES, BOTTOM, FRAME_BOTTOM),
            holesThrough(frame, LEG_HOLES, FRAME_TOP, isX2st ? TOP - X2ST_NUT_DEPTH : TOP)
        ]);
    if (definition.mounting == WcpX2sMounting.LOWER_SUPPORT)
    {
        frameHoles = concatenateArrays([frameHoles, holesThrough(frame, LEG_HOLES, SUPPORT_BOTTOM, SUPPORT_TOP)]);
        buildSupport(context, id + "support", frame);
    }

    // 2. Its swerve and motors
    buildSwerve(context, id + "swerve", frame, definition.wheelAngle);
    addMotor(context, id + "drive", frame, {
                "motorType" : definition.driveMotor,
                "center" : isX2st ? X2ST_DRIVE_MOTOR : CENTER,
                "height" : isX2st ? X2ST_DECK_BOTTOM : FRAME_TOP,
                "shaftUp" : isX2st,
                "bump" : vector(-1, 0)
            });
    addMotor(context, id + "steer", frame, {
                "motorType" : definition.steerMotor,
                "center" : isX2st ? NOTCH_CENTER : X2S_STEER_MOTOR,
                "height" : isX2st ? X2ST_STEER_HEIGHT : FRAME_TOP,
                "shaftUp" : isX2st,
                "bump" : isX2st ? vector(-0.15, 0.989) : vector(0, -1),
                "shaftTop" : isX2st ? X2ST_STEER_SHAFT_TOP : undefined
            });
    uniteAll(context, id, "unite");

    finishModule(context, id, frame, {
                "name" : { WcpX2sStyle.X2S_LEFT : "Swerve X2S Left Module",
                            WcpX2sStyle.X2S_RIGHT : "Swerve X2S Right Module",
                            WcpX2sStyle.X2ST_LEFT : "Swerve X2St Left Module",
                            WcpX2sStyle.X2ST_RIGHT : "Swerve X2St Right Module" }[definition.style],
                "url" : isX2st ? "https://wcproducts.com/products/swerve-x2st" : "https://wcproducts.com/products/swerve-x2-s",
                "mount" : { "point" : LEG_HOLES[1], "height" : FRAME_BOTTOM, "normal" : Z_DIRECTION },
                "holeGroups" : [
                        { "holes" : frameHoles, "spec" : WCP_CLEARANCE_HOLE },
                        { "holes" : holesDownFrom(frame, TAPS, TOP, TAP_DEPTH), "spec" : TAPPED_HOLE_10_32 }
                    ]
            });
}

/** The X2St's top, from a leg round both motors: its outline from the frame's `end` of that leg. */
export function x2stFarSide(end is Vector) returns array
{
    const start = X2ST_DRIVE_MOTOR + vector(X2ST_DRIVE_RADIUS, 0 * inch);
    const outward = tangentDirection(X2ST_DRIVE_MOTOR, X2ST_DRIVE_RADIUS, NOTCH_CENTER, X2ST_STEER_RADIUS);
    const middle = normalize(vector(1, 0) + outward);
    return [
            vector(start[0], end[1]),
            start,
            arcTo(X2ST_DRIVE_MOTOR, X2ST_DRIVE_MOTOR + middle * X2ST_DRIVE_RADIUS),
            arcTo(X2ST_DRIVE_MOTOR, X2ST_DRIVE_MOTOR + outward * X2ST_DRIVE_RADIUS),
            NOTCH_CENTER + outward * X2ST_STEER_RADIUS,
            arcTo(NOTCH_CENTER, NOTCH_CENTER - vector(X2ST_STEER_RADIUS, 0 * inch))
        ];
}

function buildX2stDeck(context is Context, id is Id, frame is map)
{
    const deckStart = subArray(HOUSING_CORNER, 0, size(HOUSING_CORNER) - 1);
    const topStart = subArray(PLATE_LEGS, 0, size(PLATE_LEGS) - 1);
    extrudeOutline(context, id + "deck", frame, concatenateArrays([deckStart, x2stFarSide(vector(2, 2) * inch), HOUSING_FINISH]), X2ST_DECK_BOTTOM, FRAME_TOP);
    extrudeOutline(context, id + "top", frame, concatenateArrays([topStart, x2stFarSide(vector(2, 3.75) * inch), FAR_LEG]), FRAME_TOP, TOP);
    extrudeCylinders(context, id + "steerSpacer", frame, [NOTCH_CENTER], X2ST_STEER_SPACER_DIAMETER, X2ST_STEER_HEIGHT, X2ST_DECK_BOTTOM);

    const across = tangentDirection(CENTER, X2ST_COVER_RADIUS, X2ST_DRIVE_MOTOR, X2ST_COVER_RADIUS) * X2ST_COVER_RADIUS;
    const along = normalize(X2ST_DRIVE_MOTOR) * X2ST_COVER_RADIUS;
    extrudeOutline(context, id + "cover", frame, [
                across,
                X2ST_DRIVE_MOTOR + across,
                arcTo(X2ST_DRIVE_MOTOR, X2ST_DRIVE_MOTOR + along),
                arcTo(X2ST_DRIVE_MOTOR, X2ST_DRIVE_MOTOR - across),
                -across,
                arcTo(CENTER, -along),
                arcTo(CENTER, across)
            ], TOP, TOP + X2ST_COVER_HEIGHT);
}

function cutX2stDetails(context is Context, id is Id, frame is map, body is Query)
{
    for (var i, hole in LEG_HOLES)
    {
        const corners = mapArray([0, 60, 120, 180, 240, 300], angle => hole + X2ST_NUT_WIDTH / sqrt(3) * vector(cos(angle * degree), sin(angle * degree)));
        subtract(context, id + ("cutNut" ~ i), body, extrudeOutline(context, id + ("nut" ~ i), frame, corners, TOP - X2ST_NUT_DEPTH, TOP));
    }
    cutHoles(context, id + "encoder", frame, body, [NOTCH_CENTER], X2ST_ENCODER_DIAMETER, TOP - X2ST_ENCODER_DEPTH, TOP);
    cutHoles(context, id + "encoderScrews", frame, body, X2ST_ENCODER_SCREWS, X2ST_ENCODER_SCREW_DIAMETER, TOP - X2ST_ENCODER_DEPTH, TOP);
}

function buildSupport(context is Context, id is Id, frame is map)
{
    const outline = concatenateArrays([PLATE_LEGS, [
                    vector(1, 2.5) * inch,
                    vector(SUPPORT_ARC_CENTER[0], 2.5 * inch),
                    arcTo(SUPPORT_ARC_CENTER, vector(-2.5 * inch, SUPPORT_ARC_CENTER[1]))
                ], FAR_LEG]);
    const plate = extrudeOutline(context, id + "plate", frame, outline, SUPPORT_BOTTOM, SUPPORT_TOP);
    cutHoles(context, id + "wheelHole", frame, plate, [CENTER], SUPPORT_WHEEL_HOLE_DIAMETER, SUPPORT_BOTTOM, SUPPORT_TOP);
    cutHoles(context, id + "holes", frame, plate, LEG_HOLES, WCP_CLEARANCE_DIAMETER, SUPPORT_BOTTOM, SUPPORT_TOP);
    extrudeCylinders(context, id + "spacer", frame, [SUPPORT_SPACER], SUPPORT_SPACER_DIAMETER, SUPPORT_TOP, BOTTOM);
}

function buildSwerve(context is Context, id is Id, frame is map, angle is ValueWithUnits)
{
    const slant = vector(1, -1) / sqrt(2) * FORK_CORNER_RADIUS;
    const cornerX = FORK_HALF_WIDTH - FORK_CORNER_RADIUS;
    for (var i, side in [1, -1])
    {
        extrudeSketch(context, id + ("arm" ~ i), axlePlane(frame, CENTER, AXLE_DIRECTION * side, FORK_INNER), FORK_OUTER - FORK_INNER, function(sketch)
            {
                for (var name, half in { "right" : 1, "left" : -1 })
                {
                    const flip = point => vector(half * point[0], point[1]);
                    const corner = vector(cornerX, FORK_CORNER_HEIGHT);
                    const edge = vector(FORK_HALF_WIDTH, FORK_CORNER_HEIGHT);
                    const slantStart = corner + slant;
                    const slantEnd = vector(0 * inch, AXLE_HEIGHT) + slant;
                    skLineSegment(sketch, name ~ "Edge", { "start" : flip(vector(FORK_HALF_WIDTH, FRAME_BOTTOM)), "end" : flip(edge) });
                    skArc(sketch, name ~ "Corner", {
                                "start" : flip(edge),
                                "mid" : flip(corner + FORK_CORNER_RADIUS * vector(cos(22.5 * degree), -sin(22.5 * degree))),
                                "end" : flip(slantStart)
                            });
                    skLineSegment(sketch, name ~ "Slant", { "start" : flip(slantStart), "end" : flip(slantEnd) });
                }
                skArc(sketch, "tip", {
                            "start" : vector(slant[0], AXLE_HEIGHT + slant[1]),
                            "mid" : vector(0 * inch, AXLE_HEIGHT - FORK_CORNER_RADIUS),
                            "end" : vector(-slant[0], AXLE_HEIGHT + slant[1])
                        });
                skLineSegment(sketch, "top", { "start" : vector(-FORK_HALF_WIDTH, FRAME_BOTTOM), "end" : vector(FORK_HALF_WIDTH, FRAME_BOTTOM) });
            });
    }
    extrudeSketch(context, id + "bridge", axlePlane(frame, CENTER, AXLE_DIRECTION, -FORK_INNER), 2 * FORK_INNER, function(sketch)
        {
            skRectangle(sketch, "bridge", { "firstCorner" : vector(-FORK_HALF_WIDTH, FORK_BRIDGE_BOTTOM), "secondCorner" : vector(FORK_HALF_WIDTH, FRAME_BOTTOM) });
        });
    for (var name, sizes in { "wheel" : [WHEEL_DIAMETER, WHEEL_WIDTH], "hubs" : [HUB_DIAMETER, 2 * FORK_INNER] })
    {
        extrudeSketch(context, id + name, axlePlane(frame, CENTER, AXLE_DIRECTION, -sizes[1] / 2), sizes[1], function(sketch)
            {
                skCircle(sketch, name, { "center" : vector(0 * inch, AXLE_HEIGHT), "radius" : sizes[0] / 2 });
            });
    }
    turnWheel(context, id + "turn", solidsOf(id), axlePlane(frame, CENTER, AXLE_DIRECTION, 0 * inch).origin, angle - 45 * degree);
}
