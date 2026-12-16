FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/coreUtils.fs", version : "");
import(path : "core/stdHole.fs", version : "");
import(path : "core/location.fs", version : "");
import(path : "core/robotFeature.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
// Exports startOffsetPredicate's types
export import(path : "core/startOffset.fs", version : "");
// Exports MateConnectorAxisType, a parameter type
export import(path : "core/mounting.fs", version : "");
// Exports Fit, a parameter type
export import(path : "core/fit.fs", version : "");
// Exports Program, a parameter type
export import(path : "core/program.fs", version : "");
export import(path : "motor/motorTables.gen.fs", version : "");
import(path : "core/autoAssembly.fs", version : "");
import(path : "core/simplify.fs", version : "");
// FRCDesign's Block Motor (in its FRC library), a configurable Part Studio
BlockMotor::import(path : "5e3874e07384706ec3840340/5657eb187a0b8ed8fb95125a/c0895459c41bc1da9850fd7e", version : "4173ef57af8115dabb532b5d");

export enum ComponentType
{
    annotation { "Name" : "Motor" }
    MOTOR,
    annotation { "Name" : "Gearbox" }
    GEARBOX
}

predicate isMotor(definition is map)
{
    definition.componentType == ComponentType.MOTOR;
}

predicate showBlockMotor(definition is map)
{
    definition.componentType == ComponentType.MOTOR;
    definition.hasBlockModel;
}

const INDEXED_POSITION_COUNT = { (unitless) : [1, 3, 20] } as IntegerBoundSpec;
const INDEXED_POSITION_STEP = { (meter) : [0.000001, 0.000127, 1], (inch) : 0.005, (millimeter) : 0.127 } as LengthBoundSpec;
const INDEXED_BOLT_COUNT = { (unitless) : [2, 3, 3] } as IntegerBoundSpec;
const INDEXED_CLOCK_STEP = { (degree) : [-180, 30, 180] } as AngleBoundSpec;

const HOLE_INDEX_BOUNDS = { (unitless) : [1, 1, 1e5] } as IntegerBoundSpec;

/**
 * Cuts a motor's or gearbox's mounting face into parts (its screws' holes, and a hole for its pilot), and builds a block
 * model of a motor: its envelope, pilot, and shaft. An FRC motor or gearbox is declared for Auto Assembly: on the part
 * it's mounted to, and on its block motor, the block motor's Auto Assembly body (see `docs/auto-assembly.md`).
 */
annotation { "Feature Type Name" : "Robot motor",
        "Feature Type Description" : "Cut the mounting holes of a motor or gearbox, and model a block motor." ~ CREDIT,
        "Editing Logic Function" : "robotMotorEditLogic",
        "Manipulator Change Function" : "robotMotorManipulatorChange",
        "Auto Assembly" : true,
        "Simplification" : true,
        "Icon" : RobotIcon::BLOB_DATA
    }
export const robotMotor = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        programPredicate(definition);

        annotation { "Name" : "Component type", "UIHint" : ["HORIZONTAL_ENUM", "REMEMBER_PREVIOUS_VALUE"] }
        definition.componentType is ComponentType;

        // Set by editing logic, as conditions can't read lookup tables
        annotation { "Name" : "Has block model", "UIHint" : ["ALWAYS_HIDDEN"], "Set By" : "motorHasBlockModel" }
        definition.hasBlockModel is boolean;

        if (isMotor(definition))
        {
            annotation { "Group Name" : "Motor", "Collapsed By Default" : false }
            {
                if (isFrc(definition))
                {
                    annotation { "Name" : "Motor", "Lookup Table" : frcMotorTable, "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
                    definition.frcMotor is LookupTablePath;
                }
                else
                {
                    annotation { "Name" : "Motor", "Lookup Table" : ftcMotorTable, "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
                    definition.ftcMotor is LookupTablePath;
                }
            }
        }
        else
        {
            annotation { "Group Name" : "Gearbox", "Collapsed By Default" : false }
            {
                if (isFrc(definition))
                {
                    annotation { "Name" : "Gearbox", "Lookup Table" : frcGearboxTable, "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
                    definition.frcGearbox is LookupTablePath;
                }
                else
                {
                    annotation { "Name" : "Gearbox", "Lookup Table" : ftcGearboxTable, "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
                    definition.ftcGearbox is LookupTablePath;
                }
            }
        }

        annotation { "Group Name" : "Position", "Collapsed By Default" : false }
        {
            locationPredicate(definition, "motor");

            axisOrientationPredicate(definition);

            angleReferencePredicate(definition);

            angleOffsetPredicate(definition);

            startOffsetPredicate(definition);
        }

        annotation { "Group Name" : "Holes", "Collapsed By Default" : false }
        {
            // Of the mounting holes' screws
            fitPredicate(definition);

            // Of the hole for the pilot
            boreFitPredicate(definition);

            holeMergeScopePredicate(definition);

            annotation { "Name" : "Indexed mounting positions",
                "Description" : "Cut the selected motor or gearbox bolt pattern at multiple tension positions." }
            definition.indexedMount is boolean;

            if (definition.indexedMount)
            {
                annotation { "Name" : "Belt or tension line", "Filter" : (EntityType.EDGE && GeometryType.LINE && SketchObject.YES) ||
                            (EntityType.BODY && (BodyType.SOLID || BodyType.SHEET || BodyType.WIRE)), "MaxNumberOfPicks" : 1 }
                definition.tensionInput is Query;

                annotation { "Name" : "Reverse adjustment", "UIHint" : ["OPPOSITE_DIRECTION"] }
                definition.reverseAdjustment is boolean;

                annotation { "Name" : "Number of positions", "Description" : "Includes the nominal motor position." }
                isInteger(definition.positionCount, INDEXED_POSITION_COUNT);

                annotation { "Name" : "Offset per position" }
                isLength(definition.positionStep, INDEXED_POSITION_STEP);

                annotation { "Name" : "Clocking per position", "Description" : "Rotate each successive bolt pattern around its shifted shaft center." }
                isAngle(definition.clockStep, INDEXED_CLOCK_STEP);

                annotation { "Name" : "Bolts per position" }
                isInteger(definition.indexedBoltCount, INDEXED_BOLT_COUNT);
            }

            annotation { "Name" : "Skip holes" }
            definition.skipHoles is boolean;

            annotation { "Group Name" : "Skip holes", "Driving Parameter" : "skipHoles", "Collapsed By Default" : false }
            {
                if (definition.skipHoles)
                {
                    annotation { "Name" : "Holes to skip", "Item name" : "hole", "Item label template" : "#index", "Show labels only" : true,
                                "UIHint" : [UIHint.INITIAL_FOCUS, UIHint.PREVENT_ARRAY_REORDER, UIHint.ALLOW_ARRAY_FOCUS] }
                    definition.skippedHoles is array;

                    for (var hole in definition.skippedHoles)
                    {
                        annotation { "Name" : "Index" }
                        isInteger(hole.index, HOLE_INDEX_BOUNDS);
                    }
                }
            }
        }

        if (showBlockMotor(definition))
        {
            autoAssemblyBodyPredicate(definition);
        }

        annotation { "Group Name" : "Other options", "Collapsed By Default" : true }
        {
            simplificationPredicate(definition);
        }
    }
    {
        const face = getMotorFace(definition);

        // The start offset is along the location's own normal, whichever way the motor faces
        var plane = applyStartOffset(context, definition, getLocationPlane(context, definition));
        addStartOffsetManipulator(context, id, definition, plane);
        plane = applyAngleReference(context, definition, plane);
        plane = applyAxisOrientation(definition, plane);
        const positions = holePositions(face);
        // Outside the holes, so its handle isn't on one
        addAngleOffsetManipulator(context, id, definition, plane, 1.5 * max(mapArray(positions, position => norm(position))));
        plane = applyAngleOffset(definition, plane);

        if (definition.skipHoles)
        {
            addSkippedHolesManipulator(context, id, definition, plane, positions);
            if (any(definition.skippedHoles, hole => hole.index > size(positions)))
            {
                reportFeatureInfo(context, id, "The " ~ face.partName ~ " has " ~ size(positions) ~ " holes, so holes to skip past " ~ size(positions) ~ " are ignored.");
            }
        }

        const hasScope = !isQueryEmpty(context, definition.scope);
        // Simplified, a block motor is left out where a part to cut carries the declaration; alone, it's all there is
        const buildBlock = showBlockMotor(definition) && definition.autoAssemblyBody && !(hasScope && isSimplified(context, definition));
        if (buildBlock && !hasBlockModel(face))
        {
            // Has block model is stale: the motor was changed some way other than in the dialog
            throw regenError("There's no block model of the " ~ face.partName ~ ".", ["autoAssemblyBody"]);
        }

        const declaration = face.product == undefined ? undefined :
            autoAssemblyDeclaration(isMotor(definition) ? AutoAssemblyKind.MOTOR : AutoAssemblyKind.GEARBOX, face.product as Product, {
                    "screw" : face.screw,
                    "pilotDiameter" : face.pilotDiameter
                });
        const connector = faceConnector(plane);

        if (!hasScope)
        {
            // A block motor alone needs nothing to cut
            if (!buildBlock || (definition.indexedMount ?? false))
            {
                throw regenError(ErrorStringEnum.HOLE_EMPTY_SCOPE, ["scope"]);
            }
        }
        else
        {
            cutMountingFace(context, id + "cut", definition, face, plane, keptHolePositions(definition, positions));
            if (declaration != undefined)
            {
                declarePart(context, id + "face", {
                            "owner" : partBehind(context, definition.scope, plane),
                            "coordSystem" : connector,
                            "connector" : "face",
                            "declaration" : declaration
                        });
            }
        }

        if (buildBlock)
        {
            buildBlockMotor(context, id + "block", face, plane, declaration);
        }

        const sketches = qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES);
        cleanup(context, id + "delete", qSubtraction(sketches, qCreatedBy(id + "cut" + "positionMarks", EntityType.BODY)));
    });

/**
 * A motor's or gearbox's mounting face, from `motorTables.gen.fs`'s tables, and for motors with block models, how to
 * build one.
 */
export type MotorFace typecheck canBeMotorFace;

/**
 * Holes are as the face's drawing shows them, looking at the face (its shaft toward you).
 *
 * @param value {{
 *      @field partName {string} : The motor's or gearbox's name.
 *      @field screw {string} : The mounting screws' size, as std's hole tables name it (`"#10"`, `"M3"`).
 *      @field boltCircleDiameter {ValueWithUnits} : @requiredif {`holePositions` isn't given.}
 *      @field holeAngles {array} : @requiredif {`holePositions` isn't given.} Each hole's angle on the bolt circle,
 *              counterclockwise from the right.
 *      @field holePositions {array} : @optional Each hole's position (right, up), for holes on several circles.
 *      @field pilotDiameter {ValueWithUnits} : The boss the face's hole must clear.
 *      @field blockMotor {string} : @optional The option of FRCDesign's Block Motor's Motor list which models the motor.
 *      @field blockAngle {ValueWithUnits} : @requiredif {`blockMotor` is given.} How far to turn FRCDesign's Block
 *              Motor (counterclockwise, looking at the face) to line it up with the holes.
 *      @field bodyDiameter {ValueWithUnits} : @optional For motors FRCDesign's Block Motor doesn't have, a block
 *              model of our own: a cylinder this wide,
 *      @field bodyLength {ValueWithUnits} : @requiredif {`bodyDiameter` is given.} this long behind the face,
 *      @field pilotHeight {ValueWithUnits} : @requiredif {`bodyDiameter` is given.} the pilot, this tall,
 *      @field shaftDiameter {ValueWithUnits} : @requiredif {`bodyDiameter` is given.} and a shaft this wide,
 *      @field shaftLength {ValueWithUnits} : @requiredif {`bodyDiameter` is given.} going this far past the face.
 *      @field product {Product} : @optional The library's motor or gearbox, which it's declared as for Auto Assembly.
 * }}
 */
export predicate canBeMotorFace(value)
{
    value is map;
    value.partName is string;
    value.screw is string;
    if (value.holePositions == undefined)
    {
        isLength(value.boltCircleDiameter);
        value.holeAngles is array;
        for (var angle in value.holeAngles)
        {
            isAngle(angle);
        }
    }
    else
    {
        value.holePositions is array;
        for (var position in value.holePositions)
        {
            is2dPoint(position);
        }
    }
    isLength(value.pilotDiameter);
    value.product == undefined || canBeProduct(value.product);
    if (value.blockMotor != undefined)
    {
        value.blockMotor is string;
        isAngle(value.blockAngle);
    }
}

/**
 * Whether a face's motor has a block model.
 */
export function hasBlockModel(face is MotorFace) returns boolean
{
    return face.blockMotor != undefined || face.bodyDiameter != undefined;
}

/**
 * Has block model: whether the chosen motor (not gearbox) has a block model.
 */
function motorHasBlockModel(definition is map) returns boolean
{
    return isMotor(definition) && hasBlockModel(getMotorFace(definition));
}

function getMotorFace(definition is map) returns MotorFace
{
    if (isMotor(definition))
    {
        if (isFrc(definition))
        {
            return getLookupTable(frcMotorTable, definition.frcMotor) as MotorFace;
        }
        return getLookupTable(ftcMotorTable, definition.ftcMotor) as MotorFace;
    }
    if (isFrc(definition))
    {
        return getLookupTable(frcGearboxTable, definition.frcGearbox) as MotorFace;
    }
    return getLookupTable(ftcGearboxTable, definition.ftcGearbox) as MotorFace;
}

/**
 * Where each of a face's holes is, on its plane. The plane's normal points behind the face (toward the motor's body),
 * so looking at the face, its x axis points left.
 */
export function holePositions(face is MotorFace) returns array
{
    const drawn = face.holePositions ?? mapArray(face.holeAngles, function(angle is ValueWithUnits) returns Vector
            {
                return vector(cos(angle), sin(angle)) * face.boltCircleDiameter / 2;
            });
    return mapArray(drawn, position => vector(-position[0], position[1]));
}

/**
 * The holes to skip, as indices into the face's holes (Holes to skip counts from 1), leaving out those past the last
 * hole.
 */
export function skippedHoleIndices(definition is map, holeCount is number) returns array
{
    if (!definition.skipHoles)
    {
        return [];
    }
    var indices = [];
    for (var hole in definition.skippedHoles)
    {
        if (hole.index <= holeCount && !isIn(hole.index - 1, indices))
        {
            indices = append(indices, hole.index - 1);
        }
    }
    return indices;
}

/**
 * The positions of the holes which aren't skipped.
 */
export function keptHolePositions(definition is map, positions is array) returns array
{
    const skipped = skippedHoleIndices(definition, size(positions));
    var kept = [];
    for (var i, position in positions)
    {
        if (!isIn(i, skipped))
        {
            kept = append(kept, position);
        }
    }
    return kept;
}

const SKIPPED_HOLES_MANIPULATOR = "skippedHoles";

/**
 * A point on each hole, which toggles whether it's skipped, as std's patterns' Skip instances do.
 */
function addSkippedHolesManipulator(context is Context, id is Id, definition is map, plane is Plane, positions is array)
{
    addManipulators(context, id, {
                (SKIPPED_HOLES_MANIPULATOR) : togglePointsManipulator({
                        "points" : mapArray(positions, position => planeToWorld(plane, position)),
                        "selectedIndices" : skippedHoleIndices(definition, size(positions)),
                        "suppressedIndices" : []
                    })
            });
}

export function robotMotorManipulatorChange(context is Context, definition is map, newManipulators is map) returns map
{
    const points = newManipulators[SKIPPED_HOLES_MANIPULATOR];
    if (points != undefined)
    {
        definition.skippedHoles = mapArray(points.selectedIndices, index => { "index" : index + 1 });
    }
    definition = startOffsetManipulatorChange(definition, newManipulators);
    return angleOffsetManipulatorChange(definition, newManipulators);
}

export function robotMotorEditLogic(context is Context, id is Id, oldDefinition is map, definition is map,
    isCreating is boolean, specifiedParameters is map, hiddenBodies is Query) returns map
{
    definition.hasBlockModel = motorHasBlockModel(definition);
    return mountingEditLogic(context, id, oldDefinition, definition, specifiedParameters, hiddenBodies);
}

/**
 * Cuts the face's holes into the merge scope: its pilot's at the center, and its screws' at `positions`, through the
 * parts behind `plane` (against its normal).
 */
function cutMountingFace(context is Context, id is Id, definition is map, face is MotorFace, plane is Plane, positions is array)
{
    const bounds = evBox3d(context, { "topology" : definition.scope, "cSys" : coordSystem(plane), "tight" : false });
    const depth = -bounds.minCorner[2];
    if (!tolerantGreaterThan(depth, 0 * meter))
    {
        throw regenError("The parts to cut aren't behind the sketch point. Flip the primary axis.", ["oppositeDirection", "scope"], definition.scope);
    }

    const pilotDiameter = face.pilotDiameter + boreFitClearance(definition, face.pilotDiameter);
    const screwDiameter = fastenerHoleDiameter(definition, face.screw);
    var pilotTravel = vector(0, 0) * meter;
    var layout;
    if (definition.indexedMount ?? false)
    {
        layout = indexedBoltLayout(positions, indexedDirection(context, definition, plane, plane.origin), definition,
            screwDiameter / 2, pilotDiameter / 2);
        pilotTravel = layout.pilotTravel;
    }

    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : plane });
    sketchIndexedPilot(sketch, pilotTravel, pilotDiameter / 2);
    const holes = layout == undefined ? mapArrayIndices(positions, function(i)
        {
            return { "center" : positions[i], "holeIndex" : i };
        }) : layout.holes;
    for (var hole in holes)
    {
        skCircle(sketch, "hole" ~ hole.holeIndex, { "center" : hole.center, "radius" : screwDiameter / 2 });
    }
    skSolve(sketch);

    opExtrude(context, id + "tools", {
                "entities" : qSketchRegion(id + "sketch"),
                "direction" : -plane.normal,
                "endBound" : BoundingType.BLIND,
                "endDepth" : depth
            });

    const tools = qCreatedBy(id + "tools", EntityType.BODY);
    try
    {
        opBoolean(context, id + "cut", {
                    "tools" : tools,
                    "targets" : definition.scope,
                    "operationType" : BooleanOperationType.SUBTRACTION
                });
    }
    catch
    {
        // A failed boolean changes nothing, so the holes are still there to show
        throw regenError("Failed to cut the mounting holes.", ["scope"], tools);
    }
    if (layout != undefined)
    {
        sketchIndexedPositionMarks(context, id + "positionMarks", plane, layout.holes, screwDiameter / 2);
        const skipped = size(positions) * definition.positionCount - size(layout.holes);
        if (skipped > 0)
        {
            reportFeatureInfo(context, id, "Omitted " ~ skipped ~ " bolt holes to keep the selected count and spacing.");
        }
    }
}

