FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

// Also exports the enums its feature's parameters are of
export import(path : "blockSwerves/blockSwerveTables.gen.fs", version : "");
import(path : "blockSwerves/sdsAccessories.fs", version : "");
import(path : "blockSwerves/sdsShapes.fs", version : "");
import(path : "blockSwerves/turnWheel.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "elevatorBlocks/blockShapes.fs", version : "");
import(path : "swerves/mk4iOutlines.fs", version : "");
// Also exports the enums its feature's motors are of
export import(path : "swerves/moduleParts.fs", version : "");

/**
 * SDS's MK4i in full detail, in millimeters, from the CAD of it in Citrus Circuits' 2022 robot. It's built from the outside
 * corner of its plate, 1/16 in over the plate's top as in that CAD, then moved to where the block MK4i
 * (blockSwerves/sdsMk4i.fs) is. Its wheel is built rolling
 * along X, then turned.
 */

// From its CAD's origin to where the block's is, on top of its plate
const PLACE = transform(vector(0, 0, 1.5875) * millimeter);
const CENTER = [-66.675, 66.675];
const AXLE_HEIGHT = -50.86;
// Its heights: the bottom of what's inside the frame, the frame's top, its plate's top, its motors' seat and its top plate
const PAD_FACE = -9.525;
const FRAME_FACE = -6.35;
const PLATE_FACE = -1.5875;
const SEAT = 17.4625;
const TOP_UNDERSIDE = 46.0375;
const TOP = 52.3875;
const ENCODER_PLATE_FACE = 65.88;
const ENCODER_PLATE_TOP = 69.0563;

const DRIVE = [-158.75, 56.515];
const STEER = [-56.515, 158.75];
// Where each motor's gear and the gear it turns are
const DRIVE_IDLER = [-128.05, 83.26];
const STEER_SHAFT = [-77.63, 123.94];
const WHEEL_SHAFT = [-66.675, 94.69];
// The end of the double gear that drives the wheel's shaft
const DOUBLE_LOWER = { "center" : CENTER, "teeth" : 27, "turn" : 0 * degree };

// Standoffs from the top plate, to the motors and to the plate on the frame
const MOTOR_STANDOFFS = [[-184.15, 56.515], [-171.45, 34.52], [-146.05, 34.52], [-171.45, 78.51], [-56.515, 184.15], [-34.52, 171.45], [-34.52, 146.05], [-78.51, 171.45]];
const PLATE_STANDOFFS = [[-114.3, 32.64], [-32.64, 114.3], [-124.52, 124.52]];
const EMPTY_HOLES = [[-180.75, 43.81], [-43.81, 180.75]];
const ENCODER_STANDOFFS = [[-56.12, 80.99], [-56.12, 56.11], [-80.98, 56.11]];
const PLATE_SCREWS = [[-104.75, 104.75], [-114.65, 42.23], [-63.51, 12.92], [-42.23, 114.65], [-12.92, 63.51]];
const PIVOT_SCREWS = [[-87, 97.15], [-46.36, 97.15], [-86.99, 36.195], [-46.35, 36.195]];

const GEAR_BLACK = color(0.27, 0.28, 0.29);
const ENCODER_WHITE = color(0.9, 0.9, 0.9);

/** Builds an MK4i. `definition` holds its feature's parameters (swerves.fs). */
export function buildMk4i(context is Context, id is Id, definition is map)
{
    // Each joins its own pieces, far quicker than joining everything at once
    buildPlate(context, id + "plate");
    buildTopPlate(context, id + "topPlate");
    buildEncoder(context, id + "encoder");
    buildGears(context, id + "gears", definition);
    buildTurret(context, id + "turret", definition.wheelAngle);
    buildForks(context, id + "forks");
    buildWheel(context, id + "wheel");
    const turning = qUnion(mapArray(["turret", "forks", "wheel"], name => solidsOf(id + name)));
    uniteSolids(context, id + "uniteTurning", turning);
    turnWheel(context, id + "turn", turning, vector(CENTER) * millimeter, definition.wheelAngle);
    opTransform(context, id + "place", { "bodies" : solidsOf(id), "transform" : PLACE });

    const motors = buildModuleMotors(context, id, {
                "drive" : { "motor" : definition.driveMotor, "wiring" : definition.driveWiring, "center" : DRIVE, "seat" : SEAT, "bump" : 90 * degree },
                "steer" : { "motor" : definition.steerMotor, "wiring" : definition.steerWiring, "center" : STEER, "seat" : SEAT, "bump" : 180 * degree }
            }, PLACE);

    // Before there's an L plate: joined with it sooner, the module fails at some spacings
    uniteSolids(context, id + "uniteModule", solidsOf(id));

    const origin = PLACE * (vector(0, 0, FRAME_FACE) * millimeter);
    const holes = buildSdsAccessories(context, id + "accessories", {
                "origin" : origin,
                "lPlate" : definition.lPlate,
                "customSpacing" : definition.lPlateSpacing,
                "lPlateOutline" : blockOutline(L_PLATE)
            });
    if (definition.lPlate != SdsLPlate.NONE)
    {
        cutLPlatePockets(context, id + "pockets", solidsOf(id + "accessories" + "lPlate" + "plate"), definition.lPlate == SdsLPlate.ABOVE_FRAME);
        uniteSolids(context, id + "uniteAccessories", solidsOf(id + "accessories"));
        colorFaces(context, solidsOf(id + "accessories"), LIGHT_GRAY);
    }
    finishSdsModule(context, id, origin, {
                "name" : "MK4i Swerve Module",
                "url" : "https://www.swervedrivespecialties.com/products/mk4i-swerve-module"
            }, append(holes, sdsFrameHoles(origin, frameHoles())));
    finishModuleMotors(context, id, solidsOf(id), motors);
    // Where its encoder's cable leaves it, toward the outside corner's side
    opMateConnector(context, id + "encoderWire", {
                "coordSystem" : PLACE * coordSystem(vector(-83.5, 70.7, 58.7) * millimeter, Z_DIRECTION, vector(-0.966, 0.259, 0)),
                "owner" : solidsOf(id)
            });
}

/** The holes along the frame, every half inch from 1 in. */
function frameHoles() returns array
{
    return sdsLegPoints(mapArray(range(2, 13), i => i * 0.5 * inch));
}

// A loop as `sdsShapes.fs` takes an outline
function blockOutline(loop is array) returns array
{
    return mapArray(loop, function(point)
        {
            const end = vector(point[0], point[1]) * millimeter;
            return size(point) == 4 ? arcThrough(vector(point[2], point[3]) * millimeter, end) : end;
        });
}

/** The plate on the frame, with the bearing its turret turns in. */
function buildPlate(context is Context, id is Id)
{
    const holes = append(mapArray(frameHoles(), hole => [hole[0] / millimeter, hole[1] / millimeter]), [-12.7, 12.7]);
    buildPiece(context, id, LIGHT_GRAY, [
                [prism(Z_DIRECTION, FRAME_FACE, PLATE_FACE, [PLATE]), prism(Z_DIRECTION, PAD_FACE, FRAME_FACE, [PLATE_PAD])],
                [
                    prism(Z_DIRECTION, PAD_FACE - 1, -3.11, PLATE_POCKETS),
                    cylinder(Z_DIRECTION, CENTER, 101.6, PAD_FACE - 1, -3.175),
                    cylinder(Z_DIRECTION, CENTER, 96.01, PAD_FACE - 1, PLATE_FACE + 1),
                    prism(Z_DIRECTION, PAD_FACE - 1, PLATE_FACE + 1, mapArray(holes, center => circle(center, 4.04)))
                ]
            ], millimeter);
    buildPiece(context, id + "bearing", STEEL_GRAY, [[tube(append(CENTER, PAD_FACE + 0.1), Z_DIRECTION, 88.8, 101.7, 6.35)]], millimeter);
    // Joined first, far quicker than with the rest
    uniteSolids(context, id + "uniteBearing", solidsOf(id));
    buildPiece(context, id + "screws", SCREW_BLACK, [
                concatenateArrays([
                            mapArray(PLATE_SCREWS, center => turned(append(center, PAD_FACE), Z_DIRECTION, [[0, -2.57], [2, -2.57], [3.1, -2.3], [4.3, -0.7], [4.3, 1], [0, 1]])),
                            mapArray(PLATE_STANDOFFS, center => cylinder(Z_DIRECTION, center, 4.7, PAD_FACE - 0.07, PAD_FACE + 1))
                        ]),
                mapArray(PLATE_SCREWS, center => hexSocket(append(center, PAD_FACE), -Z_DIRECTION, 3.18, 2.57, 1.6))
            ], millimeter);
    // The bearings under the shafts beside the wheel
    buildPiece(context, id + "shaftBearings", STEEL_GRAY, [mapArray([DRIVE_IDLER, STEER_SHAFT], center => cylinder(Z_DIRECTION, center, 16, -4, PLATE_FACE + 0.1))], millimeter);
    uniteSolids(context, id + "unite", solidsOf(id));
}

/** The plate over the gears, its standoffs and their screws. */
function buildTopPlate(context is Context, id is Id)
{
    const screwHoles = concatenateArrays([MOTOR_STANDOFFS, PLATE_STANDOFFS]);
    const encoderScrews = [[-68.59, 73.87], [-64.76, 59.48], [-72.31, 61.81], [-61.04, 71.54]];
    buildPiece(context, id, LIGHT_GRAY, [
                [
                    prism(Z_DIRECTION, TOP_UNDERSIDE, TOP, concatenateArrays([
                                    [TOP_PLATE],
                                    TOP_PLATE_OPENINGS,
                                    mapArray([DRIVE, STEER], center => circle(center, 19.13)),
                                    mapArray(EMPTY_HOLES, center => circle(center, 5.11)),
                                    mapArray(encoderScrews, center => circle(center, 1.99))
                                ])),
                    cylinder(Z_DIRECTION, CENTER, 27.9, 43.95, 46.5),
                    cylinder(Z_DIRECTION, DRIVE_IDLER, 20.4, 44.85, 46.5)
                ],
                mapArray(concatenateArrays([screwHoles, EMPTY_HOLES]), center => cylinder(Z_DIRECTION, center, 8.13, 47.56, TOP + 1))
            ], millimeter);
    buildPiece(context, id + "standoffs", LIGHT_GRAY, [concatenateArrays([
                            mapArray(MOTOR_STANDOFFS, center => cylinder(Z_DIRECTION, center, 7.94, SEAT - 0.1, TOP_UNDERSIDE + 0.1)),
                            mapArray(PLATE_STANDOFFS, center => cylinder(Z_DIRECTION, center, 7.94, PLATE_FACE - 0.1, TOP_UNDERSIDE + 0.1))
                        ])], millimeter);
    buildPiece(context, id + "screws", SCREW_BLACK, [
                concatenateArrays([
                            mapArray(MOTOR_STANDOFFS, center => socketHead(append(center, 47.56), 12.64)),
                            mapArray(PLATE_STANDOFFS, center => socketHead(append(center, 47.56), 40))
                        ]),
                mapArray(screwHoles, center => socketHeadSocket(append(center, 47.56)))
            ], millimeter);
    buildPiece(context, id + "bearings", STEEL_GRAY, [[
                    tube(append(CENTER, 43.6), Z_DIRECTION, 14, 24, 4.6),
                    cylinder(Z_DIRECTION, DRIVE_IDLER, 16.4, 44.3, 47),
                    cylinder(Z_DIRECTION, STEER_SHAFT, 16, 45.6, 47.2)
                ]], millimeter);
    uniteSolids(context, id + "unite", solidsOf(id));
}

/** The encoder on the top plate, and the plate over it. */
function buildEncoder(context is Context, id is Id)
{
    buildPiece(context, id + "body", ENCODER_WHITE, [
                [prism(Z_DIRECTION, TOP - 0.1, 65.39, [ENCODER])],
                [cylinder(Z_DIRECTION, [-72.19, 68.17], 4.68, 64.1, 66)]
            ], millimeter);
    buildPiece(context, id + "screw", SCREW_BLACK, [
                [cylinder(Z_DIRECTION, [-72.19, 68.17], 4.24, 64, 65)],
                [
                    prism(Z_DIRECTION, 64.4, 66, [rectangle([-73.6, 67.95], [-70.8, 68.4])]),
                    prism(Z_DIRECTION, 64.4, 66, [rectangle([-72.41, 66.8], [-71.97, 69.6])])
                ]
            ], millimeter);
    buildPiece(context, id + "wires", BLACK, [[prism(Z_DIRECTION, 55.4, 62, [[[-83.9, 66.5], [-82, 66], [-79.7, 74.6], [-81.65, 75.1]]])]], millimeter);
    buildPiece(context, id + "plate", LIGHT_GRAY, [
                [prism(Z_DIRECTION, ENCODER_PLATE_FACE, ENCODER_PLATE_TOP, concatenateArrays([[ENCODER_PLATE], ENCODER_PLATE_OPENINGS]))]
            ], millimeter);
    buildPiece(context, id + "standoffs", LIGHT_GRAY, [mapArray(ENCODER_STANDOFFS, center => cylinder(Z_DIRECTION, center, 6.35, TOP - 0.1, ENCODER_PLATE_FACE + 0.1))], millimeter);
    buildPiece(context, id + "screws", SCREW_BLACK, [
                mapArray(ENCODER_STANDOFFS, center => turned(append(center, ENCODER_PLATE_TOP), Z_DIRECTION, [[0, -0.1], [3.96, -0.1], [3.96, 0.6], [2.8, 1.9], [1.7, 2.21], [0, 2.21]])),
                mapArray(ENCODER_STANDOFFS, center => hexSocket(append(center, ENCODER_PLATE_TOP), Z_DIRECTION, 2.38, 2.21, 1.4))
            ], millimeter);
    uniteSolids(context, id + "unite", solidsOf(id));
}

// 20 DP gears

/** The outline of a gear of `teeth`, one of them pointing at `turn`. */
function gearLoop(center is array, teeth is number, turn is ValueWithUnits) returns array
{
    const tip = (teeth + 2) / 40 * 25.4;
    const root = (teeth - 2.5) / 40 * 25.4;
    const pitch = 360 * degree / teeth;
    return concatenateArrays(mapArray(range(0, teeth - 1), i => mapArray([[root, -0.36], [tip, -0.12], [tip, 0.12], [root, 0.36]], point => [
                            center[0] + point[0] * cos(turn + (i + point[1]) * pitch),
                            center[1] + point[0] * sin(turn + (i + point[1]) * pitch)
                        ])));
}

/** How a gear of `teeth` at `center` is turned to mesh with `other`, a gear of its `center`, `teeth` and `turn`. */
function meshed(center is array, teeth is number, other is map) returns map
{
    const toward = atan2(center[1] - other.center[1], center[0] - other.center[0]);
    const turn = toward + 180 * degree - ((other.turn - toward) * other.teeth + 180 * degree) / teeth;
    return { "center" : center, "teeth" : teeth, "turn" : turn };
}

function gearPrism(gear is map, from is number, to is number) returns map
{
    return prism(Z_DIRECTION, from, to, [gearLoop(gear.center, gear.teeth, gear.turn)]);
}

/** The gears from its motors down to the one its turret carries, each on its shaft. */
function buildGears(context is Context, id is Id, definition is map)
{
    const idler = { "center" : DRIVE_IDLER, "teeth" : 50, "turn" : 0 * degree };
    const upper = meshed(CENTER, 50, idler);
    const steering = { "center" : STEER_SHAFT, "teeth" : 50, "turn" : 0 * degree };

    buildGear(context, id + "idler", idler, 31.94, 34.3, 42.23, 44.59);
    buildGear(context, id + "steering", steering, 20.56, 22.92, 30.85, 33.21);
    // The double gear, driven at its top and driving at its bottom, turning on the column in its middle
    buildPiece(context, id + "double", GEAR_BLACK, [
                [gearPrism(upper, 33.4, 43.02), gearPrism(DOUBLE_LOWER, 8.52, 20), cylinder(Z_DIRECTION, CENTER, 30, 19, 34)],
                [tube(append(CENTER, 35.5), Z_DIRECTION, 35.5, 61.2, 10), cylinder(Z_DIRECTION, CENTER, 24, 39.4, 45)]
            ], millimeter);
    buildPiece(context, id + "doubleBearing", STEEL_GRAY, [[tube(append(CENTER, 34.42), Z_DIRECTION, 14, 24.6, 5.6)]], millimeter);

    buildPiece(context, id + "shafts", SCREW_BLACK, [[
                    cylinder(Z_DIRECTION, DRIVE_IDLER, 13.36, PLATE_FACE + 0.6, 32),
                    cylinder(Z_DIRECTION, DRIVE_IDLER, 10.88, PLATE_FACE - 0.1, 45.4)
                ]], millimeter);
    // The belt's pulley and the shaft it's cut from, and the spacer over its gear
    buildPiece(context, id + "steeringShaft", LIGHT_GRAY, [[
                    cylinder(Z_DIRECTION, STEER_SHAFT, 6.4, PLATE_FACE - 0.1, 46.6),
                    cylinder(Z_DIRECTION, STEER_SHAFT, 17.27, -1.08, 0.65),
                    cylinder(Z_DIRECTION, STEER_SHAFT, 17, 0.5, 15.74),
                    cylinder(Z_DIRECTION, STEER_SHAFT, 13.97, 15.6, 20.66),
                    cylinder(Z_DIRECTION, STEER_SHAFT, 13.36, 33.1, 45.91)
                ]], millimeter);
    const around = radii => hull([append(CENTER, radii[0]), append(STEER_SHAFT, radii[1])]);
    buildPiece(context, id + "belt", BLACK, [[prism(Z_DIRECTION, 0.65, 15.65, [around([48.89, 10.1]), around([46.5, 8])])]], millimeter);
    // The turret's rim, which the belt drives. It's here, not turned with the turret, as the two only join facing this way
    buildPiece(context, id + "rim", LIGHT_GRAY, [[
                    turned(append(CENTER, 0), Z_DIRECTION, [
                                [43.7, -3.175], [47.175, -3.175], [47.175, 16.03], [49.21, 16.8], [49.21, 17.56], [43.7, 17.56]
                            ])
                ]], millimeter);

    for (var name, each in {
        "drive" : { "motor" : definition.driveMotor, "center" : DRIVE, "gear" : idler, "from" : 31.63 },
        "steer" : { "motor" : definition.steerMotor, "center" : STEER, "gear" : steering, "from" : 22.1 }
    })
    {
        if (each.motor != LibraryMotor.NONE)
        {
            const pinion = meshed(each.center, 14, each.gear);
            buildPiece(context, id + name + "pinion", GEAR_BLACK, [[gearPrism(pinion, each.from, each.from + 12.7)]], millimeter);
            buildPiece(context, id + name + "shaft", SCREW_BLACK, [
                        [
                            cylinder(Z_DIRECTION, each.center, 8, SEAT - 0.2, 23),
                            cylinder(Z_DIRECTION, each.center, 12.7, 22.1, 52.26),
                            turned(append(each.center, 52.26), Z_DIRECTION, [[0, -0.1], [3.97, -0.1], [3.97, 1.6], [3.3, 2.21], [0, 2.21]])
                        ],
                        [hexSocket(append(each.center, 52.26), Z_DIRECTION, 3.18, 2.21, 1.4)]
                    ], millimeter);
        }
    }
    uniteSolids(context, id + "unite", solidsOf(id));
}

/** A gear lightened from above and below, its web and its hub between the heights inside. */
function buildGear(context is Context, id is Id, gear is map, bottom is number, rimBottom is number, rimTop is number, top is number)
{
    const middle = (bottom + top) / 2;
    buildPiece(context, id, GEAR_BLACK, [
                [gearPrism(gear, bottom + 1.2, top - 1.2), cylinder(Z_DIRECTION, gear.center, 15.9, bottom, top)],
                [
                    tube(append(gear.center, middle + 1), Z_DIRECTION, 15.9, 56.3, 10),
                    tube(append(gear.center, middle - 11), Z_DIRECTION, 15.9, 56.3, 10)
                ]
            ], millimeter);
}

/** The turret, its forks bolted under its floor, driven round by the belt and turning about the column in its middle. */
function buildTurret(context is Context, id is Id, angle is ValueWithUnits)
{
    // Meshed with the double gear, which stays as the turret turns
    const last = meshed(WHEEL_SHAFT, 17, mergeMaps(DOUBLE_LOWER, { "turn" : -angle }));
    buildPiece(context, id + "last", GEAR_BLACK, [[gearPrism(last, 7.84, 20.54)]], millimeter);
    buildPiece(context, id + "drum", LIGHT_GRAY, [
                [turned(append(CENTER, 0), Z_DIRECTION, [
                                [0, 2.38], [40, 2.38], [40, PAD_FACE], [44.45, PAD_FACE], [44.45, 17], [42.9, 17], [42.9, 3.91], [0, 3.91]
                            ]), prism(Z_DIRECTION, 3.8, 6.84, TURRET_RIBS), cylinder(Z_DIRECTION, CENTER, 17.9, 3.8, 8.4)],
                [cylinder(Z_DIRECTION, WHEEL_SHAFT, 22.2, 0, 8)]
            ], millimeter);
    buildPiece(context, id + "column", LIGHT_GRAY, [[
                    turned(append(CENTER, 0), Z_DIRECTION, [[0, 8], [7.5, 8], [7.5, 39.55], [8.63, 39.55], [8.63, 43.77], [0, 43.77]])
                ]], millimeter);
    // The forks' screws, down through the floor
    buildPiece(context, id + "screws", SCREW_BLACK, [
                mapArray(subArray(PIVOT_SCREWS, 0, 2), center => cylinder(Z_DIRECTION, center, 9.53, 3.4, 4.2)),
                mapArray(subArray(PIVOT_SCREWS, 0, 2), center => hexSocket(append(center, 0), Z_DIRECTION, 4.76, 4.2, 1.2))
            ], millimeter);
    buildPiece(context, id + "wheelShaftBearing", STEEL_GRAY, [[
                    cylinder(Z_DIRECTION, WHEEL_SHAFT, 24.5, 0.79, 2.48),
                    cylinder(Z_DIRECTION, WHEEL_SHAFT, 22.23, 0.79, 7.94)
                ]], millimeter);
    // The shaft from the last gear down to the bevel gear that turns the wheel, with the screw in its top
    buildPiece(context, id + "wheelShaft", SCREW_BLACK, [
                [
                    cylinder(Z_DIRECTION, WHEEL_SHAFT, 11.68, -28, 18.7),
                    turned(append(WHEEL_SHAFT, 20.4), Z_DIRECTION, [[0, 0], [4, 0], [5.36, 0.7], [5.36, 1], [0, 1]])
                ],
                [hexSocket(append(WHEEL_SHAFT, 20.4), Z_DIRECTION, 3.97, 1, 0.8)]
            ], millimeter);
    uniteSolids(context, id + "unite", solidsOf(id));
}

/** The forks either side of the wheel. */
function buildForks(context is Context, id is Id)
{
    const bolts = subArray(PIVOT_SCREWS, 2, 4);
    buildPiece(context, id + "bolt", LIGHT_GRAY, [[
                    prism(Y_DIRECTION, 28.26, 44.13, [BOLT_FORK, BOLT_FORK_OPENING])
                ]], millimeter);
    carve(context, id + "carve", solidsOf(id + "bolt"), [
                    // Room for the screws' heads, open to each side
                    prism(Z_DIRECTION, -60, -25.4, [[[-100, 30.8], [-86.99, 30.8], [-86.99, 41.59, -81.6, 36.195], [-100, 41.59]]]),
                    prism(Z_DIRECTION, -60, -25.4, [[[-30, 41.59], [-46.35, 41.59], [-46.35, 30.8, -51.74, 36.195], [-30, 30.8]]])
                ]);
    buildPiece(context, id + "gear", LIGHT_GRAY, [[prism(Y_DIRECTION, 89.22, 105.09, [GEAR_FORK])]], millimeter);
    // Each runs into the turret it's bolted to
    buildPiece(context, id + "feet", LIGHT_GRAY, [[
                    prism(Z_DIRECTION, PAD_FACE - 1, 3, [rectangle([-91.5, 90.9], [-82.3, 96.6]), rectangle([-51.05, 90.9], [-41.85, 96.6]), rectangle([-85.6, 36.4], [-47.4, 43.7])])
                ]], millimeter);
    buildPiece(context, id + "bearing", STEEL_GRAY, [[cylinder(Z_DIRECTION, WHEEL_SHAFT, 16, -32.62, -27.62)]], millimeter);
    buildPiece(context, id + "screws", SCREW_BLACK, [
                mapArray(bolts, center => turned(append(center, -25.4), -Z_DIRECTION, [[0, -1], [4.5, -1], [4.5, 5.8], [4, 6.35], [0, 6.35]])),
                mapArray(bolts, center => hexSocket(append(center, -25.4), -Z_DIRECTION, 4.76, 6.35, 3.2))
            ], millimeter);
    uniteSolids(context, id + "unite", solidsOf(id));
}

/** The wheel on its axle, and the bevel gears that turn it. */
function buildWheel(context is Context, id is Id)
{
    const axle = [CENTER[0], 0, AXLE_HEIGHT];
    // Its tread's knobs, 44 round it and eight across
    buildPiece(context, id + "tread", TREAD_GRAY, [
                append(mapArray(range(0, 7), i => prism(Y_DIRECTION, 47.62 + i * 4.8, 51.7 + i * 4.8, [treadLoop(), circle([AXLE_HEIGHT, CENTER[0]], 92)])),
                    tube([CENTER[0], 47.72, AXLE_HEIGHT], Y_DIRECTION, 85, 96, 37.4))
            ], millimeter);
    const spokes = [[-33.02, -56.29], [-32.94, -76.93], [-50.77, -87.31], [-68.7, -77.06], [-68.77, -56.42], [-50.93, -46.03]];
    buildPiece(context, id + "rim", LIGHT_GRAY, [
                [turned(axle, Y_DIRECTION, [
                                [0, 45.3], [13.65, 45.3], [13.65, 64.41], [39.2, 64.41], [39.94, 63.7], [39.94, 45.78], [44.45, 45.78], [44.45, 47.31], [42.62, 47.31],
                                [42.62, 86.04], [44.45, 86.04], [44.45, 87.57], [39.94, 87.57], [39.94, 69.9], [39.2, 69.18], [14.29, 69.18], [14.29, 83.58], [0, 83.58]
                            ])],
                [prism(Y_DIRECTION, 60, 75, WHEEL_OPENINGS)],
                concatenateArrays([[prism(Y_DIRECTION, 69, 79.99, [WHEEL_HUB])], mapArray(spokes, center => prism(Y_DIRECTION, 69, 79.99, [circle(center, 9.4)]))])
            ], millimeter);
    buildPiece(context, id + "screws", SCREW_BLACK, [
                mapArray(spokes, center => turned([center[1], 64.41, center[0]], -Y_DIRECTION, [[0, -0.1], [4.58, -0.1], [4.58, 0.7], [3.2, 2.3], [2, 2.57], [0, 2.57]])),
                mapArray(spokes, center => hexSocket([center[1], 64.41, center[0]], -Y_DIRECTION, 3.18, 2.57, 1.6))
            ], millimeter);
    buildPiece(context, id + "bearings", STEEL_GRAY, [[tube([CENTER[0], 45.2, AXLE_HEIGHT], Y_DIRECTION, 9.4, 22.23, 7), tube([CENTER[0], 76, AXLE_HEIGHT], Y_DIRECTION, 12.6, 27.2, 7.68)]], millimeter);
    buildPiece(context, id + "axle", SCREW_BLACK, [
                [turned(axle, Y_DIRECTION, [[0, 22.22], [6.6, 22.22], [7.14, 22.8], [7.14, 28.36], [4.76, 28.36], [4.76, 92], [3.97, 92], [3.97, 104.5], [0, 104.5]])],
                [hexSocket([CENTER[0], 28.3, AXLE_HEIGHT], -Y_DIRECTION, 4.76, 6.08, 3.2)]
            ], millimeter);
    // What spaces it from its forks
    buildPiece(context, id + "spacers", LIGHT_GRAY, [[
                    turned(axle, Y_DIRECTION, [[4.7, 44], [6.35, 44], [6.35, 45.35], [4.7, 45.35]]),
                    turned(axle, Y_DIRECTION, [[4.7, 83.5], [7.55, 83.5], [7.55, 88.1], [6.5, 89.32], [4.7, 89.32]])
                ]], millimeter);

    // Built on their own axes, then set on the wheel and the shaft that turns it
    buildBevelGear(context, id + "wheelGear", 45, 4 * degree, [[17.46, 0], [32.4, 0], [33.25, 1.85], [23.75, 5.35], [23.2, 3.75], [17.46, 3.75]], [33.25, 1.85], [23.75, 5.35], 2.1);
    opTransform(context, id + "placeWheelGear", {
                "bodies" : solidsOf(id + "wheelGear"),
                "transform" : toWorld(coordSystem(vector(CENTER[0], 79.89, AXLE_HEIGHT) * millimeter, Z_DIRECTION, Y_DIRECTION))
            });
    buildBevelGear(context, id + "shaftGear", 15, 0 * degree, [[0, -26.9], [6.9, -26.9], [9.1, -26.6], [12.7, -17.7], [7.2, -16.1], [7.2, -12.7], [0, -12.7]], [12.7, -17.7], [9.1, -26.6], 2.4);
    opTransform(context, id + "placeShaftGear", {
                "bodies" : solidsOf(id + "shaftGear"),
                "transform" : transform(vector(WHEEL_SHAFT[0], WHEEL_SHAFT[1], 0) * millimeter)
            });
    // All but its tread, whose many faces would slow this and the module's own union
    uniteSolids(context, id + "unite", solidsOf(id)->qSubtraction(solidsOf(id + "tread")));
}

// Its tread from its side, each groove across it round
function treadLoop() returns array
{
    const count = 44;
    return concatenateArrays(mapArray(range(0, count - 1), function(i)
                {
                    const at = (angle, radius) => [AXLE_HEIGHT + radius * cos(angle), CENTER[0] + radius * sin(angle)];
                    // Turned to where it joins at the L plate's usual spacings: at others, the union can hang
                    const middle = (i + 0.91) * 360 * degree / count;
                    return [at(middle - 2 * degree, 50.17), at(middle + 2 * degree, 50.17), at(middle + 3 * degree, 48.6), at(middle + 5.2 * degree, 48.6)];
                }));
}

/**
 * A bevel gear about Z: `profile` turned about it, then a groove between each of its `teeth`, along the cone from its
 * `outer` edge to its `inner`, each [radius, height].
 */
function buildBevelGear(context is Context, id is Id, teeth is number, turn is ValueWithUnits, profile is array, outer is array, inner is array, depth is number)
{
    buildPiece(context, id + "gear", GEAR_BLACK, [[turned([0, 0, 0], Z_DIRECTION, profile)]], millimeter);
    const along = normalize(vector(inner[0] - outer[0], 0, inner[1] - outer[1]));
    // Out of the cone
    const across = cross(along, Y_DIRECTION);
    const out = across[0] + across[2] > 0 ? across : -across;
    const start = vector(outer[0], 0, outer[1]) - along * 2;
    const width = 180 / teeth * PI / 180 * inner[0];
    const groove = plane(start * millimeter, along, out);
    const length = norm(vector(inner[0] - outer[0], inner[1] - outer[1])) + 4;
    extrudeOnPlane(context, id + "groove", groove, length * millimeter, function(sketch)
        {
            sketchOutline(sketch, mapArray([[-depth, -width * 0.2], [0.8, -width * 0.62], [0.8, width * 0.62], [-depth, width * 0.2]], point => vector(point[0], point[1]) * millimeter));
        });
    const axis = line(zeroVector(3) * meter, Z_DIRECTION);
    opPattern(context, id + "grooves", {
                "entities" : solidsOf(id + "groove"),
                "transforms" : mapArray(range(1, teeth - 1), i => rotationAround(axis, i * 360 * degree / teeth)),
                "instanceNames" : mapArray(range(1, teeth - 1), i => "" ~ i)
            });
    opBoolean(context, id + "cut", {
                "tools" : qUnion([solidsOf(id + "groove"), solidsOf(id + "grooves")]),
                "targets" : solidsOf(id + "gear"),
                "operationType" : BooleanOperationType.SUBTRACTION
            });
}

/** Lightens the L plate from its outside. */
function cutLPlatePockets(context is Context, id is Id, plate is Query, above is boolean)
{
    const bounds = evBox3d(context, { "topology" : plate, "tight" : false });
    const outside = (above ? bounds.maxCorner[2] : bounds.minCorner[2]) / millimeter;
    buildPiece(context, id, LIGHT_GRAY, [[prism(Z_DIRECTION, above ? outside - 6 : outside - 1, above ? outside + 1 : outside + 6, L_PLATE_POCKETS)]], millimeter);
    subtractSolids(context, id + "cut", plate, id);
}
