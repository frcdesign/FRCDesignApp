FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "core/coreUtils.fs", version : "");
import(path : "core/decals.fs", version : "");
import(path : "core/libraryPart.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "elevatorBlocks/blockShapes.fs", version : "");
import(path : "planetaries/planetaryTables.gen.fs", version : "");
Label::import(path : "planetaries/max90Gearbox.png", version : "");

/**
 * REV's MAX 90 Degree Gearbox (REV-21-2120), from its STEP file, its numbers in inches: its input runs up Z from its face
 * on the XY plane, and its output along Y, at `OUTPUT_HEIGHT`.
 */

const HALF_WIDTH = 1.25;
const HEIGHT = 2.5;
const OUTPUT_HEIGHT = 1.25;
// Its side plates' faces
const OUTSIDE = 1;
const INSIDE = 0.803;
// The top of its base, and its middle plate's faces
const BASE_TOP = 0.591;
const MIDDLE = [0.778, 0.896];
const BOLT_RADIUS = 1;
// The lines between its pieces, wide and deep
const SEAM = 0.012;
const PAST = 0.05;

// What holds its side plates: to its standoffs, then to its base, each on its side at -Y, and across X on the other
const STANDOFFS = [[-0.707, 1.957], [0.707, 1.957]];
const BASE_SCREWS = [[-0.678, 0.394], [1.053, 0.394]];

const TEETH = 30;
// Its bevel gears' tips and roots, each [radius, distance from where their axes cross], outer end first
const TIPS = [[0.764, 0.695], [0.547, 0.498]];
const ROOTS = [[0.695, 0.781], [0.485, 0.545]];

export function buildMax90Gearbox(context is Context, id is Id)
{
    buildOutput(context, id + "output");
    buildSides(context, id + "sides");
    buildBase(context, id + "base");
    buildInput(context, id + "input");
    buildScrews(context, id + "screws");

    const body = qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID);
    // One at a time from its output, each touching what's joined: the offline modeler can't join them any other way
    const pieces = evaluateQuery(context, body);
    for (var i, piece in subArray(pieces, 1))
    {
        opBoolean(context, id + ("union" ~ i), { "tools" : qUnion([pieces[0], piece]), "operationType" : BooleanOperationType.UNION });
    }
    markHoles(context, id + "holes", body, concatenateArrays([outputHoles(), inputHoles()]));
    const face = coordSystem(vector(0, -OUTSIDE, 0) * inch, X_DIRECTION, -Y_DIRECTION);
    printFlat(context, id + "label", body, vector(0, -OUTSIDE, 1.85) * inch, Label::BLOB_DATA, MAX_90_LABEL, face);

    opMateConnector(context, id + "mateConnector", { "coordSystem" : coordSystem(WORLD_ORIGIN, X_DIRECTION, Z_DIRECTION), "owner" : body });
    opMateConnector(context, id + "outputMateConnector", {
                "coordSystem" : coordSystem(vector(0, -OUTSIDE, OUTPUT_HEIGHT) * inch, X_DIRECTION, -Y_DIRECTION),
                "owner" : body
            });
    cleanup(context, id + "deleteSketches", qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES));
    const properties = {
            "name" : "MAX 90 Degree Gearbox",
            "vendor" : "REV Robotics",
            "partNumber" : "REV-21-2120",
            "url" : MAX_90_PAGE,
            "mass" : 312.5 * gram
        };
    setPartProperties(context, body, properties, ALUMINUM, BLACK);
}

/** Across Y, a point is [z, x]: turned half round about Z for the plate at +Y. */
function onSide(point is array, side is number) returns array
{
    return [point[1], -side * point[0]];
}

/** #10-32, on a 2 in circle about its output, in each side plate. */
function outputHoles() returns array
{
    return concatenateArrays(mapArray([-1, 1], side => mapArray([[0, 1], [1, 0], [0, -1], [-1, 0]],
                    at => tappedHole(Y_DIRECTION, [OUTPUT_HEIGHT + at[1] * BOLT_RADIUS, at[0] * BOLT_RADIUS], side * OUTSIDE, side * INSIDE))));
}

/** The #10 clearance holes in its base's face. */
function inputHoles() returns array
{
    return mapArray([-1, 1], side => mountingHole(Z_DIRECTION, [side * BOLT_RADIUS, 0], 5 / 25.4, 0.0787, 0, undefined));
}

function past(holes is array) returns array
{
    return mapArray(holes, function(hole is map) returns map
        {
            hole.from -= PAST;
            hole.to += PAST;
            return hole;
        });
}

