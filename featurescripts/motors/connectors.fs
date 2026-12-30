FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "color/colorTables.gen.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "elevatorBlocks/blockShapes.fs", version : "");

/**
 * Electrical connectors as robots' parts carry them, in millimeters. Each is built standing on the XY plane, what plugs
 * into it coming down -Z, then moved to `at`: its pieces keep their own colors, and need uniting with what they stand on.
 */

// How far a connector runs into what it stands on, so uniting them joins them
const SEATED = 0.1;

const POWERPOLE_WIDTH = 7.9;
// The hood over a Powerpole's mating half, past its square end
const POWERPOLE_SQUARE = 16.6;
const POWERPOLE_END = 24.7;

/** A PP15-45 Powerpole pair along X, red on -X unless it's `swapped`, their hoods on +Y, from WCP-1380.step. */
export function buildPowerpolePair(context is Context, id is Id, at is CoordSystem, swapped is boolean)
{
    const side = swapped ? 1 : -1;
    buildPowerpole(context, id + "red", STANDARD_COLORS[StandardColor.RED], side * POWERPOLE_WIDTH / 2, 0);
    buildPowerpole(context, id + "black", BLACK, -side * POWERPOLE_WIDTH / 2, 0.03);
    moveTo(context, id, at);
}

function buildPowerpole(context is Context, id is Id, appearance is Color, x is number, inset is number)
{
    // Inset from the housing beside it, since faces that are flush would unite into one, in one color
    const half = POWERPOLE_WIDTH / 2 - inset;
    const left = x - POWERPOLE_WIDTH / 2;
    const right = x + POWERPOLE_WIDTH / 2;
    // An arch on its front and back, where its contact's spring latches
    const arch = [[x + 1.9, -1], [x + 1.9, 10.7], [x - 1.9, 10.7, x, 12.6], [x - 1.9, -1]];
    const onEnd = mapArray(arch, point => size(point) == 4 ? [point[1], point[0], point[3], point[2]] : [point[1], point[0]]);
    // Past the other housing, so the two join
    const overlap = 0.02;
    buildPiece(context, id, appearance, [[
                prism(Z_DIRECTION, inset - SEATED, POWERPOLE_SQUARE - inset, [rectangle([left - overlap, -half], [right + overlap, half])]),
                prism(Z_DIRECTION, POWERPOLE_SQUARE - 1, POWERPOLE_END - inset, [rectangle([left - overlap, inset], [right + overlap, half])]),
                prism(Z_DIRECTION, POWERPOLE_SQUARE - 1, POWERPOLE_END - 0.1, [rectangle([x - 3, -2.85], [x + 3, 0.5])])
            ], [
                prism(Y_DIRECTION, -half - 1, 1 - half, [onEnd]),
                prism(Y_DIRECTION, half - 1, half + 1, [onEnd]),
                // Half of each roll pin's hole
                prism(Y_DIRECTION, -half - 1, half + 1, [circle([14.7, left], 2.5), circle([14.7, right], 2.5)]),
                // Where its contact goes in beside its tongue
                prism(Z_DIRECTION, POWERPOLE_SQUARE - 4, POWERPOLE_SQUARE + 1, [rectangle([x - 2.4, -3.45], [x + 2.4, -2.85])])
            ]], millimeter);
}

const SL_PITCH = 2.54;
const SL_HEIGHT = 11.4;
const SL_FLOOR = 2.5;

/** A Molex SL header, its pins along X and its latch on -Y, from WCP-1380.step. */
export function buildSlHeader(context is Context, id is Id, at is CoordSystem, pins is number)
{
    const half = (pins - 1) * SL_PITCH / 2 + 2.49;
    const latch = pins == 2 ? 2 : 3.8;
    buildPiece(context, id + "housing", BLACK, [[
                    prism(Z_DIRECTION, -SEATED, SL_HEIGHT, [rectangle([-half, -2.55], [half, 2.55])]),
                    prism(Z_DIRECTION, SL_HEIGHT - 3.8, SL_HEIGHT, [rectangle([-latch, -4.05], [latch, -2])])
                ], [
                    prism(Z_DIRECTION, SL_FLOOR, SL_HEIGHT + 1, [rectangle([0.9 - half, -1.65], [half - 0.9, 1.65])]),
                    prism(Z_DIRECTION, SL_FLOOR, SL_HEIGHT + 1, [rectangle([0.6 - latch, -3.1], [latch - 0.6, 0])]),
                    // The latch's window
                    prism(Y_DIRECTION, -5, -3, [rectangle([SL_HEIGHT - 2.9, 1 - latch], [SL_HEIGHT - 1.4, latch - 1])])
                ]], millimeter);
    const posts = mapArray(range(0, pins - 1), i => (i - (pins - 1) / 2) * SL_PITCH);
    buildPiece(context, id + "pins", BRASS_YELLOW,
        [[prism(Z_DIRECTION, SL_FLOOR - SEATED, 8.6, mapArray(posts, x => rectangle([x - 0.32, -0.32], [x + 0.32, 0.32])))]], millimeter);
    moveTo(context, id, at);
}

const LEVER_PITCH = 3.5;

/** A lever wire terminal, its wires in from +Z in a row along X, with its levers beside them on +Y, from WCP-1380.step. */
export function buildLeverTerminal(context is Context, id is Id, at is CoordSystem, wires is number)
{
    const half = wires * LEVER_PITCH / 2 + 0.35;
    const across = mapArray(range(0, wires - 1), i => (i - (wires - 1) / 2) * LEVER_PITCH);
    buildPiece(context, id + "housing", BLACK, [[
                    prism(Z_DIRECTION, -SEATED, 11.6, [rectangle([-half, -4.2], [half, 3.5])]),
                    prism(Z_DIRECTION, 9.1, 11.6, [rectangle([-half, 3], [half, 4.3])])
                ], [
                    prism(Z_DIRECTION, 3, 13, mapArray(across, x => circle([x, -2.2], 3))),
                    prism(Z_DIRECTION, 10, 13, mapArray(across, x => rectangle([x - 1.45, -0.6], [x + 1.45, 2.4])))
                ]], millimeter);
    buildPiece(context, id + "levers", WHITE,
        [[prism(Z_DIRECTION, 10 - SEATED, 12.2, mapArray(across, x => rectangle([x - 1.3, -0.4], [x + 1.3, 2.2])))]], millimeter);
    moveTo(context, id, at);
}

function moveTo(context is Context, id is Id, at is CoordSystem)
{
    opTransform(context, id + "move", { "bodies" : qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID), "transform" : toWorld(at) });
}
