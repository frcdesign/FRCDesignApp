FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/boundary.fs", version : "");
import(path : "blockMotors/blockMotor.fs", version : "");
import(path : "blockSwerves/sdsAccessories.fs", version : "");
import(path : "blockSwerves/sdsShapes.fs", version : "");
import(path : "blockSwerves/turnWheel.fs", version : "");
// Also exports the enums the modules' definitions are of
export import(path : "blockSwerves/blockSwerveTables.gen.fs", version : "");

/**
 * What the MK5i and MK5n share: SDS built them on one mounting pattern, wheel, turret and L plate.
 *
 * Everything is measured from `origin`, the outside corner of the plate where it sits on the frame: heights from the
 * frame's top face, and points in the quadrant with x negative and y positive. The wheel is on the quadrant's diagonal.
 */

export const MK5_DRIVE_MOTORS = {
        SdsMk5DriveMotor.KRAKEN_X60 : BlockMotorType.KRAKEN_X60,
        SdsMk5DriveMotor.NEO_VORTEX : BlockMotorType.NEO_VORTEX,
        SdsMk5DriveMotor.NEO : BlockMotorType.NEO,
        SdsMk5DriveMotor.NEO_2_0 : BlockMotorType.NEO_2_0,
        SdsMk5DriveMotor.FALCON_500_V3 : BlockMotorType.FALCON_500_V3,
        SdsMk5DriveMotor.FALCON_500_V1_V2 : BlockMotorType.FALCON_500_V1_V2
    };

export const WHEEL_CENTER = vector(-2.625, 2.625) * inch;
// Along the axle
const TOWARD_CORNER = vector(1, -1, 0) / sqrt(2);

// The plate on the frame, and its pad inside the frame's corner
export const PAD_BOTTOM = -0.125 * inch;
const PLATE_TOP = 0.1875 * inch;
const SCREW_HOLE_RADIUS = 0.0795 * inch;
// Along the frame rail on y; the other rail's are their mirror images
const FRAME_HOLES = [-6, -5.5, -5, -4.5, -4, -1.5, -1];

const HOUSING_TOP = 2.1875 * inch;
const HOUSING_DRAFT = 2 * degree;
const HOUSING_RIM = 0.278 * inch;
// Motors mount to the underside of the housing over them
const MOTOR_FACE = 0.84375 * inch;

const TURRET_RADIUS = 2.25 * inch;
const TURRET_TOP = 1.1875 * inch;
const TURRET_CORNER = vector(-0.6875, 0.6875) * inch;
const TURRET_CORNER_RADIUS = 0.25 * inch;

const ENCODER_BOSS_RADIUS = 1.0795 * inch;
const ENCODER_BOSS_HEIGHT = 0.09375 * inch;
const ELECTRONICS_BOSS_HEIGHT = 0.125 * inch;
const ELECTRONICS_BOSS_RADIUS = 0.3125 * inch;
const POST_RADIUS = 0.21875 * inch;
const POST_HEIGHT = 0.125 * inch;
const POST_TIP_RADIUS = 0.1805 * inch;
const POST_TIP_HEIGHT = 0.22821 * inch;

const AXLE_HEIGHT = -1.75 * inch;
const WHEEL_RADIUS = 2 * inch;
const TREAD_HALF_WIDTH = 1.125 * inch;
const HUB_RADIUS = 1.8125 * inch;
const HUB_HALF_WIDTH = 1.1875 * inch;

const FORK_RADIUS = 1.825 * inch;
const FORK_HALF_WIDTH = 1.03125 * inch;
const FAR_FORK_HALF_WIDTH = 1 * inch;
const FAR_FORK_END_RADIUS = 0.3125 * inch;
// From the end's center up to where the far side is full width
const FAR_FORK_TAPER = 1.4375 * inch;

