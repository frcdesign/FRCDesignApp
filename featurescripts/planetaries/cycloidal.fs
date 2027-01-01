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
 * The Thrifty Bot's 23:1 cycloidal gearbox, in millimeters, from FRCDesignLib's CAD of it. Its axis is Z, and it stands on the XY
 * plane, its motor over it, on its motor plate, and its output adapter under it. The gearbox's own two faces are alike.
 */

const THICKNESS = 25.4;
const HOLE_DEPTH = 6.35;
const HOLES_8_32 = TAPPED_HOLE_8_32.holeDiameter / millimeter;

const MOTOR_PLATE = 6;
const ADAPTER = 16.19;
const ADAPTER_DEPTH = 6.86;

const around = function(radius is number, first is number, count is number) returns array
    {
        return mapArray(range(0, count - 1), i => [radius * cos((first + 360 / count * i) * degree), radius * sin((first + 360 / count * i) * degree)]);
    };
// Its housing's are on a 2.5 in circle, and its output's on a 1.5 in one
const HOUSING_HOLES = around(31.75, 15, 12);
const OUTPUT_HOLES = around(19.05, 16.4, 12);
// Its adapter's, on 2 in and 1.875 in circles
const ADAPTER_HOLES = concatenateArrays([around(25.4, 1.4, 6), around(23.8125, 31.4, 6)]);
const PLATE_SCREWS = around(31.75, 45, 6);

/** Builds a Thrifty Cycloidal. `definition` holds its feature's parameters (planetaries.fs). */
export function buildThriftyCycloidal(context is Context, id is Id, definition is map)
{
    const hasMotor = definition.motor != LibraryMotor.NONE;
    const hasAdapter = definition.output == CycloidalOutput.ADAPTER;
    // Each piece's ends are alike, `inset` from the gearbox's
    const between = (inner, outer, inset) => tube([0, 0, inset], Z_DIRECTION, inner, outer, THICKNESS - 2 * inset);
    const holesIn = centers => concatenateArrays(mapArray([[-1, HOLE_DEPTH], [THICKNESS - HOLE_DEPTH, THICKNESS + 1]], ends =>
                        [prism(Z_DIRECTION, ends[0], ends[1], mapArray(centers, center => circle(center, HOLES_8_32)))]));
    buildPiece(context, id + "housing", BLACK, [[between(55.96, 76.2, 0)], holesIn(HOUSING_HOLES)], millimeter);
    buildPiece(context, id + "outerRing", LIGHT_GRAY, [[between(54.3, 56.06, 1)]], millimeter);
    buildPiece(context, id + "seal", BLACK, [[between(48.5, 54.4, 1.5)]], millimeter);
    buildPiece(context, id + "innerRing", LIGHT_GRAY, [[between(44.86, 48.6, 1)]], millimeter);
    buildPiece(context, id + "output", BLACK, [[between(18.96, 44.96, 0)], holesIn(OUTPUT_HOLES)], millimeter);
    buildPiece(context, id + "bearing", LIGHT_GRAY, [[between(15.73, 19.06, 0.06), between(9.9, 13.27, 0.06)]], millimeter);
    buildPiece(context, id + "shield", color(0.79, 0.75, 0.64), [[between(13.17, 15.83, 0.2)]], millimeter);
    buildPiece(context, id + "input", BLACK, [[between(8, 10, 0.2)]], millimeter);

    if (hasAdapter)
    {
        buildAdapter(context, id + "adapter");
    }

    const motorFace = THICKNESS + (hasMotor ? MOTOR_PLATE : 0);
    var motor;
    if (hasMotor)
    {
        buildMotorPlate(context, id + "motorPlate");
        // Its bump clear of the screws that hold it, which are on another circle, at other angles, for each motor
        const turn = definition.motor == LibraryMotor.KRAKEN_X44 ? 75 * degree : 90 * degree;
        motor = {
                "motor" : definition.motor,
                "wiring" : definition.wiring,
                "mounted" : true,
                "place" : toWorld(coordSystem(vector(0, 0, motorFace - 0.05) * millimeter, vector(cos(turn), sin(turn), 0), -Z_DIRECTION))
            };
        buildLibraryMotor(context, id + "motor", motor);
    }

    const body = qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID);
    opBoolean(context, id + "union", { "tools" : body, "operationType" : BooleanOperationType.UNION });
    for (var name, centers in { "housing" : HOUSING_HOLES, "output" : OUTPUT_HOLES })
    {
        // The adapter and the motor plate each cover what's under them
        const covered = { "housing" : hasMotor ? THICKNESS : undefined, "output" : hasAdapter ? 0 : undefined }[name];
        for (var z in filter([0, THICKNESS], z => z != covered))
        {
            markHolesAt(context, id + (name ~ "Holes" ~ z), body, mapArray(centers, center => ({
                                "start" : vector(append(center, z)) * millimeter,
                                "direction" : z == 0 ? Z_DIRECTION : -Z_DIRECTION,
                                "length" : HOLE_DEPTH * millimeter,
                                "blind" : true,
                                "set" : name
                            })), TAPPED_HOLE_8_32);
        }
    }
    if (hasAdapter)
    {
        markHolesAt(context, id + "adapterHoles", body, mapArray(ADAPTER_HOLES, center => ({
                            "start" : vector(append(center, -ADAPTER)) * millimeter,
                            "direction" : Z_DIRECTION,
                            "length" : ADAPTER_DEPTH * millimeter,
                            "blind" : true,
                            "set" : "adapter"
                        })), TAPPED_HOLE_10_32);
    }
    if (hasMotor)
    {
        printLibraryMotor(context, id + "print", body, motor);
    }
    for (var name, z in { "mateConnector" : 0, "inputMateConnector" : motorFace, "shaftMateConnector" : hasAdapter ? -ADAPTER : 0 })
    {
        opMateConnector(context, id + name, { "coordSystem" : coordSystem(vector(0, 0, z) * millimeter, X_DIRECTION, Z_DIRECTION), "owner" : body });
    }
    cleanup(context, id + "deleteSketches", qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES));

    const properties = { "name" : "Thrifty Cycloidal (23:1)", "vendor" : "The Thrifty Bot", "url" : CYCLOIDAL_PAGE };
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.NAME, "value" : properties.name });
    setDescription(context, body, properties);
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.VENDOR, "value" : properties.vendor });
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.PART_NUMBER, "value" : "TTB-0300" });
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.MATERIAL, "value" : ALUMINUM });
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.MASS_OVERRIDE, "value" : CYCLOIDAL_MASS + (hasAdapter ? CYCLOIDAL_ADAPTER_MASS : 0 * pound) + (hasMotor ? CYCLOIDAL_PLATE_MASS + motorMass(definition.motor, definition.wiring) : 0 * pound) });
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.APPEARANCE, "value" : BLACK });
}

