FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "core/coreUtils.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
export import(path : "core/tappedHole.fs", version : "");
import(path : "blockMotors/blockMotor.fs", version : "");
import(path : "blockSwerves/sdsShapes.fs", version : "");
import(path : "blockSwerves/turnWheel.fs", version : "");
import(path : "blockSwerves/blockSwerveTables.gen.fs", version : "");

/**
 * What SDS's block modules share: the L plate under or over the frame, with its standoff, The Thrifty Bot's corner block
 * and the lowering kit, the wheel and its fork, and finishing the module as one part.
 *
 * Everything is placed from `origin`, the module's frame corner: the outside corner of its plate, where it sits on the
 * frame, with the frame's tubes below. The module is in the quadrant with x negative and y positive.
 */

/** Radius of the plates' outside corner. */
export const SDS_CORNER_RADIUS = 0.25 * inch;
/** Length and width of the plates' legs along the frame's tubes. */
export const SDS_LEG_LENGTH = 6.6875 * inch;
export const SDS_LEG_WIDTH = 1 * inch;
/** From a leg's side to its holes. */
export const SDS_HOLE_INSET = 0.5 * inch;
/** What the plate stands above the frame, and what its step fits down inside the corner of the frame. */
export const SDS_PLATE_THICKNESS = 0.1875 * inch;
export const SDS_STEP_DEPTH = 0.125 * inch;

const L_PLATE_THICKNESS = 0.3125 * inch;
const L_PLATE_INNER_CENTER = vector(-2.625, 2.625) * inch;
const L_PLATE_INNER_RADIUS = 2.1875 * inch;
const L_PLATE_BLEND_CENTER = vector(0.21875, 4.5) * inch;
const L_PLATE_BLEND_RADIUS = 1.21875 * inch;
const L_PLATE_SCREWS = inches([4.5, 5.5, 6.5]);
const L_PLATE_SCREW_RADIUS = 0.1005 * inch;
const L_PLATE_CORNER_SCREW_RADIUS = 0.098 * inch;
const SCREW_HEAD_RADIUS = 0.16 * inch;
const SCREW_HEAD_DEPTH = 0.19 * inch;
const STANDOFF_RADIUS = 0.15625 * inch;

/** Radius of the holes the plates are screwed to the frame through, and their distances along each leg. */
export const SDS_FRAME_HOLE_RADIUS = 0.0795 * inch;
const SDS_FRAME_HOLES = inches([1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6, 6.5]);

/** Thickness of the MK4i's and MK4n's top plate. */
export const TOP_PLATE_THICKNESS = 0.25 * inch;

const ENCODER_RADIUS = 0.875 * inch;
const ENCODER_HEIGHT = 0.6562 * inch;
const ENCODER_CORNER_RADIUS = 0.175 * inch;
// From the middle of the module; the others are its mirror image and in the corner between them
const ENCODER_SCREW = vector(0.4154, 0.5634) * inch;
const ENCODER_SCREW_RADIUS = 0.156 * inch;
const ENCODER_SCREW_HEIGHT = 0.087 * inch;

// 2 in. tube, which the L plate sits against the far side of
const TUBE_HEIGHT = 2 * inch;

const LOWERING_BLOCK_HEIGHT = 0.875 * inch;
const LOWERING_BLOCK_START = 4.3125 * inch;
const LOWERING_BLOCK_HOLE_RADIUS = 0.098 * inch;

const CORNER_BLOCK_LEG_LENGTH = 1.25 * inch;
const CORNER_BLOCK_LEG_WIDTH = 0.5 * inch;
const CORNER_BLOCK_FLANGE_LENGTH = 1.75 * inch;
const CORNER_BLOCK_FLANGE_WIDTH = 0.75 * inch;
const CORNER_BLOCK_FLANGE_THICKNESS = 0.25 * inch;
const CORNER_BLOCK_SCREW_RADIUS = 0.0795 * inch;
const CORNER_BLOCK_SCREW_DEPTH = 0.375 * inch;
// Along each side from the frame's corner, and down from its top
const CORNER_BLOCK_SCREWS_ALONG = inches([0.5, 1]);
const CORNER_BLOCK_SCREWS_DOWN = inches([0.5, 1, 1.5]);