const L_PLATE_THICKNESS = 0.3125 * inch;
const L_PLATE_LENGTH = 6.25 * inch;
const L_PLATE_WIDTH = 1 * inch;
const L_PLATE_CORNER_RADIUS = 0.25 * inch;
const L_PLATE_CLEARANCE_RADIUS = 2.34375 * inch;
const L_PLATE_CHAMFER = 0.15625 * inch;
const L_PLATE_HOLES = [vector(-4.5, 0.5) * inch, vector(-6, 0.5) * inch];
const L_PLATE_HOLE_RADIUS = 0.098 * inch;
const L_PLATE_COUNTERBORE_RADIUS = 0.16 * inch;
const L_PLATE_COUNTERBORE_DEPTH = 0.19 * inch;
// The hole and standoff at the plate's corner
const CORNER_HOLE = vector(-0.5, 0.5) * inch;
const STANDOFF_RADIUS = 0.1875 * inch;
// SDS's corner block for the MK5s, from its CAD
const CORNER_BLOCK_LENGTH = 1.15625 * inch;
const CORNER_BLOCK_WIDTH = 0.65625 * inch;
const CORNER_BLOCK_NOTCH = 0.34375 * inch;
const CORNER_BLOCK_SCREW_DEPTH = 0.35 * inch;
// How far solids reach into each other, and tools past what they trim, so their faces cross
const OVERLAP = 0.05 * inch;
// Between the plate below the frame and the module's: 2 in tube
const FRAME_HEIGHT = 2 * inch;

/**
 * Builds a module: one solid body, with its properties and mate connectors (`finishSdsModule`).
 * @param module {{
 *      @field name {string}
 *      @field origin {Vector} : The outside corner of the plate, on the frame's top face.
 *      @field plate {array} : The plate's outline.
 *      @field rails {array} : Outlines of where the frame's rails are cut out below it, leaving a pad inside them.
 *      @field housing {array} : The circles the housing goes round, counterclockwise: `[center, radius]` each.
 *      @field motorOpenings {array} : Outlines of where the housing is open below, beside the motors' clearance.
 *      @field electronicsBoss {array} : The centers of the raised electronics cover's corners, counterclockwise.
 *      @field lidHoles {array} : The centers of the holes in the housing's top.
 *      @field lidHoleDepth {ValueWithUnits}
 *      @field postTips {boolean} : Whether the posts over the motors have a narrower tip.
 *      @field forkDrop {ValueWithUnits} : How far the center of the fork's round ends is below the axle.
 *      @field cornerHole {boolean} : Whether the L plate has a hole at its corner.
 *      @field motors {array} : Each motor's `center` and `clearanceRadius`, the `direction` its connectors face, and its `motorType`
 *          (`undefined` for none), `powerpoleBoard` and `name`, which its leads' mate connectors start with.
 * }}
 * @param definition {map} : The feature's `lPlate`, `lPlateSpacing` and `wheelAngle`, from X to the way the wheel rolls.
 */
export function buildMk5(context is Context, id is Id, module is map, definition is map)
{
    const lPlate = definition.lPlate;
    const lPlateSpacing = definition.lPlateSpacing;
    const origin = module.origin;
    extrudePlate(context, id + "body" + "plate", module);
    extrudeHousing(context, id + "body" + "housing", module);
    uniteSolids(context, id + "uniteBody", solidsOf(id + "body"));
    // The motors pass through the plate, up to the housing over them
    for (var i, motor in module.motors)
    {
        extrudeCylinders(context, id + "clearance" + i, origin, [motor.center], motor.clearanceRadius, PAD_BOTTOM - OVERLAP, MOTOR_FACE);
    }
    subtractSolids(context, id + "cutClearance", solidsOf(id + "body"), id + "clearance");

    extrudeLid(context, id + "lid", module);
    extrudeTurret(context, id + "turret", origin);
    extrudeWheel(context, id + "wheel", origin);
    extrudeFork(context, id + "fork", origin, module.forkDrop);
    turnWheel(context, id + "turn", qUnion([solidsOf(id + "wheel"), solidsOf(id + "fork")]), axle(origin), definition.wheelAngle - 45 * degree);
    if (lPlate != SdsLPlate.NONE)
    {
        extrudeLPlate(context, id + "lPlate", module, lPlate, lPlateSpacing);
    }
    for (var i, motor in module.motors)
    {
        if (motor.motorType != undefined)
        {
            placeMotor(context, id + ("motor" ~ i), origin, motor);
        }
    }

    finishSdsModule(context, id, origin, module, mountingHoles(module, lPlate, lPlateSpacing));
    for (var i, motor in module.motors)
    {
        if (motor.motorType != undefined)
        {
            addLeadConnectors(context, id, origin, motor);
        }
    }
}

