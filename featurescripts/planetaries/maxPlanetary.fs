FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

// Also exports the enum its stages are of
export import(path : "blockPlanetaries/blockPlanetaryTables.gen.fs", version : "");
import(path : "core/coreUtils.fs", version : "");
import(path : "core/decals.fs", version : "");
import(path : "core/robotFeature.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "core/tappedHole.fs", version : "");
import(path : "elevatorBlocks/blockShapes.fs", version : "");
// Also exports the enums its motor is of
export import(path : "motors/libraryMotor.fs", version : "");
export import(path : "planetaries/planetaryTables.gen.fs", version : "");
Ratio2::import(path : "planetaries/maxPlanetary2.png", version : "");
Ratio3::import(path : "planetaries/maxPlanetary3.png", version : "");
Ratio4::import(path : "planetaries/maxPlanetary4.png", version : "");
Ratio5::import(path : "planetaries/maxPlanetary5.png", version : "");
Ratio9::import(path : "planetaries/maxPlanetary9.png", version : "");

/**
 * REV's MAXPlanetary with its standard input and output, in millimeters, from MAXPlanetary-2-Stage.step. Its axis is Z, its
 * cartridges hang down from the XY plane, and its input stands on it.
 */

const STAGE = 12.7;
const INPUT_TOP = 19.05;
const OUTPUT_BLOCK = 12.7;
const OUTPUT_HEIGHT = 19.05;
const HALF_WIDTH = 25.4;
// A cartridge's sides are recessed round the panel its label's on
const RECESS = 0.5;
const PANEL_HALF_WIDTH = 9.52;
// Just inside its input's and output's sides, which it would unite with
const PANEL_INSET = 0.03;
const EAR = [26.99, 21.43];
const LUG_ANGLES = [0, 45, 180, 225];
const MOTOR_SCREW = [21.14, 14.09];
const HOLES_10_32 = TAPPED_HOLE_10_32.holeDiameter / millimeter;

const X44_PLATE = 9.525;
// How far each motor is turned for its holes to meet the input's screws, from its bump or wires to +X
const SCREW_ANGLE = 33.69 * degree;
const MOTOR_TURNS = {
        LibraryMotor.KRAKEN_X60 : SCREW_ANGLE - 30 * degree,
        LibraryMotor.KRAKEN_X44 : 0 * degree,
        LibraryMotor.NEO_550 : 0 * degree,
        LibraryMotor.FALCON_500_V1_V2 : SCREW_ANGLE - 60 * degree,
        LibraryMotor.FALCON_500_V3 : SCREW_ANGLE - 60 * degree
    };
const NEO_TURN = SCREW_ANGLE - 45 * degree;

const LABEL_IMAGES = {
        MaxCartridge.RATIO_2 : Ratio2::BLOB_DATA,
        MaxCartridge.RATIO_3 : Ratio3::BLOB_DATA,
        MaxCartridge.RATIO_4 : Ratio4::BLOB_DATA,
        MaxCartridge.RATIO_5 : Ratio5::BLOB_DATA,
        MaxCartridge.RATIO_9 : Ratio9::BLOB_DATA
    };

/** Builds a MAXPlanetary. `definition` holds its feature's parameters (planetaries.fs). */
export function buildMaxPlanetary(context is Context, id is Id, definition is map)
{
    const cartridges = subArray([definition.ratio1, definition.ratio2, definition.ratio3, definition.ratio4], 0, MAX_STAGE_COUNTS[definition.stages]);
    const top = -STAGE * size(cartridges);

    buildInput(context, id + "input");
    buildCartridges(context, id + "cartridges", size(cartridges));
    const lugs = buildOutput(context, id + "output", top);
    var motorTop = INPUT_TOP;
    if (definition.motor == LibraryMotor.KRAKEN_X44)
    {
        buildX44Plate(context, id + "plate");
        motorTop += X44_PLATE;
    }
    var motor;
    if (definition.motor != LibraryMotor.NONE)
    {
        const turn = MOTOR_TURNS[definition.motor] ?? NEO_TURN;
        motor = {
                "motor" : definition.motor,
                "wiring" : definition.wiring,
                "mounted" : true,
                "place" : toWorld(coordSystem(vector(0, 0, motorTop) * millimeter, vector(cos(turn), sin(turn), 0), -Z_DIRECTION))
            };
        buildLibraryMotor(context, id + "motor", motor);
    }

    const body = qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID);
    opBoolean(context, id + "union", { "tools" : body, "operationType" : BooleanOperationType.UNION });
    markTapped(context, id + "sideHoles", body, sideHoles(top), 12.7);
    const bottom = top - OUTPUT_HEIGHT;
    markTapped(context, id + "faceHoles", body, mapArray(lugs, center => ({ "start" : [center[0], center[1], bottom], "direction" : Z_DIRECTION })), 15);

    printLabels(context, id + "labels", body, cartridges);
    if (motor != undefined)
    {
        printLibraryMotor(context, id + "print", body, motor);
    }
    opMateConnector(context, id + "mateConnector", { "coordSystem" : coordSystem(vector(0, 0, bottom) * millimeter, X_DIRECTION, Z_DIRECTION), "owner" : body });
    opMateConnector(context, id + "inputMateConnector", { "coordSystem" : coordSystem(vector(0, 0, motorTop) * millimeter, X_DIRECTION, Z_DIRECTION), "owner" : body });
    cleanup(context, id + "deleteSketches", qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES));

    var ratio = 1;
    for (var cartridge in cartridges)
    {
        ratio *= MAX_CARTRIDGES[cartridge].ratio;
    }
    const properties = { "name" : "MAXPlanetary (" ~ ratio ~ ":1)", "vendor" : "REV Robotics", "url" : "https://www.revrobotics.com/maxplanetary-system-kit/" };
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.NAME, "value" : properties.name });
    setDescription(context, body, properties);
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.VENDOR, "value" : properties.vendor });
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.MATERIAL, "value" : ALUMINUM });
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.APPEARANCE, "value" : BLACK });
}

