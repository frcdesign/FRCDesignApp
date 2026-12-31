FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "blockSwerves/blockSwerveTables.gen.fs", version : "");
import(path : "blockSwerves/turnWheel.fs", version : "");
import(path : "blockSwerves/wcpShapes.fs", version : "");

/**
 * WCP's Swerve X2 family: the X2, its motors above, and the X2i, X2t and X2c, their motors hanging beside the module.
 *
 * They're drawn from the outside corner of the X2's plate, where it sits on the frame: the module is at -X and +Y, and
 * the frame is below. A side is the half of an outline by +Y, from the frame's corner outward; the other half is its
 * mirror image across y = -x. Lefts are the mirror images of rights.
 */

const CENTER = vector(-2.5, 2.5) * inch;
const PLATE_THICKNESS = 0.25 * inch;
const HOUSING_TOP = 2.25 * inch;
// The module's corner away from the frame, and the one by the frame's end of a side
const CORNER = vector(-4.8125, 4.8125) * inch;
const SIDE_CORNER = vector(-1.25, 4.8125) * inch;
const CORNER_DIAMETER = 0.375 * inch;

// Hanging motors: the first is beside a side, and housings are cut back round it
const FIRST_MOTOR = vector(-2.25, 6) * inch;
const RELIEF_RADIUS = 1.21875 * inch;
const X2T_SECOND_MOTOR = vector(-3.8125, 7.8125) * inch;
const X2C_SECOND_MOTOR = vector(-4.3125, 6.03) * inch;
const MOTOR_DECK_RADIUS = 1.1875 * inch;
const X44_DECK_RADIUS = 0.875 * inch;
const DECK_BOTTOM = 1.25 * inch;
const DECK_TOP = 1.5 * inch;
// Short of the motors: the offline evaluator can't join a round one to a deck with holes through it
const DECK_HOLE_DEPTH = 0.2 * inch;
const GEAR_CENTER = vector(-2.6, 4.895) * inch;
const GEAR_DIAMETER = 1.88 * inch;
const GEAR_TOP = 2 * inch;
const HANGING_PINION = { "offset" : 0.25 * inch, "teeth" : 12, "length" : 0.75 * inch };

// Standing motors, on square pads
const STANDING_MOTOR_HEIGHT = 2.875 * inch;
const DRIVE_MOTOR = vector(-1.3312, 1.3312) * inch;
const STEER_MOTOR = vector(-3.7728, 3.7728) * inch;
const PAD_HALF_WIDTH = 1.204 * inch;
const PAD_CORNER_RADIUS = 0.1875 * inch;

const SCREW_HEAD_DIAMETER = 0.361 * inch;
const SCREW_HEAD_HEIGHT = 0.1 * inch;
const TAP_DEPTH = 0.25 * inch;

// The plate, over the frame's corner or its tube
const PLATE_LEG = [
        vector(0, 0.25) * inch,
        vector(0, 6.75) * inch,
        vector(-1, 6.75) * inch,
        vector(-1, 6.25) * inch,
        arcTo(vector(-3.2344, 6.25) * inch, pointOnCircle(FIRST_MOTOR, RELIEF_RADIUS, vector(-1.0688, 5.7001) * inch)),
        arcTo(FIRST_MOTOR, pointOnCircle(FIRST_MOTOR, RELIEF_RADIUS, vector(-1.5533, 5) * inch))
    ];
const PLATE_LEG_CORNER = vector(-0.25, 0.25) * inch;
const PLATE_HOLES = [vector(-0.5, 4.5) * inch, vector(-0.5, 5) * inch, vector(-0.5, 5.5) * inch, vector(-0.5, 6) * inch, vector(-0.5, 6.5) * inch];
const TUBE_OFFSET = vector(-0.5, 0.5) * inch;
const TUBE_PLATE_END = [vector(0.75, 1.4) * inch, vector(0.75, 3.622) * inch, vector(-0.628, 5) * inch];
const TUBE_PLATE_HOLES = [vector(0.5, 1.5) * inch, vector(0.5, 2) * inch, vector(0.5, 2.5) * inch, vector(0.5, 3) * inch, vector(0.5, 3.5) * inch];
// A hanging module's housing, round the frame's corner: the start of a side, and the end of its outline
const HOUSING_START = [
        vector(-0.25, 0.5) * inch,
        vector(-0.25, 4.25) * inch,
        vector(-1.0625, 4.25) * inch,
        vector(-1.0625, 4.8125) * inch
    ];
const HOUSING_FINISH = [
        vector(-4.8125, 1.0625) * inch,
        vector(-4.25, 1.0625) * inch,
        vector(-4.25, 0.25) * inch,
        vector(-0.5, 0.25) * inch,
        arcTo(vector(-0.5, 0.5) * inch, vector(-0.25, 0.5) * inch)
    ];