// Its holes over the frame and in its top, and its L plate's and corner block's
export function mountingHoles(module is map, lPlate is SdsLPlate, spacing is ValueWithUnits) returns array
{
    const origin = module.origin;
    var groups = [
        { "holes" : verticalHoles(origin, frameHoles(), 0 * inch, PLATE_TOP), "spec" : TAPPED_HOLE_10_32 },
        { "holes" : mapArray(verticalHoles(origin, module.lidHoles, HOUSING_TOP - module.lidHoleDepth, HOUSING_TOP), hole => mergeMaps(hole, { "blind" : true })), "spec" : TAPPED_HOLE_10_32 }
    ];
    if (lPlate != SdsLPlate.NONE)
    {
        const sides = lPlateSpan(lPlate, spacing, 0 * inch, L_PLATE_THICKNESS - L_PLATE_COUNTERBORE_DEPTH);
        groups = append(groups, {
                    "holes" : verticalHoles(origin, withMirrored(L_PLATE_HOLES), sides[0], sides[1]),
                    "spec" : mergeMaps(CLEARANCE_HOLE_10, { "holeDiameter" : 2 * L_PLATE_HOLE_RADIUS })
                });
    }
    if (lPlate == SdsLPlate.CORNER_BLOCK)
    {
        groups = append(groups, { "holes" : cornerBlockScrews(origin, CORNER_BLOCK_SCREW_DEPTH), "spec" : TAPPED_HOLE_10_32 });
    }
    return groups;
}

function frameHoles() returns array
{
    return withMirrored(mapArray(FRAME_HOLES, x => vector(x, 0.5) * inch));
}

/** The points of the line tangent to each circle a boundary goes round, counterclockwise, and the arcs between them. */
export function hullOutline(circles is array) returns array
{
    const boundary = mapArray(circles, function(circle)
        {
            return { "location" : circle[0], "radius" : circle[1], "flipped" : false } as BoundaryCircle;
        });
    var outline = [];
    for (var i, circle in boundary)
    {
        const before = circleToCircle(boundary[(i + size(boundary) - 1) % size(boundary)], circle, true);
        const after = circleToCircle(circle, boundary[(i + 1) % size(boundary)], true);
        outline = concatenateArrays([outline, [before[1], arcTo(circle.location, after[0])]]);
    }
    return outline;
}

/** Rounds the corner between `before` and `after` by `radius`: the line to it stops short, and an arc joins the next. */
export function roundCorner(before is Vector, corner is Vector, after is Vector, radius is ValueWithUnits) returns array
{
    const back = normalize(before - corner);
    const forward = normalize(after - corner);
    const setback = radius / tan(angleBetween2d(back, forward) / 2);
    const middle = normalize(back + forward);
    const center = corner + middle * norm(vector(radius, setback));
    return [corner + back * setback, arcTo(center, corner + forward * setback)];
}

function angleBetween2d(a is Vector, b is Vector) returns ValueWithUnits
{
    return acos(dot(a, b));
}

function extrudePlate(context is Context, id is Id, module is map)
{
    const bottom = PAD_BOTTOM - OVERLAP;
    extrudeOutline(context, id + "plate", module.origin, module.plate, PAD_BOTTOM, PLATE_TOP);
    for (var i, rail in module.rails)
    {
        extrudeOutline(context, id + "tools" + ("rail" ~ i), module.origin, rail, bottom, 0 * inch);
    }
    extrudeCylinders(context, id + "tools" + "holes", module.origin, frameHoles(), SCREW_HOLE_RADIUS, bottom, PLATE_TOP + OVERLAP);
    subtractSolids(context, id + "cut", solidsOf(id + "plate"), id + "tools");
}

// The housing over the plate, open below beside its motors
function extrudeHousing(context is Context, id is Id, module is map)
{
    // Its walls lean in a little, then its rim at 45 degrees
    const rimBottom = HOUSING_TOP - HOUSING_RIM;
    const rimInset = (rimBottom - PLATE_TOP) * tan(HOUSING_DRAFT);
    const rim = mapArray(module.housing, circle => [circle[0], circle[1] - rimInset]);
    extrudeLeaning(context, id + "walls", module.origin, hullOutline(module.housing), PLATE_TOP - OVERLAP, rimBottom, HOUSING_DRAFT);
    extrudeLeaning(context, id + "rim", module.origin, hullOutline(rim), rimBottom, HOUSING_TOP, 45 * degree);
    uniteSolids(context, id + "unite", solidsOf(id));

    for (var i, opening in module.motorOpenings)
    {
        extrudeOutline(context, id + "tools" + ("opening" ~ i), module.origin, opening, PAD_BOTTOM, MOTOR_FACE);
    }
    extrudeCylinders(context, id + "tools" + "holes", module.origin, module.lidHoles, SCREW_HOLE_RADIUS, HOUSING_TOP - module.lidHoleDepth, HOUSING_TOP + OVERLAP);
    subtractSolids(context, id + "cut", qSubtraction(solidsOf(id), solidsOf(id + "tools")), id + "tools");
}