function indexedBoltLayout(positions is array, direction is Vector, definition is map,
    screwRadius is ValueWithUnits, pilotRadius is ValueWithUnits) returns map
{
    const travel = (definition.positionCount - 1) * definition.positionStep;
    const diameter = 2 * screwRadius;
    const boltCount = definition.indexedBoltCount ?? 3;
    var groups = [];
    var thresholds = {};
    for (var station = 0; station < definition.positionCount; station += 1)
    {
        const angle = station * definition.clockStep;
        const shift = station * definition.positionStep * direction;
        var candidates = [];
        for (var bolt, nominal in positions)
        {
            const center = shift + vector(cos(angle) * nominal[0] - sin(angle) * nominal[1],
                                       sin(angle) * nominal[0] + cos(angle) * nominal[1]);
            const along = max(0 * meter, min(travel, dot(center, direction)));
            if (tolerantGreaterThan(norm(center - along * direction), screwRadius + pilotRadius))
            {
                candidates = append(candidates, { "center" : center, "station" : station,
                            "holeIndex" : station * size(positions) + bolt });
            }
        }
        const choices = indexedBoltChoices(candidates, boltCount, diameter);
        if (choices == [])
        {
            throw regenError("Position " ~ (station + 1) ~ " cannot fit " ~ boltCount ~ " clear bolts. Change the spacing or clocking, restore skipped bolts, or select two bolts per position.",
                ["positionStep", "clockStep", "indexedBoltCount"]);
        }
        groups = append(groups, choices);
        for (var choice in choices)
        {
            thresholds[choice.spacing] = true;
        }
    }

    const budget = new box(8000);
    var holes = chooseIndexedBolts(groups, 0, [], diameter, 0, budget);
    if (holes == undefined)
    {
        const detail = budget[] <= 0 ? "The layout search could not find " : "The layout cannot fit ";
        throw regenError(detail ~ boltCount ~ " clear bolts at every position. Try fewer positions, different clocking, or two bolts per position.",
            ["positionCount", "positionStep", "clockStep", "indexedBoltCount"]);
    }

    // Maximize the shortest distance between two bolts within any position.
    var spacings = [];
    for (var threshold in thresholds)
    {
        spacings = append(spacings, threshold.key);
    }
    var low = 0;
    var high = size(spacings) - 1;
    while (low <= high && budget[] > 0)
    {
        const mid = floor((low + high) / 2);
        const trial = chooseIndexedBolts(groups, 0, [], diameter, spacings[mid], budget);
        if (trial == undefined)
        {
            high = mid - 1;
        }
        else
        {
            holes = trial;
            low = mid + 1;
        }
    }
    return { "holes" : holes, "pilotTravel" : travel * direction };
}

