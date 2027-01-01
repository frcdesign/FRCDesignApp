FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "core/coreUtils.fs", version : "");
import(path : "core/decals.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "core/tappedHole.fs", version : "");
import(path : "elevatorBlocks/blockShapes.fs", version : "");
// Also exports the enums its motor is of
export import(path : "motors/libraryMotor.fs", version : "");
export import(path : "planetaries/planetaryTables.gen.fs", version : "");
Ratio3::import(path : "planetaries/ultraPlanetary3.png", version : "");
Ratio4::import(path : "planetaries/ultraPlanetary4.png", version : "");
Ratio5::import(path : "planetaries/ultraPlanetary5.png", version : "");

/**
 * REV's UltraPlanetary with its 550 motor plate, in millimeters, from their STEP files, and its 1/2 in hex shaft from
 * FRCDesignLib's. Its axis is Z:
 * its output's mounting face is on the XY plane, and its motor is over it.
 */

const ACROSS = 38;
const SCREW_RADIUS = 18.48;
const OUTPUT_TOP = 11;
const FLANGE = 5;
const SHAFT_FACE = -6;
const STAGE = 10;
const MOTOR_PLATE = 5;
const BODY_RADIUS = 17.1;
const LABEL_FACE = 17.5;
// What joins each piece to the one under it
const CORE = 26;
const M3 = TAPPED_HOLE_M3.holeDiameter / millimeter;

const LABEL_IMAGES = {
        UltraCartridge.RATIO_3 : Ratio3::BLOB_DATA,
        UltraCartridge.RATIO_4 : Ratio4::BLOB_DATA,
        UltraCartridge.RATIO_5 : Ratio5::BLOB_DATA
    };

const around = function(radius is number, angles is array) returns array
    {
        return mapArray(angles, angle => [radius * cos(angle * degree), radius * sin(angle * degree)]);
    };
const SCREWS = around(SCREW_RADIUS, [0, 60, 120, 180, 240, 300]);
const FACE_HOLES = around(16, [30, 90, 150, 210, 270, 330]);
// Its 1/2 in hex shaft, bolted to its output: its flange's face, and its end
const HEX_FLANGE = SHAFT_FACE - 3;
const HEX_END = -51.1;
const SHAFT_HOLES = around(8, [0, 60, 120, 180, 300]);

/** Builds an UltraPlanetary. `definition` holds its feature's parameters (planetaries.fs). */
export function buildUltraPlanetary(context is Context, id is Id, definition is map)
{
    var cartridges = [definition.ratio1];
    if (definition.stages != UltraStages.STAGES_1)
    {
        cartridges = append(cartridges, definition.ratio2);
    }
    if (definition.stages == UltraStages.STAGES_3)
    {
        cartridges = append(cartridges, definition.ratio3);
    }
    // The first is nearest its motor
    const plate = OUTPUT_TOP + STAGE * size(cartridges);
    const motorTop = plate + MOTOR_PLATE;

    const hasHex = definition.output == UltraOutput.HEX_1_2;
    buildOutput(context, id + "output", !hasHex);
    if (hasHex)
    {
        buildHexShaft(context, id + "hexShaft");
    }
    for (var i, cartridge in cartridges)
    {
        buildCartridge(context, id + ("cartridge" ~ i), plate - STAGE * (i + 1));
    }
    buildMotorPlate(context, id + "motorPlate", plate);
    buildPiece(context, id + "screws", STEEL_GRAY, [
                mapArray(SCREWS, center => turned(append(center, FLANGE + 0.05), -Z_DIRECTION, [[0, 0.05 - motorTop + FLANGE + 0.5], [1.5, 0.05 - motorTop + FLANGE + 0.5], [1.5, 0], [2.75, 0], [2.75, 2.8], [2.5, 3], [0, 3]])),
                mapArray(SCREWS, center => hexSocket(append(center, FLANGE + 0.05), -Z_DIRECTION, 2.5, 3, 1.5))
            ], millimeter);

    var motor;
    if (definition.motor != LibraryMotor.NONE)
    {
        motor = {
                "motor" : definition.motor,
                "wiring" : undefined,
                "mounted" : true,
                "place" : toWorld(coordSystem(vector(0, 0, motorTop - 0.05) * millimeter, X_DIRECTION, -Z_DIRECTION))
            };
        buildLibraryMotor(context, id + "motor", motor);
    }
    const body = qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID);
    opBoolean(context, id + "union", { "tools" : body, "operationType" : BooleanOperationType.UNION });
    for (var name, holes in hasHex ? { "faceHoles" : [FACE_HOLES, 0] } : { "faceHoles" : [FACE_HOLES, 0], "shaftHoles" : [SHAFT_HOLES, SHAFT_FACE] })
    {
        markHolesAt(context, id + name, body, mapArray(holes[0], center => {
                            "start" : vector(append(center, holes[1])) * millimeter,
                            "direction" : Z_DIRECTION,
                            "length" : 5 * millimeter,
                            "blind" : true,
                            "set" : name
                        }), TAPPED_HOLE_M3);
    }
    if (hasHex)
    {
        markHolesAt(context, id + "endHole", body, [{ "start" : vector(0, 0, HEX_END) * millimeter, "direction" : Z_DIRECTION, "length" : 16.5 * millimeter, "blind" : true }], TAPPED_HOLE_10_32);
    }
    var ratio = 1;
    var mass = ULTRA_MASS + (hasHex ? ULTRA_HEX_MASS : 0 * kilogram);
    for (var i, cartridge in cartridges)
    {
        const stage = ULTRA_CARTRIDGES[cartridge];
        ratio *= stage.ratio;
        mass += ULTRA_CARTRIDGE_MASS;
        for (var angle in [30, 150, 270])
        {
            const out = vector(cos(angle * degree), sin(angle * degree), 0);
            const face = coordSystem(vector(out[0] * LABEL_FACE, out[1] * LABEL_FACE, plate - STAGE * i - 5.6) * millimeter, cross(Z_DIRECTION, out), out);
            printFlat(context, id + ("label" ~ i ~ "_" ~ angle), body, face.origin, LABEL_IMAGES[cartridge], stage.label, face);
        }
    }
    if (motor != undefined)
    {
        printLibraryMotor(context, id + "print", body, motor);
        mass += motorMass(motor.motor, motor.wiring);
    }
    for (var name, z in { "mateConnector" : 0, "inputMateConnector" : motorTop, "shaftMateConnector" : hasHex ? HEX_END : SHAFT_FACE })
    {
        opMateConnector(context, id + name, { "coordSystem" : coordSystem(vector(0, 0, z) * millimeter, X_DIRECTION, Z_DIRECTION), "owner" : body });
    }
    cleanup(context, id + "deleteSketches", qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES));

    const properties = { "name" : "UltraPlanetary (" ~ ratio ~ ":1)", "vendor" : "REV Robotics", "url" : ULTRA_PAGE };
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.NAME, "value" : properties.name });
    setDescription(context, body, properties);
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.VENDOR, "value" : properties.vendor });
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.MATERIAL, "value" : ALUMINUM });
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.MASS_OVERRIDE, "value" : mass });
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.APPEARANCE, "value" : BLACK });
}