// What's raised on the housing's top
function extrudeLid(context is Context, id is Id, module is map)
{
    const bottom = HOUSING_TOP - OVERLAP;
    const centers = mapArray(module.motors, motor => motor.center);
    extrudeCylinders(context, id + "posts", module.origin, centers, POST_RADIUS, bottom, HOUSING_TOP + POST_HEIGHT);
    if (module.postTips)
    {
        extrudeCylinders(context, id + "postTips", module.origin, centers, POST_TIP_RADIUS, bottom, HOUSING_TOP + POST_TIP_HEIGHT);
    }
    extrudeLeaning(context, id + "encoder", module.origin, circleOutline(WHEEL_CENTER, ENCODER_BOSS_RADIUS), HOUSING_TOP, HOUSING_TOP + ENCODER_BOSS_HEIGHT, 45 * degree);
    const cover = hullOutline(mapArray(module.electronicsBoss, center => [center, ELECTRONICS_BOSS_RADIUS]));
    extrudeLeaning(context, id + "electronics", module.origin, cover, HOUSING_TOP, HOUSING_TOP + ELECTRONICS_BOSS_HEIGHT, 45 * degree);
}

// A circle as two arcs
function circleOutline(center is Vector, radius is ValueWithUnits) returns array
{
    const across = vector(radius, 0 * inch);
    const up = vector(0 * inch, radius);
    return [arcThrough(center - up, center + across), arcThrough(center + up, center - across)];
}

// Extrudes an outline from `bottom` up to `top`, its walls leaning in by `angle`
export function extrudeLeaning(context is Context, id is Id, origin is Vector, outline is array, bottom is ValueWithUnits, top is ValueWithUnits, angle is ValueWithUnits)
{
    extrudeOutline(context, id, origin, outline, bottom, top);
    leanWalls(context, id + "lean", id, origin + Z_DIRECTION * bottom, angle);
}

// Leans the walls of what was extruded under `outlineId` in, from `base` up
function leanWalls(context is Context, id is Id, outlineId is Id, base is Vector, angle is ValueWithUnits)
{
    const extrudeId = outlineId + "extrude";
    opDraft(context, id, {
                "draftType" : DraftType.REFERENCE_SURFACE,
                "draftFaces" : qSubtraction(qCreatedBy(extrudeId, EntityType.FACE), qCapEntity(extrudeId, CapType.EITHER, EntityType.FACE)),
                "referenceSurface" : plane(base, Z_DIRECTION),
                "pullVec" : Z_DIRECTION,
                "angle" : angle
            });
}

// The turret's housing where it shows past the module's, with a corner reaching out toward the plate's
export function extrudeTurret(context is Context, id is Id, origin is Vector)
{
    // Where the corner's walls leave the circle
    const rise = WHEEL_CENTER[1] - TURRET_CORNER[1];
    const start = vector(WHEEL_CENTER[0] + sqrt(TURRET_RADIUS ^ 2 - rise ^ 2), TURRET_CORNER[1]);
    const end = mirrorPoint(start);
    // It ends inside the housing
    const inside = WHEEL_CENTER + vector(cos(205 * degree), sin(205 * degree)) * TURRET_RADIUS;
    const outline = concatenateArrays([
                [WHEEL_CENTER, inside, arcTo(WHEEL_CENTER, start)],
                roundCorner(start, TURRET_CORNER, end, TURRET_CORNER_RADIUS),
                [end, arcTo(WHEEL_CENTER, mirrorPoint(inside))]
            ]);
    extrudeOutline(context, id + "walls", origin, outline, PLATE_TOP - OVERLAP, TURRET_TOP);

    // The corner's top slopes down at 45 degrees from just outside the circle
    const slopeStart = TURRET_RADIUS + 0.01 * inch;
    const past = 2 * inch;
    const center = origin + planeToWorld(XY_PLANE, WHEEL_CENTER) + Z_DIRECTION * TURRET_TOP;
    const across = cross(Z_DIRECTION, TOWARD_CORNER);
    extrudeOnPlane(context, id + "slopeTool", plane(center + across * past, -across, TOWARD_CORNER), 2 * past, function(sketch)
        {
            sketchOutline(sketch, [
                        vector(slopeStart - OVERLAP, OVERLAP),
                        vector(slopeStart + past, -past),
                        vector(slopeStart + past, OVERLAP)
                    ]);
        });
    subtractSolids(context, id + "slope", solidsOf(id + "walls"), id + "slopeTool");
}