// A side's end, straight, or cut back round the first hanging motor
const STRAIGHT_END = [vector(-4.8125, 5) * inch];
const RELIEVED_END = [
        arcTo(FIRST_MOTOR, pointOnCircle(FIRST_MOTOR, RELIEF_RADIUS, vector(-2.5401, 4.8163) * inch)),
        vector(-3.2899, 5) * inch,
        vector(-4.8125, 5) * inch
    ];
const RELIEF_START = pointOnCircle(FIRST_MOTOR, RELIEF_RADIUS, vector(-1.9339, 4.823) * inch);

/** How far the support plate can be below the plate. */
export const WCP_X2_PLATE_OFFSET_BOUNDS = { (inch) : [0, 2, 12], (millimeter) : 50 } as LengthBoundSpec;
// The support plate below the frame, on a hex spacer and a round one
// Keeps it off the plate at an offset of 0, as the offline evaluator can't join them
const SUPPORT_CLEARANCE = 0.005 * inch;
const SUPPORT_THICKNESS = 0.3125 * inch;
const SUPPORT_SIDE = [
        vector(0, 0.25) * inch,
        vector(0, 6.75) * inch,
        vector(-0.9537, 6.75) * inch,
        arcTo(vector(-2.9698, 7.6725) * inch, vector(-2.5, 5.5058) * inch),
        pointOnCircle(CORNER, CORNER_DIAMETER / 2, vector(-4.8522, 4.9957) * inch)
    ];
const SUPPORT_WHEEL_HOLE_DIAMETER = 4.6 * inch;
const SUPPORT_HEAD_DIAMETER = 0.38 * inch;
const SUPPORT_HEAD_DEPTH = 0.19 * inch;
const FRAME_CORNER_SCREW = vector(-0.5, 0.5) * inch;
const ROUND_SPACER_DIAMETER = 0.36 * inch;
const HEX_SPACER_WIDTH = 0.375 * inch;

// The X2t's gusset, under its plate, on a post from its deck
const GUSSET_THICKNESS = 0.25 * inch;
const GUSSET_SCREWS = [vector(-4.8125, 6.3125) * inch, vector(-3.3125, 4.8125) * inch, CORNER, vector(-4.8125, 3.3125) * inch];
const GUSSET_OUTLINE = [
        vector(-5, 6.3125) * inch,
        vector(-5, 3.3125) * inch,
        arcTo(vector(-4.8125, 3.3125) * inch, vector(-4.6329, 3.2586) * inch),
        vector(-4.13, 4.09) * inch,
        vector(-3.2586, 4.6402) * inch,
        arcTo(vector(-3.3125, 4.8125) * inch, vector(-3.2586, 4.9848) * inch),
        vector(-4.13, 5.51) * inch,
        vector(-4.6329, 6.3664) * inch,
        arcTo(vector(-4.8125, 6.3125) * inch, vector(-5, 6.3125) * inch)
    ];

// The swerve under it: its wheel, in a fork turned with the module
const AXLE_DIRECTION = vector(1, -1) / sqrt(2);
const AXLE_HEIGHT = -1.75 * inch;
const WHEEL_DIAMETER = 4 * inch;
const WHEEL_WIDTH = 2.125 * inch;
const FORK_DIAMETER = 3.6575 * inch;
const FORK_INNER = 1.0673 * inch;
const FORK_OUTER = 1.7468 * inch;
const FORK_BOSS_RADIUS = 0.375 * inch;
// Half an arm's outline, down from the plate: across the axle, and height
const FORK_SIDE = [vector(1.25, 0.125) * inch, vector(1.25, -0.1562) * inch, vector(0.875, -1.125) * inch, vector(0.3498, -1.885) * inch];

// Its encoder on top, drawn as the X2's: diagonal
const ENCODER_PLATE_THICKNESS = 0.246 * inch;
const ENCODER_HEIGHT = 0.28 * inch;
const ENCODER_DIAMETER = 0.8 * inch;
const ENCODER_SCREWS = [vector(-1.7929, 3.2071) * inch, vector(-3.2071, 1.7929) * inch];
const ENCODER_PLATE = [
        vector(-1.6117, 3.159) * inch,
        vector(-1.7077, 2.7968) * inch,
        vector(-2.0956, 2.2398) * inch,
        vector(-3.1108, 1.632) * inch,
        arcTo(vector(-3.2071, 1.7929) * inch, vector(-3.3737, 1.8789) * inch),
        vector(-2.9449, 2.7092) * inch,
        vector(-2.2109, 3.2902) * inch,
        vector(-1.841, 3.3883) * inch,
        arcTo(vector(-1.7929, 3.2071) * inch, vector(-1.6117, 3.159) * inch)
    ];