/** Its housing, cut in round its screws' heads, and its output, `open` to show the 5 mm hex through its middle. */
function buildOutput(context is Context, id is Id, open is boolean)
{
    buildPiece(context, id + "housing", BLACK, [
                [cylinder(Z_DIRECTION, [0, 0], 36.2, 0, FLANGE + 0.05)],
                [prism(Z_DIRECTION, -1, FLANGE + 1, mapArray(SCREWS, center => circle(center, 6.9)))],
                [prism(Z_DIRECTION, FLANGE, OUTPUT_TOP, [hexagon([0, 0], ACROSS)])],
                [cylinder(Z_DIRECTION, [0, 0], 23, -1, 6), prism(Z_DIRECTION, -1, 5, mapArray(FACE_HOLES, center => circle(center, M3)))]
            ], millimeter);
    buildPiece(context, id + "bearing", STEEL_GRAY, [[tube([0, 0, 0.6], Z_DIRECTION, 21.5, 23.6, 5)]], millimeter);
    var shaft = [[turned([0, 0, 0], Z_DIRECTION, [[0, SHAFT_FACE], [10.7, SHAFT_FACE], [11, SHAFT_FACE + 0.3], [11, 6.5], [0, 6.5]])]];
    if (open)
    {
        shaft = append(shaft, [
                    cylinder(Z_DIRECTION, [0, 0], 9.2, SHAFT_FACE - 1, SHAFT_FACE + 1.5),
                    prism(Z_DIRECTION, SHAFT_FACE - 1, 5.5, [hexagon([0, 0], 5)]),
                    prism(Z_DIRECTION, SHAFT_FACE - 1, SHAFT_FACE + 5, mapArray(SHAFT_HOLES, center => circle(center, M3)))
                ]);
    }
    buildPiece(context, id + "shaft", LIGHT_GRAY, shaft, millimeter);
}

