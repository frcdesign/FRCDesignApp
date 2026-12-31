FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "color/colorTables.gen.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "core/tappedHole.fs", version : "");
import(path : "elevatorBlocks/blockShapes.fs", version : "");
import(path : "motors/krakenShapes.fs", version : "");
import(path : "motors/motorShapes.fs", version : "");
import(path : "motors/neoShapes.fs", version : "");

/** Motors a 775's size, in millimeters, from FRCDesignLib's CAD of them: the Thrifty Pulsar and the 775 RedLine. */

const PULSAR_RADIUS = 21;
const PULSAR_HOLES = [
        { "centers" : around(17.4625, mapArray(range(0, 3), i => (45 + 90 * i) * degree)), "thread" : TAPPED_HOLE_10_32 },
        { "centers" : around(14.5, mapArray(range(0, 3), i => 90 * i * degree)), "thread" : TAPPED_HOLE_M4 }
    ];
const PULSAR_HOLE_DEPTH = 4.5;
const WIRE_ANGLE = 22.5 * degree;

/** Builds a Pulsar as `buildKrakenX60` (krakenX60.fs) does its own: it has no choice of `wiring`. */
export const buildThriftyPulsar = function(context is Context, id is Id, wiring, mounted is boolean) returns Query
    {
        buildPiece(context, id + "body", BLACK, [[
                        turned([0, 0, 0], Z_DIRECTION, [
                                    [0, 0], [PULSAR_RADIUS - 0.5, 0], [PULSAR_RADIUS, -0.5], [PULSAR_RADIUS, -6.6], [PULSAR_RADIUS - 0.3, -6.75], [PULSAR_RADIUS, -6.9],
                                    [PULSAR_RADIUS, -46.36], [19, -48.36, 20.414, -47.774], [6.5, -48.36], [5.5, -49.36, 5.793, -48.653], [5.5, -52.36], [5, -52.86], [0, -52.86]
                                ])
                    ]], millimeter);
        buildPiece(context, id + "rearShaft", STEEL_GRAY, [[turned([0, 0, 0], Z_DIRECTION, [[0, -53.95], [2, -53.95], [2.5, -53.45], [2.5, -52], [0, -52]])]], millimeter);
        if (!mounted)
        {
            const body = qCreatedBy(id + "body", EntityType.BODY)->qBodyType(BodyType.SOLID);
            for (var i, group in PULSAR_HOLES)
            {
                cutNeoHoles(context, id + ("holes" ~ i), body, group.centers, group.thread, PULSAR_HOLE_DEPTH);
            }
            buildNeoBoss(context, id + "nose", 19, 3, 16);
            buildKrakenShaft(context, id + "shaft", 1, 37.36);
        }
        const red = STANDARD_COLORS[StandardColor.RED];
        buildPiece(context, id + "sensor" + "sleeve", BLACK, [[prism(X_DIRECTION, 18, 26.66, [rectangle([-3.3, -1.7], [3.75, -0.2])])]], millimeter);
        buildLeads(context, id + "sensor", [
                    { "center" : [3, -0.95], "diameter" : 1, "color" : red },
                    { "center" : [0.6, -0.95], "diameter" : 1, "color" : WIRE_BLUE },
                    { "center" : [-0.45, -0.95], "diameter" : 1, "color" : WIRE_YELLOW },
                    { "center" : [-1.5, -0.95], "diameter" : 1, "color" : WIRE_GREEN },
                    { "center" : [-2.55, -0.95], "diameter" : 1, "color" : BLACK }
                ], 26, 28.2);
        turnAbout(context, id + "sensor", WIRE_ANGLE);
        buildPiece(context, id + "power" + "sleeve", BLACK, [[prism(X_DIRECTION, 18, 26.66, [rectangle([-3.75, -4.2], [3.75, -1.5])])]], millimeter);
        buildLeads(context, id + "power", [
                    { "center" : [2.5, -2.85], "diameter" : 2, "color" : WHITE },
                    { "center" : [0, -2.85], "diameter" : 2, "color" : BLACK },
                    { "center" : [-2.5, -2.85], "diameter" : 2, "color" : red }
                ], 26, 28.2);
        turnAbout(context, id + "power", -WIRE_ANGLE);
        return finishMotor(context, id, mounted ? [] : PULSAR_HOLES, PULSAR_HOLE_DEPTH);
    };

function turnAbout(context is Context, id is Id, angle is ValueWithUnits)
{
    opTransform(context, id + "turn", {
                "bodies" : qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID),
                "transform" : rotationAround(line(WORLD_ORIGIN, Z_DIRECTION), angle)
            });
}

const REDLINE_RADIUS = 21.15;
const REDLINE_LENGTH = 65.5;
const REDLINE_HOLES = [[14.5, 0], [-14.5, 0]];
const REDLINE_HOLE_DEPTH = 4;