function extrudeWheel(context is Context, id is Id, origin is Vector)
{
    for (var name, wheel in {
        "tread" : { "radius" : WHEEL_RADIUS, "halfWidth" : TREAD_HALF_WIDTH },
        "hub" : { "radius" : HUB_RADIUS, "halfWidth" : HUB_HALF_WIDTH } })
    {
        // Its top is cut off inside the pad
        const height = PAD_BOTTOM - AXLE_HEIGHT + OVERLAP;
        const half = sqrt(wheel.radius ^ 2 - height ^ 2);
        const outline = [vector(-half, height), arcThrough(vector(0 * inch, -wheel.radius), vector(half, height))];
        extrudeAcross(context, id + name, origin, TOWARD_CORNER, -wheel.halfWidth, wheel.halfWidth, outline);
    }
}

// The arms down either side of the wheel: rounded in plan, with their outsides sloping in toward their ends
function extrudeFork(context is Context, id is Id, origin is Vector, drop is ValueWithUnits)
{
    const top = PAD_BOTTOM - AXLE_HEIGHT + OVERLAP;
    const end = vector(0 * inch, -drop);

    // The corner's is straight down to its round end
    const depth = sqrt(FORK_RADIUS ^ 2 - FORK_HALF_WIDTH ^ 2);
    const cornerPoint = function(out is ValueWithUnits, side is ValueWithUnits) returns Vector
        {
            return WHEEL_CENTER + (vector(1, -1) * out + vector(1, 1) * side) / sqrt(2);
        };
    const plan = [
            cornerPoint(TREAD_HALF_WIDTH, -FORK_HALF_WIDTH),
            cornerPoint(depth, -FORK_HALF_WIDTH),
            arcThrough(cornerPoint(FORK_RADIUS, 0 * inch), cornerPoint(depth, FORK_HALF_WIDTH)),
            cornerPoint(TREAD_HALF_WIDTH, FORK_HALF_WIDTH)
        ];
    extrudeOutline(context, id + "corner" + "arm", origin, plan, AXLE_HEIGHT - drop, AXLE_HEIGHT + top);
    const halfWidth = vector(FORK_HALF_WIDTH, 0 * inch);
    const roundEnd = [end - halfWidth, arcThrough(end - vector(0 * inch, FORK_HALF_WIDTH), end + halfWidth)];
    extrudeAcross(context, id + "corner" + "end", origin, TOWARD_CORNER, TREAD_HALF_WIDTH, FORK_RADIUS, roundEnd);
    uniteSolids(context, id + "uniteCorner", solidsOf(id + "corner"));
    slopeIn(context, id + "slopeCorner", origin, TOWARD_CORNER, end[1] + 0.46 * inch, 0.471, solidsOf(id + "corner"));

    // The far one tapers to its end, tangent to it
    const shoulder = vector(FAR_FORK_HALF_WIDTH, FAR_FORK_TAPER);
    const tangentAngle = atan2(shoulder[1], shoulder[0]) - acos(FAR_FORK_END_RADIUS / norm(shoulder));
    const tangent = vector(cos(tangentAngle), sin(tangentAngle)) * FAR_FORK_END_RADIUS;
    const taper = [
            vector(FAR_FORK_HALF_WIDTH, top),
            vector(-FAR_FORK_HALF_WIDTH, top),
            end + flipX(shoulder),
            end + flipX(tangent),
            arcThrough(end - vector(0 * inch, FAR_FORK_END_RADIUS), end + tangent),
            end + shoulder
        ];
    extrudeAcross(context, id + "far", origin, -TOWARD_CORNER, TREAD_HALF_WIDTH, FORK_RADIUS + OVERLAP, taper);
    slopeIn(context, id + "slopeFar", origin, -TOWARD_CORNER, end[1] + 0.9745 * inch, 0.261, solidsOf(id + "far"));
    extrudeCylinders(context, id + "round", origin, [WHEEL_CENTER], FORK_RADIUS, AXLE_HEIGHT - 2 * WHEEL_RADIUS, 0 * inch);
    intersectSolids(context, id + "intersect", [id + "far", id + "round"]);
}