const ENCODER_BOARD = [vector(-1.8071, 2.7332) * inch, vector(-2.2667, 3.1928) * inch, vector(-2.7, 2.76) * inch, vector(-2.24, 2.3) * inch];
// The X2 Right's, between its motors
const X2_RIGHT_ENCODER_SCREWS = [vector(-1.7929, 1.7929) * inch, vector(-1.7929, 3.2071) * inch];
const X2_RIGHT_ENCODER_PLATE = [
        vector(-1.6054, 1.7929) * inch,
        vector(-1.6054, 3.2071) * inch,
        arcTo(vector(-1.7929, 3.2071) * inch, vector(-1.8795, 3.3734) * inch),
        vector(-2.777, 2.957) * inch,
        vector(-3.217, 2.55) * inch,
        vector(-1.8905, 1.6328) * inch,
        arcTo(vector(-1.7929, 1.7929) * inch, vector(-1.6054, 1.7929) * inch)
    ];

/**
 * Builds a Swerve X2, X2i, X2t or X2c, as one part.
 * @param definition {{
 *      @field configuration {WcpX2Configuration}
 *      @field mount {WcpX2Mount} : Over the frame's corner, or on its tube, whose center line is then on the origin.
 *      @field bottomSupportPlate {boolean} : Only over a corner.
 *      @field plateOffset {ValueWithUnits} : Between the plate and the support plate.
 *      @field driveMotor {BlockMotorType}
 *      @field steerMotor {BlockMotorType}
 *      @field encoderOrientation {WcpX2EncoderOrientation} : The X2's is diagonal.
 *      @field wheelAngle {ValueWithUnits} : From X to the way the wheel rolls.
 * }}
 */
export function buildWcpX2(context is Context, id is Id, definition is map)
{
    const layout = x2Module(definition.configuration);
    const onTube = definition.mount == WcpX2Mount.TUBE;
    const supported = definition.bottomSupportPlate && !onTube;
    const frame = moduleFrame({ "mirrored" : layout.mirrored, "offset" : onTube ? TUBE_OFFSET : undefined });

    // 1. The plate and housing, with their holes
    const relieved = [layout.hanging, layout.hangingBeside];
    extrudeOutline(context, id + "plate", frame, onTube ? tubePlateOutline(relieved) : plateOutline(relieved), 0 * inch, PLATE_THICKNESS);
    if (layout.hanging)
    {
        buildHangingHousing(context, id, frame, layout);
    }
    else
    {
        buildStandingHousing(context, id, frame, layout);
    }
    uniteAll(context, id, "uniteHousing");
    const body = qCreatedBy(id + "plate", EntityType.BODY);
    const plateHoles = withMirrorImages(onTube ? TUBE_PLATE_HOLES : PLATE_HOLES);
    cutHoles(context, id + "plateHoles", frame, body, plateHoles, WCP_TAP_DIAMETER, 0 * inch, PLATE_THICKNESS);
    const taps = openTaps(layout);
    cutHoles(context, id + "taps", frame, body, taps, WCP_TAP_DIAMETER, HOUSING_TOP - TAP_DEPTH, HOUSING_TOP);

    // 2. What's on the housing and under the plate
    extrudeCylinders(context, id + "screws", frame, layout.screws, SCREW_HEAD_DIAMETER, HOUSING_TOP, HOUSING_TOP + SCREW_HEAD_HEIGHT);
    buildEncoder(context, id + "encoder", frame, layout, definition.encoderOrientation);
    if (layout.gusset)
    {
        const gusset = extrudeOutline(context, id + "gusset", frame, GUSSET_OUTLINE, -GUSSET_THICKNESS, 0 * inch);
        extrudeCylinders(context, id + "gussetPost", frame, [GUSSET_SCREWS[0]], CORNER_DIAMETER, 0 * inch, DECK_BOTTOM);
        cutHoles(context, id + "gussetHoles", frame, gusset, GUSSET_SCREWS, WCP_TAP_DIAMETER, -GUSSET_THICKNESS, 0 * inch);
    }
    var holeGroups = [{
            "holes" : concatenateArrays([holesThrough(frame, plateHoles, 0 * inch, PLATE_THICKNESS), holesDownFrom(frame, taps, HOUSING_TOP, TAP_DEPTH)]),
            "spec" : TAPPED_HOLE_10_32
        }];
    if (supported)
    {
        holeGroups = append(holeGroups, { "holes" : buildSupport(context, id + "support", frame, definition.plateOffset), "spec" : WCP_CLEARANCE_HOLE });
    }

    // 3. Its swerve and motors
    buildSwerve(context, id + "swerve", frame, definition.wheelAngle);
    for (var name, motorType in { "drive" : definition.driveMotor, "steer" : definition.steerMotor })
    {
        addMotor(context, id + name, frame, mergeMaps(layout[name], {
                            "motorType" : motorType,
                            "height" : layout.hanging ? DECK_BOTTOM : STANDING_MOTOR_HEIGHT,
                            "shaftUp" : layout.hanging,
                            "pinion" : layout.hanging ? HANGING_PINION : undefined
                        }));
    }
    uniteAll(context, id, "unite");

    finishModule(context, id, frame, {
                "name" : layout.name,
                "url" : layout.url,
                "mount" : { "point" : onTube ? vector(0.5, 2.5) * inch : vector(-0.5, 5.5) * inch, "height" : 0 * inch, "normal" : -Z_DIRECTION },
                "holeGroups" : holeGroups
            });
}