function buildBase(context is Context, id is Id)
{
    // Up from its floor: under the gear, and out both sides
    const well = concatenateArrays(mapArray([1, -1], side => [
                        [-side * 0.48, -side * 0.79],
                        [side * 0.48, -side * 0.79],
                        [side * 0.48, -side * 0.67],
                        [side * 0.6, -side * 0.553],
                        [side * (HALF_WIDTH + PAST), -side * 0.553]
                    ]));
    buildPiece(context, id, BLACK, [
                [prism(Z_DIRECTION, JOIN, BASE_TOP, [rectangle([JOIN - HALF_WIDTH, -INSIDE - JOIN], [HALF_WIDTH - JOIN, INSIDE + JOIN])])],
                concatenateArrays([
                            [prism(Z_DIRECTION, 0.197, BASE_TOP + PAST, [well])],
                            [cylinder(Z_DIRECTION, [0, 0], 1.024, -PAST, 0.25)],
                            mapArray([-1, 1], side => prism(Z_DIRECTION, 0.0717, 0.25, [
                                            rectangle([min(side * 0.78, side * (HALF_WIDTH + PAST)), -0.1965], [max(side * 0.78, side * (HALF_WIDTH + PAST)), 0.1965])
                                        ])),
                            past(inputHoles())
                        ])
            ]);
    // Its middle plate, open beside its gears
    const opening = side => [
                [-0.93, side * 0.795],
                [-0.577, side * 0.492],
                [-0.52, side * 0.472],
                [0.52, side * 0.472],
                [0.577, side * 0.492],
                [0.93, side * 0.795]
            ];
    buildPiece(context, id + "middle", BLACK, [
                [prism(Z_DIRECTION, MIDDLE[0], MIDDLE[1], [rectangle([-HALF_WIDTH + SEAM, -INSIDE - JOIN], [HALF_WIDTH - SEAM, INSIDE + JOIN])])],
                concatenateArrays([
                            mapArray([-1, 1], side => prism(Z_DIRECTION, MIDDLE[0] - PAST, MIDDLE[1] + PAST, [opening(side)])),
                            mapArray([-1, 1], side => cylinder(Z_DIRECTION, [side * BOLT_RADIUS, 0], 5 / 25.4, MIDDLE[0] - PAST, MIDDLE[1] + PAST))
                        ])
            ]);
}

function buildSides(context is Context, id is Id)
{
    var plates = [];
    // Clear of the counterbores that end at its base's top
    const seam = BASE_TOP + SEAM;
    var cuts = past(outputHoles());
    for (var side in [-1, 1])
    {
        // Its outside face, a cut `deep` into it
        const from = function(deep is number) returns array
            {
                return side < 0 ? [-OUTSIDE - PAST, deep - OUTSIDE] : [OUTSIDE - deep, OUTSIDE + PAST];
            };
        const cut = function(deep is number, loops is array) returns map
            {
                return prism(Y_DIRECTION, from(deep)[0], from(deep)[1], loops);
            };
        const line = function(start is array, end is array) returns map
            {
                const a = onSide(start, side);
                const b = onSide(end, side);
                return cut(SEAM, [rectangle([min(a[0], b[0]) - SEAM / 2, min(a[1], b[1]) - SEAM / 2], [max(a[0], b[0]) + SEAM / 2, max(a[1], b[1]) + SEAM / 2])]);
            };
        const between = function(low is array, high is array) returns array
            {
                const a = onSide(low, side);
                const b = onSide(high, side);
                return rectangle([min(a[0], b[0]), min(a[1], b[1])], [max(a[0], b[0]), max(a[1], b[1])]);
            };
        plates = append(plates, prism(Y_DIRECTION, side < 0 ? -OUTSIDE : INSIDE, side < 0 ? -INSIDE : OUTSIDE, [[
                            [0, -HALF_WIDTH],
                            [HEIGHT - 0.5, -HALF_WIDTH],
                            [HEIGHT, 0.5 - HALF_WIDTH],
                            [HEIGHT, HALF_WIDTH - 0.5],
                            [HEIGHT - 0.5, HALF_WIDTH],
                            [0, HALF_WIDTH]
                        ]]));
        cuts = concatenateArrays([
                    cuts,
                    [cylinder(Y_DIRECTION, [OUTPUT_HEIGHT, 0], 1.024, side < 0 ? -OUTSIDE - PAST : INSIDE - PAST, side < 0 ? PAST - INSIDE : OUTSIDE + PAST)],
                    mapArray(STANDOFFS, center => cut(0.11, [circle(onSide(center, side), 0.394)])),
                    [
                        // Round its base's screws: out its side by one, and to its base's corner by the other
                        cut(0.11, [slot(onSide(BASE_SCREWS[1], side), onSide([HALF_WIDTH + 0.3, BASE_SCREWS[1][1]], side), 0.394)]),
                        cut(0.11, [circle(onSide(BASE_SCREWS[0], side), 0.394)]),
                        cut(SEAM, [mapArray([
                                                [-HALF_WIDTH - PAST, seam],
                                                [-0.89, seam],
                                                [-0.89, -PAST],
                                                [-0.89 + SEAM, -PAST],
                                                [-0.89 + SEAM, seam + SEAM],
                                                [-HALF_WIDTH - PAST, seam + SEAM]
                                            ], corner => onSide(corner, side))]),
                        line([HALF_WIDTH - 0.2, seam], [HALF_WIDTH, seam])
                    ]
                ]);
        for (var end in [-1, 1])
        {
            // Where its middle plate's tabs go in, its slots' corners cleared for a round cutter
            const inner = end * 1.053;
            cuts = concatenateArrays([
                        cuts,
                        [cut(0.05, [between([min(inner, end * 1.147), MIDDLE[0] - 0.042], [max(inner, end * 1.147), MIDDLE[0] + SEAM])]),
                            cut(0.05, [between([min(inner, end * 1.147), MIDDLE[1] - SEAM], [max(inner, end * 1.147), MIDDLE[1] + 0.042])])],
                        mapArray(MIDDLE, z => line([end * 1.12, z], [end * HALF_WIDTH, z]))
                    ]);
        }
    }
    buildPiece(context, id + "plates", BLACK, [plates, cuts]);
    buildPiece(context, id + "standoffs", BLACK, [
                mapArray(STANDOFFS, center => cylinder(Y_DIRECTION, [center[1], center[0]], 0.375, -INSIDE - JOIN, INSIDE + JOIN))
            ]);
}

