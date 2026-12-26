FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "color/colorTables.gen.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "elevatorBlocks/blockShapes.fs", version : "");

/** Distance sensors, beam breaks and the Pigeon, in millimeters, without their mounting holes, which electronicTables.ts gives. */

const LENS = STANDARD_COLORS[StandardColor.LIMELIGHT_LENS];

/** A sensor's windows, `loops` in its top face at `top`. */
function buildWindows(context is Context, id is Id, top is number, loops is array)
{
    buildPiece(context, id, LENS, [prism(Z_DIRECTION, top - 1, top + 0.05, loops)], [], millimeter);
}

/** A rectangle with its corners cut, `cutX` along X by `cutY` along Y. */
function chamferedRectangle(x is number, y is number, cutX is number, cutY is number) returns array
{
    return [[-x + cutX, -y], [x - cutX, -y], [x, -y + cutY], [x, y - cutY], [x - cutX, y], [-x + cutX, y], [-x, y - cutY], [-x, -y + cutY]];
}

/** CTRE's CANrange, from its user's guide: its window up, and its wires toward -Y. */
export const buildCanRange = function(context is Context, id is Id)
    {
        // 1.36 by 1.36 by 0.71 in
        const side = 17.272;
        const top = 18.034;
        const screws = [circle([-12.7, 0], 5.08), circle([12.7, 0], 5.08)];

        buildPiece(context, id + "housing", BLACK, [prism(Z_DIRECTION, 0, top, [roundedRectangle([-side, -side], [side, side], 4.5)])], [
                    prism(Z_DIRECTION, -1, 3.302, screws),
                    prism(Z_DIRECTION, top - 2.794, top + 1, screws)
                ], millimeter);
        // TODO: assumed: how high its connectors stand, which its drawing doesn't say is from its back
        buildPiece(context, id + "connectors", LIGHT_GRAY,
            [prism(Y_DIRECTION, -19.558, -side + 1, mapArray([-5.25, -1.75, 1.75, 5.25], x => rectangle([4.9, x - 1.43], [8.05, x + 1.43])))], [], millimeter);
        buildWindows(context, id + "window", top, [rectangle([-4.7, -3.43], [4.7, 3.43])]);
    };

/** Grapple Robotics' LaserCAN, its board without the case, from its drawing: its sensor up. */
export const buildLaserCan = function(context is Context, id is Id)
    {
        // TODO: assumed: its thickness and its parts' heights
        const top = 1.6;
        const pads = from => mapArray([0, 1, 2, 3], i => rectangle([-2.2, from - 3.95 * i - 1.45], [2.2, from - 3.95 * i + 1.45]));
        const across = (loops, x) => mapArray(loops, loop => mapArray(loop, point => [point[0] + x, point[1]]));

        buildPiece(context, id + "board", STANDARD_COLORS[StandardColor.PURPLE],
            [prism(Z_DIRECTION, 0, top, [roundedRectangle([-12.5, -12.5], [12.5, 12.5], 3.5)])], [], millimeter);
        buildPiece(context, id + "pads", BRASS_YELLOW, [prism(Z_DIRECTION, top - 0.5, top + 0.05, concatenateArrays([across(pads(2.6), -8.5), across(pads(9.25), 8.5)]))],
            [], millimeter);
        buildPiece(context, id + "chip", BLACK, [prism(Z_DIRECTION, top - 0.5, top + 1.75, [rectangle([-2.5, -9], [2.5, -5])])], [], millimeter);
        buildPiece(context, id + "sensor", LENS, [prism(Z_DIRECTION, top - 0.5, top + 1.6, [rectangle([-1.5, -2.7], [1.5, 2.7])])], [], millimeter);
    };