/** Its outline, `half` from its axis to its sides, with an ear for the screws that hold its stages at two of its corners. */
function maxOutline(half is number) returns array
{
    const side = [[half, -14.23], [half, 16.76 + HALF_WIDTH - half], [16.76 + HALF_WIDTH - half, half], [-28.63, half], [-30.96, 23.08], [-30.96, 19.79]];
    return concatenateArrays([side, mapArray(side, point => [-point[0], -point[1]])]);
}

const bothWays = function(point is array) returns array
    {
        return [point, [-point[0], -point[1]]];
    };

const EARS = bothWays([-EAR[0], EAR[1]]);

function buildInput(context is Context, id is Id)
{
    const corner = bothWays(MOTOR_SCREW);
    buildPiece(context, id + "block", BLACK, [
                [prism(Z_DIRECTION, -0.05, INPUT_TOP, [maxOutline(HALF_WIDTH)])],
                concatenateArrays([
                            // Round its ears' screws, and the motor's in its other corners
                            [prism(Z_DIRECTION, 3.175, INPUT_TOP + 1, concatenateArrays(mapArray([1, -1], side => [
                                                    [[-side * 21, side * 40], [-side * 21, side * 19.5], [-side * 25.6, side * 14.6, -side * 22.4, side * 16.2], [-side * 40, side * 14.6], [-side * 40, side * 40]]
                                                ])))],
                            [prism(Z_DIRECTION, 0.6, 15.88, mapArray(corner, center => slot(center, [center[0] * 1.6, center[1] * 1.6], 9.2)))],
                            [cylinder(Z_DIRECTION, [0, 0], 38.1, -1, 16.05), cylinder(Z_DIRECTION, [0, 0], 19.1, 15, INPUT_TOP + 1)],
                            [prism(Z_DIRECTION, 15, INPUT_TOP + 1, [
                                        circle([12.5, 0], 3.2), circle([-12.5, 0], 3.2), circle([0, 14.5], 4.3), circle([0, -14.5], 4.3),
                                        circle([10.26, 10.26], 5), circle([-10.26, 10.26], 5), circle([-10.26, -10.26], 5), circle([10.26, -10.26], 5)
                                    ])],
                            cutHoles(filter(sideHoles(0), hole => hole.start[2] > 0), 6)
                        ])
            ], millimeter);
    buildSocketHeads(context, id + "motorScrews", corner, 15.93, -1);
    buildSocketHeads(context, id + "stageScrews", EARS, 3.125, 1);
}

