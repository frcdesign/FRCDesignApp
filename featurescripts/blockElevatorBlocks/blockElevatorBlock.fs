FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

// Also exports the enum buildBlockElevatorBlock takes
export import(path : "blockElevatorBlocks/blockElevatorBlockTables.gen.fs", version : "");

// Every block sits on the XY plane at the tube's center, X across the tube's 2 in side. The tube is below, and the
// rollers ride on the next stage, toward -Y.

const WIDTH = 2 * inch;
const DEPTH = 1 * inch;
const HEIGHT = 1 * inch;
// How far cuts run past what they cut
const CLEAR = 0.1 * inch;

// Holes: #10 clearance, and #10-32's tap drill
const CLEARANCE_HOLE = 0.196 * inch;
const TAPPED_HOLE = 0.159 * inch;
const MIDDLE_HOLES = [vector(-0.5, 0) * inch, vector(0, 0) * inch, vector(0.5, 0) * inch];
const CORNER_HOLES = [vector(-0.25, -0.25) * inch, vector(0.25, -0.25) * inch, vector(0.25, 0.25) * inch, vector(-0.25, 0.25) * inch];
const CORNER_HOLE_DEPTH = 0.135 * inch;
const COUNTERBORE = { "diameter" : 0.33 * inch, "depth" : 0.205 * inch };

// The arms' ends are round about the side rollers' axes, and hollow above and below, up to the block's flat faces. Each
// hollow's center is `neckCenter` from the roller's axis, toward the nearer face.
const ARM_RADIUS = 0.25 * inch;
const NECK_RADIUS = 0.3125 * inch;
const NECK_CENTER = vector(0.12108, 0.54931) * inch;

// Side rollers: their axes' distance from the middle, and each length from the middle of the block
const CORNER_ROLLERS = { "x" : 1.3125 * inch, "diameter" : 0.625 * inch, "start" : 0.5625 * inch, "end" : 1.03125 * inch };
const INLINE_ROLLERS = { "x" : 1.375 * inch, "diameter" : 0.75 * inch, "start" : 0.75 * inch, "end" : 1.03125 * inch };
const INLINE_ROLLER_BOLT = { "diameter" : 0.375 * inch, "end" : 1.09375 * inch };

// Front rollers, turned about a pin along X, which shows in the windows. A section is its lengths from its middle, each
// ending `x` from it. The pin is 1/4 in, drawn thinner so it doesn't just touch the block's front.
const FRONT_ROLLER_AXIS = vector(0 * inch, -0.375 * inch, 0.5 * inch);
const FRONT_ROLLER_SECTION = [
        { "x" : 0.71125 * inch, "diameter" : 0.24 * inch },
        { "x" : 0.9925 * inch, "diameter" : 0.75 * inch }
    ];
const WINDOW_CENTERS = [-0.5 * inch, 0 * inch, 0.5 * inch];
const WINDOW_WIDTH = 0.375 * inch;
const CORNER_WINDOW = { "height" : 0.4166 * inch, "end" : 0.4 * inch };
const INLINE_WINDOW_END = 0.0625 * inch;

// What's cut from behind the corner block's arms, down to a slope
const RELIEF = { "top" : 0.1875 * inch, "radius" : 0.1 * inch, "angle" : 13 * degree, "length" : 0.6 * inch };

// Tube plugs, inside a 2x1 tube
const PLUG_WIDTH = 1.865 * inch;
const PLUG_DEPTH = 0.865 * inch;
const PLUG_RADIUS = 0.0984 * inch;
const INLINE_PLUG_RADIUS = 0.125 * inch;
const PLUG_HEIGHT = 1 * inch;
const PLUG_CAVITY = { "width" : 1.55 * inch, "depth" : 0.7075 * inch };
const PLUG_HOLE_HEIGHTS = [-0.25 * inch, -0.5 * inch, -0.75 * inch];
const PLUG_WINDOW = { "width" : 1.365 * inch, "top" : -0.25 * inch };