// The taps in the housing's top, but for those under a standing motor's pad
function openTaps(layout is map) returns array
{
    if (layout.hanging)
    {
        return layout.taps;
    }
    return filter(layout.taps, function(tap)
        {
            for (var motor in [layout.drive, layout.steer])
            {
                const offset = tap - motor.center;
                if (max(abs(offset[0]), abs(offset[1])) < PAD_HALF_WIDTH + WCP_TAP_DIAMETER / 2)
                {
                    return false;
                }
            }
            return true;
        });
}

/**
 * How a configuration's module is laid out, its left as its right.
 * @returns {{
 *      @field name {string}
 *      @field mirrored {boolean}
 *      @field hanging {boolean} : Whether its motors hang beside it.
 *      @field hangingBeside {boolean} : Whether its second motor hangs beside the module's other side.
 *      @field drive {map} : Its `center`, and the direction its `bump` faces.
 *      @field steer {map} : The same.
 *      @field deck {map} : When hanging, the deck its motors hang from: its `radius` round the second motor, where its
 *          `end` meets the housing, and the `holes` round each motor, `outer` and `inner`, in degrees.
 *      @field upper {array} : When hanging, the outline of the housing above the deck.
 *      @field screws {array}
 *      @field taps {array}
 *      @field gusset {boolean}
 * }}
 */