const WHEEL_RADIUS = 1.975 * inch;
const WHEEL_WIDTH = 1.645 * inch;
const AXLE_DROP = 1.6272 * inch;
const FORK_WIDTH = 3.025 * inch;
const FORK_HALF_LENGTH = 1.125 * inch;
const FORK_STRAIGHT_HEIGHT = 0.5 * inch;
const FORK_END_RADIUS = 0.3312 * inch;

/** Points along both of the plate's legs, over the middle of the frame's tubes, at each of `distances` from its corner. */
export function sdsLegPoints(distances is array) returns array
{
    return withMirrored(mapArray(distances, function(distance)
            {
                return vector(-SDS_HOLE_INSET, distance);
            }));
}

/** The outside of an L shaped plate, from the inside corner of one leg's end to the other's: half of a `symmetricOutline`. */
export function sdsLegEnd(legLength is ValueWithUnits, legWidth is ValueWithUnits) returns array
{
    return [
            vector(-legWidth, legLength),
            vector(0 * meter, legLength),
            vector(0 * meter, SDS_CORNER_RADIUS)
        ];
}

/** The arc rounding the plates' outside corner: the `join` of a `symmetricOutline`. */
export const SDS_CORNER_ARC = { "center" : vector(-1, 1) * SDS_CORNER_RADIUS };

/**
 * The accessories a module's L plate option adds.
 * @param definition {{
 *      @field origin {Vector} : The module's frame corner.
 *      @field lPlate {SdsLPlate} : Which L plate, and what goes with it.
 *      @field customSpacing {ValueWithUnits} : @requiredif {`lPlate` is `CUSTOM`.} From the module's plate to the L plate.
 *      @field lPlateOutline {array} : @optional The L plate's own outline, in place of a square one.
 * }}
 * @returns {array} : Its mounting holes, for `finishSdsModule`.
 */
export function buildSdsAccessories(context is Context, id is Id, definition is map) returns array
{
    const origin = definition.origin;
    if (definition.lPlate == SdsLPlate.NONE)
    {
        return [];
    }
    if (definition.lPlate == SdsLPlate.ABOVE_FRAME)
    {
        const bottom = SDS_PLATE_THICKNESS + TUBE_HEIGHT;
        buildLPlate(context, id + "lPlate", definition, bottom, bottom + L_PLATE_THICKNESS - SCREW_HEAD_DEPTH);
        buildStandoff(context, id + "standoff", origin, SDS_PLATE_THICKNESS, bottom);
        return [lPlateHoles(origin, bottom, bottom + L_PLATE_THICKNESS - SCREW_HEAD_DEPTH)];
    }

    var spacing = TUBE_HEIGHT;
    if (definition.lPlate == SdsLPlate.CUSTOM)
    {
        spacing = definition.customSpacing;
    }
    else if (definition.lPlate == SdsLPlate.LOWERING_KIT)
    {
        spacing += LOWERING_BLOCK_HEIGHT;
        buildLoweringKit(context, id + "loweringKit", origin);
    }
    else if (definition.lPlate == SdsLPlate.TTB_CORNER_BLOCK)
    {
        buildCornerBlock(context, id + "cornerBlock", origin);
    }
    const bottom = -spacing - L_PLATE_THICKNESS;
    buildLPlate(context, id + "lPlate", definition, bottom, bottom);
    // The corner block has its own standoff, and a plate spaced within the module's step has no room for one
    if (definition.lPlate != SdsLPlate.TTB_CORNER_BLOCK && tolerantGreaterThan(spacing, SDS_STEP_DEPTH))
    {
        buildStandoff(context, id + "standoff", origin, -spacing, -SDS_STEP_DEPTH);
    }
    const holes = [lPlateHoles(origin, bottom + SCREW_HEAD_DEPTH, bottom + L_PLATE_THICKNESS)];
    return definition.lPlate != SdsLPlate.TTB_CORNER_BLOCK ? holes :
        append(holes, { "holes" : cornerBlockScrews(origin, CORNER_BLOCK_SCREW_DEPTH), "spec" : TAPPED_HOLE_10_32 });
}