// The belt-in-tube block: a housing on the tube, its plug, and its pulley, hollow from side to side
const TURN_HOUSING_HEIGHT = 1.5 * inch;
const TURN_BOTTOM = -2.75 * inch;
const TURN_HALF_CAVITY = 0.70875 * inch;
const TURN_CAP = 0.25 * inch;
const TURN_CAP_COUNTERBORE_DEPTH = 0.0625 * inch;
// Below here the housing's back is closed
const TURN_BACK_TOP = -1.25 * inch;
const TURN_PLUG_CAVITY_DEPTH = 0.75 * inch;
const TURN_PLUG_WINDOW = { "width" : 1.365 * inch, "top" : -1.65625 * inch, "bottom" : -2.5 * inch };
const TURN_PLUG_HOLE_HEIGHTS = [-1.75 * inch, -2 * inch, -2.25 * inch, -2.5 * inch];
// Just shorter than the real one, 0.4173 in, to clear the cap's underside and the pulley's ends, which it would touch
const TURN_SLOT = { "front" : -0.375 * inch, "back" : 0.21875 * inch, "bottom" : -0.645 * inch, "top" : -0.26 * inch, "radius" : 0.1 * inch };
const PULLEY_AXIS = vector(0 * inch, -0.184 * inch, -0.94875 * inch);
const PULLEY_SECTION = [
        { "x" : 0.375 * inch, "diameter" : 0.732 * inch },
        { "x" : 0.4375 * inch, "diameter" : 1.0625 * inch },
        { "x" : TURN_HALF_CAVITY, "diameter" : 0.5962 * inch }
    ];

// The ways to extrude: a sketch's plane seen with its X to the right, and where it goes
const ALONG_X = { "direction" : X_DIRECTION, "normal" : X_DIRECTION, "x" : Y_DIRECTION };
const ALONG_Y = { "direction" : Y_DIRECTION, "normal" : -Y_DIRECTION, "x" : X_DIRECTION };
const ALONG_Z = { "direction" : Z_DIRECTION, "normal" : Z_DIRECTION, "x" : X_DIRECTION };

/**
 * Builds a block elevator block: one solid body, with no properties, and nothing else left behind.
 *
 * `location` is where the middle of its tube's end goes, its X across the tube's 2 in side and its Z out of the tube.
 * The front rollers face -Y.
 */
export function buildBlockElevatorBlock(context is Context, id is Id, blockType is BlockElevatorBlockType, location is CoordSystem) returns Query
{
    const inline = blockType == BlockElevatorBlockType.INLINE;

    // 1. Its pieces: solids, what's cut from them, and what's added after
    var pieces = [];
    if (blockType != BlockElevatorBlockType.BELT_IN_TUBE)
    {
        pieces = append(pieces, inline ? inlineBearings(context, id + "bearings") : cornerBearings(context, id + "bearings", blockType));
    }
    if (inline || blockType == BlockElevatorBlockType.CORNER_TUBE_PLUG)
    {
        pieces = append(pieces, tubePlug(context, id + "plug", inline ? INLINE_PLUG_RADIUS : PLUG_RADIUS, !inline));
    }
    if (blockType == BlockElevatorBlockType.BELT_IN_TUBE || blockType == BlockElevatorBlockType.CORNER_BELT_IN_TUBE)
    {
        pieces = append(pieces, beltTurn(context, id + "turn", blockType == BlockElevatorBlockType.BELT_IN_TUBE));
    }
    const all = key => qUnion(concatenateArrays(mapArray(pieces, piece => piece[key])));

    // 2. One solid of them. Its solids join first, as a cut's floor can lie where two meet.
    const solids = all("solids");
    opBoolean(context, id + "join", { "tools" : solids, "operationType" : BooleanOperationType.UNION });
    opBoolean(context, id + "cut", { "tools" : all("cuts"), "targets" : solids, "operationType" : BooleanOperationType.SUBTRACTION });
    opBoolean(context, id + "add", { "tools" : qUnion([solids, all("added")]), "operationType" : BooleanOperationType.UNION });
    opDeleteBodies(context, id + "deleteSketches", { "entities" : qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES) });

    const body = qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID);
    if (!tolerantEquals(location, WORLD_COORD_SYSTEM))
    {
        opTransform(context, id + "move", { "bodies" : body, "transform" : toWorld(location) });
    }
    return body;
}