function indexedBoltChoices(candidates is array, boltCount is number, diameter is ValueWithUnits) returns array
{
    var ranked = {};
    for (var i, first in candidates)
    {
        for (var j = i + 1; j < size(candidates); j += 1)
        {
            const second = candidates[j];
            const distance = norm(first.center - second.center);
            if (!tolerantGreaterThan(distance, diameter))
            {
                continue;
            }
            if (boltCount == 2)
            {
                const spacing = distance / meter;
                ranked[[-spacing, -spacing, i, j, 0]] = { "spacing" : spacing, "holes" : [first, second] };
                continue;
            }
            for (var k = j + 1; k < size(candidates); k += 1)
            {
                const third = candidates[k];
                const toFirst = norm(first.center - third.center);
                const toSecond = norm(second.center - third.center);
                if (tolerantGreaterThan(min(toFirst, toSecond), diameter))
                {
                    const spacing = min(distance, min(toFirst, toSecond)) / meter;
                    const total = (distance + toFirst + toSecond) / meter;
                    ranked[[-spacing, -total, i, j, k]] = { "spacing" : spacing, "holes" : [first, second, third] };
                }
            }
        }
    }
    var choices = [];
    for (var entry in ranked)
    {
        choices = append(choices, entry.value);
    }
    return choices;
}