/** AndyMark's standard sensor housing, from its drawing: its window up, and its plug toward -X. */
export const buildAndyMarkLidar = function(context is Context, id is Id)
    {
        // 2 by 0.745 by 0.51 in
        const y = 9.4615;
        const top = 12.954;

        buildPiece(context, id + "housing", BLACK, [
                    prism(Z_DIRECTION, 0, 2.032, [chamferedRectangle(25.4, y, 4.7, 3.9)]),
                    prism(Z_DIRECTION, 1, top, [rectangle([-15.621, -y], [15.621, y])])
                ], [
                    // Its screws' heads
                    prism(Z_DIRECTION, 2.032, 4.572, [circle([-19.05, 0], 14.478), circle([19.05, 0], 14.478)])
                ], millimeter);
        buildPiece(context, id + "plug", WHITE, [prism(X_DIRECTION, -15.671, -11, [rectangle([-5.588, 4.572], [5.588, 10.922])])], [], millimeter);
        // TODO: assumed: scaled off its IMU's drawing, which its lidar's page shows
        buildWindows(context, id + "windows", top, [rectangle([0.6, -3.8], [4, 3.8]), rectangle([5.85, -2.55], [7.55, 2.55])]);
    };

/** Playing With Fusion's SEN-36005, from its drawing: its windows up, and its cable toward -Y. */
export const buildFusionTimeOfFlight = function(context is Context, id is Id)
    {
        const y = 7.945;
        const top = 9.91;

        buildPiece(context, id + "housing", BLACK, [
                    prism(Z_DIRECTION, 0, 6.35, [hull([[-24.595, 0, 3.175], [-16.6, 0, 6.5]]), hull([[16.6, 0, 6.5], [24.595, 0, 3.175]])]),
                    prism(Z_DIRECTION, 0, top, [roundedRectangle([-21.3, -y], [21.3, y], 1.75)]),
                    prism(Z_DIRECTION, 0, 6, [rectangle([-2.8, -y - 1], [2.8, 0])])
                ], [], millimeter);
        buildWindows(context, id + "windows", top, [circle([0, -1.495], 2.1), circle([0, 1.505], 2.1)]);
        buildPiece(context, id + "light", WHITE, [cylinder(Z_DIRECTION, [11.1, 5.3], 1.4, top - 1, top + 0.05)], [], millimeter);
    };

/** REV's sensor housing, `length` by 15 by `top`: its windows up, and its plug toward +X. */
function buildRevSensor(context is Context, id is Id, length is number, top is number, windows is array)
{
    buildPiece(context, id + "housing", BLACK, [
                prism(Z_DIRECTION, 0, 3, [chamferedRectangle(length / 2, 7.5, 3.3, 3.3)]),
                // Its sides slope in to its top
                prism(Y_DIRECTION, -7, 7, [[[2, -11.4], [top, -10], [top, 10], [2, 11.4]]])
            ], [], millimeter);
    buildPiece(context, id + "plug", WHITE, [prism(X_DIRECTION, 5, 11.05, [rectangle([-5.1, 7], [5.1, 12])])], [], millimeter);
    buildWindows(context, id + "windows", top, windows);
}

/** REV's Color Sensor V3, from its drawing. */
export const buildColorSensor = function(context is Context, id is Id)
    {
        buildRevSensor(context, id, 41.5, 16.8, [hull([[-2.45, 1.4, 1.4], [-2.45, -3.5, 1.8]])]);
    };

/** REV's 2m Distance Sensor: its length, height and holes from its product page, and the rest as the Color Sensor V3's. */
export const buildRevDistanceSensor = function(context is Context, id is Id)
    {
        // TODO: assumed: where its windows are, from its picture
        buildRevSensor(context, id, 39.4, 16.5, [slot([2, -1.7], [2, 1.7], 2.2), circle([6.5, 0], 2)]);
    };

/**
 * Banner's DQ12 retroreflective sensor, from its data sheet: on its side, with its lenses toward +X and its cable
 * toward -Y.
 */
export const buildRetroreflectiveSensor = function(context is Context, id is Id)
    {
        const front = 6.2;

        buildPiece(context, id + "housing", BLACK, [
                    prism(Z_DIRECTION, 0, 8, [roundedLoop(rectangle([-front, -11], [front, 11]), [0.7, 2.5, 2.5, 0.7])]),
                    prism(Y_DIRECTION, -14.5, -10, [rectangle([1.2, -4.7], [6.8, 0.96])])
                ], [], millimeter);
        buildPiece(context, id + "lenses", LENS, [prism(X_DIRECTION, front - 1, front + 0.05, [rectangle([-4.5, 2], [-0.5, 6]), rectangle([0.2, 2], [4.2, 6])])], [], millimeter);
        buildPiece(context, id + "light", STANDARD_COLORS[StandardColor.YELLOWED_PLASTIC], [prism(Y_DIRECTION, 10, 12.1, [rectangle([2.5, -1.55], [5.5, 0.95])])], [], millimeter);
    };