export function x2Module(configuration is WcpX2Configuration) returns map
{
    const standing = {
            "hanging" : false,
            "hangingBeside" : false,
            "gusset" : false,
            "screws" : concatenateArrays([[FRAME_CORNER_SCREW], withMirrorImages([SIDE_CORNER])]),
            "taps" : withMirrorImages([vector(-0.5, 1.5) * inch, vector(-0.5, 3.5) * inch, vector(-0.3147, 2.3476) * inch, vector(-0.3147, 2.6524) * inch, vector(-2.3476, 4.6853) * inch])
        };
    const hanging = {
            "hanging" : true,
            "hangingBeside" : false,
            "gusset" : false,
            "drive" : { "center" : FIRST_MOTOR, "bump" : vector(0, 1) },
            "screws" : concatenateArrays([[FRAME_CORNER_SCREW, vector(-4.3738, 4.3738) * inch], withMirrorImages([SIDE_CORNER])]),
            "taps" : append(withMirrorImages([vector(-0.5, 1.5) * inch, vector(-0.5, 2.5) * inch, vector(-0.5, 3.5) * inch]), CORNER)
        };
    if (configuration == WcpX2Configuration.X2)
    {
        return mergeMaps(standing, {
                    "name" : "Swerve X2 Module",
                    "url" : "https://wcproducts.com/products/swerve-x2",
                    "mirrored" : false,
                    "drive" : { "center" : DRIVE_MOTOR, "bump" : vector(-1, 1) },
                    "steer" : { "center" : STEER_MOTOR, "bump" : vector(1, -1) }
                });
    }
    if (configuration == WcpX2Configuration.X2_RIGHT || configuration == WcpX2Configuration.X2_LEFT)
    {
        return mergeMaps(standing, {
                    "name" : configuration == WcpX2Configuration.X2_RIGHT ? "Swerve X2 Right Module" : "Swerve X2 Left Module",
                    "url" : "https://wcproducts.com/products/swerve-x2",
                    "mirrored" : configuration == WcpX2Configuration.X2_LEFT,
                    // Its drive motor is the X2's across the module's center line
                    "drive" : { "center" : vector(2 * CENTER[0] - DRIVE_MOTOR[0], DRIVE_MOTOR[1]), "bump" : vector(-1, 1) },
                    "steer" : { "center" : STEER_MOTOR, "bump" : vector(-1, -1) }
                });
    }
    if (configuration == WcpX2Configuration.X2I)
    {
        const side = concatenateArrays([HOUSING_START, [
                arcTo(SIDE_CORNER, vector(-1.1837, 4.9879) * inch),
                vector(-2.0655, 5.3213) * inch,
                vector(-3.7243, 5.7194) * inch,
                vector(-4.0724, 5.7577) * inch,
                arcTo(vector(-4.0929, 5.5713) * inch, vector(-4.2255, 5.7039) * inch)
            ]]);
        const firstHoles = { "outer" : [45, 75, 105], "inner" : [-15, 45, 105, 165] };
        return mergeMaps(hanging, {
                    "name" : "Swerve X2i Module",
                    "url" : "https://wcproducts.com/products/swerve-x2i",
                    "mirrored" : false,
                    "hangingBeside" : true,
                    "steer" : { "center" : FIRST_MOTOR, "bump" : vector(-1, 0) },
                    "drive" : { "center" : acrossDiagonal(FIRST_MOTOR), "bump" : vector(0, 1) },
                    "deck" : {
                        "second" : acrossDiagonal(FIRST_MOTOR),
                        "radius" : MOTOR_DECK_RADIUS,
                        "end" : [vector(-6, 1.0625) * inch, vector(-4.8125, 1.0625) * inch],
                        "firstHoles" : firstHoles,
                        "secondHoles" : { "outer" : mapArray(firstHoles.outer, angle => 270 - angle), "inner" : mapArray(firstHoles.inner, angle => 270 - angle) },
                        "screws" : withMirrorImages([vector(-1.2841, 5.7412) * inch, vector(-3.2159, 6.2588) * inch])
                    },
                    "upper" : joinSides(side, side, { "near" : vector(-0.5, 0.5) * inch }),
                    "screws" : concatenateArrays([hanging.screws, withMirrorImages([vector(-4.0929, 5.5713) * inch])])
                });
    }
    if (configuration == WcpX2Configuration.X2T_RIGHT || configuration == WcpX2Configuration.X2T_LEFT)
    {
        return mergeMaps(hanging, {
                    "name" : configuration == WcpX2Configuration.X2T_RIGHT ? "Swerve X2t Right Module" : "Swerve X2t Left Module",
                    "url" : "https://wcproducts.com/products/swerve-x2t",
                    "mirrored" : configuration == WcpX2Configuration.X2T_LEFT,
                    "gusset" : true,
                    "steer" : { "center" : X2T_SECOND_MOTOR, "bump" : vector(1, 0) },
                    "deck" : {
                        "second" : X2T_SECOND_MOTOR,
                        "radius" : MOTOR_DECK_RADIUS,
                        "end" : [vector(-5, 7.8125) * inch, vector(-5, 4.8125) * inch],
                        "firstHoles" : { "outer" : [-15, 45, 75, 105], "inner" : [-15, 45, 105] },
                        "secondHoles" : { "outer" : [45, 75, 105], "inner" : [-15, 45, 105, 165] },
                        "screws" : []
                    },
                    "upper" : concatenateArrays([HOUSING_START, [
                                    arcTo(SIDE_CORNER, vector(-1.25, 5) * inch),
                                    vector(-1.79, 5.12) * inch,
                                    vector(-2.29, 5.35) * inch,
                                    vector(-2.53, 5.56) * inch,
                                    vector(-2.6585, 5.8) * inch,
                                    vector(-2.6585, 7.5625) * inch,
                                    arcTo(vector(-2.846, 7.5625) * inch, vector(-2.9024, 7.7413) * inch),
                                    vector(-3.15, 7.82) * inch,
                                    vector(-3.5682, 7.5214) * inch,
                                    arcTo(X2T_SECOND_MOTOR, vector(-4.1778, 7.7078) * inch),
                                    vector(-4.37, 8.12) * inch,
                                    vector(-4.72, 8.249) * inch,
                                    arcTo(vector(-4.7745, 8.0696) * inch, vector(-4.962, 8.07) * inch),
                                    vector(-5, 7.8125) * inch,
                                    vector(-5, 1.25) * inch,
                                    arcTo(acrossDiagonal(SIDE_CORNER), HOUSING_FINISH[0])
                                ], subArray(HOUSING_FINISH, 1)]),
                    "screws" : concatenateArrays([hanging.screws, [vector(-2.846, 7.5625) * inch, vector(-4.7745, 8.0696) * inch]])
                });
    }
    // The X2c's cover is wider than its housing, to reach round its second pinion
    const pocket = [
            arcTo(SIDE_CORNER, vector(-1.3, 4.9932) * inch),
            vector(-3.435, 5.67) * inch,
            vector(-3.435, 6.03) * inch,
            arcTo(vector(-3.6225, 6.03) * inch, vector(-3.7551, 6.1626) * inch),
            vector(-4.0675, 5.7604) * inch,
            arcTo(X2C_SECOND_MOTOR, vector(-4.5575, 5.7604) * inch),
            vector(-4.8699, 6.1626) * inch,
            arcTo(vector(-5, 6.03) * inch, vector(-5.1875, 6.03) * inch)
        ];
    return mergeMaps(hanging, {
                "name" : configuration == WcpX2Configuration.X2C_RIGHT ? "Swerve X2c Right Module" : "Swerve X2c Left Module",
                "url" : "https://wcproducts.com/products/swerve-x2c",
                "mirrored" : configuration == WcpX2Configuration.X2C_LEFT,
                "steer" : { "center" : X2C_SECOND_MOTOR, "bump" : vector(0, 1) },
                "deck" : {
                    "second" : X2C_SECOND_MOTOR,
                    "radius" : X44_DECK_RADIUS,
                    "end" : [vector(-5.1875, 6.03) * inch, vector(-5, 5) * inch, vector(-4.8125, 4.8125) * inch],
                    "firstHoles" : { "outer" : [0, 60, 90, 120, 180], "inner" : [0, 60, 120, 180] },
                    "secondHoles" : { "outer" : [], "inner" : [60, 120] },
                    "screws" : []
                },
                "upper" : concatenateArrays([HOUSING_START, pocket, [
                                vector(-5, 5) * inch,
                                vector(-5, 1.25) * inch,
                                arcTo(acrossDiagonal(SIDE_CORNER), HOUSING_FINISH[0])
                            ], subArray(HOUSING_FINISH, 1)]),
                "cover" : concatenateArrays([HOUSING_START, pocket, [vector(-5.1875, 1.345) * inch], HOUSING_FINISH]),
                "screws" : concatenateArrays([hanging.screws, [vector(-3.6225, 6.03) * inch, vector(-5, 6.03) * inch]]),
                "taps" : concatenateArrays([hanging.taps, [vector(-5, 2.5) * inch, vector(-5, 3.5) * inch]])
            });
}

