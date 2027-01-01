FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "color/colorTables.gen.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "elevatorBlocks/blockShapes.fs", version : "");

/**
 * AndyMark's Climber in a Box kits, in millimeters, from FRCDesignLib's CAD of them. Each is on a tube along Z through the
 * origin: its plates are on the tube's two sides across Y, and its screws go through both along Y.
 */

const PLATE = 3.175;
const HOLE = 5.13;
const SPACER = 9.53;
// How far pieces run into each other
const PAST = 0.05;

/** A hole through both plates of a tube `half` across, as it's marked: `at` is [z, x]. */
const plateHoles = function(centers is array, half is number, set) returns array
    {
        return bothSides(mapArray(centers, at => mountingHole(Y_DIRECTION, [at[0] / 25.4, at[1] / 25.4], HOLE / 25.4, (half + PLATE) / 25.4, half / 25.4, set)), Y_DIRECTION);
    };

/** Both plates, of `outline`, with `holes` through them but where a screw fills one. Loops across Y are [z, x]. */
function buildPlates(context is Context, id is Id, half is number, outline is array, holes is array)
{
    for (var side in [1, -1])
    {
        const plate = [prism(Y_DIRECTION, min(side * half, side * (half + PLATE)), max(side * half, side * (half + PLATE)), [outline])];
        const cuts = [prism(Y_DIRECTION, min(side * (half - 1), side * (half + PLATE + 1)), max(side * (half - 1), side * (half + PLATE + 1)), holes)];
        buildPiece(context, id + ("plate" ~ side), LIGHT_GRAY, holes == [] ? [plate] : [plate, cuts], millimeter);
    }
}

/** #10-32 socket head screws through everything at each center, [z, x], their heads facing `side` along Y from `seat`, with a locknut at the other end. */
function buildScrews(context is Context, id is Id, centers is array, seat is number, side is number)
{
    const axis = side * Y_DIRECTION;
    const base = center => [center[1], 0, center[0]];
    buildPiece(context, id + "screws", STEEL_GRAY, [
                mapArray(centers, center => turned(base(center), axis, [[0, -seat - 6.35], [2.38, -seat - 6.35], [2.38, seat - PAST], [3.962, seat - PAST], [3.962, seat + 4.4], [3.5, seat + 4.826], [0, seat + 4.826]])),
                mapArray(centers, center => hexSocket(base(center), axis, 3.97, seat + 4.826, 2.4))
            ], millimeter);
    const nut = [seat - PAST, seat + 4.366];
    buildPiece(context, id + "nuts", ZINC_COATED_STEEL, [
                [prism(Y_DIRECTION, side == 1 ? -nut[1] : nut[0], side == 1 ? -nut[0] : nut[1], mapArray(centers, center => hexagon(center, 9.525)))]
            ], millimeter);
}

/** #10-32 button head screws, their heads facing `side` along Y from `seat`, their shanks `length` long, and a nut's far side at `nut`, if any. */
function buildButtons(context is Context, id is Id, centers is array, seat is number, side is number, length is number, nut)
{
    const axis = side * Y_DIRECTION;
    const base = center => [center[1], 0, center[0]];
    buildPiece(context, id + "buttons", STEEL_GRAY, [
                mapArray(centers, center => turned(base(center), axis, [[0, seat - length], [2.38, seat - length], [2.38, seat - PAST], [4.585, seat - PAST], [4.585, seat + 0.3], [2.3, seat + 2.565, 3.8, seat + 1.7], [0, seat + 2.565]])),
                mapArray(centers, center => hexSocket(base(center), axis, 3.175, seat + 2.565, 1.4))
            ], millimeter);
    if (nut != undefined)
    {
        const ends = [side * nut[0], side * nut[1]];
        buildPiece(context, id + "nuts", ZINC_COATED_STEEL, [[prism(Y_DIRECTION, min(ends), max(ends), mapArray(centers, center => hexagon(center, 9.525)))]], millimeter);
    }
}

function buildSpacers(context is Context, id is Id, centers is array, half is number)
{
    buildPiece(context, id, LIGHT_GRAY, [mapArray(centers, center => cylinder(Y_DIRECTION, center, SPACER, -half - PAST, half + PAST))], millimeter);
}

const mirroredCenters = function(centers is array) returns array
    {
        return concatenateArrays([centers, mapArray(centers, center => [center[0], -center[1]])]);
    };