/** Banner's Q20 diffuse sensor, from its data sheet: on its side, with its lens toward +X. */
export const buildDiffuseSensor = function(context is Context, id is Id)
    {
        const front = 10;

        // Its cable leaves the corner cut off its back
        buildPiece(context, id + "housing", BLACK, [
                    prism(Z_DIRECTION, 0, 12, [roundedLoop([[-front, -10.5], [-4.5, -16], [front, -16], [front, 16], [-front, 16]], [0, 0, 1.5, 1.5, 1.5])])
                ], [], millimeter);
        buildPiece(context, id + "lens", LENS, [prism(X_DIRECTION, front - 1, front + 0.05, [rectangle([-9.7, 1], [10.6, 11])])], [], millimeter);
        buildPiece(context, id + "controls", STANDARD_COLORS[StandardColor.YELLOWED_PLASTIC], [
                    cylinder(Y_DIRECTION, [6, -3.1], 5.5, 15, 17.8),
                    prism(Y_DIRECTION, 15, 17.3, [rectangle([1.7, 0.3], [10.3, 3.3])])
                ], [], millimeter);
    };

/**
 * Half of Adafruit's IR break beam, from its diagram: its light up, and its wires toward -X.
 * TODO: assumed: how far its light stands out of it, `tip`.
 */
function buildBreakBeam(context is Context, id is Id, light is number, tip is number, appearance is Color)
{
    buildPiece(context, id + "housing", BLACK, [
                prism(Z_DIRECTION, 0, 8, [rectangle([-10, -5], [10, 5])]),
                cylinder(Z_DIRECTION, [5, 0], 8, 7, 9)
            ], [], millimeter);
    buildPiece(context, id + "light", appearance, [cylinder(Z_DIRECTION, [5, 0], light, 8, tip)], [], millimeter);
}

const EMITTER = STANDARD_COLORS[StandardColor.CLEAR_POLYCARBONATE];
const RECEIVER = STANDARD_COLORS[StandardColor.DARK_BLACK];

export const buildBreakBeamEmitter5 = function(context is Context, id is Id)
    {
        buildBreakBeam(context, id, 5, 12.5, EMITTER);
    };

export const buildBreakBeamReceiver5 = function(context is Context, id is Id)
    {
        buildBreakBeam(context, id, 5, 12.5, RECEIVER);
    };

export const buildBreakBeamEmitter3 = function(context is Context, id is Id)
    {
        buildBreakBeam(context, id, 3, 11.5, EMITTER);
    };

export const buildBreakBeamReceiver3 = function(context is Context, id is Id)
    {
        buildBreakBeam(context, id, 3, 11.5, RECEIVER);
    };

/** CTRE's Pigeon 2.0, from its user's guide: its wires toward +Y. */
export const buildPigeon = function(context is Context, id is Id)
    {
        const side = 22.479;
        const top = 12.954;

        buildPiece(context, id + "housing", BLACK, [
                    prism(Z_DIRECTION, 0, top - 0.05, [roundedRectangle([-side, -side], [side, side], 7.5)]),
                    // TODO: assumed: how high its wires leave
                    prism(Y_DIRECTION, 20, 24.6, [rectangle([2.5, -9.1], [6.5, -1.3]), rectangle([2.5, 1.9], [6.5, 8.2])])
                ], [
                    prism(Z_DIRECTION, 9.398, top + 1, [circle([-14.478, 14.478], 4.826), circle([14.478, -14.478], 4.826)])
                ], millimeter);
        buildPiece(context, id + "label", STANDARD_COLORS[StandardColor.DARK_BLACK], [
                    prism(Z_DIRECTION, top - 1, top, [[
                                    [-19.3, -19.3], [10.7, -19.3], [10.7, -10.7], [19.3, -10.7], [19.3, 19.3], [-10.7, 19.3], [-10.7, 10.7], [-19.3, 10.7]
                                ]])
                ], [], millimeter);
    };