/** The faces of the block built at `id` which are black in every block: the corner block's side rollers and the pulley. */
export function blockElevatorBlockBlackFaces(id is Id, blockType is BlockElevatorBlockType) returns Query
{
    const pulley = qCreatedBy(id + "turn" + "pulley", EntityType.FACE);
    return blockType == BlockElevatorBlockType.INLINE ? pulley : qUnion([pulley, qCreatedBy(id + "bearings" + "sideRollers", EntityType.FACE)]);
}

/** The faces of the block built at `id` which are steel in every block: its bearings and their pin. */
export function blockElevatorBlockSteelFaces(id is Id, blockType is BlockElevatorBlockType) returns Query
{
    const front = qCreatedBy(id + "bearings" + "frontRollers", EntityType.FACE);
    return blockType == BlockElevatorBlockType.INLINE ? qUnion([front, qCreatedBy(id + "bearings" + "sideRollers", EntityType.FACE)]) : front;
}

// Pieces

function cornerBearings(context is Context, id is Id, blockType is BlockElevatorBlockType) returns map
{
    const plugged = blockType == BlockElevatorBlockType.CORNER_TUBE_PLUG;
    const window = CORNER_WINDOW;
    var cuts = [
        extrude(context, id + "windows", ALONG_Y, -DEPTH / 2 - CLEAR, window.end, function(sketch)
            {
                for (var i, x in WINDOW_CENTERS)
                {
                    drawOutline(sketch, "window" ~ i, rectangle(vector(x, HEIGHT / 2), WINDOW_WIDTH, window.height));
                }
            }),
        extrude(context, id + "reliefs", ALONG_Z, -CLEAR, HEIGHT + CLEAR, function(sketch)
            {
                drawOutline(sketch, "right", reliefOutline());
                drawOutline(sketch, "left", mirrorX(reliefOutline()));
            }),
        backHoles(context, id + "backHoles"),
        cylinders(context, id + "topCornerHoles", ALONG_Z, HEIGHT - CORNER_HOLE_DEPTH, HEIGHT + CLEAR, CORNER_HOLES, CLEARANCE_HOLE)
    ];
    if (plugged)
    {
        cuts = append(cuts, cylinders(context, id + "middleHoles", ALONG_Z, HEIGHT / 2, HEIGHT + CLEAR, MIDDLE_HOLES, TAPPED_HOLE));
    }
    else
    {
        // The plain block bolts on from either end
        const bothEnds = blockType == BlockElevatorBlockType.CORNER;
        cuts = concatenateArrays([cuts, [
                        cylinders(context, id + "middleHoles", ALONG_Z, bothEnds ? -CLEAR : HEIGHT / 2, HEIGHT + CLEAR, MIDDLE_HOLES, CLEARANCE_HOLE),
                        cylinders(context, id + "topCounterbores", ALONG_Z, HEIGHT - COUNTERBORE.depth, HEIGHT + CLEAR, MIDDLE_HOLES, COUNTERBORE.diameter)
                    ]]);
        if (bothEnds)
        {
            cuts = concatenateArrays([cuts, [
                            cylinders(context, id + "bottomCounterbores", ALONG_Z, -CLEAR, COUNTERBORE.depth, MIDDLE_HOLES, COUNTERBORE.diameter),
                            cylinders(context, id + "bottomCornerHoles", ALONG_Z, -CLEAR, CORNER_HOLE_DEPTH, CORNER_HOLES, CLEARANCE_HOLE)
                        ]]);
        }
    }
    return {
            "solids" : [armedBlock(context, id + "body", CORNER_ROLLERS)],
            "cuts" : cuts,
            "added" : [
                sideRollers(context, id + "sideRollers", CORNER_ROLLERS),
                frontRollers(context, id + "frontRollers")
            ]
        };
}

function inlineBearings(context is Context, id is Id) returns map
{
    const bolt = INLINE_ROLLER_BOLT;
    return {
            "solids" : [armedBlock(context, id + "body", INLINE_ROLLERS)],
            "cuts" : [
                cylinders(context, id + "windows", ALONG_Y, -DEPTH / 2 - CLEAR, INLINE_WINDOW_END, mapArray(WINDOW_CENTERS, x => vector(x, HEIGHT / 2)), WINDOW_WIDTH),
                backHoles(context, id + "backHoles")
            ],
            "added" : [
                sideRollers(context, id + "sideRollers", INLINE_ROLLERS),
                cylinders(context, id + "sideBolts", ALONG_Y, -bolt.end, -INLINE_ROLLERS.end, sideCenters(INLINE_ROLLERS), bolt.diameter),
                frontRollers(context, id + "frontRollers")
            ]
        };
}