/** What bolts to its output, to take what's on a 2 in or 1.875 in circle. */
function buildAdapter(context is Context, id is Id)
{
    const holes = TAPPED_HOLE_10_32.holeDiameter / millimeter;
    const seat = -3.5;
    buildPiece(context, id + "ring", BLACK, [
                [tube([0, 0, 0.05], -Z_DIRECTION, 31.8, 53.98, ADAPTER), tube([0, 0, -ADAPTER], Z_DIRECTION, 28.58, 58.42, 8.25)],
                [
                    cylinder(Z_DIRECTION, [0, 0], 28.58, -ADAPTER - 1, -1),
                    prism(Z_DIRECTION, -ADAPTER - 1, seat, mapArray(OUTPUT_HOLES, center => circle(center, 7.54))),
                    prism(Z_DIRECTION, -ADAPTER - 1, ADAPTER_DEPTH - ADAPTER, mapArray(ADAPTER_HOLES, center => circle(center, holes)))
                ]
            ], millimeter);
    buildPiece(context, id + "screws", BLACK, [
                mapArray(OUTPUT_HOLES, center => turned(append(center, seat), -Z_DIRECTION, [[0, -1], [2.08, -1], [2.08, -0.05], [3.43, -0.05], [3.43, 3.8], [3.05, 4.17], [0, 4.17]])),
                mapArray(OUTPUT_HOLES, center => hexSocket(append(center, seat), -Z_DIRECTION, 3.57, 4.17, 2))
            ], millimeter);
}

/** What holds its motor to its housing, its rim open round its screws. */
function buildMotorPlate(context is Context, id is Id)
{
    buildPiece(context, id + "plate", BLACK, [
                [cylinder(Z_DIRECTION, [0, 0], 73.02, THICKNESS - 0.05, THICKNESS + 2.8), cylinder(Z_DIRECTION, [0, 0], 63.5, THICKNESS, THICKNESS + MOTOR_PLATE)],
                [prism(Z_DIRECTION, THICKNESS + 2.8, THICKNESS + MOTOR_PLATE + 1, mapArray(PLATE_SCREWS, center => circle(center, 10.6)))]
            ], millimeter);
    buildPiece(context, id + "screws", BLACK, [
                mapArray(PLATE_SCREWS, center => turned(append(center, THICKNESS + 2.75), Z_DIRECTION, [[0, -1], [2, -1], [2, 0], [3.96, 0], [3.96, 0.3], [2, 2.2, 3.3, 1.5], [0, 2.2]])),
                mapArray(PLATE_SCREWS, center => hexSocket(append(center, THICKNESS + 2.75), Z_DIRECTION, 2.38, 2.2, 1.2))
            ], millimeter);
}