function chooseIndexedBolts(groups is array, station is number, chosen is array, diameter is ValueWithUnits,
    minimumSpacing is number, budget is box)
{
    if (station == size(groups))
    {
        return chosen;
    }
    for (var choice in groups[station])
    {
        if (choice.spacing < minimumSpacing || budget[] <= 0)
        {
            break;
        }
        budget[] -= 1;
        var clear = true;
        for (var candidate in choice.holes)
        {
            for (var hole in chosen)
            {
                if (tolerantLessThanOrEqual(norm(candidate.center - hole.center), diameter))
                {
                    clear = false;
                    break;
                }
            }
            if (!clear)
            {
                break;
            }
        }
        if (clear)
        {
            const solution = chooseIndexedBolts(groups, station + 1, concatenateArrays([chosen, choice.holes]),
                diameter, minimumSpacing, budget);
            if (solution != undefined)
            {
                return solution;
            }
        }
    }
    return undefined;
}

// Each mark uses one tick per position number, placed just outside its bolt circle.
function sketchIndexedPositionMarks(context is Context, id is Id, plane is Plane, holes is array, radius is ValueWithUnits)
{
    const sketch = newSketchOnPlane(context, id, { "sketchPlane" : plane });
    for (var hole in holes)
    {
        const outward = normalize(hole.center);
        const lateral = vector(-outward[1], outward[0]);
        const spacing = radius / max(3, hole.station);
        for (var tick = 0; tick <= hole.station; tick += 1)
        {
            const start = hole.center + 1.35 * radius * outward + (tick - hole.station / 2) * spacing * lateral;
            skLineSegment(sketch, "mark" ~ hole.holeIndex ~ "_" ~ tick, {
                        "start" : start, "end" : start + 0.45 * radius * outward
                    });
        }
    }
    skSolve(sketch);
}

