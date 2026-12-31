FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "color/colorTables.gen.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "elevatorBlocks/blockShapes.fs", version : "");

/**
 * The ports electronics carry, in millimeters. Each is built opening toward +Z, its opening's plane at the XY plane, then
 * moved to `at`. Its walls overlap a pocket cut `PORT_WALL` smaller all around than it, and as deep, so uniting them joins
 * them without faces that only touch.
 */
export const PORT_WALL = 0.3;

// How far a port stands out of what it's in
const PROUD = 0.05;

const GOLD = STANDARD_COLORS[StandardColor.BRASS_GOLD];
const DARK = STANDARD_COLORS[StandardColor.DARK_BLACK];

/** What to cut for a port `width` by `height`, opening at `at`: along Z, for `buildPiece` and `cutPorts`. */
export function portPocket(width is number, height is number, depth is number) returns map
{
    return prism(Z_DIRECTION, PORT_WALL - depth, 1, [rectangle([PORT_WALL - width / 2, PORT_WALL - height / 2], [width / 2 - PORT_WALL, height / 2 - PORT_WALL])]);
}

/** Cuts each of `pockets`, `{ at, solid }`, from `body`. */
export function cutPorts(context is Context, id is Id, body is Query, pockets is array)
{
    for (var i, pocket in pockets)
    {
        buildPiece(context, id + i, BLACK, [[pocket.solid]], millimeter);
        movePort(context, id + i, pocket.at);
    }
    opBoolean(context, id + "cut", {
                "tools" : qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID),
                "targets" : body,
                "operationType" : BooleanOperationType.SUBTRACTION
            });
}

/** Where a port opens: `at` in millimeters, its x along `across`, toward `out`. */
export function portAt(at is array, across is Vector, out is Vector) returns CoordSystem
{
    return coordSystem(vector(at) * millimeter, across, out);
}

export const RJ45_WIDTH = 16;
export const RJ45_HEIGHT = 13.6;
export const RJ45_DEPTH = 14;

/**
 * An Ethernet jack, its latch toward -Y, its lights beside it, `height`
 * tall with what's past `RJ45_HEIGHT` on +Y. It has up to two `lights`.
 */
export function buildRj45(context is Context, id is Id, at is CoordSystem, width is number, height is number, shell is Color, lights is number)
{
    const x = width / 2;
    const y = height / 2;
    // From its plug's middle to the shell's
    const down = (RJ45_HEIGHT - height) / 2;
    const plug = mapArray([
                [-1.6, -5.1], [1.6, -5.1], [1.6, -3.9], [3, -3.9], [3, -2.7], [5.9, -2.7], [5.9, 4.5], [-5.9, 4.5], [-5.9, -2.7],
                [-3, -2.7], [-3, -3.9], [-1.6, -3.9]
            ], point => [point[0], point[1] + down]);
    const low = (left, bottom, right, top) => rectangle([left, bottom + down], [right, top + down]);
    buildPiece(context, id + "shell", shell, [[prism(Z_DIRECTION, -RJ45_DEPTH, PROUD, [rectangle([-x, -y], [x, y])])],
                [prism(Z_DIRECTION, 1 - RJ45_DEPTH, 1, [plug])]], millimeter);
    // Its plug's sides are dark inside
    buildPiece(context, id + "lining", DARK, [[prism(Z_DIRECTION, 0.5 - RJ45_DEPTH, -0.6, [low(-6.2, -3, 6.2, 4.8), low(-3.3, -4.2, 3.3, -2.8), low(-1.9, -5.4, 1.9, -4)])],
                [prism(Z_DIRECTION, 1.6 - RJ45_DEPTH, 1, [mapArray(plug, point => [point[0] * 0.97, (point[1] - down) * 0.97 + down])])]], millimeter);
    const contacts = mapArray(range(0, 7), i => low((i - 3.5) * 1.02 - 0.2, 0, (i - 3.5) * 1.02 + 0.2, 4.5));
    buildPiece(context, id + "contacts", GOLD, [[prism(Z_DIRECTION, 1.5 - RJ45_DEPTH, -6, contacts)]], millimeter);
    if (lights > 0)
    {
        buildPiece(context, id + "link", STANDARD_COLORS[StandardColor.CAN_LOW], [[prism(Z_DIRECTION, -2, 0.1, [low(-7.3, -6.2, -4.3, -4)])]], millimeter);
    }
    if (lights > 1)
    {
        buildPiece(context, id + "activity", STANDARD_COLORS[StandardColor.STATUS_LIGHT], [[prism(Z_DIRECTION, -2, 0.1, [low(4.3, -6.2, 7.3, -4)])]], millimeter);
    }
    movePort(context, id, at);
}

export const USB_C_WIDTH = 9.2;
export const USB_C_HEIGHT = 3.4;
const USB_C_DEPTH = 7;

/** What to cut for a USB-C port. */
export function usbCPocket() returns map
{
    return prism(Z_DIRECTION, PORT_WALL - USB_C_DEPTH, 1, [slot([-(USB_C_WIDTH - USB_C_HEIGHT) / 2, 0], [(USB_C_WIDTH - USB_C_HEIGHT) / 2, 0], USB_C_HEIGHT - 2 * PORT_WALL)]);
}