/** The plate over a frame's corner, each side cut back round a hanging motor if `relieved`. */
export function plateOutline(relieved is array) returns array
{
    const sides = mapArray(relieved, isRelieved => concatenateArrays([PLATE_LEG, isRelieved ? RELIEVED_END : STRAIGHT_END]));
    return joinSides(sides[0], sides[1], { "far" : CORNER, "near" : PLATE_LEG_CORNER });
}

/** The plate on a tube: a square with its corners cut off, but for the module's. */
export function tubePlateOutline(relieved is array) returns array
{
    const sides = mapArray(relieved, isRelieved => concatenateArrays([TUBE_PLATE_END,
                    isRelieved ? concatenateArrays([[vector(-1.2986, 4.9936) * inch, RELIEF_START], RELIEVED_END]) : STRAIGHT_END]));
    return joinSides(sides[0], sides[1], { "far" : CORNER });
}

/** The deck two motors hang from: round both, and back to the housing. */
export function deckOutline(deck is map) returns array
{
    const out = tangentDirection(FIRST_MOTOR, MOTOR_DECK_RADIUS, deck.second, deck.radius);
    const middle = normalize(vector(1, 0) + out);
    const end = deck.end[0];
    const outEnd = normalize(out + normalize(end - deck.second));
    return concatenateArrays([[
                    SIDE_CORNER + vector(CORNER_DIAMETER / 2, 0 * inch),
                    FIRST_MOTOR + vector(MOTOR_DECK_RADIUS, 0 * inch),
                    arcTo(FIRST_MOTOR, FIRST_MOTOR + middle * MOTOR_DECK_RADIUS),
                    arcTo(FIRST_MOTOR, FIRST_MOTOR + out * MOTOR_DECK_RADIUS),
                    deck.second + out * deck.radius,
                    arcTo(deck.second, deck.second + outEnd * deck.radius),
                    arcTo(deck.second, end)
                ], subArray(deck.end, 1)]);
}

function buildStandingHousing(context is Context, id is Id, frame is map, layout is map)
{
    const side = [
            vector(-0.125, 0.8018) * inch,
            vector(-0.125, 4.25) * inch,
            vector(-1.0625, 4.25) * inch,
            vector(-1.0625, 4.8125) * inch,
            arcTo(SIDE_CORNER, vector(-1.25, 5) * inch),
            vector(-4.8125, 5) * inch
        ];
    const outline = joinSides(side, side, { "far" : CORNER, "near" : vector(-0.8018, 0.8018) * inch });
    extrudeOutline(context, id + "housing", frame, outline, 0 * inch, HOUSING_TOP);

    // Pads as wide as a Kraken X60, kept within the housing
    for (var name in ["drive", "steer"])
    {
        const padId = id + (name ~ "Pad");
        extrudeOutline(context, padId, frame, padOutline(layout[name].center), 0 * inch, STANDING_MOTOR_HEIGHT);
        extrudeOutline(context, padId + "limit", frame, outline, 0 * inch, STANDING_MOTOR_HEIGHT);
        opBoolean(context, padId + "trim", { "tools" : solidsOf(padId), "operationType" : BooleanOperationType.INTERSECTION });
    }
}