/** #10 socket heads on `seat`, facing up where `side` is 1 and down where it's -1. */
function buildSocketHeads(context is Context, id is Id, centers is array, seat is number, side is number)
{
    const axis = Z_DIRECTION * side;
    buildPiece(context, id, STEEL_GRAY, [
                mapArray(centers, center => turned(append(center, seat), axis, [[0, 0], [3.96, 0], [3.96, 4.4], [3.5, 4.88], [0, 4.88]])),
                mapArray(centers, center => hexSocket(append(center, seat), axis, 3.97, 4.88, 2.5))
            ], millimeter);
}

/** Its cartridges, one under another: each one's panels, and the clips that hold it closed. */
function buildCartridges(context is Context, id is Id, count is number)
{
    const half = HALF_WIDTH - RECESS;
    const bottom = -STAGE * count;
    const seams = mapArray(range(0, count), i => -STAGE * i);
    buildPiece(context, id + "housings", BLACK, [
                [prism(Z_DIRECTION, bottom, 0, [maxOutline(half)])],
                mapArray(seams, z => prism(Z_DIRECTION, z - 0.12, z + 0.12, outside(maxOutline(half - 0.3), 45)))
            ], millimeter);
    var panels = [];
    var clips = [];
    var windows = [];
    for (var i in range(0, count - 1))
    {
        const top = -STAGE * i;
        // On each side, `along` it from its middle to its right as it's seen
        for (var side in [[X_DIRECTION, 1], [X_DIRECTION, -1], [Y_DIRECTION, 1], [Y_DIRECTION, -1]])
        {
            const box = function(depth, reach, along, z)
                {
                    const from = side[1] * (HALF_WIDTH - depth);
                    const to = side[1] * (HALF_WIDTH + reach);
                    // Its right is +Y seen from +X, and -X seen from +Y
                    const right = side[0] == X_DIRECTION ? side[1] : -side[1];
                    const low = min(along[0] * right, along[1] * right);
                    const high = max(along[0] * right, along[1] * right);
                    return prism(side[0], min(from, to), max(from, to), [
                                side[0] == X_DIRECTION ? rectangle([low, z[0]], [high, z[1]]) : rectangle([z[0], low], [z[1], high])
                            ]);
                };
            panels = append(panels, box(1, -PANEL_INSET, [-PANEL_HALF_WIDTH, PANEL_HALF_WIDTH], [top - 11.43, top + 0.9]));
            for (var clip in [[[-13.97, -11.43], [-10.87, -9.6]], [[11.43, 13.97], [-3.1, -1.83]]])
            {
                const across = [clip[0][0] - 0.15, clip[0][1] + 0.15];
                const up = [top + clip[1][0] - 0.7, top + clip[1][1] + 0.7];
                clips = append(clips, box(3, -0.15, across, up));
                windows = append(windows, box(0.6, 1, [clip[0][0] + 0.45, clip[0][1] - 0.45], [top + clip[1][0], top + clip[1][1]]));
            }
        }
    }
    buildPiece(context, id + "panels", BLACK, [panels], millimeter);
    buildPiece(context, id + "clips", LIGHT_GRAY, [clips, windows], millimeter);
}