// The block and its arms, whose ends run on to the side rollers
function armedBlock(context is Context, id is Id, rollers is map) returns Query
{
    const block = extrude(context, id + "block", ALONG_Y, -DEPTH / 2, DEPTH / 2, sketch => drawOutline(sketch, "outline", armsOutline(rollers.x)));
    const ends = cylinders(context, id + "ends", ALONG_Y, -rollers.start, -DEPTH / 2, sideCenters(rollers), 2 * ARM_RADIUS);
    return qUnion([block, ends]);
}

function sideRollers(context is Context, id is Id, rollers is map) returns Query
{
    return cylinders(context, id, ALONG_Y, -rollers.end, -rollers.start, sideCenters(rollers), rollers.diameter);
}

function sideCenters(rollers is map) returns array
{
    return [vector(-rollers.x, HEIGHT / 2), vector(rollers.x, HEIGHT / 2)];
}

function frontRollers(context is Context, id is Id) returns Query
{
    return turnAlongX(context, id, FRONT_ROLLER_AXIS, FRONT_ROLLER_SECTION, 0 * inch);
}

function backHoles(context is Context, id is Id) returns Query
{
    return cylinders(context, id, ALONG_Y, 0 * inch, DEPTH / 2 + CLEAR, mapArray(WINDOW_CENTERS, x => vector(x, HEIGHT / 2)), CLEARANCE_HOLE);
}

function tubePlug(context is Context, id is Id, radius is ValueWithUnits, windows is boolean) returns map
{
    const center = vector(0, 0) * inch;
    const plug = extrude(context, id + "plug", ALONG_Z, -PLUG_HEIGHT, 0 * inch, function(sketch)
        {
            drawOutline(sketch, "outside", roundedRectangle(center, PLUG_WIDTH, PLUG_DEPTH, radius));
            drawOutline(sketch, "cavity", rectangle(center, PLUG_CAVITY.width, PLUG_CAVITY.depth));
        });
    var cuts = [cylinders(context, id + "holes", ALONG_X, -WIDTH / 2, WIDTH / 2, mapArray(PLUG_HOLE_HEIGHTS, z => vector(0 * inch, z)), TAPPED_HOLE)];
    if (windows)
    {
        const window = PLUG_WINDOW;
        const bottom = -PLUG_HEIGHT - CLEAR;
        cuts = append(cuts, extrude(context, id + "windows", ALONG_Y, -DEPTH / 2, DEPTH / 2, function(sketch)
                {
                    drawOutline(sketch, "window", rectangle(vector(0 * inch, (window.top + bottom) / 2), window.width, window.top - bottom));
                }));
    }
    return { "solids" : [plug], "cuts" : cuts, "added" : [] };
}