/** Builds a RedLine as `buildKrakenX60` (krakenX60.fs) does its own: it has no choice of `wiring`. */
export const build775RedLine = function(context is Context, id is Id, wiring, mounted is boolean) returns Query
    {
        // Its fan's slots, round its front
        const opening = [[13.46, 6.56], [12.62, 6.83, 12.86, 6.58], [5.05, 13.43, 9.43, 10.81], [4.67, 14.23, 4.7, 13.75], [5.09, 15.49], [5.91, 15.89, 5.42, 15.87], [14.94, 8.01, 11.15, 12.78], [14.66, 7.14, 14.99, 7.52]];
        const slots = [opening, mirroredLoop(opening, 0), mirroredLoop(opening, 1), mirroredLoop(mirroredLoop(opening, 0), 1)];
        const rearSlot = [[3.28, 11.08], [3.28, 13.61], [4.09, 14.22, 3.46, 14.06], [9.79, 11.1, 7.11, 12.98], [9.71, 10.09, 10, 10.57], [7.56, 8.73], [6.83, 8.77, 7.19, 8.64], [3.7, 10.48, 5.34, 9.75]];
        const rearSlots = [rearSlot, mirroredLoop(rearSlot, 0), mirroredLoop(rearSlot, 1), mirroredLoop(mirroredLoop(rearSlot, 0), 1)];
        buildPiece(context, id + "body", ZINC_COATED_STEEL, [
                    [turned([0, 0, 0], Z_DIRECTION, [
                                    [0, 0], [18.65, 0], [REDLINE_RADIUS, -2.5, 20.418, -0.732], [REDLINE_RADIUS, -REDLINE_LENGTH], [17.78, -REDLINE_LENGTH], [16.6, -66.27],
                                    [8.75, -66.27], [8.75, -69], [7.67, -70.08], [0, -70.08]
                                ])],
                    [prism(Z_DIRECTION, -4.8, 1, slots), prism(Z_DIRECTION, -67, -64.8, rearSlots)]
                ], millimeter);
        const body = qCreatedBy(id + "body", EntityType.BODY)->qBodyType(BodyType.SOLID);
        const gap = rectangle([-5.65, -25], [5.65, 0]);
        buildPiece(context, id + "wrap", STANDARD_COLORS[StandardColor.RED], [
                    [tube([0, 0, -41.1], Z_DIRECTION, 41, 44.84, 34)],
                    [prism(Z_DIRECTION, -42, -6, [gap])]
                ], millimeter);
        opBoolean(context, id + "joinWrap", { "tools" : qUnion([body, qCreatedBy(id + "wrap", EntityType.BODY)->qBodyType(BodyType.SOLID)]), "operationType" : BooleanOperationType.UNION });
        // The windows its brushes show through, into its dark inside
        for (var i in range(0, 3))
        {
            const windowId = id + ("window" ~ i);
            buildPiece(context, windowId, BLACK, [[prism(X_DIRECTION, 15, 24, [slot([-3.2, -45.7], [3.2, -45.7], 6)])]], millimeter);
            turnAbout(context, windowId, (41 + 90 * i) * degree);
            cutPieces(context, id + ("cutWindow" ~ i), windowId, body);
        }
        buildPiece(context, id + "core", BLACK, [[cylinder(Z_DIRECTION, [0, 0], 37.4, -65, -4.6)]], millimeter);
        buildPiece(context, id + "terminals", BLACK, [
                    bothSides([prism(Z_DIRECTION, -66.6, -64, [[[14.86, -7.39], [18.91, -7.39], [18.91, 7.39, 20.3, 0], [14.86, 7.39]]])], X_DIRECTION)
                ], millimeter);
        buildPiece(context, id + "tabs", BRASS_YELLOW, [
                    bothSides([prism(X_DIRECTION, 17.1, 17.6, [rectangle([-2.38, -72.8], [2.38, -66.5])])], X_DIRECTION),
                    [prism(X_DIRECTION, -20, 20, [slot([0, -69.9], [0, -68.9], 1.4)])]
                ], millimeter);
        buildPiece(context, id + "rearShaft", STEEL_GRAY, [[cylinder(Z_DIRECTION, [0, 0], 5, -74.95, -69)]], millimeter);
        if (!mounted)
        {
            cutNeoHoles(context, id + "holes", qUnion([body, qCreatedBy(id + "core", EntityType.BODY)->qBodyType(BodyType.SOLID)]), REDLINE_HOLES, TAPPED_HOLE_M4, REDLINE_HOLE_DEPTH);
            buildPiece(context, id + "boss", ZINC_COATED_STEEL, [
                        [turned([0, 0, 0], Z_DIRECTION, [[0, -1], [8.75, -1], [8.75, 2.73], [7.48, 4, 8.378, 3.628], [0, 4]])],
                        [cylinder(Z_DIRECTION, [0, 0], 9.9, 2.73, 5)]
                    ], millimeter);
            buildPiece(context, id + "shaft", STEEL_GRAY, [[cylinder(Z_DIRECTION, [0, 0], 5, 2, 12.8)]], millimeter);
        }
        return finishMotor(context, id, mounted ? [] : [{ "centers" : REDLINE_HOLES, "thread" : TAPPED_HOLE_M4 }], REDLINE_HOLE_DEPTH);
    };
