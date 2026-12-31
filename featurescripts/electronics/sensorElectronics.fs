FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "color/colorTables.gen.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "electronics/ports.fs", version : "");
import(path : "elevatorBlocks/blockShapes.fs", version : "");

/** Distance sensors, beam breaks and the Pigeon, in millimeters, without their mounting holes, which electronicTables.ts gives. */

const LENS = STANDARD_COLORS[StandardColor.LIMELIGHT_LENS];

/** A sensor's windows, `loops` in its top face at `top`. */
function buildWindows(context is Context, id is Id, top is number, loops is array)
{
    buildPiece(context, id, LENS, [[prism(Z_DIRECTION, top - 1, top + 0.05, loops)]], millimeter);
}

/** A rectangle with its corners cut, `cutX` along X by `cutY` along Y. */
function chamferedRectangle(x is number, y is number, cutX is number, cutY is number) returns array
{
    return [[-x + cutX, -y], [x - cutX, -y], [x, -y + cutY], [x, y - cutY], [x - cutX, y], [-x + cutX, y], [-x, y - cutY], [-x, -y + cutY]];
}

/** Grapple Robotics' LaserCAN, its board without the case, from its drawing: its sensor up. */
export const buildLaserCan = function(context is Context, id is Id)
    {
        // TODO: assumed: its thickness and its parts' heights
        const top = 1.6;
        const pads = from => mapArray([0, 1, 2, 3], i => rectangle([-2.2, from - 3.95 * i - 1.45], [2.2, from - 3.95 * i + 1.45]));
        const across = (loops, x) => mapArray(loops, loop => mapArray(loop, point => [point[0] + x, point[1]]));

        buildPiece(context, id + "board", STANDARD_COLORS[StandardColor.PURPLE],
            [[prism(Z_DIRECTION, 0, top, [roundedRectangle([-12.5, -12.5], [12.5, 12.5], 3.5)])]], millimeter);
        buildPiece(context, id + "pads", BRASS_YELLOW, [[prism(Z_DIRECTION, top - 0.5, top + 0.05, concatenateArrays([across(pads(2.6), -8.5), across(pads(9.25), 8.5)]))]], millimeter);
        buildPiece(context, id + "chip", BLACK, [[prism(Z_DIRECTION, top - 0.5, top + 1.75, [rectangle([-2.5, -9], [2.5, -5])])]], millimeter);
        buildPiece(context, id + "sensor", LENS, [[prism(Z_DIRECTION, top - 0.5, top + 1.6, [rectangle([-1.5, -2.7], [1.5, 2.7])])]], millimeter);
    };

/** AndyMark's standard sensor housing, from its drawing: its window up, and its plug toward -X. */
export const buildAndyMarkLidar = function(context is Context, id is Id)
    {
        // 2 by 0.745 by 0.51 in
        const y = 9.4615;
        const top = 12.954;

        buildPiece(context, id + "housing", BLACK, [[
                    prism(Z_DIRECTION, 0, 2.032, [chamferedRectangle(25.4, y, 4.7, 3.9)]),
                    prism(Z_DIRECTION, 1, top, [rectangle([-15.621, -y], [15.621, y])])
                ], [
                    // Its screws' heads
                    prism(Z_DIRECTION, 2.032, 4.572, [circle([-19.05, 0], 14.478), circle([19.05, 0], 14.478)])
                ]], millimeter);
        buildPiece(context, id + "plug", WHITE, [[prism(X_DIRECTION, -15.671, -11, [rectangle([-5.588, 4.572], [5.588, 10.922])])]], millimeter);
        // TODO: assumed: scaled off its IMU's drawing, which its lidar's page shows
        buildWindows(context, id + "windows", top, [rectangle([0.6, -3.8], [4, 3.8]), rectangle([5.85, -2.55], [7.55, 2.55])]);
    };

