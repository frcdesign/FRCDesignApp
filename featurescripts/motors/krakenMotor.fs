FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "onshape/std/decalUtils.fs", version : "2960.0");
import(path : "onshape/std/transformUV.fs", version : "2960.0");

import(path : "core/robotProperties.fs", version : "");
import(path : "core/tappedHole.fs", version : "");
import(path : "elevatorBlocks/blockShapes.fs", version : "");
import(path : "motors/connectors.fs", version : "");
import(path : "motors/libraryMotorTables.gen.fs", version : "");
import(path : "released/splineProfile/splineProfileCommon.fs", version : "");
KrakenLogo::import(path : "motors/krakenX60Logo.png", version : "");
KrakenLabel::import(path : "motors/krakenX60Label.png", version : "");
TalonFx::import(path : "motors/talonFx.png", version : "");
PowerpoleBoard::import(path : "motors/krakenPowerpoleBoard.png", version : "");

/** The Kraken X60 with its Powerpole board, in millimeters, from WCP-0940.STEP and WCP-1380.step: its bump toward +X. */

const RADIUS = 30;
const BUMP = 33.3375;
// Its bump's sides face this far from +X
const BUMP_ANGLE = 42.5 * degree;
const CAP_START = -63.15;
const CAP_END = -75;
// The face under its board, and under the slots that cool its cap
const CAP_FLOOR = -66.95;
const CAP_STEP = 7.9;

// The board's own axes, turned to the motor's: its middle is 26.2 from the shaft
const BOARD_CENTER = 26.2;
const BOARD_BACK = -68.75;
const COVER_BACK = -74.85;

const PCB_COLOR = BLACK;
const MOUNTING_ANGLES = mapArray(range(1, 11), i => i * 30 * degree);
const MOUNTING_RADIUS = 25.4;
const MOUNTING_DEPTH = 6.35;

/** Builds the motor as one body, its mounting face on the XY plane and its shaft up, without its properties. */
export const buildKraken = function(context is Context, id is Id) returns Query
{
    buildHousing(context, id + "housing");
    buildCap(context, id + "cap");
    buildBoard(context, id + "board");
    buildShaft(context, id + "shaft");

    const body = qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID);
    opBoolean(context, id + "union", { "tools" : body, "operationType" : BooleanOperationType.UNION });
    markHolesAt(context, id + "mountingHoles", body, mapArray(MOUNTING_ANGLES, angle => {
                        "start" : vector(MOUNTING_RADIUS * cos(angle), MOUNTING_RADIUS * sin(angle), 0) * millimeter,
                        "direction" : -Z_DIRECTION,
                        "length" : MOUNTING_DEPTH * millimeter,
                        "blind" : true
                    }), TAPPED_HOLE_10_32);
    printDecals(context, id + "decals", body);
    return body;
};

/** Its outline around the shaft: round, with its bump on +X. */
function outline(radius is number, bump is number) returns array
{
    const tangent = [radius * cos(BUMP_ANGLE), radius * sin(BUMP_ANGLE)];
    const corner = (radius - bump * cos(BUMP_ANGLE)) / sin(BUMP_ANGLE);
    return [[tangent[0], -tangent[1], -radius, 0], [bump, -corner], [bump, corner], tangent];
}

function buildHousing(context is Context, id is Id)
{
    buildPiece(context, id + "body", BLACK, [[prism(Z_DIRECTION, CAP_START, 0, [outline(RADIUS, BUMP)])]], millimeter);
    const body = qCreatedBy(id + "body", EntityType.BODY)->qBodyType(BodyType.SOLID);
    opChamfer(context, id + "chamfer", {
                "entities" : qOwnedByBody(body, EntityType.FACE)->qCoincidesWithPlane(XY_PLANE)->qAdjacent(AdjacencyType.EDGE, EntityType.EDGE),
                "chamferType" : ChamferType.EQUAL_OFFSETS,
                "width" : 1.5 * millimeter
            });
    const holes = mapArray(MOUNTING_ANGLES, angle => circle([MOUNTING_RADIUS * cos(angle), MOUNTING_RADIUS * sin(angle)], TAPPED_HOLE_10_32.holeDiameter / millimeter));
    buildPiece(context, id + "holes", BLACK, [[prism(Z_DIRECTION, -MOUNTING_DEPTH, 1, holes)]], millimeter);
    cut(context, id + "cutHoles", qCreatedBy(id + "holes", EntityType.BODY)->qBodyType(BodyType.SOLID), body);

    // The boss, and the bearing its shaft turns in
    buildPiece(context, id + "boss", BLACK, [[turned([0, 0, 0], Z_DIRECTION, [[0, -1], [9.525, -1], [9.525, 4.36], [9.125, 4.7625], [0, 4.7625]])],
                [tube([0, 0, 4.1], Z_DIRECTION, 9, 14, 1)]], millimeter);

    // The seals of its vents, opposite its bump
    const vents = mapArray([-21.55, -47.15], z => [-29, 0, z]);
    buildPiece(context, id + "vents", STEEL_GRAY, [
                mapArray(vents, base => turned(base, -X_DIRECTION, [[0, 0], [4.5, 0], [4.5, 1.1], [4.2, 2], [2.3, 3.4], [0, 3.4]])),
                mapArray(vents, base => hexSocket(base, -X_DIRECTION, 3, 3.4, 2))
            ], millimeter);
}

