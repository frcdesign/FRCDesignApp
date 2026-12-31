FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/coreUtils.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "core/tappedHole.fs", version : "");
import(path : "elevatorBlocks/blockShapes.fs", version : "");
// Also exports the enums its motor is of
export import(path : "motors/libraryMotor.fs", version : "");
export import(path : "planetaries/planetaryTables.gen.fs", version : "");

/**
 * AndyMark's Sport Gearbox with its CIM, NEO and Kraken input, in millimeters, from FRCDesignLib's CAD of it at 4:1 and 16:1.
 * Its axis is Z: its housing stands on the XY plane, its output under it and its motor over it.
 */

const HOUSING_COLOR = color(0.2, 0.26, 0.41);
const FIRST_STAGE = 31.496;
const STAGE = 12.7;
const BLOCK = 26.8;
const HALF_WIDTH = 23.8125;
const HALF_FACE = 22.225;
// Just past its block's and output's sides, which it would unite with
const HALF_HOUSING = 22.27;
const SCREW = 17.96;
const OUTPUT_BOTTOM = -9.525;
const SHAFT_PAST = 0.265;
const HOLES_10_32 = TAPPED_HOLE_10_32.holeDiameter / millimeter;
const SIDE_HOLE_DEPTH = 6.35;
const LONG_SCREWS = [[SCREW, SCREW], [-SCREW, -SCREW]];
const SHORT_SCREWS = [[-SCREW, SCREW], [SCREW, -SCREW]];

// How far each motor is turned for its holes to meet the block's screws, from its bump or wires to +X
const MOTOR_TURNS = {
        LibraryMotor.KRAKEN_X60 : -15 * degree,
        LibraryMotor.NEO_2_0 : 0 * degree,
        LibraryMotor.NEO : 0 * degree,
        LibraryMotor.CIM : -45 * degree
    };

/** Builds a Sport Gearbox. `definition` holds its feature's parameters (planetaries.fs). */
export function buildSportGearbox(context is Context, id is Id, definition is map)
{
    const ratio = SPORT_RATIOS[definition.ratio];
    const shaftLength = SPORT_SHAFTS[definition.shaftLength];
    const top = FIRST_STAGE + STAGE * (ratio.stages - 1);
    const motorTop = top + BLOCK;
    const shaftEnd = OUTPUT_BOTTOM - SHAFT_PAST - 25.4 * shaftLength;

    buildHousing(context, id + "housing", top);
    buildMotorBlock(context, id + "motorBlock", top, definition.motor == LibraryMotor.NONE);
    buildOutput(context, id + "output", shaftEnd);

    var motor;
    if (definition.motor != LibraryMotor.NONE)
    {
        const turn = MOTOR_TURNS[definition.motor];
        motor = {
                "motor" : definition.motor,
                "wiring" : definition.wiring,
                "mounted" : true,
                "place" : toWorld(coordSystem(vector(0, 0, motorTop - 0.05) * millimeter, vector(cos(turn), sin(turn), 0), -Z_DIRECTION))
            };
        buildLibraryMotor(context, id + "motor", motor);
    }

    const body = qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID);
    opBoolean(context, id + "union", { "tools" : body, "operationType" : BooleanOperationType.UNION });
    markHolesAt(context, id + "sideHoles", body, mapArray(sideHoles(top), hole => {
                        "start" : vector(hole[0] * HALF_WIDTH, hole[1], hole[2]) * millimeter,
                        "direction" : -X_DIRECTION * hole[0],
                        "length" : SIDE_HOLE_DEPTH * millimeter,
                        "blind" : true
                    }), TAPPED_HOLE_10_32);
    markHolesAt(context, id + "shaftHole", body, [{
                    "start" : vector(0, 0, shaftEnd) * millimeter,
                    "direction" : Z_DIRECTION,
                    "length" : 11.9 * millimeter,
                    "blind" : true
                }], TAPPED_HOLE_10_32);
    if (motor != undefined)
    {
        printLibraryMotor(context, id + "print", body, motor);
    }
    for (var name, z in { "mateConnector" : OUTPUT_BOTTOM, "inputMateConnector" : motorTop, "shaftMateConnector" : shaftEnd })
    {
        opMateConnector(context, id + name, { "coordSystem" : coordSystem(vector(0, 0, z) * millimeter, X_DIRECTION, Z_DIRECTION), "owner" : body });
    }
    cleanup(context, id + "deleteSketches", qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES));

    const properties = { "name" : "Sport Gearbox (" ~ ratio.name ~ ")", "vendor" : "AndyMark", "url" : SPORT_PAGE };
    const partNumber = "am-3972_" ~ ratio.code ~ "_" ~ shaftLength ~ "_" ~ (definition.motor == LibraryMotor.KRAKEN_X60 ? "KX" : "CN");
    const motorWeight = definition.motor == LibraryMotor.NONE ? 0 * kilogram : motorMass(definition.motor, definition.wiring);
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.NAME, "value" : properties.name });
    setDescription(context, body, properties);
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.VENDOR, "value" : properties.vendor });
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.PART_NUMBER, "value" : partNumber });
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.MATERIAL, "value" : ALUMINUM });
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.MASS_OVERRIDE, "value" : ratio.mass + (shaftLength - 1) * SPORT_SHAFT_MASS + motorWeight });
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.APPEARANCE, "value" : HOUSING_COLOR });
}

const quarters = function(loop is array) returns array
    {
        return [loop, mirroredLoop(loop, 0), mirroredLoop(loop, 1), mirroredLoop(mirroredLoop(loop, 0), 1)];
    };