/** The shaft on its output, held by five of the output's screws. */
function buildHexShaft(context is Context, id is Id)
{
    buildPiece(context, id, BLACK, [
                [
                    turned([0, 0, 0], Z_DIRECTION, [[0, -15], [5, -15], [5, HEX_FLANGE], [10.98, HEX_FLANGE], [10.98, SHAFT_FACE - 0.3], [10.5, SHAFT_FACE + 0.05], [0, SHAFT_FACE + 0.05]]),
                    turned([0, 0, 0], Z_DIRECTION, [[0, -17.4], [6.6, -17.4], [5, -14.6], [0, -14.6]]),
                    prism(Z_DIRECTION, HEX_END, -16.9, [hexagon([0, 0], 12.7)])
                ],
                [cylinder(Z_DIRECTION, [0, 0], TAPPED_HOLE_10_32.holeDiameter / millimeter, HEX_END - 1, HEX_END + 16.5)]
            ], millimeter);
    const heads = mapArray(SHAFT_HOLES, center => append(center, HEX_FLANGE + 0.05));
    buildPiece(context, id + "screws", STEEL_GRAY, [
                mapArray(heads, head => turned(head, -Z_DIRECTION, [[0, -4], [1.5, -4], [1.5, 0], [2.75, 0], [2.75, 2.8], [2.5, 3], [0, 3]])),
                mapArray(heads, head => hexSocket(head, -Z_DIRECTION, 2.5, 3, 1.5))
            ], millimeter);
}

/** A cartridge up from `bottom`: round, with a lug at each screw, a flat face for its label on three sides and its clips on the others. */
function buildCartridge(context is Context, id is Id, bottom is number)
{
    const turnedTo = (point, angle) => [point[0] * cos(angle * degree) - point[1] * sin(angle * degree), point[0] * sin(angle * degree) + point[1] * cos(angle * degree)];
    const lugs = mapArray([0, 60, 120, 180, 240, 300], angle => mapArray([[14, -3.6], [18.4, -3.1], [20.36, -2.44], [21.7, 0], [20.36, 2.44], [18.4, 3.1], [14, 3.6]], point => turnedTo(point, angle)));
    const faces = mapArray([30, 150, 270], angle => mapArray([[12, -5], [LABEL_FACE, -5], [LABEL_FACE, 5], [12, 5]], point => turnedTo(point, angle)));
    const clips = angle => mapArray([[[13, -5.9], [18.95, -5.9], [18.95, -0.7], [13, -0.7]], [[13, 0.7], [18.95, 0.7], [18.95, 5.9], [13, 5.9]]], loop => mapArray(loop, point => turnedTo(point, angle)));
    const windows = (side, angle) => mapArray([[18.2, side * 3.3 - 1.4], [20, side * 3.3 - 1.4], [20, side * 3.3 + 1.4], [18.2, side * 3.3 + 1.4]], point => turnedTo(point, angle));
    const clipSides = [90, 210, 330];
    const top = bottom + STAGE;
    // Just apart from the pieces above and below, to show where one ends
    const seam = 0.06;
    buildPiece(context, id, BLACK, [
                [
                    cylinder(Z_DIRECTION, [0, 0], 2 * BODY_RADIUS, bottom + seam, top - seam),
                    cylinder(Z_DIRECTION, [0, 0], CORE, bottom - 0.3, bottom + 1),
                    prism(Z_DIRECTION, bottom + seam, top - 0.5, concatenateArrays([lugs, faces, concatenateArrays(mapArray(clipSides, clips))])),
                    prism(Z_DIRECTION, top - 1, top - seam, [hexagon([0, 0], ACROSS - 0.1)])
                ],
                [
                    prism(Z_DIRECTION, bottom + 1.6, bottom + 3.2, mapArray(clipSides, angle => windows(1, angle))),
                    prism(Z_DIRECTION, bottom + 5.8, bottom + 7.4, mapArray(clipSides, angle => windows(-1, angle)))
                ]
            ], millimeter);
}

/** The plate its motor bolts to, up from `bottom`, open for its pinion and slotted for its screws. */
function buildMotorPlate(context is Context, id is Id, bottom is number)
{
    buildPiece(context, id, BLACK, [
                [prism(Z_DIRECTION, bottom + 0.06, bottom + MOTOR_PLATE, [hexagon([0, 0], ACROSS)]), cylinder(Z_DIRECTION, [0, 0], CORE, bottom - 0.3, bottom + 1)],
                [
                    cylinder(Z_DIRECTION, [0, 0], 13, bottom + 1.5, bottom + MOTOR_PLATE + 1),
                    prism(Z_DIRECTION, bottom + 1.5, bottom + MOTOR_PLATE + 1, mapArray([1, -1], side => slot([side * 12, 0], [side * 13.5, 0], 3.4)))
                ]
            ], millimeter);
}