// `mountingHoles`: the holes in its top, which a bearing block on it covers
function beltTurn(context is Context, id is Id, mountingHoles is boolean) returns map
{
    const center = vector(0, 0) * inch;
    const window = TURN_PLUG_WINDOW;
    const slot = TURN_SLOT;
    const solids = [
            extrude(context, id + "housing", ALONG_Z, -TURN_HOUSING_HEIGHT, 0 * inch, sketch => drawOutline(sketch, "outline", rectangle(center, WIDTH, DEPTH))),
            extrude(context, id + "plug", ALONG_Z, TURN_BOTTOM, -TURN_HOUSING_HEIGHT, sketch => drawOutline(sketch, "outline", roundedRectangle(center, PLUG_WIDTH, PLUG_DEPTH, PLUG_RADIUS)))
        ];
    var cuts = [
        extrude(context, id + "cavity", ALONG_X, -TURN_HALF_CAVITY, TURN_HALF_CAVITY, sketch => drawOutline(sketch, "cavity", turnCavityOutline())),
        extrude(context, id + "windows", ALONG_Y, -DEPTH / 2, DEPTH / 2, function(sketch)
            {
                drawOutline(sketch, "window", rectangle(vector(0 * inch, (window.top + window.bottom) / 2), window.width, window.top - window.bottom));
            }),
        extrude(context, id + "slots", ALONG_X, -WIDTH / 2 - CLEAR, WIDTH / 2 + CLEAR, function(sketch)
            {
                const middle = vector((slot.front + slot.back) / 2, (slot.bottom + slot.top) / 2);
                drawOutline(sketch, "slot", roundedRectangle(middle, slot.back - slot.front, slot.top - slot.bottom, slot.radius));
            }),
        cylinders(context, id + "axle", ALONG_X, -WIDTH / 2 - CLEAR, WIDTH / 2 + CLEAR, [vector(PULLEY_AXIS[1], PULLEY_AXIS[2])], CLEARANCE_HOLE),
        cylinders(context, id + "plugHoles", ALONG_X, -WIDTH / 2, WIDTH / 2, mapArray(TURN_PLUG_HOLE_HEIGHTS, z => vector(0 * inch, z)), TAPPED_HOLE)
    ];
    if (mountingHoles)
    {
        const holes = concatenateArrays([MIDDLE_HOLES, CORNER_HOLES]);
        cuts = concatenateArrays([cuts, [
                        cylinders(context, id + "holes", ALONG_Z, -TURN_CAP - CLEAR, CLEAR, holes, TAPPED_HOLE),
                        cylinders(context, id + "counterbores", ALONG_Z, -TURN_CAP_COUNTERBORE_DEPTH, CLEAR, holes, CLEARANCE_HOLE)
                    ]]);
    }
    const pulley = turnAlongX(context, id + "pulley", PULLEY_AXIS, PULLEY_SECTION, CLEARANCE_HOLE);
    return { "solids" : solids, "cuts" : cuts, "added" : [pulley] };
}

// Outlines: arrays of edges in order, each the 2 points of a line or the 3 an arc goes through

/** A bearing block and its arms from the front, the arms' ends `x` from the middle. */
export function armsOutline(x is ValueWithUnits) returns array
{
    const axis = vector(x, HEIGHT / 2);
    const neck = axis + vector(NECK_CENTER[0], -NECK_CENTER[1]);
    // Where the hollow meets the block's bottom, and the arm's end
    const corner = vector(neck[0] - sqrt(NECK_RADIUS ^ 2 - neck[1] ^ 2), 0 * inch);
    const tangent = axis + normalize(neck - axis) * ARM_RADIUS;
    const middle = neck + normalize(normalize(corner - neck) + normalize(tangent - neck)) * NECK_RADIUS;
    const flip = point => vector(point[0], HEIGHT - point[1]);
    const right = [
            [corner, middle, tangent],
            [tangent, axis + vector(ARM_RADIUS, 0 * inch), flip(tangent)],
            [flip(tangent), flip(middle), flip(corner)]
        ];
    const across = [corner, vector(-corner[0], corner[1])];
    return concatenateArrays([right, mirrorX(right), [across, mapArray(across, flip)]]);
}

/** What's cut from behind the corner block's right arm, from above. */
export function reliefOutline() returns array
{
    const x = WIDTH / 2;
    const back = DEPTH / 2 + CLEAR;
    const center = vector(x + RELIEF.radius, RELIEF.top);
    const start = vector(x, RELIEF.top);
    const toSlope = -vector(sin(RELIEF.angle), cos(RELIEF.angle));
    const slopeStart = center + RELIEF.radius * toSlope;
    const slopeEnd = slopeStart + RELIEF.length * vector(cos(RELIEF.angle), -sin(RELIEF.angle));
    return [
            [start, center + RELIEF.radius * normalize(vector(-1, 0) + toSlope), slopeStart],
            [slopeStart, slopeEnd],
            [slopeEnd, vector(slopeEnd[0], back)],
            [vector(slopeEnd[0], back), vector(x, back)],
            [vector(x, back), start]
        ];
}

// The belt-in-tube block's hollow from the side, open at its front, the top of its back and its bottom
function turnCavityOutline() returns array
{
    const y = DEPTH / 2 + CLEAR;
    const plugY = TURN_PLUG_CAVITY_DEPTH / 2;
    const bottom = TURN_BOTTOM - CLEAR;
    return polygon([
                vector(-y, -TURN_CAP),
                vector(-y, -TURN_HOUSING_HEIGHT),
                vector(-plugY, -TURN_HOUSING_HEIGHT),
                vector(-plugY, bottom),
                vector(plugY, bottom),
                vector(plugY, TURN_BACK_TOP),
                vector(y, TURN_BACK_TOP),
                vector(y, -TURN_CAP)
            ]);
}