/** A winch on a tube's bottom end, which is at the origin, its spool beside it toward +X. `half` is half the tube's width. */
function buildWinchKit(context is Context, id is Id, half is number, spacers is array) returns map
{
    const spool = [38.1, 61.91];
    const crossbar = [38.1, 9.53];
    const outerSpacers = append(mirroredCenters(spacers), [38.1, 96.84]);
    const tubeHoles = concatenateArrays([
                [[9.53, 0], [28.57, 0], [47.63, 0], [66.67, 0]],
                mirroredCenters(filter([[6.35, 17.46], [69.85, 17.46], [15.87, 23.81], [60.33, 23.81]], center => center[1] < half))
            ]);
    // The plate's holes for another size of tube
    const others = mirroredCenters(filter([[15.87, 23.81], [60.33, 23.81], [6.35, 30.16], [69.85, 30.16]], center => center[1] > half && !isIn(center, spacers)));
    const gearbox = [[56.06, 79.87], [20.14, 43.95]];
    const apart = [[56.06, 43.95], [20.14, 79.87]];
    const outline = roundedLoop([[0, -36.52], [76.2, -36.52], [76.2, 30.6], [67.71, 90.03], [38.1, 103.85], [8.49, 90.03], [0, 30.6]], [6.35, 6.35, 6.35, 6.35, 6.35, 6.35, 6.35]);
    buildPlates(context, id + "plates", half, outline, concatenateArrays([
                    mapArray(concatenateArrays([tubeHoles, others, gearbox]), center => circle(center, HOLE)),
                    mapArray(apart, center => circle(center, 8.28)),
                    [circle(spool, 38.37)]
                ]));
    buildSpacers(context, id + "spacers", outerSpacers, half);
    buildPiece(context, id + "crossbar", LIGHT_GRAY, [[cylinder(Y_DIRECTION, crossbar, SPACER, -16.67, 16.67)]], millimeter);
    if (half > 20)
    {
        buildPiece(context, id + "washers", WHITE, [[cylinder(Y_DIRECTION, crossbar, SPACER - 0.02, -23.02, -16.6), cylinder(Y_DIRECTION, crossbar, SPACER - 0.02, 16.6, 23.02)]], millimeter);
    }
    buildScrews(context, id + "long", append(outerSpacers, crossbar), half + PLATE, -1);

    // The bearing at the spool's far end, in a plate of its own
    const inside = half - PLATE;
    buildPiece(context, id + "bearingPlate", LIGHT_GRAY, [
                [prism(Y_DIRECTION, inside, half + PAST, [roundedRectangle([14.29, 38.1], [61.91, 85.73], 3.175)])],
                [cylinder(Y_DIRECTION, spool, 28.5, inside - 1, half + 1)]
            ], millimeter);
    buildButtons(context, id + "bearingScrews", gearbox, -inside, -1, 12.7, [-half - PLATE - 4.366, -half - PLATE + PAST]);
    buildPiece(context, id + "bearing", STEEL_GRAY, [
                [cylinder(Y_DIRECTION, spool, 28.575, inside - PAST, half + PLATE), cylinder(Y_DIRECTION, spool, 31.1, inside - 1.58, inside + PAST)],
                [prism(Y_DIRECTION, inside - 3, half + PLATE + 1, [hexagon(spool, 12.75)])],
                [tube([spool[1], half + PLATE - 1, spool[0]], Y_DIRECTION, 19.05, 25.4, 0.6)]
            ], millimeter);
    const end = inside - 1.58;
    buildPiece(context, id + "spool", LIGHT_GRAY, [
                [turned([spool[1], 0, spool[0]], Y_DIRECTION, [
                                [0, 3.175 - half],
                                [9.53, 3.175 - half],
                                [9.53, 7.94 - half],
                                [20.63, 7.94 - half],
                                [20.63, 9.53 - half],
                                [19.05, 11.11 - half],
                                [9.53, 11.11 - half],
                                [9.53, end - 7.94],
                                [19.05, end - 7.94],
                                [20.63, end - 6.35],
                                [20.63, end - 4.76],
                                [9.53, end - 4.76],
                                [9.53, end + PAST],
                                [0, end + PAST]
                            ])],
                [prism(Y_DIRECTION, -half, half, [hexagon(spool, 12.75)])]
            ], millimeter);
    return {
            "holes" : concatenateArrays([plateHoles(tubeHoles, half, undefined), filter(plateHoles(gearbox, half, "gearbox"), hole => max(hole.from, hole.to) < 0)]),
            // Where its gearbox bolts on, its shaft down the spool
            "connectors" : { "gearbox" : { "at" : [spool[1] / 25.4, -(half + PLATE) / 25.4, spool[0] / 25.4], "zAxis" : -Y_DIRECTION } }
        };
}