function buildCap(context is Context, id is Id)
{
    // Each slot's width at its two edges, its far edge in the shape of the cap
    const slots = [[7, 18.7, 9.7, 17], [11, 16.5, 13.6, 16.5], [15.1, 17.5, 17.3, 21.2], [19, 19, 21.2, 17], [23, 13.6, 24.9, 10.2]];
    const screws = [[-12, -20.8], [-12, 20.8]];
    buildPiece(context, id, BLACK, [[
                prism(Z_DIRECTION, CAP_END, CAP_START + 0.1, [outline(RADIUS - 1, BUMP - 1)])
            ], [
                // Its back slants forward, away from its bump
                prism(Y_DIRECTION, -40, 40, [[[CAP_END, -7.33], [CAP_END - 1, -7.33 + 2.2], [CAP_END - 1, -40], [CAP_END + 14.79, -40]]]),
                // Room for the board
                prism(Z_DIRECTION, CAP_END - 1, CAP_FLOOR, [rectangle([CAP_STEP - 0.2, -40], [50, 40])]),
                prism(Z_DIRECTION, CAP_END - 1, CAP_FLOOR,
                    concatenateArrays([
                                mapArray(slots, slot => [[-slot[0], -slot[1]], [-slot[0], slot[1]], [-slot[2], slot[3]], [-slot[2], -slot[3]]]),
                                mapArray(screws, center => circle(center, 7.2))
                            ]))
            ]], millimeter);
    buildScrews(context, id + "screws", screws, CAP_FLOOR);
}

/** Button heads, 5.5 mm across, sitting on `seat` and facing -Z. */
function buildScrews(context is Context, id is Id, centers is array, seat is number)
{
    const bases = mapArray(centers, center => append(center, seat));
    buildPiece(context, id, STEEL_GRAY, [
                mapArray(bases, base => turned(base, -Z_DIRECTION, [[0, -0.1], [2.75, -0.1], [2.75, 0.5], [1.6, 1.65], [0, 1.65]])),
                mapArray(bases, base => hexSocket(base, -Z_DIRECTION, 2, 1.65, 1.2))
            ], millimeter);
}

/** The board and its cover over the back of the bump, with its connectors: Powerpoles for power, and Molex SLs for CAN. */
function buildBoard(context is Context, id is Id)
{
    // From its straight edge, beside the cap, out to its Powerpoles
    const end = [[18.3, 27.7], [0.7, 23.1], [-5.2, 16.6], [-10.3, 11], [-18, 7.8]];
    const corners = mapArray(end, corner => [BOARD_CENTER - corner[0], corner[1]]);
    const edge = concatenateArrays([reverse(corners), mapArray(corners, corner => [corner[0], -corner[1]])]);
    // Around its connectors, narrower beside their latch
    const openingEnd = [[-5.6, 7.8], [8.9, 7.8], [8.9, 4.3], [10.6, 4.3]];
    const openingCorners = mapArray(openingEnd, corner => [BOARD_CENTER + corner[0], corner[1]]);
    const opening = concatenateArrays([openingCorners, reverse(mapArray(openingCorners, corner => [corner[0], -corner[1]]))]);
    const screws = [[BOARD_CENTER - 14.2, -20.8], [BOARD_CENTER - 14.2, 20.8]];

    buildPiece(context, id + "pcb", PCB_COLOR, [[prism(Z_DIRECTION, BOARD_BACK, CAP_FLOOR + 0.05, [edge])]], millimeter);
    buildPiece(context, id + "cover", BLACK, [[
                    prism(Z_DIRECTION, COVER_BACK, BOARD_BACK + 0.05, [edge])
                ], [
                    prism(Z_DIRECTION, COVER_BACK - 1, BOARD_BACK, [opening]),
                    prism(Z_DIRECTION, COVER_BACK - 1, BOARD_BACK - 1.5, mapArray(screws, center => circle(center, 7.2)))
                ]], millimeter);
    buildScrews(context, id + "screws", screws, BOARD_BACK - 1.5);

    const inside = function(x is number, y is number, xAxis is Vector) returns CoordSystem
        {
            return coordSystem(vector(x, y, CAP_FLOOR) * millimeter, xAxis, Z_DIRECTION);
        };
    buildPowerpolePair(context, id + "powerpoles", inside(BOARD_CENTER + 14.15, 0.1, Y_DIRECTION));
    // Along the bump's sides, their latches outward
    for (var side in [-1, 1])
    {
        const latch = vector(sin(46.5 * degree), side * cos(46.5 * degree), 0);
        buildSlHeader(context, id + ("can" ~ side), inside(BOARD_CENTER + 6, side * 12.15, cross(-latch, Z_DIRECTION)), 2);
    }

    const outside = function(x is number) returns CoordSystem
        {
            return coordSystem(vector(x, 0, BOARD_BACK) * millimeter, -Y_DIRECTION, -Z_DIRECTION);
        };
    buildSlHeader(context, id + "canOut", outside(BOARD_CENTER + 5.95), 4);
    buildLeverTerminal(context, id + "terminal", outside(BOARD_CENTER - 1), 4);
}