/** Its output under `top`, on the bearings its hex turns in. Returns its mounting holes' centers. */
function buildOutput(context is Context, id is Id, top is number) returns array
{
    const bottom = top - OUTPUT_HEIGHT;
    const lugs = concatenateArrays([mapArray(LUG_ANGLES, angle => [HALF_WIDTH * cos(angle * degree), HALF_WIDTH * sin(angle * degree)]), EARS]);
    // Between its lugs, on its two open sides
    const gaps = concatenateArrays(mapArray([1, -1], side => [
                        [[side * 40, side * 5.2], [side * 22.5, side * 5.2], [side * 23.6, side * 11.5, side * 19.8, side * 8.3], [side * 40, side * 11.5]],
                        [[side * 40, -side * 5.2], [side * 22.5, -side * 5.2], [side * 22.5, -side * 16, side * 19.8, -side * 10.5], [side * 40, -side * 14.5]]
                    ]));
    buildPiece(context, id + "block", BLACK, [
                concatenateArrays([
                            [prism(Z_DIRECTION, top - OUTPUT_BLOCK, top + 0.05, [maxOutline(HALF_WIDTH)])],
                            [cylinder(Z_DIRECTION, [0, 0], 41.28, bottom, top)],
                            mapArray(lugs, center => prism(Z_DIRECTION, bottom, top - 3.2, [slot([center[0] * 0.55, center[1] * 0.55], [center[0] * 0.985, center[1] * 0.985], abs(center[0]) > HALF_WIDTH ? 7.6 : 8.8)]))
                        ]),
                concatenateArrays([
                            [prism(Z_DIRECTION, bottom - 1, top - 3.175, gaps)],
                            [cylinder(Z_DIRECTION, [0, 0], 32, bottom - 1, bottom + 7)],
                            [prism(Z_DIRECTION, bottom - 1, bottom + 14, mapArray(lugs, center => circle(center, HOLES_10_32)))],
                            cutHoles(filter(sideHoles(top), hole => hole.start[2] < 0), 10)
                        ])
            ], millimeter);
    buildPiece(context, id + "bearing", STEEL_GRAY, [
                [tube([0, 0, bottom + 0.3], Z_DIRECTION, 22, 32.1, 6.9)],
                [tube([0, 0, bottom - 1], Z_DIRECTION, 25.5, 29.5, 1.7)]
            ], millimeter);
    buildPiece(context, id + "hub", UNCOATED_STEEL_GRAY, [
                [cylinder(Z_DIRECTION, [0, 0], 22.2, bottom + 0.05, bottom + 13)],
                [prism(Z_DIRECTION, bottom - 1, bottom + 11, [hexagon([0, 0], 12.75)])]
            ], millimeter);
    buildPiece(context, id + "hubScrew", STEEL_GRAY, [
                [cylinder(Z_DIRECTION, [0, 0], 7, bottom + 8, bottom + 11.1)],
                [prism(Z_DIRECTION, bottom + 7, bottom + 10, [hexagon([0, 0], 3.97)])]
            ], millimeter);
    return lugs;
}

/** The plate a Kraken X44 bolts to, on its input. */
function buildX44Plate(context is Context, id is Id)
{
    buildPiece(context, id, BLACK, [
                [prism(Z_DIRECTION, INPUT_TOP - 0.05, INPUT_TOP + X44_PLATE, [roundedRectangle([-30, -25.15], [30, 25.15], 9)])],
                [prism(Z_DIRECTION, INPUT_TOP + 1, INPUT_TOP + X44_PLATE + 1, mapArray(bothWays([26, 18]), center => circle(center, HOLES_10_32)))]
            ], millimeter);
}

/** The tapped holes in its input's sides, and in its output's under `top`: each one's `start`, and its `direction` in. */
function sideHoles(top is number) returns array
{
    var holes = [];
    for (var side in [1, -1])
    {
        for (var x in [-12.7, 0, 12.7])
        {
            holes = concatenateArrays([holes, mapArray([6.35, top - 6.35], z => { "start" : [x, side * HALF_WIDTH, z], "direction" : -Y_DIRECTION * side })]);
        }
    }
    return holes;
}

function cutHoles(holes is array, depth is number) returns array
{
    return mapArray(holes, function(hole)
        {
            const from = hole.start[1];
            const to = from + hole.direction[1] * depth;
            const past = from - hole.direction[1];
            return cylinder(Y_DIRECTION, [hole.start[2], hole.start[0]], HOLES_10_32, min(past, to), max(past, to));
        });
}

function markTapped(context is Context, id is Id, body is Query, holes is array, depth is number)
{
    markHolesAt(context, id, body, mapArray(holes, hole => {
                        "start" : vector(hole.start) * millimeter,
                        "direction" : hole.direction,
                        "length" : depth * millimeter,
                        "blind" : true
                    }), TAPPED_HOLE_10_32);
}

/** Each cartridge's label, on its panels on both sides across X, read with its motor up. */
function printLabels(context is Context, id is Id, body is Query, cartridges is array)
{
    for (var i, cartridge in cartridges)
    {
        for (var side in [1, -1])
        {
            const system = coordSystem(vector(side * (HALF_WIDTH - PANEL_INSET), 0, -STAGE * i - 5.2) * millimeter, Y_DIRECTION * side, X_DIRECTION * side);
            printFlat(context, id + ("label" ~ i ~ (side == 1 ? "a" : "b")), body, system.origin, LABEL_IMAGES[cartridge], MAX_CARTRIDGES[cartridge].label, system);
        }
    }
}
