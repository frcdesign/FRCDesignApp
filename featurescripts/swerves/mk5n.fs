FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "blockMotors/blockMotor.fs", version : "");
import(path : "blockSwerves/sdsAccessories.fs", version : "");
export import(path : "blockSwerves/sdsMk5.fs", version : "");
import(path : "blockSwerves/sdsShapes.fs", version : "");
import(path : "color/colorTables.gen.fs", version : "");
import(path : "core/decals.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "elevatorBlocks/blockShapes.fs", version : "");
import(path : "motors/krakenX44.fs", version : "");
import(path : "motors/krakenX60.fs", version : "");
import(path : "swerves/swerveTables.gen.fs", version : "");
Logo::import(path : "swerves/mk5nLogo.png", version : "");

/**
 * SDS's MK5n in full detail, in millimeters, from MK5n-Layout-A.x_t: side B's is its mirror image across the module's
 * diagonal, but for its motors and wheel. It's built from the outside corner of its plate, on the frame, as the block MK5n
 * (blockSwerves/sdsMk5n.fs) is, then moved to where that one is.
 */

// From the corner of its plate to where the block's origin is
const PLACE = transform(vector(12.7, -12.7, 3.175) * millimeter);
const CENTER = [-66.675, 66.675];
const AXLE_HEIGHT = -44.45;
// Its heights: its plate, over its turret's, then its motors' seat and its top
const PAD_BOTTOM = -3.175;
const PLATE_TOP = 4.7625;
const SEAT = 21.43125;
const TOP = 55.5625;
const CAP_TOP = 57.94375;

const DRIVE = [-55.4482, 160.4518];
const STEER = [-105, 144.526];
const DRIVE_BUMP = 110 * degree;
const STEER_BUMP = 113 * degree;

const HOUSING_BLACK = color(0.16, 0.16, 0.17);
const SCREW_BLACK = color(0.24, 0.24, 0.25);
const TREAD_GRAY = color(0.31, 0.32, 0.33);
const CAP_GRAY = color(0.66, 0.68, 0.7);
const INSERT_BRASS = STANDARD_COLORS[StandardColor.DARK_YELLOW];

// The housing's screws, from its top, then from its lower step
const TOP_SCREWS = [[-30.43, 156.04], [-51, 185.3], [-80.46, 164.86], [-94.49, 158.47], [-118.95, 155.04], [-115.51, 130.58]];
const STEP_SCREWS = [[-23.81, 23.81], [-119.06, 33.34], [-119.06, 114.33], [-33.34, 130.18]];
const PLATE_SCREWS = [[-58.25, 13.49], [-114.65, 42.23], [-13.49, 58.25], [-42.23, 114.65], [-104.75, 104.75]];
const INSERTS = [[-111.125, 41.275], [-111.125, 104.775], [-41.275, 104.775]];
const INSERT_DEPTH = 8.255;

/** Builds an MK5n. `definition` holds its feature's parameters (swerves.fs). */
export function buildMk5n(context is Context, id is Id, definition is map)
{
    const flipped = definition.moduleType == SdsMk5nType.B;
    // Pieces along Z, on side A's side or side B's
    const side = solids => flipped ? mapArray(solids, acrossDiagonal) : solids;

    buildPlate(context, id + "plate", side);
    buildHousing(context, id + "housing", side, flipped);
    buildLid(context, id + "lid", side, flipped);
    buildTurret(context, id + "turret", side);
    buildSteerFork(context, id + "steerFork");
    buildFarFork(context, id + "farFork");
    buildWheel(context, id + "wheel");
    const lPlate = { "origin" : zeroVector(3) * meter, "cornerHole" : true };
    if (definition.lPlate != SdsLPlate.NONE)
    {
        extrudeLPlate(context, id + "lPlate", lPlate, definition.lPlate, definition.lPlateSpacing);
        cutLPlatePockets(context, id + "pockets", solidsOf(id + "lPlate" + "plate"), definition);
        colorFaces(context, solidsOf(id + "lPlate"), LIGHT_GRAY);
        if (definition.lPlate != SdsLPlate.ABOVE_FRAME)
        {
            // Its standoff or corner block stops short of the plate, where the block MK5n's is thicker
            buildPiece(context, id + "collar", LIGHT_GRAY, [[tube([-12.7, 12.7, PAD_BOTTOM - 0.1], Z_DIRECTION, 6, 9.4, 0.15 - PAD_BOTTOM)]], millimeter);
        }
    }
    opTransform(context, id + "place", { "bodies" : solidsOf(id), "transform" : PLACE });

    const motors = [
            { "id" : "drive", "motor" : definition.driveMotor, "powerpoleBoard" : definition.drivePowerpoleBoard, "center" : DRIVE, "bump" : DRIVE_BUMP },
            { "id" : "steer", "motor" : definition.steerMotor, "powerpoleBoard" : definition.steerPowerpoleBoard, "center" : STEER, "bump" : STEER_BUMP }
        ];
    var printed = [];
    for (var motor in motors)
    {
        if (toString(motor.motor) == "NONE")
        {
            continue;
        }
        const bump = flipped ? -90 * degree - motor.bump : motor.bump;
        const center = flipped ? [-motor.center[1], -motor.center[0]] : motor.center;
        const placed = toWorld(coordSystem(PLACE * (vector(center[0], center[1], SEAT) * millimeter), vector(cos(bump), sin(bump), 0), Z_DIRECTION));
        const detailed = DETAILED_MOTORS[toString(motor.motor)];
        const motorId = id + motor.id;
        const body = detailed == undefined ?
            buildBlockMotor(context, motorId, { "motor" : MK5_DRIVE_MOTORS[motor.motor], "powerpoleBoard" : false, "spacer" : false, "pinion" : undefined }) :
            detailed.build(context, motorId, motor.powerpoleBoard, true);
        opTransform(context, motorId + "place", { "bodies" : body, "transform" : placed });
        if (detailed != undefined)
        {
            printed = append(printed, mergeMaps(motor, { "print" : detailed.print, "place" : placed }));
        }
    }

    const origin = PLACE * (zeroVector(3) * meter);
    const holes = mountingHoles({
                    "origin" : origin,
                    "lidHoles" : mapArray(INSERTS, center => (flipped ? vector(-center[1], -center[0]) : vector(center)) * millimeter),
                    "lidHoleDepth" : INSERT_DEPTH * millimeter
                }, definition.lPlate, definition.lPlateSpacing);
    finishSdsModule(context, id, origin, {
                "name" : "MK5n Swerve Module",
                "url" : "https://www.swervedrivespecialties.com/products/mk5n-swerve-module"
            }, holes);

    const body = solidsOf(id);
    for (var motor in printed)
    {
        motor.print(context, id + "print" + motor.id, body, motor.powerpoleBoard, motor.place);
    }
    const cap = PLACE * coordSystem(vector(CENTER[0], CENTER[1], CAP_TOP) * millimeter, X_DIRECTION, Z_DIRECTION);
    printFlat(context, id + "print" + "logo", body, cap.origin, Logo::BLOB_DATA, MK5N_LOGO, cap);
}

const DETAILED_MOTORS = {
        "KRAKEN_X60" : { "build" : buildKrakenX60, "print" : printKrakenX60 },
        "KRAKEN_X44" : { "build" : buildKrakenX44, "print" : printKrakenX44 }
    };

// Its mirror image across the module's diagonal
const acrossDiagonal = function(solid is map) returns map
    {
        if (solid.profile != undefined)
        {
            solid.base = [-solid.base[1], -solid.base[0], solid.base[2]];
            return solid;
        }
        solid.loops = mapArray(solid.loops, function(loop)
            {
                if (loop is map)
                {
                    return mergeMaps(loop, { "center" : [-loop.center[1], -loop.center[0]] });
                }
                return mapArray(loop, point => size(point) == 4 ? [-point[1], -point[0], -point[3], -point[2]] : [-point[1], -point[0]]);
            });
        return solid;
    };

/** The plate on the frame, its pad inside the frame's corner lightened from below. */
function buildPlate(context is Context, id is Id, side is function)
{
    const outline = [
            [-158.75, 9.525], [-149.225, 0, -155.96, 2.79], [-6.35, 0], [0, 6.35, -1.86, 1.86], [0, 149.225], [-9.525, 158.75, -2.79, 155.96],
            [-17.24, 158.75], [-26.36, 152, -22.2, 157.2], [-36.6, 136.73, -30.27, 143.6], [-78.77, 141.1, -58.74, 130.33], [-83.21, 140, -81.34, 141.95],
            [-105, 122.27, -92.7, 125.98], [-127, 122.27], [-127, 34.92], [-136.53, 25.4, -129.79, 28.19], [-149.225, 25.4], [-158.75, 15.875, -155.96, 22.61]
        ];
    const pad = [
            [-101.6, 9.11, -99.16, 10.07], [-103.98, 9.11], [-107.57, 12.7, -106.52, 10.16], [-107.57, 21.43], [-114.3, 28.16, -109.54, 26.19], [-119.86, 28.16],
            [-126.62, 34.92, -124.64, 30.14], [-126.62, 121.89], [-105, 121.89], [-82.84, 139.92, -92.49, 125.66], [-79.06, 140.86, -81.25, 141.58],
            [-39.33, 134.34, -60.42, 130.17], [-35.78, 135.35, -38.22, 134.9], [-33.34, 135.35], [-28.16, 130.18, -29.68, 133.83], [-28.16, 114.3],
            [-21.43, 107.57, -26.19, 109.54], [-12.7, 107.57], [-9.11, 103.98, -10.16, 106.52], [-9.11, 101.6], [-11.77, 98.14, -9.66, 99.69],
            [-16.18, 88.92, -15.78, 95.11], [-11.51, 65.32, -13.47, 81.31], [-9.76, 61.21, -10.8, 63.14], [-10.85, 54.28, -8.87, 57.08], [-13.43, 50.81, -12.45, 52.77],
            [-21.39, 34.48, -16.74, 42.32], [-20.89, 26.5, -22.49, 29.79], [-26.5, 20.89, -21.01, 21.01], [-34.48, 21.39, -31.02, 22.56], [-50.81, 13.43, -42.32, 16.74],
            [-54.28, 10.85, -52.77, 12.45], [-61.21, 9.76, -57.08, 8.87], [-65.32, 11.51, -63.14, 10.8], [-88.92, 16.18, -81.31, 13.47], [-98.14, 11.77, -93.95, 16.34]
        ];
    const pockets = [
            [[-123.83, 86.52, -121.73, 84.01], [-123.83, 106.55], [-120.59, 108.99, -122.81, 108.58], [-117.43, 109.02, -119.54, 108.8], [-114.98, 108.47, -116.13, 109.07], [-110.61, 104.5], [-110.33, 101.05, -109.79, 102.83], [-118.9, 85.65, -115.23, 93.69]],
            [[-101.58, 109.91, -98.45, 112.25], [-103.72, 109.4, -102.37, 109.47], [-107.49, 108.64, -105.3, 109.48], [-110.67, 108.84, -108.87, 108.18], [-112.84, 110.82], [-113.62, 113.21, -113.55, 111.91], [-113.72, 115.86, -113.51, 114.1], [-111.28, 119.1, -113.3, 118.09], [-96.47, 119.1], [-95.17, 114.38, -94.02, 117.23]],
            [[-38.58, 128.32, -40.18, 129.89], [-38.18, 124.92, -37.84, 126.18], [-40.61, 120.67], [-42.61, 119.4, -41.25, 119.93], [-46.84, 118.58, -44.64, 118.76], [-55.83, 121.17, -51.28, 120.06], [-55.27, 126.98, -58.19, 124.04], [-41.99, 129.8, -50.73, 127.31]],
            [[-36.35, 113.23, -35.64, 112.76], [-37.49, 115.11, -37.01, 113.85], [-37.86, 119.09, -38.19, 117.67], [-35.7, 122.86], [-30.96, 121.59, -32.84, 124.05], [-30.96, 114.37], [-34.95, 112.29, -32.1, 112.25]]
        ];
    const along = [-152.4, -139.7, -127, -114.3, -101.6, -38.1, -25.4];
    const holes = concatenateArrays([[[-12.7, 12.7]], mapArray(along, x => [x, 12.7]), mapArray(along, x => [-12.7, -x])]);
    buildPiece(context, id, LIGHT_GRAY, [
                side([prism(Z_DIRECTION, 0, PLATE_TOP, [outline]), prism(Z_DIRECTION, PAD_BOTTOM, 0, [pad])]),
                side([
                        prism(Z_DIRECTION, PAD_BOTTOM - 1, 3.24, pockets),
                        cylinder(Z_DIRECTION, CENTER, 101.6, PAD_BOTTOM - 1, -PAD_BOTTOM),
                        cylinder(Z_DIRECTION, CENTER, 96, PAD_BOTTOM - 1, PLATE_TOP + 1),
                        prism(Z_DIRECTION, PAD_BOTTOM - 1, PLATE_TOP + 1, mapArray(holes, center => circle(center, 4.04)))
                    ])
            ], millimeter);
    buildPiece(context, id + "screws", SCREW_BLACK, [
                side(mapArray(PLATE_SCREWS, center => turned(append(center, PAD_BOTTOM + 0.05), -Z_DIRECTION, [[0, 0], [4.58, 0], [4.58, 0.45], [2.6, 2.6], [0, 2.6]]))),
                side(mapArray(PLATE_SCREWS, center => hexSocket(append(center, PAD_BOTTOM), -Z_DIRECTION, 3.18, 2.6, 1.6)))
            ], millimeter);
}

/** The housing over the plate and the motors, with the lower one round its turret. */
function buildHousing(context is Context, id is Id, side is function, flipped is boolean)
{
    const walls = hullOf([[CENTER[0], CENTER[1], 41.275], [DRIVE[0], DRIVE[1], 30.048], [STEER[0], STEER[1], 22], [-118.237, 34.163, 8.763]], flipped);
    const rimHeight = TOP - 7.0612;
    const lean = 2 * degree;
    const inset = (rimHeight - PLATE_TOP) * tan(lean);
    const rim = hullOf([[CENTER[0], CENTER[1], 41.275 - inset], [DRIVE[0], DRIVE[1], 30.048 - inset], [STEER[0], STEER[1], 22 - inset], [-118.237, 34.163, 8.763 - inset]], flipped);
    const origin = zeroVector(3) * meter;
    extrudeLeaning(context, id + "walls", origin, walls, (PLATE_TOP - 0.1) * millimeter, rimHeight * millimeter, lean);
    extrudeLeaning(context, id + "rim", origin, rim, rimHeight * millimeter, TOP * millimeter, 45 * degree);
    extrudeTurret(context, id + "turret", origin);

    const motors = [
            [-20, 136.53], [-20, 200], [-140, 200], [-140, 122.27], [-105, 122.27], [-83.21, 140, -92.7, 125.98], [-78.77, 141.1, -81.34, 141.95], [-36.85, 136.53, -58.74, 130.33]
        ];
    // The groove its encoder's wire runs in
    const groove = [[-140, 62.31], [-88, 62.31], [-88, 71.04], [-140, 71.04]];
    const cuts = concatenateArrays([
                [prism(Z_DIRECTION, -10, SEAT, [motors]), prism(Z_DIRECTION, 49.34, TOP + 1, [groove])],
                mapArray(TOP_SCREWS, center => cylinder(Z_DIRECTION, center, 11.1, 27.78, TOP + 1)),
                mapArray(STEP_SCREWS, center => cylinder(Z_DIRECTION, center, 11.1, 8.95, TOP + 1)),
                [cylinder(Z_DIRECTION, STEER, 12.7, 49.21, TOP + 1), cylinder(Z_DIRECTION, DRIVE, 25.4, 49.21, TOP + 1)],
                mapArray(INSERTS, center => cylinder(Z_DIRECTION, center, 6.35, TOP - INSERT_DEPTH, TOP + 1))
            ]);
    const housing = evaluateQuery(context, solidsOf(id));
    buildPiece(context, id + "cuts", HOUSING_BLACK, [side(cuts)], millimeter);
    subtractSolids(context, id + "cut", qUnion(housing), id + "cuts");
    uniteSolids(context, id + "unite", qUnion(housing));
    colorFaces(context, qUnion(housing), HOUSING_BLACK);

    buildSocketHeads(context, id + "screws", side, concatenateArrays([
                    mapArray(TOP_SCREWS, center => { "at" : append(center, 27.78), "tip" : 15.7 }),
                    mapArray(STEP_SCREWS, center => { "at" : append(center, 8.95), "tip" : 3.2 })
                ]));
    buildPiece(context, id + "inserts", INSERT_BRASS, [
                side([prism(Z_DIRECTION, TOP - INSERT_DEPTH, TOP, mapArray(INSERTS, center => circle(center, 6.4)))]),
                side([prism(Z_DIRECTION, TOP - INSERT_DEPTH, TOP + 1, mapArray(INSERTS, center => circle(center, 4.04)))])
            ], millimeter);
}

/** #10 socket head screws, each `at` its head's seat and down to its `tip`. */
function buildSocketHeads(context is Context, id is Id, side is function, screws is array)
{
    buildPiece(context, id, SCREW_BLACK, [
                side(mapArray(screws, screw => turned(screw.at, Z_DIRECTION, [[0, screw.tip - screw.at[2]], [2.41, screw.tip - screw.at[2]], [2.41, -0.05], [3.96, -0.05], [3.96, 4.35], [3.5, 4.83], [0, 4.83]]))),
                side(mapArray(screws, screw => hexSocket(screw.at, Z_DIRECTION, 3.97, 4.83, 2.98)))
            ], millimeter);
}

/** What's on its top: the encoder's cap, the cover over its electronics, and the ends of its motors' shafts. */
function buildLid(context is Context, id is Id, side is function, flipped is boolean)
{
    const capScrews = [[CENTER[0], CENTER[1] - 21.43], [CENTER[0], CENTER[1] + 21.43]];
    buildPiece(context, id + "cap", CAP_GRAY, [
                side([turned(append(CENTER, TOP), Z_DIRECTION, [[0, -0.1], [27.42, -0.1], [27.42, 0], [25.04, CAP_TOP - TOP], [0, CAP_TOP - TOP]])]),
                side([prism(Z_DIRECTION, CAP_TOP - 2.03, CAP_TOP + 1, mapArray(capScrews, center => circle(center, 6.35)))])
            ], millimeter);
    buildPiece(context, id + "capScrews", SCREW_BLACK, [
                side(mapArray(capScrews, center => turned(append(center, CAP_TOP - 2.1), Z_DIRECTION, [[0, 0], [2.6, 0], [2.6, 0.6], [1.7, 1.6], [0, 1.6]]))),
                side(concatenateArrays(mapArray(capScrews, center => [
                                    prism(Z_DIRECTION, CAP_TOP - 1.4, CAP_TOP, [rectangle([center[0] - 1.4, center[1] - 0.3], [center[0] + 1.4, center[1] + 0.3])]),
                                    prism(Z_DIRECTION, CAP_TOP - 1.4, CAP_TOP, [rectangle([center[0] - 0.3, center[1] - 1.4], [center[0] + 0.3, center[1] + 1.4])])
                                ])))
            ], millimeter);

    const cover = hullOf([[-64.13, 114.77, 7.94], [-64.13, 135.75, 7.94], [-73.71, 141.69, 7.94], [-82.66, 139.13, 7.94], [-82.66, 114.77, 7.94]], flipped);
    extrudeLeaning(context, id + "cover", zeroVector(3) * meter, cover, (TOP - 0.05) * millimeter, (TOP + 3.175) * millimeter, 45 * degree);
    colorFaces(context, solidsOf(id + "cover"), LIGHT_GRAY);

    const shaft = [[0, -6.4], [5.56, -6.4], [5.56, 3.35], [0, 3.35]];
    buildPiece(context, id + "shafts", SCREW_BLACK, [
                side([
                        turned(append(STEER, TOP), Z_DIRECTION, shaft),
                        turned(append(DRIVE, TOP), Z_DIRECTION, shaft),
                        cylinder(Z_DIRECTION, DRIVE, 23.81, TOP - 6.4, TOP)
                    ])
            ], millimeter);
    buildPiece(context, id + "shaftScrews", SCREW_BLACK, [
                side(mapArray([STEER, DRIVE], center => turned(append(center, TOP + 3.3), Z_DIRECTION, [[0, 0], [4, 0], [4, 0.8], [2.6, 2.45], [0, 2.45]]))),
                side(mapArray([STEER, DRIVE], center => hexSocket(append(center, TOP), Z_DIRECTION, 3.18, 5.75, 1.8)))
            ], millimeter);
}

/** The turret its forks hang from, turning in its bearing in the plate. */
function buildTurret(context is Context, id is Id, side is function)
{
    buildPiece(context, id + "bearing", STANDARD_COLORS[StandardColor.ANDYMARK_ALUMINUM_GEARS], [[tube(append(CENTER, -2.67), Z_DIRECTION, 89, 101.7, 5.85)]], millimeter);
    // Hollow over the wheel, between where its forks bolt on
    buildPiece(context, id + "ring", LIGHT_GRAY, [
                [cylinder(Z_DIRECTION, CENTER, 89.2, PAD_BOTTOM, PLATE_TOP)],
                [prism(Z_DIRECTION, PAD_BOTTOM - 1, PLATE_TOP + 1, [[[-36.2, 37.67, CENTER[0], 24.765], [-36.2, 95.68], [-100.49, 91.45, CENTER[0], 108.585], [-100.49, 41.9]]])]
            ], millimeter);
}

/** The arm its wheel is driven through, with a rib each side of its axle. */
function buildSteerFork(context is Context, id is Id)
{
    const inner = -34.6;
    buildPiece(context, id + "arm", LIGHT_GRAY, [[
                    prism(Z_DIRECTION, -70.64, PAD_BOTTOM + 0.1, [[[inner, 40.9], [-28.16, 40.9], [-28.16, 92.45, -20.32, CENTER[1]], [inner, 92.45]]])
                ]], millimeter);
    carve(context, id + "carve", solidsOf(id + "arm"), [
                    // Outside slopes in to its round end
                    prism(Y_DIRECTION, 30, 100, [[[-36, -10], [-36, -19.5], [-72, -34], [-72, -10]]]),
                    prism(X_DIRECTION, -50, 0, [[[30, -56], [43.4, -56], [56, -67.9], [60, -70], [73.35, -70], [77.35, -67.9], [89.95, -56], [100, -56], [100, -80], [30, -80]]]),
                    prism(X_DIRECTION, -32.6, 0, [[[43.66, -80], [43.66, -35.15], [46.1, -32.7, 44.37, -33.42], [53.5, -32.7], [56.36, -35.56, 55.52, -33.54], [56.36, -80]]]),
                    prism(X_DIRECTION, -32.6, 0, [[[89.69, -80], [89.69, -35.15], [87.25, -32.7, 88.98, -33.42], [79.85, -32.7], [76.99, -35.56, 77.83, -33.54], [76.99, -80]]]),
                    prism(X_DIRECTION, -32.6, 0, [[[59.53, -80], [59.53, -39.21], [62.71, -36.04, 60.46, -36.97], [70.64, -36.04], [73.82, -39.21, 72.89, -36.97], [73.82, -80]]]),
                    // Round the head of the screw that holds it
                    prism(X_DIRECTION, inner + 2, 0, [[[53.58, 2], [53.58, -10.56], [58.66, -15.64, 55.07, -14.15], [74.69, -15.64], [79.77, -10.56, 78.28, -14.15], [79.77, 2]]])
                ]);
    buildPiece(context, id + "boss", LIGHT_GRAY, [[
                    prism(Z_DIRECTION, -35.9, -15.42, [[[inner, 52.225], [inner, 81.125, -15.45, CENTER[1]]]])
                ]], millimeter);
    const heads = mapArray([49.78, 83.57], y => [-29.21, y, -32.65]);
    buildPiece(context, id + "screws", SCREW_BLACK, [
                concatenateArrays([
                            [turned([-28, CENTER[1], -15.5], Z_DIRECTION, [[0, 0], [8.25, 0], [8.25, 2.7], [4.5, 6.2], [4.5, 12.4], [0, 12.4]])],
                            mapArray(heads, head => turned(head, -Z_DIRECTION, [[0, 0], [3.97, 0], [3.97, 4.35], [3.5, 4.75], [0, 4.75]])),
                            [turned([-32.7, CENTER[1], AXLE_HEIGHT], X_DIRECTION, [[0, 0], [3.96, 0], [3.96, 0.5], [3, 1.5], [0, 1.5]])]
                        ]),
                concatenateArrays([
                            mapArray(heads, head => hexSocket(head, -Z_DIRECTION, 3.97, 4.75, 2.9)),
                            [hexSocket([-32.7, CENTER[1], AXLE_HEIGHT], X_DIRECTION, 3.18, 1.5, 1)]
                        ])
            ], millimeter);
}

/** The arm on the wheel's other side, tapering to its axle. */
function buildFarFork(context is Context, id is Id)
{
    const mirrorY = loop => mapArray(loop, point => [2 * CENTER[1] - point[0], point[1]]);
    const edge = [[41.28, PAD_BOTTOM + 0.1], [41.28, -9.5], [47.6, -20.9], [58.6, -44], [60.3, -48.6], [CENTER[1], -52.4]];
    const headRoom = [[40, -20.9], [57.4, -20.9], [62.6, -44], [40, -44]];
    const pads = mapArray([53.2, 80.15], y => [y, -13]);
    buildPiece(context, id + "arm", LIGHT_GRAY, [[
                    prism(X_DIRECTION, -114, -99.6, [concatenateArrays([edge, mirrorY(reverse(subArray(edge, 0, 5)))])])
                ]], millimeter);
    carve(context, id + "carve", solidsOf(id + "arm"), [
                    prism(Z_DIRECTION, -60, 2, outside([[CENTER[0] - 46.35, CENTER[1]], [CENTER[0] + 46.35, CENTER[1], CENTER[0], CENTER[1] - 46.35], [CENTER[0] - 46.35, CENTER[1], CENTER[0], CENTER[1] + 46.35]], 130)),
                    prism(Y_DIRECTION, 30, 100, [[[-20, -120], [-20, -112.6], [-56, -105.2], [-56, -120]]]),
                    prism(X_DIRECTION, -120, -104.7, [roundedRectangle([61.91, -39.69], [71.44, -6.35], 3.175)]),
                    prism(X_DIRECTION, -120, -102.5, [headRoom, mirrorY(headRoom)]),
                    prism(X_DIRECTION, -120, -110.4, mapArray(pads, center => hexagon(center, 10.5)))
                ]);
    const heads = mapArray([52.39, 80.96], y => [-105.41, y, -20.85]);
    buildPiece(context, id + "screws", SCREW_BLACK, [
                concatenateArrays([
                            mapArray(heads, head => turned(head, -Z_DIRECTION, [[0, 0], [3.97, 0], [3.97, 3.7], [3.5, 4.13], [0, 4.13]])),
                            [cylinder(X_DIRECTION, [CENTER[1], AXLE_HEIGHT], 4.1, -107.9, -105)]
                        ]),
                mapArray(heads, head => hexSocket(head, -Z_DIRECTION, 3.97, 4.13, 2.5))
            ], millimeter);
}

function buildWheel(context is Context, id is Id)
{
    const outside = [-96.8375, CENTER[1], AXLE_HEIGHT];
    var tread = [[46, 1.5875]];
    // Its grooves, evenly across it
    tread = append(tread, [50.8, 1.5875]);
    for (var i in range(1, 8))
    {
        const at = 1.5875 + i * 6.35;
        tread = concatenateArrays([tread, [[50.8, at - 0.6], [49.6, at - 0.6], [49.6, at + 0.6], [50.8, at + 0.6]]]);
    }
    tread = concatenateArrays([tread, [[50.8, 58.7375], [46, 58.7375]]]);
    buildPiece(context, id + "tread", TREAD_GRAY, [[turned(outside, X_DIRECTION, tread)]], millimeter);
    const bolts = mapArray(range(0, 5), i => [CENTER[1] + 14.29 * cos((15.7 + 60 * i) * degree), AXLE_HEIGHT + 14.29 * sin((15.7 + 60 * i) * degree)]);
    buildPiece(context, id + "hub", BLACK, [[
                    turned(outside, X_DIRECTION, [
                                [4.7, 7.15], [19.7, 7.15], [19.7, 0.5], [23, 0.5], [25.8, 4.76], [30, 4.76], [35.1, 0.93], [37.4, 0], [45.3, 0], [46.05, 0.67],
                                [46.05, 59.66], [45.3, 60.325], [37.4, 60.325], [34.65, 58.74], [28, 46.83], [25, 45.25], [19, 45.25], [19, 46.04], [17.5, 49.04], [4.7, 49.04]
                            ])
                ], [prism(X_DIRECTION, -75, -40, mapArray(bolts, center => circle(center, 4.98)))]], millimeter);
    // Its axle, with the bearing and spacer on one side and the disc it's driven by on the other
    buildPiece(context, id + "axle", LIGHT_GRAY, [[
                    cylinder(X_DIRECTION, [CENTER[1], AXLE_HEIGHT], 9.5, -101.6, -33),
                    cylinder(X_DIRECTION, [CENTER[1], AXLE_HEIGHT], 15.88, -105.8, -96),
                    cylinder(X_DIRECTION, [CENTER[1], AXLE_HEIGHT], 22, -48, -34.5)
                ]], millimeter);
    buildPiece(context, id + "bearing", STEEL_GRAY, [[tube([-96.6, CENTER[1], AXLE_HEIGHT], X_DIRECTION, 15.8, 39.5, 7)]], millimeter);
}

/** Lightens the L plate from its outside, clear of its screws. */
function cutLPlatePockets(context is Context, id is Id, plate is Query, definition is map)
{
    const legs = [
            [[-37.47, 5.08], [-38.6, 9.9, -39.94, 7.04], [-25.44, 18.6, -31.75, 13.84], [-21.13, 18.43, -23.25, 19.36], [-19.48, 16.78], [-18.61, 13.9, -18.79, 15.75], [-17.56, 9.13, -18.68, 11.9], [-19.61, 5.08, -17.34, 6.47]],
            [[-108.31, 13.37, -108.47, 11.14], [-104.27, 15.7, -107.05, 15.86], [-94.75, 9.9, -99.64, 12.59], [-95.88, 5.08, -93.41, 7.04], [-107.39, 5.08], [-109.44, 9.13, -109.66, 6.47]],
            [[-148.35, 17.17, -146.4, 13.3], [-146.64, 21.59, -149.09, 19.74], [-120.06, 21.59], [-118.35, 17.17, -117.78, 20.18], [-119.16, 9.13, -120.3, 13.3], [-121.21, 5.08, -118.94, 6.47], [-145.49, 5.08], [-147.54, 9.13, -147.76, 6.47]]
        ];
    const above = definition.lPlate == SdsLPlate.ABOVE_FRAME;
    const outer = lPlateFace(definition.lPlate, definition.lPlateSpacing) / millimeter + (above ? 7.9375 : -7.9375);
    const cut = above ? prism(Z_DIRECTION, outer - 6.4, outer + 1, legs) : prism(Z_DIRECTION, outer - 1, outer + 6.4, legs);
    buildPiece(context, id, LIGHT_GRAY, [[cut, acrossDiagonal(cut)]], millimeter);
    subtractSolids(context, id + "cut", plate, id);
}

// Cuts each of `solids` out of `body` in turn, as together they meet along edges
function carve(context is Context, id is Id, body is Query, solids is array)
{
    for (var i, solid in solids)
    {
        const cutId = id + ("cut" ~ i);
        buildPiece(context, cutId, LIGHT_GRAY, [[solid]], millimeter);
        subtractSolids(context, cutId + "subtract", body, cutId);
    }
    colorFaces(context, body, LIGHT_GRAY);
}

// The outline a band pulled tight round `circles`, each [x, y, radius] on side A, takes
function hullOf(circles is array, flipped is boolean) returns array
{
    const placed = mapArray(circles, each => flipped ? [vector(-each[1], -each[0]) * millimeter, each[2] * millimeter] : [vector(each[0], each[1]) * millimeter, each[2] * millimeter]);
    return hullOutline(flipped ? reverse(placed) : placed);
}