function sketchIndexedPilot(sketch is Sketch, travel is Vector, radius is ValueWithUnits)
{
    const origin = vector(0, 0) * meter;
    if (tolerantEqualsZero(norm(travel)))
    {
        skCircle(sketch, "pilot", { "center" : origin, "radius" : radius });
        return;
    }
    const axis = normalize(travel);
    const side = radius * vector(-axis[1], axis[0]);
    skLineSegment(sketch, "pilotSideA", { "start" : side, "end" : travel + side });
    skArc(sketch, "pilotEnd", { "start" : travel + side, "mid" : travel + radius * axis, "end" : travel - side });
    skLineSegment(sketch, "pilotSideB", { "start" : travel - side, "end" : -side });
    skArc(sketch, "pilotStart", { "start" : -side, "mid" : -radius * axis, "end" : side });
}

function indexedDirection(context is Context, definition is map, mountPlane is Plane, pivot is Vector) returns Vector
{
    const input = verifyNonemptyQuery(context, definition, "tensionInput", "Select a Robot belt or a straight tension sketch line.")[0];
    var axis;
    if (!isQueryEmpty(context, qGeometry(qEntityFilter(input, EntityType.EDGE), GeometryType.LINE)))
    {
        axis = evEdgeTangentLine(context, { "edge" : input, "parameter" : 0.5 }).direction;
    }
    else
    {
        // Robot belt and Robot tensioner share the robotLoop attribute.
        const loop = getAttribute(context, { "entity" : input, "name" : "robotLoop" });
        if (loop == undefined || loop.coordSystem.coordSystem == undefined)
        {
            throw regenError("Select a modeled Robot belt or a straight tension sketch line.", ["tensionInput"], input);
        }
        if (size(loop.circles) != 2)
        {
            throw regenError("For a belt with more than two pulleys, select a straight tension sketch line.", ["tensionInput"], input);
        }
        const beltPlane = plane(loop.coordSystem.coordSystem);
        const first = planeToWorld(beltPlane, loop.circles[0].location);
        const second = planeToWorld(beltPlane, loop.circles[1].location);
        const motorAtFirst = norm(pivot - first) <= norm(pivot - second);
        axis = normalize(motorAtFirst ? first - second : second - first);
    }
    const local = vector(dot(axis, mountPlane.x), dot(axis, cross(mountPlane.normal, mountPlane.x)));
    if (tolerantEqualsZero(norm(local)))
    {
        throw regenError("The adjustment direction must have a component along the mounting face.", ["tensionInput"], input);
    }
    return normalize(local) * ((definition.reverseAdjustment ?? false) ? -1 : 1);
}