/** Playing With Fusion's SEN-36005, from its drawing: its windows up, and its cable toward -Y. */
export const buildFusionTimeOfFlight = function(context is Context, id is Id)
    {
        const y = 7.945;
        const top = 9.91;

        buildPiece(context, id + "housing", BLACK, [[
                    prism(Z_DIRECTION, 0, 6.35, [hull([[-24.595, 0, 3.175], [-16.6, 0, 6.5]]), hull([[16.6, 0, 6.5], [24.595, 0, 3.175]])]),
                    prism(Z_DIRECTION, 0, top, [roundedRectangle([-21.3, -y], [21.3, y], 1.75)]),
                    prism(Z_DIRECTION, 0, 6, [rectangle([-2.8, -y - 1], [2.8, 0])])
                ]], millimeter);
        buildWindows(context, id + "windows", top, [circle([0, -1.495], 2.1), circle([0, 1.505], 2.1)]);
        buildPiece(context, id + "light", WHITE, [[cylinder(Z_DIRECTION, [11.1, 5.3], 1.4, top - 1, top + 0.05)]], millimeter);
    };

/** REV's sensor housing, `length` by 15 by `top`: its windows up, and its plug toward +X. */
function buildRevSensor(context is Context, id is Id, length is number, top is number, windows is array)
{
    buildPiece(context, id + "housing", BLACK, [[
                prism(Z_DIRECTION, 0, 3, [chamferedRectangle(length / 2, 7.5, 3.3, 3.3)]),
                // Its sides slope in to its top
                prism(Y_DIRECTION, -7, 7, [[[2, -11.4], [top, -10], [top, 10], [2, 11.4]]])
            ]], millimeter);
    buildPiece(context, id + "plug", WHITE, [[prism(X_DIRECTION, 5, 11.05, [rectangle([-5.1, 7], [5.1, 12])])]], millimeter);
    buildWindows(context, id + "windows", top, windows);
}

/** REV's Color Sensor V3, from its drawing. */
export const buildColorSensor = function(context is Context, id is Id)
    {
        buildRevSensor(context, id, 41.5, 16.8, [hull([[-2.45, 1.4, 1.4], [-2.45, -3.5, 1.8]])]);
    };

/** REV's Magnetic Limit Switch, from its drawing. */
export const buildMagneticLimitSwitch = function(context is Context, id is Id)
    {
        const TOP = 17;
        buildRevSensor(context, id, 41.5, TOP, [circle([0, 0], 1.6)]);
        // The ring round its light
        buildPiece(context, id + "ring", STANDARD_COLORS[StandardColor.LIGHTER_BLACK], [[prism(Z_DIRECTION, TOP - 0.5, TOP + 0.02, [circle([0, 0], 4.9), circle([0, 0], 1.7)])]], millimeter);
    };

/** The magnet it senses, in its housing, from REV-31-1462.STEP: its face up. */
export const buildLimitSwitchMagnet = function(context is Context, id is Id)
    {
        // Its middle is cut in round its screws' heads
        const middle = [[-4.6, -4.5], [4.6, -4.5], [4.2, 0], [4.6, 4.5], [-4.6, 4.5], [-4.2, 0]];
        buildPiece(context, id + "housing", BLACK, [[
                    prism(Z_DIRECTION, 0, 1.9, [chamferedRectangle(11.3, 4.55, 2.2, 2.2)]),
                    prism(Z_DIRECTION, 1, 3.5, [middle]),
                    prism(Z_DIRECTION, 3, 6.1, [circle([0, 0], 8.9)])
                ]], millimeter);
        buildPiece(context, id + "magnet", STEEL_GRAY, [[prism(Z_DIRECTION, 4, 6.15, [circle([0, 0], 6)])], [prism(Z_DIRECTION, 5, 7, [circle([0, 0], 3)])]], millimeter);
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

        buildPiece(context, id + "housing", BLACK, [[
                    prism(Z_DIRECTION, 0, 8, [roundedLoop(rectangle([-front, -11], [front, 11]), [0.7, 2.5, 2.5, 0.7])]),
                    prism(Y_DIRECTION, -14.5, -10, [rectangle([1.2, -4.7], [6.8, 0.96])])
                ]], millimeter);
        buildPiece(context, id + "lenses", LENS, [[prism(X_DIRECTION, front - 1, front + 0.05, [rectangle([-4.5, 2], [-0.5, 6]), rectangle([0.2, 2], [4.2, 6])])]], millimeter);
        buildPiece(context, id + "light", STANDARD_COLORS[StandardColor.YELLOWED_PLASTIC], [[prism(Y_DIRECTION, 10, 12.1, [rectangle([2.5, -1.55], [5.5, 0.95])])]], millimeter);
    };

