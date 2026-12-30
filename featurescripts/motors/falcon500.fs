FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "color/colorTables.gen.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "core/tappedHole.fs", version : "");
import(path : "elevatorBlocks/blockShapes.fs", version : "");
import(path : "motors/krakenShapes.fs", version : "");
import(path : "motors/libraryMotorTables.gen.fs", version : "");
import(path : "motors/motorShapes.fs", version : "");
import(path : "motors/neoShapes.fs", version : "");
TalonFx::import(path : "motors/falcon500Talon.png", version : "");
Cover::import(path : "motors/falcon500Cover.png", version : "");

/**
 * The Falcon 500, in millimeters: its V1 and V2, from VEX's own model, and its V3, from FRCDesignLib's. The V3's can is
 * longer, its shaft is part of its rotor, and it's screwed together from the front.
 */

const RADIUS = 30;
const FLAT = 29.34;
const FLAT_ANGLES = [30, 150, 270];
const SCREW_ANGLES = [90, 210, 330];
const SCREW_RADIUS = 26.25;
const HOLES = around(25.4, mapArray(range(0, 5), i => i * 60 * degree));
const HOLE_DEPTH = 6;
// Its Talon FX, from the end of its can
const CAP_RADIUS = 23;
const CAP = 24.9;
const BAR = 7.7;
const COVER = 4;
const COVER_SCREWS = [[8.25, 9.08], [-8.25, 9.08]];
const PORT_ANGLE = 30 * degree;

/** Builds a Falcon as `buildKrakenX60` (krakenX60.fs) does its own: it has no choice of `wiring`. */
export const buildFalcon500V1V2 = function(context is Context, id is Id, wiring, mounted is boolean) returns Query
    {
        const canEnd = -48.4;
        const screws = around(SCREW_RADIUS, mapArray(SCREW_ANGLES, angle => angle * degree));
        // The seam of its front, its grille, and the screws through it that hold the front on
        buildHousing(context, id, canEnd, concatenateArrays([
                        [prism(Z_DIRECTION, -4.1, -3.9, [circle([0, 0], 80), falconOutline(RADIUS - 0.4, FLAT - 0.4)])],
                        [prism(Z_DIRECTION, canEnd - 8, canEnd - 2, grille())],
                        [prism(Z_DIRECTION, canEnd - 8, canEnd - 1.75, mapArray(screws, center => circle(center, 5.8)))]
                    ]));
        buildKrakenScrews(context, id + "screws", screws, canEnd - 1.75);
        // The port that cools it
        buildPiece(context, id + "port", BLACK, [[cylinder(X_DIRECTION, [0, -26.2], 4.04, 24, 32)]], millimeter);
        turnPorts(context, id + "port");
        cutPieces(context, id + "cutPort", id + "port", qCreatedBy(id + "housing", EntityType.BODY)->qBodyType(BodyType.SOLID));
        if (!mounted)
        {
            buildFront(context, id + "front", 4, 2.4, 6);
            buildPiece(context, id + "hub", STEEL_GRAY, [[cylinder(Z_DIRECTION, [0, 0], 8.94, 0.5, 2.2)]], millimeter);
            buildFalconShaft(context, id + "shaft", 2, 34.8);
        }
        return finishFalcon(context, id, mounted);
    };

export const buildFalcon500V3 = function(context is Context, id is Id, wiring, mounted is boolean) returns Query
    {
        const screws = around(SCREW_RADIUS, mapArray(SCREW_ANGLES, angle => angle * degree));
        buildHousing(context, id, -57.25, mounted ? [] : [prism(Z_DIRECTION, -0.5, 1, mapArray(screws, center => circle(center, 5.64)))]);
        // The plugs in its two ports
        const plugs = mapArray([-14.75, -46.5], z => [FLAT, 0, z]);
        buildPiece(context, id + "plugs", STEEL_GRAY, [
                    mapArray(plugs, base => turned(base, X_DIRECTION, [[0, -1], [4.58, -1], [4.58, 0.6], [2.8, 2.5], [0, 2.5]])),
                    mapArray(plugs, base => hexSocket(base, X_DIRECTION, 3.2, 2.5, 1.6))
                ], millimeter);
        turnPorts(context, id + "plugs");
        if (!mounted)
        {
            buildPiece(context, id + "screws", STEEL_GRAY, [
                        mapArray(screws, center => cylinder(Z_DIRECTION, center, 5.3, -1.5, -0.3)),
                        mapArray(screws, center => hexSocket([center[0], center[1], 0], Z_DIRECTION, 2.5, -0.3, 0.9))
                    ], millimeter);
            buildFront(context, id + "front", 4, 3.5, 6.5);
            buildPiece(context, id + "hub", BLACK, [[cylinder(Z_DIRECTION, [0, 0], 9.94, 0.5, 5)]], millimeter);
            buildFalconShaft(context, id + "shaft", 4, 35.2);
        }
        return finishFalcon(context, id, mounted);
    };