/**
 * The `face` connector of the motor's convention: the face's center, its z axis into the motor (the plane's normal), and
 * its x axis to the right of the face as its drawing shows it.
 */
export function faceConnector(plane is Plane) returns CoordSystem
{
    return coordSystem(plane.origin, -plane.x, plane.normal);
}

/**
 * Builds a block model of a motor on `plane`, its body behind the face (along the plane's normal), and its pilot and
 * shaft in front, as one part, with a mate connector on its face: FRCDesign's Block Motor, or for motors it doesn't
 * have, a model of our own. Declared, it's the motor's Auto Assembly body; otherwise it's named for the motor.
 */
function buildBlockMotor(context is Context, id is Id, face is MotorFace, plane is Plane, declaration)
{
    if (face.blockMotor != undefined)
    {
        deriveBlockMotor(context, id + "derive", face, plane);
    }
    else
    {
        fCylinder(context, id + "body", {
                    "bottomCenter" : plane.origin,
                    "topCenter" : plane.origin + plane.normal * face.bodyLength,
                    "radius" : face.bodyDiameter / 2
                });
        fCylinder(context, id + "pilot", {
                    "bottomCenter" : plane.origin,
                    "topCenter" : plane.origin - plane.normal * face.pilotHeight,
                    "radius" : face.pilotDiameter / 2
                });
        fCylinder(context, id + "shaft", {
                    "bottomCenter" : plane.origin,
                    "topCenter" : plane.origin - plane.normal * face.shaftLength,
                    "radius" : face.shaftDiameter / 2
                });
        opBoolean(context, id + "union", {
                    "tools" : qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID),
                    "operationType" : BooleanOperationType.UNION
                });
    }

    const motor = qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID)->qNthElement(0);
    if (declaration != undefined)
    {
        makeAutoAssemblyBody(context, id + "autoAssemblyBody", {
                    "body" : motor,
                    "connectors" : { "face" : faceConnector(plane) },
                    "declaration" : declaration
                });
        return;
    }
    setProperty(context, { "entities" : motor, "propertyType" : PropertyType.NAME, "value" : face.partName });
    if (face.blockMotor == undefined)
    {
        setProperty(context, { "entities" : motor, "propertyType" : PropertyType.APPEARANCE, "value" : BLACK });
    }

    opMateConnector(context, id + "mateConnector", {
                "coordSystem" : coordSystem(plane),
                "owner" : motor
            });
}