export const buildClimberWinchKit2 = function(context is Context, id is Id, appearance is Color) returns map
    {
        return buildWinchKit(context, id, 25.4, [[6.35, 30.16], [69.85, 30.16]]);
    };

export const buildClimberWinchKit15 = function(context is Context, id is Id, appearance is Color) returns map
    {
        return buildWinchKit(context, id, 19.05, [[15.87, 23.81], [60.33, 23.81]]);
    };

/** What goes on the top of a tube `half` across for the next tube to slide in, its springs and rollers on both its sides across X. */
function buildBearingKit(context is Context, id is Id, half is number, roller is map) returns map
{
    const out = half - 25.4;
    const rollers = mirroredCenters([[12.07, roller.x]]);
    const spacers = mirroredCenters([[-10.16, half + 4.76], [-32.39, half + 4.76]]);
    const middle = [[8.89, 0], [-10.16, 0], [-29.21, 0]];
    const side = [[18.46, 14.3 + (half - 19.05)], [20.68, 26.06 + out, 19.06, 22.98 + out], [11.4, 39.62 + out, 19.62, 35.92 + out], [-32.84, 36.5 + out], [-38.74, 30.16 + out, -37.38, 34.1 + out]];
    buildPlates(context, id + "plates", half, concatenateArrays([side, mirroredLoop(turnedBack(side), 1)]), []);
    buildSpacers(context, id + "spacers", spacers, half);
    buildScrews(context, id + "long", concatenateArrays([rollers, spacers]), half + PLATE, -1);

    // The slider block inside each plate, open at its bottom end round a screw
    const block = [[-38.74, 6.34], [-29.2, 6.34], [-29.2, -6.34, -22.86, 0], [-38.74, -6.34], [-38.74, -14.3], [-37.2, -15.88, -38.28, -15.42], [-5.98, -15.88], [-0.24, -14.5, -3.02, -15.53], [2.54, -12.76], [8.9, -11.06, 5.6, -11.5], [16.84, -11.06], [18.42, -9.48, 17.96, -10.6], [18.42, 9.48], [16.84, 11.06, 17.96, 10.6], [8.9, 11.06], [2.54, 12.76, 5.6, 11.5], [-0.24, 14.5], [-5.98, 15.88, -3.02, 15.53], [-37.2, 15.88], [-38.74, 14.3, -38.28, 15.42]];
    for (var way in [1, -1])
    {
        const ends = [way * (half - 5.94), way * (half + PAST)];
        buildPiece(context, id + ("block" ~ way), BLACK, [[prism(Y_DIRECTION, min(ends), max(ends), [block])]], millimeter);
        const washer = [way * (half + PLATE - PAST), way * (half + PLATE + 1)];
        buildPiece(context, id + ("washers" ~ way), ZINC_COATED_STEEL, [[prism(Y_DIRECTION, min(washer), max(washer), mapArray(middle, center => circle(center, 12.7)))]], millimeter);
        buildButtons(context, id + ("outer" ~ way), subArray(middle, 2, 3), half + PLATE + 1, way, 9.525, [half - PLATE, half + PAST]);
        buildButtons(context, id + ("inner" ~ way), subArray(middle, 0, 2), half + PLATE + 1, way, 9.525, [half - 6, half - PLATE]);
    }

    // Each roller: its bearings, with washers outside them, and its spring round the spacer between them
    const inside = roller.bearing;
    for (var i, center in rollers)
    {
        const base = [center[1], 0, center[0]];
        const rollerId = id + ("roller" ~ i);
        buildPiece(context, rollerId + "spacer", WHITE, [[tube([base[0], -inside - PAST, base[2]], Y_DIRECTION, 4, roller.spacer, 2 * (inside + PAST)), tube([base[0], -7.9, base[2]], Y_DIRECTION, 4, 15.6, 15.8)]], millimeter);
        for (var way in [1, -1])
        {
            const axis = way * Y_DIRECTION;
            buildPiece(context, rollerId + ("bearing" ~ way), STEEL_GRAY, [[tube([base[0], way * inside, base[2]], axis, 4, 22, 7)]], millimeter);
            buildPiece(context, rollerId + ("washer" ~ way), ZINC_COATED_STEEL, [[tube([base[0], way * (inside + 7 - PAST), base[2]], axis, 4, 17.5, half - inside - 7 + 2 * PAST)]], millimeter);
        }
        const strip = [abs(center[1]) - 10.45, abs(center[1]) - 10.1];
        const across = center[1] > 0 ? strip : [-strip[1], -strip[0]];
        buildPiece(context, rollerId + "spring", STANDARD_COLORS[StandardColor.DARK_YELLOW], [
                    [tube([base[0], -7.94, base[2]], Y_DIRECTION, 15.5, 21.08, 15.88), prism(X_DIRECTION, across[0], across[1], [rectangle([-7.94, -26.04], [7.94, center[0]])])],
                    [cylinder(X_DIRECTION, [0, -19.69], 5, across[0] - 1, across[1] + 1)]
                ], millimeter);
    }
    return {};
}

