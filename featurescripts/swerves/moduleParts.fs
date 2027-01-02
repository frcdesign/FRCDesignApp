FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "blockSwerves/sdsShapes.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "elevatorBlocks/blockShapes.fs", version : "");
export import(path : "motors/libraryMotor.fs", version : "");

/** What the detailed modules share: how their motors are placed, their screws, and carving what's cut one tool at a time. */

export const SCREW_BLACK = color(0.24, 0.24, 0.25);
export const TREAD_GRAY = color(0.31, 0.32, 0.33);

/**
 * Builds a module's motors.
 * @param motors {map} : By name, each's `motor`, `wiring`, `center` ([x, y], in millimeters), `seat`, the height of its mounting
 *      face, and `bump`, the angle its wires leave at.
 * @param place {Transform} : From the module's own origin to where it goes.
 * @returns {map} : Those that aren't none, for `finishModuleMotors`.
 */
export function buildModuleMotors(context is Context, id is Id, motors is map, place is Transform) returns map
{
    var built = {};
    for (var name, each in motors)
    {
        if (each.motor == LibraryMotor.NONE)
        {
            continue;
        }
        const at = place * (vector(each.center[0], each.center[1], each.seat) * millimeter);
        built[name] = {
                "motor" : each.motor,
                "wiring" : each.wiring,
                "mounted" : true,
                "place" : toWorld(coordSystem(at, vector(cos(each.bump), sin(each.bump), 0), Z_DIRECTION))
            };
        buildLibraryMotor(context, id + name, built[name]);
    }
    return built;
}

/** Prints the motors' logos on the module, and marks where their wires join them, once it's one body. */
export function finishModuleMotors(context is Context, id is Id, body is Query, motors is map)
{
    for (var name, motor in motors)
    {
        printLibraryMotor(context, id + "print" + name, body, motor);
        markMotorLeads(context, id, body, motor, name);
    }
}

/** A #10 socket head screw, its head's seat `at` a point and its end at the height `tip`. */
export function socketHead(at is array, tip is number) returns map
{
    return turned(at, Z_DIRECTION, [[0, tip - at[2]], [2.41, tip - at[2]], [2.41, -0.05], [3.96, -0.05], [3.96, 4.35], [3.5, 4.83], [0, 4.83]]);
}

export function socketHeadSocket(at is array) returns map
{
    return hexSocket(at, Z_DIRECTION, 3.97, 4.83, 2.98);
}

/** Cuts each of `solids` out of `body` in turn, as together they meet along edges. */
export function carve(context is Context, id is Id, body is Query, solids is array)
{
    for (var i, solid in solids)
    {
        const cutId = id + ("cut" ~ i);
        buildPiece(context, cutId, LIGHT_GRAY, [[solid]], millimeter);
        subtractSolids(context, cutId + "subtract", body, cutId);
    }
    colorFaces(context, body, LIGHT_GRAY);
}