function padOutline(center is Vector) returns array
{
    const inner = PAD_HALF_WIDTH - PAD_CORNER_RADIUS;
    var outline = [];
    for (var direction in [vector(1, 1), vector(-1, 1), vector(-1, -1), vector(1, -1)])
    {
        const corner = center + direction * inner;
        const along = vector(direction[0], 0) * PAD_CORNER_RADIUS;
        const across = vector(0, direction[1]) * PAD_CORNER_RADIUS;
        // Counterclockwise, an arc ends on Y after corners 1 and 3, and on X after the others
        const endsAcross = direction[0] == direction[1];
        outline = append(outline, corner + (endsAcross ? along : across));
        outline = append(outline, arcTo(corner, corner + (endsAcross ? across : along)));
    }
    return outline;
}

function buildHangingHousing(context is Context, id is Id, frame is map, layout is map)
{
    const relieved = concatenateArrays([HOUSING_START, [arcTo(SIDE_CORNER, vector(-1.2986, 4.9936) * inch), RELIEF_START], RELIEVED_END]);
    const straight = concatenateArrays([HOUSING_START, [arcTo(SIDE_CORNER, vector(-1.25, 5) * inch)], STRAIGHT_END]);
    const outline = joinSides(relieved, layout.hangingBeside ? relieved : straight, { "far" : CORNER, "near" : vector(-0.5, 0.5) * inch });
    const deck = layout.deck;
    extrudeOutline(context, id + "housing", frame, outline, PLATE_THICKNESS, DECK_TOP);
    const deckBody = extrudeOutline(context, id + "deck", frame, deckOutline(deck), DECK_BOTTOM, DECK_TOP);
    for (var i, holes in [deck.firstHoles, deck.secondHoles])
    {
        const center = [FIRST_MOTOR, deck.second][i];
        const centers = concatenateArrays([onCircle(center, 1 * inch, holes.outer), onCircle(center, 0.6875 * inch, holes.inner)]);
        cutHoles(context, id + ("deckHoles" ~ i), frame, deckBody, centers, WCP_CLEARANCE_DIAMETER, DECK_TOP - DECK_HOLE_DEPTH, DECK_TOP);
    }
    if (deck.screws != [])
    {
        extrudeCylinders(context, id + "deckScrews", frame, deck.screws, SCREW_HEAD_DIAMETER, DECK_TOP, DECK_TOP + SCREW_HEAD_HEIGHT);
    }

    // Above the deck: the housing, its cover, and a gear between it and each motor beside a side
    const covered = layout.cover != undefined;
    extrudeOutline(context, id + "upper", frame, layout.upper, DECK_TOP, covered ? GEAR_TOP : HOUSING_TOP);
    if (covered)
    {
        extrudeOutline(context, id + "cover", frame, layout.cover, GEAR_TOP, HOUSING_TOP);
    }
    extrudeCylinders(context, id + "gear", frame, [GEAR_CENTER], GEAR_DIAMETER, DECK_TOP, GEAR_TOP);
    if (layout.hangingBeside)
    {
        extrudeCylinders(context, id + "otherGear", frame, [acrossDiagonal(GEAR_CENTER)], GEAR_DIAMETER, DECK_TOP, GEAR_TOP);
    }
}

function buildEncoder(context is Context, id is Id, frame is map, layout is map, orientation is WcpX2EncoderOrientation)
{
    const beside = !layout.hanging && layout.steer.bump[0] == layout.steer.bump[1];
    // The X2's is diagonal; between an X2 Right's motors it faces the frame
    const angle = beside ? -45 * degree : (layout.hanging && orientation == WcpX2EncoderOrientation.STRAIGHT ? 90 * degree : 0 * degree);
    const plateAngle = beside ? 0 * degree : angle;
    const top = HOUSING_TOP + ENCODER_PLATE_THICKNESS;
    const screws = turned(beside ? X2_RIGHT_ENCODER_SCREWS : ENCODER_SCREWS, plateAngle);
    extrudeOutline(context, id + "plate", frame, turned(beside ? X2_RIGHT_ENCODER_PLATE : ENCODER_PLATE, plateAngle), HOUSING_TOP, top);
    extrudeCylinders(context, id + "screws", frame, screws, SCREW_HEAD_DIAMETER, top, top + SCREW_HEAD_HEIGHT);
    extrudeCylinders(context, id + "sensor", frame, [CENTER], ENCODER_DIAMETER, top, top + ENCODER_HEIGHT);
    extrudeOutline(context, id + "board", frame, turned(ENCODER_BOARD, angle), top, top + ENCODER_HEIGHT);
}