// Cuts `body` back below `height`, by `slope` in per in down, on the side of the wheel facing `direction`
function slopeIn(context is Context, id is Id, origin is Vector, direction is Vector, height is ValueWithUnits, slope is number, body is Query)
{
    const past = 2 * WHEEL_RADIUS;
    const across = cross(Z_DIRECTION, direction);
    const slopeAt = below => vector(FORK_RADIUS - below * slope, height - below);
    extrudeOnPlane(context, id + "tool", plane(axle(origin) + across * past, -across, direction), 2 * past, function(sketch)
        {
            sketchOutline(sketch, [slopeAt(-OVERLAP), slopeAt(past), vector(past, height - past), vector(past, height + OVERLAP)]);
        });
    subtractSolids(context, id + "cut", body, id + "tool");
}

// The L plate's face on the frame
export function lPlateFace(lPlate is SdsLPlate, spacing is ValueWithUnits) returns ValueWithUnits
{
    if (lPlate == SdsLPlate.ABOVE_FRAME)
    {
        return HOUSING_TOP;
    }
    return lPlate == SdsLPlate.CUSTOM ? -spacing : -FRAME_HEIGHT;
}

// The heights, lowest first, `from` and `to` that far into the L plate from its face on the frame
function lPlateSpan(lPlate is SdsLPlate, spacing is ValueWithUnits, from is ValueWithUnits, to is ValueWithUnits) returns array
{
    const face = lPlateFace(lPlate, spacing);
    return lPlate == SdsLPlate.ABOVE_FRAME ? [face + from, face + to] : [face - to, face - from];
}

// The plate bolted to the frame's other side, and the standoff or block to it at the frame's corner
export function extrudeLPlate(context is Context, id is Id, module is map, lPlate is SdsLPlate, spacing is ValueWithUnits)
{
    const above = lPlate == SdsLPlate.ABOVE_FRAME;
    const face = lPlateFace(lPlate, spacing);
    // Which way the plate is from it
    const away = above ? 1 : -1;

    const inner = vector(-L_PLATE_WIDTH, WHEEL_CENTER[1] + sqrt(L_PLATE_CLEARANCE_RADIUS ^ 2 - (WHEEL_CENTER[0] + L_PLATE_WIDTH) ^ 2));
    const plateHeights = lPlateSpan(lPlate, spacing, 0 * inch, L_PLATE_THICKNESS);
    const outline = symmetricOutline([
                vector(-L_PLATE_CORNER_RADIUS, 0 * inch),
                vector(-L_PLATE_LENGTH, 0 * inch),
                vector(-L_PLATE_LENGTH, L_PLATE_WIDTH),
                mirrorPoint(inner)
            ], {
                "join" : { "through" : WHEEL_CENTER + vector(1, -1) / sqrt(2) * L_PLATE_CLEARANCE_RADIUS },
                "close" : { "center" : vector(-1, 1) * L_PLATE_CORNER_RADIUS }
            });
    extrudeOutline(context, id + "plate", module.origin, outline, plateHeights[0], plateHeights[1]);

    const outerFace = module.origin + Z_DIRECTION * (face + away * L_PLATE_THICKNESS);
    const corner = vector(-1, 1) * L_PLATE_CORNER_RADIUS * (1 - 1 / sqrt(2));
    const outerEdges = mapArray([vector(-L_PLATE_LENGTH / 2, 0 * inch), corner, vector(0 * inch, L_PLATE_LENGTH / 2)], function(point)
        {
            return qContainsPoint(qCapEntity(id + "plate" + "extrude", CapType.EITHER, EntityType.EDGE), outerFace + planeToWorld(XY_PLANE, point));
        });
    opChamfer(context, id + "chamfer", {
                "entities" : qUnion(outerEdges),
                "chamferType" : ChamferType.EQUAL_OFFSETS,
                "width" : L_PLATE_CHAMFER
            });

    const holes = concatenateArrays([withMirrored(L_PLATE_HOLES), module.cornerHole ? [CORNER_HOLE] : []]);
    const counterbore = lPlateSpan(lPlate, spacing, L_PLATE_THICKNESS - L_PLATE_COUNTERBORE_DEPTH, L_PLATE_THICKNESS);
    extrudeCylinders(context, id + "tools" + "holes", module.origin, holes, L_PLATE_HOLE_RADIUS, plateHeights[0], plateHeights[1]);
    extrudeCylinders(context, id + "tools" + "counterbores", module.origin, holes, L_PLATE_COUNTERBORE_RADIUS, counterbore[0], counterbore[1]);
    subtractSolids(context, id + "holes", solidsOf(id + "plate"), id + "tools");

    if (lPlate == SdsLPlate.CORNER_BLOCK)
    {
        extrudeCornerBlock(context, id + "cornerBlock", module.origin, face);
        return;
    }
    const standoff = above ? [PAD_BOTTOM, face] : [face, PAD_BOTTOM];
    if (standoff[1] - standoff[0] > TOLERANCE.zeroLength * meter)
    {
        extrudeCylinders(context, id + "standoff", module.origin, [CORNER_HOLE], STANDOFF_RADIUS, standoff[0], standoff[1]);
    }
}