export const printFalcon500V1V2 = function(context is Context, id is Id, body is Query, wiring, place is Transform)
    {
        printFalcon(context, id, body, -48.4 - CAP, place);
    };

export const printFalcon500V3 = function(context is Context, id is Id, body is Query, wiring, place is Transform)
    {
        printFalcon(context, id, body, -57.25 - CAP, place);
    };

function printFalcon(context is Context, id is Id, body is Query, back is number, place is Transform)
{
    const behind = z => coordSystem(vector(0, 0, z) * millimeter, -X_DIRECTION, -Z_DIRECTION);
    printMotor(context, id + "talonFx", body, [0, 0, back - BAR], TalonFx::BLOB_DATA, FALCON_500_DECALS.talon, behind(back - BAR), place);
    printMotor(context, id + "cover", body, [0, 10, back - COVER], Cover::BLOB_DATA, FALCON_500_DECALS.cover, behind(back - COVER), place);
}

/** Its outline around its shaft: round, with three flats. */
function falconOutline(radius is number, flat is number) returns array
{
    const half = acos(flat / radius);
    const at = angle => [radius * cos(angle), radius * sin(angle)];
    return concatenateArrays(mapArray(FLAT_ANGLES, angle => [
                        concatenateArrays([at(angle * degree - half), at((angle - 60) * degree)]),
                        at(angle * degree + half)
                    ]));
}

/** Its can to `canEnd`, less `cuts`, its Talon FX behind it, and its wires. */
function buildHousing(context is Context, id is Id, canEnd is number, cuts is array)
{
    const back = canEnd - CAP;
    const barEnd = [[20.75, -4.95], [20.9, -4.25], [19.4, -4], [20.6, -0.1], [21.35, 0.15], [21.35, 0.85], [20.6, 1.1], [19.4, 5], [20.7, 5.25], [20.5, 5.95]];
    const bar = concatenateArrays([barEnd, reverse(mapArray(barEnd, point => [-point[0], point[1]]))]);
    buildPiece(context, id + "housing", BLACK, [
                [
                    prism(Z_DIRECTION, canEnd, 0, [falconOutline(RADIUS, FLAT)]),
                    turned([0, 0, 0], Z_DIRECTION, [[0, canEnd + 1], [FLAT - 1, canEnd + 1], [FLAT - 1, canEnd], [RADIUS, canEnd], [RADIUS, canEnd - 2], [CAP_RADIUS, canEnd - 7],
                                [CAP_RADIUS, back + 1.5], [CAP_RADIUS - 1.5, back], [0, back]])
                ],
                append(cuts, prism(Z_DIRECTION, back - 1, back + 0.5, [circle([13.2, 8.4], 3.2)])),
                [prism(Z_DIRECTION, back - BAR, back + 1.4, [bar])],
                // Where its wires leave it
                [prism(X_DIRECTION, 21.6, 25, [roundedRectangle([-4.7, back + 9.3], [5.7, back + 17.5], 0.8)])]
            ], millimeter);
    buildPiece(context, id + "cover", BLACK, [
                [prism(Z_DIRECTION, back - COVER, back + 0.1, [[[-10.36, 6.7], [10.36, 6.7], [10.36, 11.65], [3.6, 16.04], [-3.6, 16.04], [-10.36, 11.65]]])],
                [
                    prism(Z_DIRECTION, back - COVER - 1, back + 1, [circle([0, 17], 6.7)]),
                    prism(Z_DIRECTION, back - COVER - 1, back - 2.5, mapArray(COVER_SCREWS, center => circle(center, 5.6)))
                ]
            ], millimeter);
    const seats = mapArray(COVER_SCREWS, center => append(center, back - 2.4));
    buildPiece(context, id + "coverScrews", STEEL_GRAY, [
                mapArray(seats, base => cylinder(Z_DIRECTION, [base[0], base[1]], 4.65, base[2] - 2.9, base[2])),
                mapArray(seats, base => hexSocket(base, -Z_DIRECTION, 2.4, 2.9, 1.5))
            ], millimeter);
    buildKrakenScrews(context, id + "capScrews", [[0, 17], [14.73, -8.5], [-14.73, -8.5]], back);

    // Its status lights, along its edge's chamfer
    const light = [[13.5, 13.75], [15.4, 11.95], [17.6, 14.2], [15.8, 16.05]];
    buildPiece(context, id + "lights", STANDARD_COLORS[StandardColor.PRINTED_GREEN], [
                [prism(Z_DIRECTION, back - 0.05, back + 2, [light]), prism(Z_DIRECTION, back - 0.05, back + 2, [mapArray(light, point => [-point[0], point[1]])])],
                [turned([0, 0, 0], Z_DIRECTION, [[21, back - 0.6], [30, back - 0.6], [30, back + 2.5], [24.1, back + 2.5]])]
            ], millimeter);
    buildLeads(context, id + "power", [
                { "center" : [-1.74, back + 15.2], "diameter" : 4.4, "color" : STANDARD_COLORS[StandardColor.RED] },
                { "center" : [2.78, back + 15.2], "diameter" : 4.4, "color" : BLACK }
            ], 20, 36);
    buildLeads(context, id + "can", mapArray(range(0, 3), i => { "center" : [-1.74 + 1.51 * i, back + 10.8], "diameter" : 1.4, "color" : i % 2 == 0 ? WIRE_YELLOW : WIRE_GREEN }), 20, 36);
}