// The L plate's holes along the frame, past its screws' heads
function lPlateHoles(origin is Vector, bottom is ValueWithUnits, top is ValueWithUnits) returns map
{
    return {
            "holes" : verticalHoles(origin, sdsLegPoints(L_PLATE_SCREWS), bottom, top),
            "spec" : mergeMaps(CLEARANCE_HOLE_10, { "holeDiameter" : 2 * L_PLATE_SCREW_RADIUS })
        };
}

// The plate on the far side of the frame's tubes, from `bottom` up, its screw heads' counterbores starting at `headBottom`
function buildLPlate(context is Context, id is Id, definition is map, bottom is ValueWithUnits, headBottom is ValueWithUnits)
{
    const origin = definition.origin;
    const top = bottom + L_PLATE_THICKNESS;
    const blendStart = L_PLATE_INNER_CENTER + normalize(L_PLATE_BLEND_CENTER - L_PLATE_INNER_CENTER) * L_PLATE_INNER_RADIUS;
    const half = concatenateArrays([
                [blendStart, arcTo(L_PLATE_BLEND_CENTER, L_PLATE_BLEND_CENTER - vector(L_PLATE_BLEND_RADIUS, 0 * meter))],
                sdsLegEnd(SDS_LEG_LENGTH, SDS_LEG_WIDTH)
            ]);
    const outline = definition.lPlateOutline ?? symmetricOutline(half, { "join" : SDS_CORNER_ARC, "close" : { "center" : L_PLATE_INNER_CENTER } });
    extrudeOutline(context, id + "plate", origin, outline, bottom, top);

    const screws = sdsLegPoints(L_PLATE_SCREWS);
    const corner = vector(-SDS_HOLE_INSET, SDS_HOLE_INSET);
    extrudeCylinders(context, id + "holes" + "screws", origin, screws, L_PLATE_SCREW_RADIUS, bottom, top);
    extrudeCylinders(context, id + "holes" + "corner", origin, [corner], L_PLATE_CORNER_SCREW_RADIUS, bottom, top);
    subtractSolids(context, id + "cutHoles", solidsOf(id + "plate"), id + "holes");
    extrudeCylinders(context, id + "heads", origin, append(screws, corner), SCREW_HEAD_RADIUS, headBottom, headBottom + SCREW_HEAD_DEPTH);
    subtractSolids(context, id + "cutHeads", solidsOf(id + "plate"), id + "heads");
}

function buildStandoff(context is Context, id is Id, origin is Vector, bottom is ValueWithUnits, top is ValueWithUnits)
{
    extrudeCylinders(context, id, origin, [vector(-SDS_HOLE_INSET, SDS_HOLE_INSET)], STANDOFF_RADIUS, bottom, top);
}

// The blocks between the module's legs and the frame, which lower the frame
function buildLoweringKit(context is Context, id is Id, origin is Vector)
{
    const block = rectangle(vector(-SDS_LEG_WIDTH, LOWERING_BLOCK_START), vector(0 * meter, SDS_LEG_LENGTH));
    extrudeOutline(context, id + "blocks" + "left", origin, block, -LOWERING_BLOCK_HEIGHT, 0 * meter);
    extrudeOutline(context, id + "blocks" + "right", origin, mirrorOutline(block), -LOWERING_BLOCK_HEIGHT, 0 * meter);
    extrudeCylinders(context, id + "holes", origin, sdsLegPoints(L_PLATE_SCREWS), LOWERING_BLOCK_HOLE_RADIUS, -LOWERING_BLOCK_HEIGHT, 0 * meter);
    subtractSolids(context, id + "cut", solidsOf(id + "blocks"), id + "holes");
}