/** FRCDesign's Block Motor's Motor list, by its FeatureScript id. */
const BLOCK_MOTOR_LIST = "List_SctRc1by7v7Fbg";

/**
 * Brings in FRCDesign's Block Motor, configured as `face.blockMotor`, without its pinion, spacer, or Powerpole board.
 * Its face is on its Top plane, its shaft pointing up (+z), so it's placed with its z axis against `plane`'s normal,
 * and turned `face.blockAngle`.
 */
function deriveBlockMotor(context is Context, id is Id, face is MotorFace, plane is Plane)
{
    // Looking at the face, the plane's x axis points left, and the Block Motor's (from its shaft's side) right
    const placement = coordSystem(plane.origin, -plane.x, -plane.normal);
    const instantiator = newInstantiator(id);
    addInstance(instantiator, BlockMotor::build, {
                "configuration" : {
                    (BLOCK_MOTOR_LIST) : blockMotorOption(face.blockMotor),
                    "Has_Pinion" : false,
                    "Has_spacer" : false,
                    "Has_Powerpole_Board" : false
                },
                "transform" : toWorld(placement) * rotationAround(Z_AXIS, face.blockAngle),
                "name" : "motor"
            });
    try
    {
        instantiate(context, instantiator);
    }
    catch
    {
        throw regenError("Failed to bring in FRCDesign's Block Motor.", ["autoAssemblyBody"]);
    }
}