/** A USB-C port, long along X. */
export function buildUsbC(context is Context, id is Id, at is CoordSystem)
{
    const half = (USB_C_WIDTH - USB_C_HEIGHT) / 2;
    buildPiece(context, id + "shell", MEDIUM_GRAY, [[prism(Z_DIRECTION, -USB_C_DEPTH, PROUD, [slot([-half, 0], [half, 0], USB_C_HEIGHT)])],
                [prism(Z_DIRECTION, 1 - USB_C_DEPTH, 1, [slot([-half, 0], [half, 0], USB_C_HEIGHT - 0.7)])]], millimeter);
    buildPiece(context, id + "tongue", DARK, [[prism(Z_DIRECTION, 0.9 - USB_C_DEPTH, -0.9, [rectangle([-3.3, -0.35], [3.3, 0.35])])]], millimeter);
    movePort(context, id, at);
}

/** A USB-B port, `width` by `height`. */
export function buildUsbB(context is Context, id is Id, at is CoordSystem, width is number, height is number)
{
    const x = width / 2;
    const y = height / 2;
    buildPiece(context, id + "shell", MEDIUM_GRAY, [[prism(Z_DIRECTION, -10, PROUD, [rectangle([-x, -y], [x, y])])],
                [prism(Z_DIRECTION, -9, 1, [[[-4.2, -3.9], [4.2, -3.9], [4.2, 1.9], [2.2, 3.9], [-2.2, 3.9], [-4.2, 1.9]]])]], millimeter);
    buildPiece(context, id + "lining", DARK, [[prism(Z_DIRECTION, -9.5, -8, [rectangle([-4.4, -4.1], [4.4, 4])]), prism(Z_DIRECTION, -8.5, -0.8, [rectangle([-2.8, -1.6], [2.8, 1.6])])]], millimeter);
    movePort(context, id, at);
}

/** A USB-A port, `width` by `height`, long along X, its tongue toward +Y. */
export function buildUsbA(context is Context, id is Id, at is CoordSystem, width is number, height is number, tongue is Color)
{
    const x = width / 2;
    const y = height / 2;
    const depth = 12;
    buildPiece(context, id + "shell", MEDIUM_GRAY, [[prism(Z_DIRECTION, -depth, PROUD, [rectangle([-x, -y], [x, y])])],
                [prism(Z_DIRECTION, 1 - depth, 1, [rectangle([0.4 - x, 0.4 - y], [x - 0.4, y - 0.4])])]], millimeter);
    buildPiece(context, id + "tongue", tongue, [[prism(Z_DIRECTION, 0.9 - depth, -0.8, [rectangle([0.9 - x, y - 2.7], [x - 0.9, y - 0.95])])]], millimeter);
    movePort(context, id, at);
}

/**
 * Push-in terminals for `wires` wires, `pitch` apart along X: a dark block `height` tall, each wire's white button above
 * its hole.
 */
export function buildPushTerminals(context is Context, id is Id, at is CoordSystem, wires is number, pitch is number, height is number, block is Color)
{
    const half = wires * pitch / 2 + 0.4;
    const y = height / 2;
    const depth = 7;
    const across = mapArray(range(0, wires - 1), i => (i - (wires - 1) / 2) * pitch);
    const hole = 0.32 * pitch;
    const side = 0.4 * pitch;
    buildPiece(context, id + "block", block, [[prism(Z_DIRECTION, -depth, PROUD, [rectangle([-half, -y], [half, y])])]], millimeter);
    // Each lever's lower half holds its wire's hole
    buildPiece(context, id + "levers", WHITE, [[
                    prism(Z_DIRECTION, -1, 0.6, mapArray(across, x => rectangle([x - side, 0.5 - y], [x + side, 0.15 * height])))
                ], [
                    prism(Z_DIRECTION, -0.6, 2, mapArray(across, x => circle([x, 0.5 - y + side], 2 * hole)))
                ]], millimeter);
    buildPiece(context, id + "holes", DARK, [[prism(Z_DIRECTION, -1, -0.5, mapArray(across, x => circle([x, 0.5 - y + side], 2 * hole + 0.1)))]], millimeter);
    movePort(context, id, at);
}

/** Levers standing `reach` out over the wires' holes of push-in terminals built the same. */
export function buildLevers(context is Context, id is Id, at is CoordSystem, wires is number, pitch is number, height is number, reach is number)
{
    const levers = mapArray(spread(0, wires, pitch), x => rectangle([x - 0.4 * pitch, 0], [x + 0.4 * pitch, 0.17 * height]));
    buildPiece(context, id, WHITE, [[prism(Z_DIRECTION, 0.3, reach, levers)]], millimeter);
    movePort(context, id, at);
}

export const HEADER_PITCH = 2.54;

/** `count` places `pitch` apart, about `middle`. */
export function spread(middle is number, count is number, pitch is number) returns array
{
    return mapArray(range(0, count - 1), i => middle + (i - (count - 1) / 2) * pitch);
}

/** Every [x, y] of `across` and `up`. */
export function grid(across is array, up is array) returns array
{
    return concatenateArrays(mapArray(across, x => mapArray(up, y => [x, y])));
}

/** Gold pins from `from` up to `to`, at each of `centers`. */
export function buildPins(context is Context, id is Id, from is number, to is number, centers is array)
{
    buildPiece(context, id, GOLD, [[prism(Z_DIRECTION, from, to, mapArray(centers, center => rectangle([center[0] - 0.32, center[1] - 0.32], [center[0] + 0.32, center[1] + 0.32])))]], millimeter);
}

/** Moves every solid made under `id` to `at`. */
export function movePort(context is Context, id is Id, at is CoordSystem)
{
    opTransform(context, id + "move", { "bodies" : qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID), "transform" : toWorld(at) });
}