// The Thrifty Bot's corner block, between the L plate and the module's step, with screws into it from both sides of the frame's corner
function buildCornerBlock(context is Context, id is Id, origin is Vector)
{
    const inside = vector(-1, 1) * CORNER_BLOCK_LEG_WIDTH;
    const flangeTop = -SDS_STEP_DEPTH;
    const flangeBottom = flangeTop - CORNER_BLOCK_FLANGE_THICKNESS;
    const legs = concatenateArrays([[inside], sdsLegEnd(CORNER_BLOCK_LEG_LENGTH, CORNER_BLOCK_LEG_WIDTH)]);
    const flange = concatenateArrays([
                [
                    inside,
                    vector(-CORNER_BLOCK_LEG_WIDTH, CORNER_BLOCK_LEG_LENGTH),
                    vector(-CORNER_BLOCK_FLANGE_WIDTH, CORNER_BLOCK_LEG_LENGTH)
                ],
                sdsLegEnd(CORNER_BLOCK_FLANGE_LENGTH, CORNER_BLOCK_FLANGE_WIDTH)
            ]);
    extrudeOutline(context, id + "block" + "legs", origin, symmetricOutline(legs, { "join" : SDS_CORNER_ARC }), -TUBE_HEIGHT, flangeBottom);
    extrudeOutline(context, id + "block" + "flange", origin, symmetricOutline(flange, { "join" : SDS_CORNER_ARC }), flangeBottom, flangeTop);
    // Joined before the screws' holes are cut, as they run into it
    buildStandoff(context, id + "block" + "standoff", origin, -TUBE_HEIGHT, flangeTop);

    uniteSolids(context, id + "unite", solidsOf(id + "block"));
    cutCornerBlockScrews(context, id + "screws", solidsOf(id + "block"), origin, CORNER_BLOCK_SCREW_DEPTH);
}

/** Cuts the tapped holes in both sides of a corner block, in the outside faces of the frame's corner. */
export function cutCornerBlockScrews(context is Context, id is Id, block is Query, origin is Vector, depth is ValueWithUnits)
{
    for (var i, hole in cornerBlockScrews(origin, depth))
    {
        extrudeOnPlane(context, id + "tools" + ("screw" ~ i), plane(hole.start, hole.direction), hole.length, function(sketch)
            {
                skCircle(sketch, "screw", { "center" : vector(0, 0) * meter, "radius" : CORNER_BLOCK_SCREW_RADIUS });
            });
    }
    subtractSolids(context, id + "cut", block, id + "tools");
}

/** Where a corner block's tapped holes are, for `markHolesAt`. */
export function cornerBlockScrews(origin is Vector, depth is ValueWithUnits) returns array
{
    var holes = [];
    for (var along in CORNER_BLOCK_SCREWS_ALONG)
    {
        for (var down in CORNER_BLOCK_SCREWS_DOWN)
        {
            const hole = { "length" : depth, "blind" : true };
            holes = concatenateArrays([holes, [
                            mergeMaps(hole, { "start" : origin + vector(0 * inch, along, -down), "direction" : -X_DIRECTION }),
                            mergeMaps(hole, { "start" : origin + vector(-along, 0 * inch, -down), "direction" : Y_DIRECTION })
                        ]]);
        }
    }
    return holes;
}

/** Vertical through holes at `centers` between two heights, for `markHolesAt`. */
export function verticalHoles(origin is Vector, centers is array, bottom is ValueWithUnits, top is ValueWithUnits) returns array
{
    return mapArray(centers, function(center)
        {
            return { "start" : origin + vector(center[0], center[1], top), "direction" : -Z_DIRECTION, "length" : top - bottom };
        });
}

/**
 * The wheel, and the fork holding it.
 * @param center {Vector} : The middle of the module, which the wheel steers about, from `origin`.
 * @param angle {ValueWithUnits} : From X to the way it rolls.
 */