export const buildClimberBearingKit2 = function(context is Context, id is Id, appearance is Color) returns map
    {
        return buildBearingKit(context, id, 25.4, { "x" : 30.16, "bearing" : 15.1, "spacer" : 12.7 });
    };

export const buildClimberBearingKit15 = function(context is Context, id is Id, appearance is Color) returns map
    {
        return buildBearingKit(context, id, 19.05, { "x" : 23.81, "bearing" : 9, "spacer" : 12.7 });
    };

/** Two hook plates on the top of a 1 in tube, which ends at the origin. */
export const buildClimberHookKit = function(context is Context, id is Id, appearance is Color) returns map
    {
        const half = 12.7;
        const outline = [
                [12.7, -98.42],
                [12.7, 12.7, 68.26, -42.86],
                [0.94, 12.7],
                [-0.78, 13.2, 0.04, 12.82],
                [-15.6, 22.8],
                [-19.18, 23.82, -17.32, 23.58],
                [-35.46, 21.1],
                [-38.1, 17.96, -37.37, 19.99],
                [-38.1, -17.96],
                [-35.46, -21.1, -37.37, -19.99],
                [-19.18, -23.82],
                [-15.6, -22.8, -17.32, -23.58],
                [-0.78, -13.2],
                [0.94, -12.7, 0.04, -12.82],
                [12.7, -12.7],
                [13.24, -73.06, 42.86, -42.86],
                [12.1, -73.56, 12.63, -73.25],
                [-11.74, -93.16],
                [-9.52, -98.42, -12.3, -96.4]
            ];
        const tubeScrews = [[-9.53, 0], [-28.57, 0]];
        const spacers = [[12.7, 0], [-19.05, 17.46], [-19.05, -17.46], [43.01, -12.55], [55.56, -42.86], [43.01, -73.17], [12.7, -85.73]];
        buildPlates(context, id + "plates", half, outline, []);
        buildSpacers(context, id + "spacers", spacers, half);
        buildScrews(context, id + "screws", concatenateArrays([tubeScrews, spacers]), half + PLATE, 1);
        return {};
    };

/** The block on one side of a 1.5 in tube's bottom end, which is at the origin, for it to slide in a 2 in one. */
export const buildClimberSliderBlock = function(context is Context, id is Id, appearance is Color) returns map
    {
        const screws = [9.53, 28.57];
        // Across Z
        const half = [[22.6, 0], [22.6, 9.52], [23.36, 9.52], [23.36, 21.61], [21.61, 23.36, 22.85, 22.85], [12.7, 23.26], [12.7, 19.28], [19.06, 19.18]];
        const block = concatenateArrays([half, subArray(mirroredLoop(turnedBack(half), 1), 0, size(half) - 1)]);
        buildPiece(context, id + "block", BLACK, [
                    [prism(Z_DIRECTION, 0, 38.1, [block])],
                    mapArray(screws, z => turned([0, 0, z], X_DIRECTION, [[0, 18], [2.6, 18], [2.6, 19.7], [5.2, 22.1], [5.2, 24], [0, 24]]))
                ], millimeter);
        buildPiece(context, id + "screws", STEEL_GRAY, [
                    mapArray(screws, z => turned([0, 0, z], X_DIRECTION, [[0, 9.4], [2.4, 9.4], [2.4, 19.4], [5.25, 22.1], [0, 22.1]])),
                    mapArray(screws, z => hexSocket([0, 0, z], X_DIRECTION, 3.175, 22.1, 2.2))
                ], millimeter);
        buildPiece(context, id + "nuts", ZINC_COATED_STEEL, [[prism(X_DIRECTION, 13.1, 19.1, mapArray(screws, z => hexagon([0, z], 9.525)))]], millimeter);
        return {};
    };