/** The two rings of slots across its cone, clear of the screws in it. */
function grille() returns array
{
    return concatenateArrays(mapArray(range(0, 11), function(i)
                {
                    const start = 30 * i + (i % 4 == 3 ? 8.5 : 1.5);
                    const end = 30 * i + (i % 4 == 2 ? 21.5 : 28.5);
                    const at = (radius, angle) => [radius * cos(angle * degree), radius * sin(angle * degree)];
                    return mapArray([[24.2, 25.7], [27.1, 28.6]], function(ring)
                        {
                            const middle = (start + end) / 2;
                            return [
                                    concatenateArrays([at(ring[0], start), at(ring[0], middle)]),
                                    at(ring[1], start),
                                    concatenateArrays([at(ring[1], end), at(ring[1], middle)]),
                                    at(ring[0], end)
                                ];
                        });
                }));
}

/** Turns the ports' pieces built on +X to the flat they're on. */
function turnPorts(context is Context, id is Id)
{
    opTransform(context, id + "turn", {
                "bodies" : qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID),
                "transform" : rotationAround(line(WORLD_ORIGIN, Z_DIRECTION), PORT_ANGLE)
            });
}

/** Its boss, `height` tall, open `opening` out round its shaft to its bearing at `bearing`. */
function buildFront(context is Context, id is Id, height is number, bearing is number, opening is number)
{
    buildPiece(context, id + "boss", BLACK, [
                [turned([0, 0, 0], Z_DIRECTION, [[0, -1], [9.525, -1], [9.525, height - 0.4], [9.125, height], [0, height]])],
                [cylinder(Z_DIRECTION, [0, 0], 2 * opening, 0.8, height + 1)]
            ], millimeter);
    buildPiece(context, id + "bearing", STEEL_GRAY, [[tube([0, 0, 0.6], Z_DIRECTION, 10.4, 2 * opening + 0.1, bearing - 0.6)]], millimeter);
}

/** Its 14 tooth shaft between two heights, tapped #8-32. */
function buildFalconShaft(context is Context, id is Id, from is number, to is number)
{
    // Half of a tooth, [radius, degrees from its middle]
    const flank = [[3.72, 3.95], [3.38, 7.2], [3.2, 8.5]];
    const root = [2.98, 180 / 14];
    const loop = concatenateArrays(mapArray(range(0, 13), function(tooth)
                {
                    const at = (point, side) => [point[0] * cos((tooth * 360 / 14 + side * point[1]) * degree), point[0] * sin((tooth * 360 / 14 + side * point[1]) * degree)];
                    return [
                            concatenateArrays([at(flank[2], -1), at(root, -1)]),
                            at(flank[1], -1),
                            at(flank[0], -1),
                            concatenateArrays([at(flank[0], 1), at([flank[0][0], 0], 1)]),
                            at(flank[1], 1),
                            at(flank[2], 1)
                        ];
                }));
    buildPiece(context, id, STEEL_GRAY, [[prism(Z_DIRECTION, from, to, [loop])], [cylinder(Z_DIRECTION, [0, 0], 3.46, to - 15, to + 1)]], millimeter);
}

function finishFalcon(context is Context, id is Id, mounted is boolean) returns Query
{
    if (mounted)
    {
        return finishNeo(context, id, [], TAPPED_HOLE_10_32, HOLE_DEPTH);
    }
    cutNeoHoles(context, id + "holes", qCreatedBy(id + "housing", EntityType.BODY)->qBodyType(BodyType.SOLID), HOLES, TAPPED_HOLE_10_32, HOLE_DEPTH);
    return finishNeo(context, id, HOLES, TAPPED_HOLE_10_32, HOLE_DEPTH);
}