export function buildSdsWheel(context is Context, id is Id, origin is Vector, center is Vector, angle is ValueWithUnits)
{
    const axle = normalize(vector(-1, 1, 0));
    const middle = origin + vector(center[0], center[1], -SDS_STEP_DEPTH);
    const planeAlongAxle = function(distance is ValueWithUnits) returns Plane
        {
            return plane(middle + axle * distance, axle, normalize(vector(1, 1, 0)));
        };
    // Down is the sketches' Y
    const hub = vector(0 * meter, AXLE_DROP);
    const shoulder = vector(FORK_HALF_LENGTH, FORK_STRAIGHT_HEIGHT);
    const fromHub = shoulder - hub;
    const tangent = hub + FORK_END_RADIUS * rotated(normalize(fromHub), acos(FORK_END_RADIUS / norm(fromHub)));
    const fork = [
            vector(-FORK_HALF_LENGTH, 0 * meter),
            vector(FORK_HALF_LENGTH, 0 * meter),
            shoulder,
            tangent,
            arcThrough(hub + vector(0 * meter, FORK_END_RADIUS), vector(-tangent[0], tangent[1])),
            vector(-FORK_HALF_LENGTH, FORK_STRAIGHT_HEIGHT)
        ];
    const forkThickness = (FORK_WIDTH - WHEEL_WIDTH) / 2;
    for (var i, start in [-FORK_WIDTH / 2, WHEEL_WIDTH / 2])
    {
        extrudeOnPlane(context, id + ("fork" ~ i), planeAlongAxle(start), forkThickness, function(sketch)
            {
                sketchOutline(sketch, fork);
            });
    }
    extrudeOnPlane(context, id + "wheel", planeAlongAxle(-WHEEL_WIDTH / 2), WHEEL_WIDTH, function(sketch)
        {
            skCircle(sketch, "tread", { "center" : hub, "radius" : WHEEL_RADIUS });
        });
    turnWheel(context, id + "turn", solidsOf(id), middle, angle - 45 * degree);
}

function rotated(direction is Vector, angle is ValueWithUnits) returns Vector
{
    return vector(direction[0] * cos(angle) - direction[1] * sin(angle), direction[0] * sin(angle) + direction[1] * cos(angle));
}

/**
 * One of the module's motors.
 * @param definition {{
 *      @field motor {BlockMotorType}
 *      @field powerpoleBoard {boolean}
 *      @field center {Vector} : Its axis, from `origin`.
 *      @field height {ValueWithUnits} : Its mounting face's, from `origin`.
 *      @field upright {boolean} : Whether it stands on its mounting face. Otherwise it hangs from it.
 *      @field bump {Vector} : The direction a Kraken's bump faces.
 * }}
 */
export function buildSdsMotor(context is Context, id is Id, origin is Vector, definition is map)
{
    const body = buildBlockMotor(context, id + "motor", {
                "motor" : definition.motor,
                "powerpoleBoard" : definition.powerpoleBoard,
                "spacer" : false,
                "pinion" : undefined
            });
    const center = origin + vector(definition.center[0], definition.center[1], definition.height);
    const bump = normalize(vector(definition.bump[0], definition.bump[1], 0));
    opTransform(context, id + "place", {
                "bodies" : body,
                "transform" : toWorld(coordSystem(center, bump, definition.upright ? -Z_DIRECTION : Z_DIRECTION))
            });
}

/**
 * The L shaped plate on the frame's corner, stepping down inside it, with its holes and the floor filling its inside corner.
 * @param definition {{
 *      @field center {Vector} : The middle of the module, which the floor reaches.
 *      @field stepLength {ValueWithUnits} : How far along each leg its step goes.
 *      @field cornerHole {boolean}
 * }}
 * @returns {map} : Its holes over the frame, for `finishSdsModule`.
 */
export function buildSdsFramePlate(context is Context, id is Id, origin is Vector, definition is map) returns map
{
    const joints = { "join" : SDS_CORNER_ARC };
    const inside = vector(-1, 1) * SDS_LEG_WIDTH;
    const plateOutline = concatenateArrays([[inside], sdsLegEnd(SDS_LEG_LENGTH, SDS_LEG_WIDTH)]);
    const stepOutline = concatenateArrays([[inside], sdsLegEnd(definition.stepLength, SDS_LEG_WIDTH)]);
    extrudeOutline(context, id + "plate" + "top", origin, symmetricOutline(plateOutline, joints), 0 * meter, SDS_PLATE_THICKNESS);
    extrudeOutline(context, id + "plate" + "step", origin, symmetricOutline(stepOutline, joints), -SDS_STEP_DEPTH, 0 * meter);
    extrudeOutline(context, id + "plate" + "floor", origin, rectangle(inside, definition.center), -SDS_STEP_DEPTH, SDS_PLATE_THICKNESS);
    uniteSolids(context, id + "unite", solidsOf(id + "plate"));

    var holes = sdsLegPoints(SDS_FRAME_HOLES);
    if (definition.cornerHole)
    {
        holes = append(holes, vector(-1, 1) * SDS_HOLE_INSET);
    }
    extrudeCylinders(context, id + "holes", origin, holes, SDS_FRAME_HOLE_RADIUS, -SDS_STEP_DEPTH, SDS_PLATE_THICKNESS);
    subtractSolids(context, id + "cut", solidsOf(id + "plate"), id + "holes");
    return sdsFrameHoles(origin, sdsLegPoints(SDS_FRAME_HOLES));
}