function buildShaft(context is Context, id is Id)
{
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : plane(vector(0, 0, 4) * millimeter, Z_DIRECTION, X_DIRECTION) });
    skSplineProfile(sketch, "spline", { "splineType" : SplineType.SPLINE_XS });
    skSolve(sketch);
    opExtrude(context, id + "extrude", {
                "entities" : qSketchRegion(id + "sketch", true),
                "direction" : Z_DIRECTION,
                "endBound" : BoundingType.BLIND,
                "endDepth" : 33.3625 * millimeter
            });
    const shaft = qCreatedBy(id + "extrude", EntityType.BODY);
    // The screw that holds its pinion on goes in its end
    buildPiece(context, id + "tapped", STEEL_GRAY, [[cylinder(Z_DIRECTION, [0, 0], 4.04, 22, 40)]], millimeter);
    cut(context, id + "cut", qCreatedBy(id + "tapped", EntityType.BODY)->qBodyType(BodyType.SOLID), shaft);
    colorFaces(context, shaft, STEEL_GRAY);
}

function cut(context is Context, id is Id, tools is Query, targets is Query)
{
    opBoolean(context, id, { "tools" : tools, "targets" : targets, "operationType" : BooleanOperationType.SUBTRACTION });
}

/** Prints its logos on its sides, and its labels on its bump, cap and board. */
function printDecals(context is Context, id is Id, body is Query)
{
    const faces = qOwnedByBody(body, EntityType.FACE);

    // Each face by a point on it, since finding those on a plane is slow with this many
    const faceAt = function(x is number, y is number, z is number) returns Query
        {
            return qContainsPoint(faces, vector(x, y, z) * millimeter);
        };

    const logo = KRAKEN_DECALS.logo;
    for (var side in [-1, 1])
    {
        // Upside down on +Y, so each reads the same way from the bump
        const angle = side * (90 * degree - (logo.center[0] / (RADIUS * millimeter)) * radian);
        const system = coordSystem(vector(0 * meter, 0 * meter, logo.center[1]), vector(cos(angle), sin(angle), 0), Z_DIRECTION);
        const decal = createCylindricalDecal(id + ("logo" ~ side), KrakenLogo::BLOB_DATA as ImageData,
            cylinder(system, RADIUS * millimeter), centeredImage(logo, side == 1));
        associateDecalAttribute(context, faceAt(0, side * RADIUS, CAP_START / 2), decal);
    }

    const printFlat = function(name is string, image is map, place is map, face is Query, system is CoordSystem)
        {
            const decal = createPlanarDecal(id + name, image as ImageData, system, centeredImage(place, false));
            associateDecalAttribute(context, face, decal);
        };
    const label = KRAKEN_DECALS.label;
    printFlat("label", KrakenLabel::BLOB_DATA, label, faceAt(BUMP, 0, CAP_START / 2),
        coordSystem(vector(BUMP * millimeter, label.center[0], label.center[1]), Y_DIRECTION, X_DIRECTION));
    // Across the motor's back, up is away from its bump
    const talon = KRAKEN_DECALS.talonFx;
    printFlat("talonFx", TalonFx::BLOB_DATA, talon, faceAt(0, 0, CAP_END),
        coordSystem(vector(-talon.center[1], -talon.center[0], CAP_END * millimeter), -Y_DIRECTION, -Z_DIRECTION));
    const board = KRAKEN_DECALS.powerpoleBoard;
    printFlat("powerpoleBoard", PowerpoleBoard::BLOB_DATA, board, faceAt(CAP_STEP + 2, 0, COVER_BACK),
        coordSystem(vector(BOARD_CENTER * millimeter - board.center[1], -board.center[0], COVER_BACK * millimeter), -Y_DIRECTION, -Z_DIRECTION));
}

/** Puts an image's middle at its coordinate system's origin. */
function centeredImage(image is map, turned is boolean) returns TransformUV
{
    var transform = createUvTransform(image.width, turned, image.height, turned, 0 * degree);
    transform.translation = vector(0.5, 0.5);
    return transform;
}