/** Banner's Q20 diffuse sensor, from its data sheet: on its side, with its lens toward +X. */
export const buildDiffuseSensor = function(context is Context, id is Id)
    {
        const front = 10;

        // Its cable leaves the corner cut off its back
        buildPiece(context, id + "housing", BLACK, [[
                    prism(Z_DIRECTION, 0, 12, [roundedLoop([[-front, -10.5], [-4.5, -16], [front, -16], [front, 16], [-front, 16]], [0, 0, 1.5, 1.5, 1.5])])
                ]], millimeter);
        buildPiece(context, id + "lens", LENS, [[prism(X_DIRECTION, front - 1, front + 0.05, [rectangle([-9.7, 1], [10.6, 11])])]], millimeter);
        buildPiece(context, id + "controls", STANDARD_COLORS[StandardColor.YELLOWED_PLASTIC], [[
                    cylinder(Y_DIRECTION, [6, -3.1], 5.5, 15, 17.8),
                    prism(Y_DIRECTION, 15, 17.3, [rectangle([1.7, 0.3], [10.3, 3.3])])
                ]], millimeter);
    };

/**
 * Half of Adafruit's IR break beam, from its diagram: its light up, and its wires toward -X.
 * TODO: assumed: how far its light stands out of it, `tip`.
 */