/**
 * An option of FRCDesign's Block Motor's Motor list, by its id.
 */
function blockMotorOption(option is string)
{
    return {
                "Kraken_X60" : BlockMotor::List_SctRc1by7v7Fbg_conf.Kraken_X60,
                "Kraken_X44" : BlockMotor::List_SctRc1by7v7Fbg_conf.Kraken_X44,
                "NEO_Vortex" : BlockMotor::List_SctRc1by7v7Fbg_conf.NEO_Vortex,
                "Copy_of_NEO_Vortex" : BlockMotor::List_SctRc1by7v7Fbg_conf.Copy_of_NEO_Vortex,
                "Copy_of_NEO_V1_1" : BlockMotor::List_SctRc1by7v7Fbg_conf.Copy_of_NEO_V1_1,
                "KrakenX60" : BlockMotor::List_SctRc1by7v7Fbg_conf.KrakenX60,
                "Falcon_500_V3" : BlockMotor::List_SctRc1by7v7Fbg_conf.Falcon_500_V3,
                "NEO_V1_1" : BlockMotor::List_SctRc1by7v7Fbg_conf.NEO_V1_1,
                "NEO_V1_0" : BlockMotor::List_SctRc1by7v7Fbg_conf.NEO_V1_0,
                "NEO_550" : BlockMotor::List_SctRc1by7v7Fbg_conf.NEO_550
            }[option];
}