/** Its housing: a square with a rail at each end of its sides, open at two corners for the screws that hold it together. */
function buildHousing(context is Context, id is Id, top is number)
{
    const holes = mapArray([1, -1], side => mapArray(filter(sideHoles(top), hole => hole[0] == side), hole => circle([hole[1], hole[2]], HOLES_10_32)));
    const inside = HALF_WIDTH - SIDE_HOLE_DEPTH;
    buildPiece(context, id, HOUSING_COLOR, [
                [
                    prism(Z_DIRECTION, 0, top, [[
                                    [22, -HALF_HOUSING], [HALF_HOUSING, -22], [HALF_HOUSING, 22], [22, HALF_HOUSING], [-22, HALF_HOUSING], [-HALF_HOUSING, 22], [-HALF_HOUSING, -22], [-22, -HALF_HOUSING]
                                ]]),
                    prism(Z_DIRECTION, 0, top, quarters([[9.14, 15], [15, 9.14], [HALF_WIDTH, 9.14], [HALF_WIDTH, 18.52], [18.52, HALF_WIDTH], [9.14, HALF_WIDTH]]))
                ],
                concatenateArrays([
                            [prism(Z_DIRECTION, -1, top + 1, mapArray(LONG_SCREWS, center => slot(center, [center[0] * 1.6, center[1] * 1.6], 5.556)))],
                            [prism(X_DIRECTION, inside, 25, holes[0]), prism(X_DIRECTION, -25, -inside, holes[1])]
                        ])
            ], millimeter);
}

/** The block its motor bolts to, over its housing's `top`. It's `open` to show where a motor's shaft goes. */
function buildMotorBlock(context is Context, id is Id, top is number, open is boolean)
{
    const face = [
            [20.4, -HALF_FACE], [HALF_FACE, -20.4], [HALF_FACE, 20.4], [20.4, HALF_FACE], [-20.4, HALF_FACE], [-HALF_FACE, 20.4], [-HALF_FACE, -20.4], [-20.4, -HALF_FACE]
        ];
    // Round the heads of the motor's screws
    const notches = mapArray([1, -1], side => [
                    [side * 13.96, -side * 30], [side * 13.96, -side * SCREW], [side * SCREW, -side * 13.96, side * 15.13, -side * 15.13], [side * 30, -side * 13.96], [side * 30, -side * 30]
                ]);
    const seat = top + 8.5;
    buildPiece(context, id + "block", LIGHT_GRAY, [
                [prism(Z_DIRECTION, top - 0.05, top + BLOCK, [face])],
                concatenateArrays([[prism(Z_DIRECTION, top + 0.3, seat, notches)], open ? [cylinder(Z_DIRECTION, [0, 0], 19.05, top + 1, top + BLOCK + 1)] : []])
            ], millimeter);
    buildSocketScrews(context, id + "motorScrews", SHORT_SCREWS, seat, -1, open ? 25.4 : 10);
}

/** Its output under the XY plane: its face, the bearing in it and its shaft down to `shaftEnd`. */
function buildOutput(context is Context, id is Id, shaftEnd is number)
{
    buildPiece(context, id + "face", LIGHT_GRAY, [
                [
                    prism(Z_DIRECTION, -3.175, 0.05, [[
                                    [20.4, -HALF_FACE], [HALF_FACE, -20.4], [HALF_FACE, 20.4], [20.4, HALF_FACE], [-20.4, HALF_FACE], [-HALF_FACE, 20.4], [-HALF_FACE, -20.4], [-20.4, -HALF_FACE]
                                ]]),
                    turned([0, 0, 0], Z_DIRECTION, [[0, -1], [19.05, -1], [19.05, -8.26], [17.8, OUTPUT_BOTTOM], [0, OUTPUT_BOTTOM]])
                ],
                [cylinder(Z_DIRECTION, [0, 0], 31.12, -10, -7.88), cylinder(Z_DIRECTION, [0, 0], 28.4, -10, -2)]
            ], millimeter);
    buildPiece(context, id + "bearing", STEEL_GRAY, [
                [tube([0, 0, -9.46], Z_DIRECTION, 12, 28.575, 7.6)],
                [tube([0, 0, -10], Z_DIRECTION, 19.05, 25.4, 0.92)]
            ], millimeter);
    buildPiece(context, id + "shield", color(0.79, 0.75, 0.64), [[tube([0, 0, -9.2], Z_DIRECTION, 18.9, 25.5, 1)]], millimeter);
    buildPiece(context, id + "shaft", STEEL_GRAY, [
                [prism(Z_DIRECTION, shaftEnd, -3, [hexagon([0, 0], 12.7)])],
                [cylinder(Z_DIRECTION, [0, 0], HOLES_10_32, shaftEnd - 1, shaftEnd + 11.9)]
            ], millimeter);
    buildSocketScrews(context, id + "screws", concatenateArrays([LONG_SCREWS, SHORT_SCREWS]), -3.125, -1, 4);
}

/** #10 screws' socket heads on `seat`, facing down where `side` is -1, their threads `length` past it. */
function buildSocketScrews(context is Context, id is Id, centers is array, seat is number, side is number, length is number)
{
    const axis = Z_DIRECTION * side;
    buildPiece(context, id, BLACK, [
                mapArray(centers, center => turned(append(center, seat), axis, [[0, -length], [2.41, -length], [2.41, 0], [3.962, 0], [3.962, 4.4], [3.5, 4.826], [0, 4.826]])),
                mapArray(centers, center => hexSocket(append(center, seat), axis, 3.97, 4.826, 2.4))
            ], millimeter);
}

/** The tapped holes in its two sides across X: each one's side, then its place along Y and Z. */
function sideHoles(top is number) returns array
{
    const pairs = concatenateArrays(mapArray([1, -1], side => concatenateArrays(mapArray([4.445, top - 14.35], z => [[side, -12.7, z], [side, 12.7, z]]))));
    return append(pairs, [1, 0, 4.445]);
}