/** Its button heads, in each side plate's counterbores. */
function buildScrews(context is Context, id is Id)
{
    const seat = OUTSIDE - 0.11 - JOIN;
    const centers = concatenateArrays(mapArray([-1, 1], side => mapArray(concatenateArrays([STANDOFFS, BASE_SCREWS]), center => {
                                "base" : [-side * center[0], side * seat, center[1]],
                                "axis" : Y_DIRECTION * side
                            })));
    buildPiece(context, id, STEEL_GRAY, [
                mapArray(centers, screw => turned(screw.base, screw.axis, [[0, 0], [0.18, 0], [0.18, 0.02], [0.155, 0.06], [0.1, 0.09], [0, 0.09]])),
                mapArray(centers, screw => hexSocket(screw.base, screw.axis, 0.125, 0.09, 0.055))
            ]);
}

/** A bearing about `axis` from `base`, its flange at its far end, and what's seen of its shield. */
function buildBearing(context is Context, id is Id, base is array, axis is Vector)
{
    buildPiece(context, id, LIGHT_GRAY, [
                [turned(base, axis, [[0.325, 0], [0.514, 0], [0.514, 0.18], [0.545, 0.18], [0.545, 0.235], [0.325, 0.235]])],
                [tube(base, axis, 0.76, 0.96, 0.012)]
            ]);
}

/** A bevel gear and its hub about Z, where its axis crosses the other's at the origin, its teeth away from it. */
function buildGear(context is Context, id is Id, hub is array) returns Query
{
    const profile = concatenateArrays([[[0, -TIPS[1][1] + 0.02]], hub, [[ROOTS[0][0], -ROOTS[0][1]], [TIPS[0][0], -TIPS[0][1]], [TIPS[1][0], -TIPS[1][1]], [ROOTS[1][0], -ROOTS[1][1]], [0.42, -TIPS[1][1] + 0.02]]]);
    buildPiece(context, id + "blank", STEEL_GRAY, [[turned([0, 0, 0], Z_DIRECTION, profile)]]);
    const blank = qCreatedBy(id + "blank", EntityType.BODY)->qBodyType(BodyType.SOLID);
    // A gap between two teeth, tapering to where the axes cross, sketched square to its pitch cone
    const outward = normalize(vector(1, 0, -1));
    const up = normalize(vector(1, 0, 1));
    const pitch = 0.75 * sqrt(2);
    var faces = [];
    for (var i, scale in [1.15, 0.62])
    {
        const sketch = newSketchOnPlane(context, id + ("gap" ~ i), { "sketchPlane" : plane(outward * pitch * scale * inch, outward, Y_DIRECTION) });
        const across = [[-0.018, -0.0625], [0.018, -0.0625], [0.044, 0], [0.076, 0.075], [-0.076, 0.075], [-0.044, 0]];
        const points = mapArray(across, point => vector(point[0], dot(cross(outward, vector(0, 1, 0)), up) * point[1]) * scale * inch);
        skPolyline(sketch, "gap", { "points" : append(points, points[0]) });
        skSolve(sketch);
        faces = append(faces, qCreatedBy(id + ("gap" ~ i), EntityType.FACE));
    }
    opLoft(context, id + "loft", { "profileSubqueries" : faces, "bodyType" : ToolBodyType.SOLID });
    const turns = range(1, TEETH - 1);
    opPattern(context, id + "gaps", {
                "entities" : qCreatedBy(id + "loft", EntityType.BODY),
                "transforms" : mapArray(turns, i => rotationAround(line(WORLD_ORIGIN, Z_DIRECTION), i * 360 * degree / TEETH)),
                "instanceNames" : mapArray(turns, i => "" ~ i)
            });
    opBoolean(context, id + "cut", {
                "targets" : blank,
                "tools" : qUnion([qCreatedBy(id + "loft", EntityType.BODY), qCreatedBy(id + "gaps", EntityType.BODY)]),
                "operationType" : BooleanOperationType.SUBTRACTION
            });
    colorFaces(context, blank, STEEL_GRAY);
    return blank;
}