/**
 * The upper half of a turned section, as (x, radius) points: `lengths` from its middle each end `x` from it, and it's
 * the same on both sides.
 */
export function turnedSection(lengths is array, bore is ValueWithUnits) returns array
{
    var right = [];
    for (var i, length in lengths)
    {
        const radius = length.diameter / 2;
        // The middle's length goes straight across
        right = concatenateArrays([right, i == 0 ? [] : [vector(lengths[i - 1].x, radius)], [vector(length.x, radius)]]);
    }
    right = append(right, vector(lengths[size(lengths) - 1].x, bore / 2));
    return concatenateArrays([right, reverse(mapArray(right, point => vector(-point[0], point[1])))]);
}

function rectangle(center is Vector, width is ValueWithUnits, height is ValueWithUnits) returns array
{
    const x = vector(width / 2, 0 * inch);
    const y = vector(0 * inch, height / 2);
    return polygon([center - x - y, center + x - y, center + x + y, center - x + y]);
}

function roundedRectangle(center is Vector, width is ValueWithUnits, height is ValueWithUnits, radius is ValueWithUnits) returns array
{
    const x = width / 2 - radius;
    const y = height / 2 - radius;
    const corners = [vector(x, y), vector(-x, y), vector(-x, -y), vector(x, -y)];
    const pointAt = (i, angle) => center + corners[i % 4] + radius * vector(cos(angle), sin(angle));
    var edges = [];
    for (var i = 0; i < 4; i += 1)
    {
        const start = i * 90 * degree;
        const end = start + 90 * degree;
        edges = concatenateArrays([edges, [[pointAt(i, start), pointAt(i, start + 45 * degree), pointAt(i, end)], [pointAt(i, end), pointAt(i + 1, end)]]]);
    }
    return edges;
}

function polygon(points is array) returns array
{
    return mapArrayIndices(points, i => [points[i], points[(i + 1) % size(points)]]);
}

function mirrorX(edges is array) returns array
{
    return mapArray(edges, edge => mapArray(edge, point => vector(-point[0], point[1])));
}

function drawOutline(sketch is Sketch, name is string, edges is array)
{
    for (var i, edge in edges)
    {
        if (size(edge) == 2)
        {
            skLineSegment(sketch, name ~ i, { "start" : edge[0], "end" : edge[1] });
        }
        else
        {
            skArc(sketch, name ~ i, { "start" : edge[0], "mid" : edge[1], "end" : edge[2] });
        }
    }
}

// Solids

// What `draw` sketches, extruded `along` an axis between two places on it, leaving out the loops inside it
function extrude(context is Context, id is Id, along is map, from is ValueWithUnits, to is ValueWithUnits, draw is function) returns Query
{
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : plane(from * along.direction, along.normal, along.x) });
    draw(sketch);
    skSolve(sketch);
    opExtrude(context, id + "extrude", {
                "entities" : qSketchRegion(id + "sketch", true),
                "direction" : along.direction,
                "endBound" : BoundingType.BLIND,
                "endDepth" : to - from
            });
    return qCreatedBy(id + "extrude", EntityType.BODY);
}

function cylinders(context is Context, id is Id, along is map, from is ValueWithUnits, to is ValueWithUnits, centers is array, diameter is ValueWithUnits) returns Query
{
    return extrude(context, id, along, from, to, function(sketch)
        {
            for (var i, center in centers)
            {
                skCircle(sketch, "circle" ~ i, { "center" : center, "radius" : diameter / 2 });
            }
        });
}

// A section turned about the line along X through `origin`
function turnAlongX(context is Context, id is Id, origin is Vector, lengths is array, bore is ValueWithUnits) returns Query
{
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : plane(origin, Z_DIRECTION, X_DIRECTION) });
    drawOutline(sketch, "section", polygon(turnedSection(lengths, bore)));
    skSolve(sketch);
    opRevolve(context, id + "revolve", {
                "entities" : qSketchRegion(id + "sketch"),
                "axis" : line(origin, X_DIRECTION),
                "angleForward" : 360 * degree
            });
    return qCreatedBy(id + "revolve", EntityType.BODY);
}