// Returns its holes under the frame, past their screws' heads
function buildSupport(context is Context, id is Id, frame is map, offset is ValueWithUnits) returns array
{
    const top = -max(offset, SUPPORT_CLEARANCE);
    const bottom = top - SUPPORT_THICKNESS;
    const plate = extrudeOutline(context, id + "plate", frame, joinSides(SUPPORT_SIDE, SUPPORT_SIDE, { "far" : CORNER, "near" : PLATE_LEG_CORNER }), bottom, top);
    cutHoles(context, id + "wheelHole", frame, plate, [CENTER], SUPPORT_WHEEL_HOLE_DIAMETER, bottom, top);
    const screws = withMirrorImages([PLATE_HOLES[0], PLATE_HOLES[2], PLATE_HOLES[4]]);
    cutHoles(context, id + "holes", frame, plate, concatenateArrays([screws, [FRAME_CORNER_SCREW, CORNER]]), WCP_CLEARANCE_DIAMETER, bottom, top);
    cutHoles(context, id + "heads", frame, plate, screws, SUPPORT_HEAD_DIAMETER, bottom, bottom + SUPPORT_HEAD_DEPTH);
    cutHoles(context, id + "nuts", frame, plate, withMirrorImages([PLATE_HOLES[1], PLATE_HOLES[3]]), SUPPORT_HEAD_DIAMETER, bottom, top);
    const hexagon = onCircle(FRAME_CORNER_SCREW, HEX_SPACER_WIDTH / sqrt(3), [0, 60, 120, 180, 240, 300]);
    extrudeOutline(context, id + "hexSpacer", frame, hexagon, top, 0 * inch);
    extrudeCylinders(context, id + "roundSpacer", frame, [CORNER], ROUND_SPACER_DIAMETER, top, 0 * inch);
    return holesThrough(frame, screws, bottom + SUPPORT_HEAD_DEPTH, top);
}

function buildSwerve(context is Context, id is Id, frame is map, angle is ValueWithUnits)
{
    for (var i, side in [1, -1])
    {
        const armId = id + ("arm" ~ i);
        const armPlane = axlePlane(frame, CENTER, AXLE_DIRECTION * side, FORK_INNER);
        extrudeSketch(context, armId, armPlane, FORK_OUTER - FORK_INNER, function(sketch)
            {
                const other = reverse(mapArray(FORK_SIDE, point => vector(-point[0], point[1])));
                skPolyline(sketch, "arm", { "points" : concatenateArrays([other, FORK_SIDE, [other[0]]]) });
            });
        extrudeSketch(context, armId + "boss", armPlane, FORK_OUTER - FORK_INNER, function(sketch)
            {
                skCircle(sketch, "boss", { "center" : vector(0 * inch, AXLE_HEIGHT), "radius" : FORK_BOSS_RADIUS });
            });
        uniteAll(context, armId, "unite");
        // Its outer edges follow the turntable
        extrudeCylinders(context, armId + "turntable", frame, [CENTER], FORK_DIAMETER, AXLE_HEIGHT - 2 * FORK_BOSS_RADIUS, FORK_SIDE[0][1]);
        opBoolean(context, armId + "trim", { "tools" : solidsOf(armId), "operationType" : BooleanOperationType.INTERSECTION });
    }
    extrudeSketch(context, id + "wheel", axlePlane(frame, CENTER, AXLE_DIRECTION, -WHEEL_WIDTH / 2), WHEEL_WIDTH, function(sketch)
        {
            skCircle(sketch, "wheel", { "center" : vector(0 * inch, AXLE_HEIGHT), "radius" : WHEEL_DIAMETER / 2 });
        });
    turnWheel(context, id + "turn", solidsOf(id), axlePlane(frame, CENTER, AXLE_DIRECTION, 0 * inch).origin, angle - 45 * degree);
}

// An outline turned about the module's center
function turned(outline is array, angle is ValueWithUnits) returns array
{
    const turn = point => CENTER + vector(
                (point - CENTER)[0] * cos(angle) - (point - CENTER)[1] * sin(angle),
                (point - CENTER)[0] * sin(angle) + (point - CENTER)[1] * cos(angle));
    return mapArray(outline, corner => corner is map ? arcTo(turn(corner.center), turn(corner.end)) : turn(corner));
}

function onCircle(center is Vector, radius is ValueWithUnits, angles is array) returns array
{
    return mapArray(angles, angle => center + radius * vector(cos(angle * degree), sin(angle * degree)));
}