function buildBreakBeam(context is Context, id is Id, light is number, tip is number, appearance is Color)
{
    buildPiece(context, id + "housing", BLACK, [[
                prism(Z_DIRECTION, 0, 8, [rectangle([-10, -5], [10, 5])]),
                cylinder(Z_DIRECTION, [5, 0], 8, 7, 9)
            ]], millimeter);
    buildPiece(context, id + "light", appearance, [[cylinder(Z_DIRECTION, [5, 0], light, 8, tip)]], millimeter);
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

/** WCP's magnets for encoders, up along Z from the origin, their sizes from their names. */
export const buildLongEncoderMagnet = function(context is Context, id is Id)
    {
        buildMagnet(context, id, 6.35, 12.7, 0);
    };

export const buildFlatEncoderMagnet = function(context is Context, id is Id)
    {
        buildMagnet(context, id, 6, 2.5, 0);
    };

export const buildRingEncoderMagnet = function(context is Context, id is Id)
    {
        buildMagnet(context, id, 12.7, 5, 3.175);
    };

function buildMagnet(context is Context, id is Id, diameter is number, height is number, bore is number)
{
    const edge = 0.127;
    const outside = diameter / 2;
    buildPiece(context, id + "magnet", STEEL_GRAY, [[turned([0, 0, 0], Z_DIRECTION, [
                        [bore / 2, 0], [outside - edge, 0], [outside, edge], [outside, height - edge], [outside - edge, height], [bore / 2, height]
                    ])]], millimeter);
}

/** A 38 mm square USB camera board with an M12 lens, from FRCDesignLib's CAD: the back of its board at the origin, looking up. */
export const buildUsbCamera38 = function(context is Context, id is Id)
    {
        // Its parts leave room round the four screws nearer its middle
        const populated = half =>
        {
            const room = 2.78;
            const reach = 14 - sqrt(room ^ 2 - (half - 14) ^ 2);
            const inner = 14 - room / sqrt(2);
            return [
                    [half, -reach], [half, reach], [reach, half, inner, inner],
                    [-reach, half], [-half, reach, -inner, inner],
                    [-half, -reach], [-reach, -half, -inner, -inner],
                    [reach, -half], [half, -reach, inner, -inner]
                ];
        };
        var cuts = [];
        for (var x in [-1, 1])
        {
            for (var y in [-1, 1])
            {
                cuts = concatenateArrays([cuts, [circle([17 * x, 17 * y], 2.6), slot([7.5 * x, 16.5 * y], [16.6 * x, 16.5 * y], 1), slot([16.5 * x, 7.5 * y], [16.5 * x, 16.6 * y], 1)]]);
            }
            cuts = concatenateArrays([cuts, [slot([-3, 16.5 * x], [3, 16.5 * x], 1), slot([16.5 * x, -3], [16.5 * x, 3], 1)]]);
        }
        buildPiece(context, id + "board", BLACK, [
                    [prism(Z_DIRECTION, 0, 1.6, [rectangle([-19, -19], [19, 19])])],
                    mapArray(cuts, loop => prism(Z_DIRECTION, -1, 3, [loop]))
                ], millimeter);
        buildPiece(context, id + "parts", color(0.23, 0.24, 0.25), [[
                    prism(Z_DIRECTION, 1.5, 3.1, [populated(15)]),
                    prism(Z_DIRECTION, -1.5, 0.1, [populated(15.47)])
                ]], millimeter);
        buildPiece(context, id + "plug", WHITE, [[prism(Z_DIRECTION, -4.5, -1.4, [rectangle([-11, -15.4], [-3.3, -11.8])])]], millimeter);
        buildPiece(context, id + "holder", BLACK, [[
                    prism(Z_DIRECTION, 3, 5.6, [hull([[9, 0, 2], [-9, 0, 2]])]),
                    prism(Z_DIRECTION, 2.9, 5.5, [rectangle([-6.65, -6.65], [6.65, 6.65])]),
                    prism(Z_DIRECTION, 5, 11.6, [circle([0, 0], 14)]),
                    prism(Z_DIRECTION, 11, 15.5, [circle([0, 0], 12)]),
                    prism(Z_DIRECTION, 14.9, 19.1, [circle([0, 0], 14.02)])
                ], [prism(Z_DIRECTION, 18.3, 20, [circle([0, 0], 10)])]], millimeter);
        buildPiece(context, id + "lens", LENS, [[prism(Z_DIRECTION, 18, 18.6, [circle([0, 0], 9.9)])]], millimeter);
    };

/** The ThriftyCam, from FRCDesignLib's CAD of it, with its 80° lens up: its ears along X, and its ports on its back. */
export const buildThriftyCam = function(context is Context, id is Id)
    {
        const TOP = 15.37;
        const ear = 25.4;
        const EAR_Y = -2.63;
        const screws = grid([-14.54, 14.54], [-14.54, 14.54]);
        buildPiece(context, id + "housing", STANDARD_COLORS[StandardColor.LIGHTER_BLACK], [[
                    prism(Z_DIRECTION, 0, TOP, [roundedRectangle([-21.18, -21.185], [21.18, 21.185], 2.54)]),
                    // Its ears narrow away from it
                    prism(Z_DIRECTION, 0, TOP, [
                                [[-21, -13], [21, -13], [21.4, -10.4], [ear, EAR_Y - 5.08], [ear, EAR_Y + 5.08, ear + 5.08, EAR_Y], [21.4, 5.2], [21, 7.8], [-21, 7.8],
                                    [-21.4, 5.2], [-ear, EAR_Y + 5.08], [-ear, EAR_Y - 5.08, -ear - 5.08, EAR_Y], [-21.4, -10.4]]
                            ])
                ], [
                    prism(Z_DIRECTION, 12, 17, mapArray(screws, at => circle(at, 4.6))),
                    prism(Z_DIRECTION, 12, 17, [circle([0, 0], 13)]),
                    prism(Z_DIRECTION, -1, 0.8, [slot([-3.22, 14.8], [2.98, 14.8], 4)]),
                    prism(Z_DIRECTION, -1, 4.8, [slot([16.07, 1.6], [16.07, 8.6], 4.4), circle([-7.62, 14.8], 1.6), circle([7.38, 14.8], 1.6)])
                ]], millimeter);
        const usb = portAt([-0.12, 14.8, 0.8], X_DIRECTION, -Z_DIRECTION);
        cutPorts(context, id + "pocket", qCreatedBy(id + "housing", EntityType.BODY)->qBodyType(BodyType.SOLID), [{ "at" : usb, "solid" : usbCPocket() }]);
        buildUsbC(context, id + "usbC", usb);
        buildPiece(context, id + "screws", MEDIUM_GRAY, [[prism(Z_DIRECTION, 11.5, 15.88, mapArray(screws, at => circle(at, 4.3)))],
                    [prism(Z_DIRECTION, 14.8, 17, mapArray(screws, at => rectangle([at[0] - 0.4, at[1] - 3], [at[0] + 0.4, at[1] + 3])))]], millimeter);
        buildPiece(context, id + "lensBarrel", BLACK, [[turned([0, 0, 11], Z_DIRECTION, [
                                [0, 0], [6.86, 0], [6.86, 10.98], [5.97, 11], [5.97, 15.17], [7.05, 15.17], [7.05, 20.76], [6.54, 20.76], [5, 19.4], [0, 19.4]
                            ])]], millimeter);
        buildPiece(context, id + "lens", LENS, [[prism(Z_DIRECTION, 29.5, 30.9, [circle([0, 0], 9.9)])]], millimeter);
    };