// SDS's block filling the frame's corner from `bottom` up, tapped in both sides
function extrudeCornerBlock(context is Context, id is Id, origin is Vector, bottom is ValueWithUnits)
{
    const half = [
            vector(-CORNER_BLOCK_WIDTH, CORNER_BLOCK_WIDTH),
            vector(-CORNER_BLOCK_WIDTH, CORNER_BLOCK_LENGTH),
            vector(0 * inch, CORNER_BLOCK_LENGTH),
            vector(0 * inch, CORNER_BLOCK_NOTCH)
        ];
    extrudeOutline(context, id + "block", origin, symmetricOutline(half, { "join" : { "center" : vector(0, 0) * inch } }), bottom, PAD_BOTTOM);
    cutCornerBlockScrews(context, id + "screws", solidsOf(id + "block"), origin, CORNER_BLOCK_SCREW_DEPTH);
}

// Its leads' mate connectors, named for it, on the module once its solids are united
function addLeadConnectors(context is Context, id is Id, origin is Vector, motor is map)
{
    const placed = motorFrame(origin, motor);
    for (var lead in motorLeads(BLOCK_MOTORS[motor.motorType]))
    {
        opMateConnector(context, id + (motor.name ~ (lead.id == "power" ? "Power" : "Can")), {
                    "coordSystem" : coordSystem(toWorld(placed, lead.at), Z_DIRECTION, toWorld(placed).linear * lead.out),
                    "owner" : solidsOf(id)
                });
    }
}

function motorFrame(origin is Vector, motor is map) returns CoordSystem
{
    const face = origin + planeToWorld(XY_PLANE, motor.center) + Z_DIRECTION * MOTOR_FACE;
    return coordSystem(face, vector(motor.direction[0], motor.direction[1], 0), Z_DIRECTION);
}

function placeMotor(context is Context, id is Id, origin is Vector, motor is map)
{
    const body = buildBlockMotor(context, id + "body", {
                "motor" : motor.motorType,
                "powerpoleBoard" : motor.powerpoleBoard,
                "spacer" : false,
                "pinion" : undefined
            });
    opTransform(context, id + "place", { "bodies" : body, "transform" : toWorld(motorFrame(origin, motor)) });
}

// Extrudes an outline (across the wheel's plane, up) between two distances from the wheel's middle along its axle
function extrudeAcross(context is Context, id is Id, origin is Vector, direction is Vector, from is ValueWithUnits, to is ValueWithUnits, outline is array)
{
    extrudeOnPlane(context, id, plane(axle(origin) + direction * from, direction, cross(Z_DIRECTION, direction)), to - from, function(sketch)
        {
            sketchOutline(sketch, outline);
        });
}

function axle(origin is Vector) returns Vector
{
    return origin + planeToWorld(XY_PLANE, WHEEL_CENTER) + Z_DIRECTION * AXLE_HEIGHT;
}

function intersectSolids(context is Context, id is Id, toolIds is array)
{
    opBoolean(context, id, {
                "tools" : qUnion(mapArray(toolIds, toolId => solidsOf(toolId))),
                "operationType" : BooleanOperationType.INTERSECTION
            });
}

function flipX(point is Vector) returns Vector
{
    return vector(-point[0], point[1]);
}