/** Its input gear, on a shaft with a 1/2 in hex socket up into it, in a bearing in its base and a bushing over it. */
function buildInput(context is Context, id is Id)
{
    buildBearing(context, id + "bearing", [0, 0, 0.012], Z_DIRECTION);
    const bottom = -OUTPUT_HEIGHT;
    const gear = buildGear(context, id + "gear", [[0, bottom], [0.335, bottom], [0.335, -1.01], [0.423, -1.01], [0.423, -0.885], [0.591, -0.885]]);
    // Half a tooth from its output's, to mesh
    opTransform(context, id + "place", {
                "bodies" : gear,
                "transform" : transform(vector(0, 0, OUTPUT_HEIGHT) * inch) * rotationAround(line(WORLD_ORIGIN, Z_DIRECTION), 180 * degree / TEETH)
            });
    cutAndColor(context, id + "socket", gear, [prism(Z_DIRECTION, -PAST, 0.5, [hexagon([0, 0], 0.5)])]);
    // Into its middle plate
    buildPiece(context, id + "bushing", LIGHT_GRAY, [[cylinder(Z_DIRECTION, [0, 0], 0.826, 0.66, 0.857)]]);
}

/** Its output, a 1/2 in hex through it, its gear at its side at +Y, in a bearing in each side plate. */
function buildOutput(context is Context, id is Id)
{
    const gear = buildGear(context, id + "gear", [[0, -0.79], [0.6, -0.79]]);
    opTransform(context, id + "place", {
                "bodies" : gear,
                "transform" : transform(vector(0, 0, OUTPUT_HEIGHT) * inch) * rotationAround(line(WORLD_ORIGIN, X_DIRECTION), 90 * degree)
            });
    buildPiece(context, id + "shaft", STEEL_GRAY, [
                [cylinder(Y_DIRECTION, [OUTPUT_HEIGHT, 0], 0.67, 0.002 - OUTSIDE, OUTSIDE - 0.002), cylinder(Y_DIRECTION, [OUTPUT_HEIGHT, 0], 0.7, -0.765, -0.681)]
            ]);
    const shaft = qUnion([gear, qCreatedBy(id + "shaft", EntityType.BODY)->qBodyType(BodyType.SOLID)]);
    opBoolean(context, id + "union", { "tools" : shaft, "operationType" : BooleanOperationType.UNION });
    cutAndColor(context, id + "bore", qUnion(evaluateQuery(context, shaft)), [prism(Y_DIRECTION, -OUTSIDE - PAST, OUTSIDE + PAST, [hexagon([OUTPUT_HEIGHT, 0], 0.5)])]);
    for (var side in [1, -1])
    {
        buildBearing(context, id + ("bearing" ~ (side < 0 ? "a" : "b")), [0, side * (OUTSIDE - 0.012), OUTPUT_HEIGHT], -side * Y_DIRECTION);
    }
}

function cutAndColor(context is Context, id is Id, body is Query, solids is array)
{
    buildPiece(context, id + "tool", STEEL_GRAY, [solids]);
    opBoolean(context, id + "cut", {
                "targets" : body,
                "tools" : qCreatedBy(id + "tool", EntityType.BODY)->qBodyType(BodyType.SOLID),
                "operationType" : BooleanOperationType.SUBTRACTION
            });
    colorFaces(context, body, STEEL_GRAY);
}