/** The tapped holes in a plate on the frame, for `finishSdsModule`. */
export function sdsFrameHoles(origin is Vector, centers is array) returns map
{
    return { "holes" : verticalHoles(origin, centers, 0 * meter, SDS_PLATE_THICKNESS), "spec" : TAPPED_HOLE_10_32 };
}

/** The encoder's cover over the middle of the module, standing on `bottom`, and the heads of its screws. */
export function buildSdsEncoder(context is Context, id is Id, origin is Vector, center is Vector, bottom is ValueWithUnits)
{
    const middle = origin + vector(center[0], center[1], 0 * meter);
    const top = bottom + ENCODER_HEIGHT;
    const sideX = ENCODER_SCREW[0] + ENCODER_CORNER_RADIUS;
    const inside = vector(1, -1) * ENCODER_SCREW[0];
    const half = [
            normalize(ENCODER_SCREW) * ENCODER_RADIUS,
            arcTo(ENCODER_SCREW, vector(sideX, ENCODER_SCREW[1])),
            vector(sideX, inside[1])
        ];
    const outline = symmetricOutline(half, { "join" : { "center" : inside }, "close" : { "center" : vector(0, 0) * meter } });
    extrudeOutline(context, id + "cover", middle, outline, bottom, top);
    extrudeCylinders(context, id + "screws", middle, append(withMirrored([ENCODER_SCREW]), inside), ENCODER_SCREW_RADIUS, top, top + ENCODER_SCREW_HEIGHT);
}

/** Cuts the screws' counterbored holes at `centers` down into `targets` from `top`. */
export function cutSdsTopScrews(context is Context, id is Id, targets is Query, origin is Vector, centers is array, top is ValueWithUnits)
{
    extrudeCylinders(context, id + "heads", origin, centers, SCREW_HEAD_RADIUS, top - SCREW_HEAD_DEPTH, top);
    subtractSolids(context, id + "cutHeads", targets, id + "heads");
    extrudeCylinders(context, id + "screws", origin, centers, L_PLATE_SCREW_RADIUS, top - TOP_PLATE_THICKNESS, top - SCREW_HEAD_DEPTH);
    subtractSolids(context, id + "cutScrews", targets, id + "screws");
}

/**
 * Joins everything a module's builder made under `id` into one part, with a mate connector at the world origin and one
 * on its frame corner facing the frame, marks its mounting holes, and sets its `module`'s `name` and `url`.
 * @param holeGroups {array} : Each a map of `holes` and the `spec` they're marked with (see `markHolesAt`).
 */
export function finishSdsModule(context is Context, id is Id, origin is Vector, module is map, holeGroups is array)
{
    uniteSolids(context, id + "unite", solidsOf(id));
    const body = solidsOf(id);
    opMateConnector(context, id + "mateConnector", {
                "coordSystem" : coordSystem(WORLD_ORIGIN, X_DIRECTION, Z_DIRECTION),
                "owner" : body
            });
    opMateConnector(context, id + "frameMateConnector", {
                "coordSystem" : coordSystem(origin, X_DIRECTION, -Z_DIRECTION),
                "owner" : body
            });
    cleanup(context, id + "deleteSketches", qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES));
    for (var i, group in holeGroups)
    {
        markHolesAt(context, id + ("mounting" ~ i), body, group.holes, group.spec);
    }
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.NAME, "value" : module.name });
    setDescription(context, body, module);
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.VENDOR, "value" : "Swerve Drive Specialties" });
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.APPEARANCE, "value" : LIGHT_GRAY });
}
