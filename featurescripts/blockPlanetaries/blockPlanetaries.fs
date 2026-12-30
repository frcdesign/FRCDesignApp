FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "blockMotors/blockMotor.fs", version : "");
import(path : "core/coreUtils.fs", version : "");
import(path : "core/robotFeature.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "core/tappedHole.fs", version : "");
// Also exports the enums used as parameter types
export import(path : "blockPlanetaries/blockPlanetaryTables.gen.fs", version : "");
export import(path : "motors/libraryMotorTables.gen.fs", version : "");

// Marks the seams between stages and the bores: a cut deep enough to draw an edge
const MARK = 0.01 * inch;
const HEX_ACROSS_FLATS = 0.5 * inch;

// MAXPlanetary, from its axis. Its outline is the same turned half way round, so this is half its corners.
const MAX_HALF_OUTLINE = [
        vector(1, -0.5603) * inch,
        vector(1, 0.66) * inch,
        vector(0.66, 1) * inch,
        vector(-1.1272, 1) * inch,
        vector(-1.21875, 0.9085) * inch,
        vector(-1.21875, 0.779) * inch
    ];
const MAX_HALF_WIDTH = 1 * inch;
const MAX_STAGE_HEIGHT = 0.5 * inch;
const MAX_HOLE_SPACING = 0.5 * inch;
const MAX_INPUT_HOLE_HEIGHT = 0.25 * inch;
const MAX_INPUT_HOLE_DEPTH = 0.5 * inch;
const MAX_OUTPUT_HEIGHT = 0.75 * inch;
const MAX_OUTPUT_HOLE_HEIGHT = 0.5 * inch;
const MAX_OUTPUT_HOLE_DEPTH = 0.4736 * inch;
const MAX_FACE_HOLE_RADIUS = 1 * inch;
const MAX_FACE_HOLE_ANGLES = [0, 45, 180, 225];
const MAX_FACE_HOLE_DEPTH = 0.5936 * inch;
// The output block's ears, round its two outer mounting holes, their tops sloping down from the block
const MAX_EAR = { "width" : 0.1875 * inch, "baseLength" : 0.5 * inch, "tipLength" : 0.125 * inch, "tipHeight" : 0.6025 * inch };
// The MAX 90 Degree Gearbox, its output across Y
const MAX_90 = {
        "width" : 2.5 * inch,
        "height" : 2.5 * inch,
        "chamfer" : 0.5 * inch,
        "outputDepth" : 1.25 * inch,
        "holeRadius" : 1 * inch,
        "holeDepth" : 0.1969 * inch,
        "upperHoleDepth" : 0.3973 * inch
    };

// PlanetaryX, from its axis
const PX_HALF_WIDTH = 1 * inch;
const PX_HALF_LENGTH = 1.25 * inch;
const PX_CORNER_RADIUS = 0.15625 * inch;
const PX_BLOCK_HEIGHT = 0.75 * inch;
const PX_HOLE_SPACING = 0.5 * inch;
const PX_INPUT_FACE_HOLES = { "length" : 1 * inch, "depth" : 0.34375 * inch };
// Each side's holes: how far below the block's top, and how deep
const PX_INPUT_HOLES = { "end" : { "drop" : 0.5 * inch, "depth" : 0.3125 * inch },
        "side" : { "drop" : 0.5 * inch, "depth" : 0.25 * inch },
        "middle" : { "drop" : 0.25 * inch, "depth" : 0.25 * inch } };
const PX_OUTPUT_HOLES = { "end" : { "drop" : 0.25 * inch, "depth" : 0.45 * inch },
        "side" : { "drop" : 0.25 * inch, "depth" : 0.4053 * inch },
        "middle" : { "drop" : 0.25 * inch, "depth" : 0.2717 * inch } };
const PX_OUTPUT_FACE_HOLES = { "radius" : 1 * inch, "angles" : [45, 90, 135, 225, 270, 315], "depth" : 0.6875 * inch };
// The output's bearing bore, and the carrier in it with its hex and its ring of holes
const PX_OUTPUT_BORE = { "diameter" : 1.4567 * inch, "depth" : 0.0492 * inch };
const PX_CARRIER = {
        "diameter" : 1.077 * inch,
        "depth" : 0.01 * inch,
        "acrossFlats" : 0.502 * inch,
        "hexDepth" : 0.49 * inch,
        "holeDiameter" : 0.1181 * inch,
        "holeRadius" : 0.375 * inch,
        "holeDepth" : 0.365 * inch
    };
const PX_MALE_HEX_HEIGHT = 1.4961 * inch;
const PX_FEMALE_HEX_DEPTH = 0.5039 * inch;
// The 180 Degree Gearbox's plate, its motor folded back beside the stages
const PX_180 = {
        "thickness" : 0.25 * inch,
        "motorDistance" : 2.552 * inch,
        "motorBoreDiameter" : 0.752 * inch,
        "bossDiameter" : 1.225 * inch,
        "bossHeight" : 0.0625 * inch
    };

/**
 * FRCDesign's block MAXPlanetary, generated for FRCDesignApp: REV's planetary simplified to its outline, holes, input
 * kit and output, in a Part Studio whose configuration sets every parameter.
 *
 * Its axis is Z, its stages hang down from the XY plane and its input kit stands on it. It has a mate connector on its
 * output, pointing into the part, and one on its motor face, pointing out.
 */
annotation { "Feature Type Name" : "Block MAXPlanetary",
        "Feature Type Description" : "A simplified MAXPlanetary." ~ CREDIT }
export const blockMaxPlanetary = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Input kit", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.inputKit is MaxPlanetaryInput;

        annotation { "Name" : "Stages", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.stages is MaxPlanetaryStages;

        annotation { "Name" : "Output", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.output is MaxPlanetaryOutput;

        annotation { "Name" : "Motor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.motor is LibraryMotor;

        if (definition.motor == LibraryMotor.KRAKEN_X60 || definition.motor == LibraryMotor.KRAKEN_X44)
        {
            annotation { "Name" : "Wiring", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
            definition.wiring is MotorWiring;
        }
    }
    {
        const kit = MAX_INPUT_KITS[definition.inputKit];
        const stages = MAX_STAGE_COUNTS[definition.stages];
        const stagesBottom = -stages * MAX_STAGE_HEIGHT;
        const hasGearbox = definition.output == MaxPlanetaryOutput.MAX_90_DEGREE_GEARBOX;
        const housingBottom = hasGearbox ? stagesBottom : stagesBottom - MAX_OUTPUT_HEIGHT;

        // 1. The housing, with its input's adapter and its output's ears or gearbox joined on
        const drawHousing = function(sketch, name, inset)
            {
                drawPolygon(sketch, name, insetPolygon(maxOutline(), inset));
            };
        const body = extrudeUp(context, id + "housing", housingBottom, kit.height - housingBottom, sketch => drawHousing(sketch, "outline", 0 * inch));
        var inputTop = kit.height;
        if (kit.adapter != undefined)
        {
            const adapter = extrudeUp(context, id + "adapter", inputTop, kit.adapter.height, sketch => drawPolygon(sketch, "outline", adapterOutline(kit.adapter)));
            join(context, id + "joinAdapter", body, adapter);
            inputTop += kit.adapter.height;
        }
        if (hasGearbox)
        {
            join(context, id + "joinGearbox", body, extrudeMax90(context, id + "gearbox", stagesBottom));
        }
        else
        {
            join(context, id + "joinEars", body, extrudeMaxEars(context, id + "ears", housingBottom));
        }

        // 2. The seams between its input, stages and output
        for (var i = 0; i <= (hasGearbox ? stages - 1 : stages); i += 1)
        {
            cutSeam(context, id + ("seam" ~ i), body, -i * MAX_STAGE_HEIGHT, drawHousing);
        }

        // 3. Its input's bore and holes
        const xOffsets = [-MAX_HOLE_SPACING, 0 * inch, MAX_HOLE_SPACING];
        cutHoles(context, id + "inputBore", body, plane(vector(0 * inch, 0 * inch, inputTop), -Z_DIRECTION, X_DIRECTION),
            [vector(0, 0) * inch], kit.boreDiameter, MARK);
        if (kit.sideHoles)
        {
            cutBothSides(context, id + "inputHoles", body, Y_DIRECTION, MAX_HALF_WIDTH, MAX_INPUT_HOLE_HEIGHT, xOffsets, MAX_INPUT_HOLE_DEPTH);
        }

        // 4. Its output's bore and holes
        var mount;
        if (hasGearbox)
        {
            const outputHeight = stagesBottom - MAX_90.outputDepth;
            for (var side in [-1, 1])
            {
                const face = sidePlane(Y_DIRECTION * side, MAX_HALF_WIDTH, outputHeight);
                const sideId = id + ("gearboxSide" ~ (side == 1 ? "Back" : "Front"));
                cutHoles(context, sideId + "bore", body, face, [vector(0, 0) * inch], HEX_ACROSS_FLATS, MARK);
                tapHoles(context, sideId + "holes", body, face, circlePoints(MAX_90.holeRadius, [0, 180, 270]), MAX_90.holeDepth);
                tapHoles(context, sideId + "upperHole", body, face, circlePoints(MAX_90.holeRadius, [90]), side == 1 ? MAX_90.upperHoleDepth : MAX_90.holeDepth);
            }
            mount = coordSystem(vector(0 * inch, -MAX_HALF_WIDTH, outputHeight), X_DIRECTION, Y_DIRECTION);
        }
        else
        {
            const face = plane(vector(0 * inch, 0 * inch, housingBottom), Z_DIRECTION, X_DIRECTION);
            cutHoles(context, id + "outputBore", body, face, [vector(0, 0) * inch], HEX_ACROSS_FLATS, MARK);
            tapHoles(context, id + "faceHoles", body, face, circlePoints(MAX_FACE_HOLE_RADIUS, MAX_FACE_HOLE_ANGLES), MAX_FACE_HOLE_DEPTH);
            cutBothSides(context, id + "outputHoles", body, Y_DIRECTION, MAX_HALF_WIDTH, housingBottom + MAX_OUTPUT_HOLE_HEIGHT, xOffsets, MAX_OUTPUT_HOLE_DEPTH);
            mount = coordSystem(face);
        }
        const input = coordSystem(vector(0 * inch, 0 * inch, inputTop), X_DIRECTION, Z_DIRECTION);
        addMotor(context, id + "motor", body, definition, input);

        finish(context, id, body, {
                    "name" : "MAXPlanetary (Block)",
                    "vendor" : "REV Robotics",
                    "url" : "https://www.revrobotics.com/maxplanetary-system-kit/",
                    "mount" : mount,
                    "input" : input
                });
    });

/**
 * FRCDesign's block PlanetaryX, generated for FRCDesignApp: WCP's planetary simplified to its outline, holes, input and
 * output, in a Part Studio whose configuration sets every parameter.
 *
 * Its axis is Z, its input face on the XY plane and its output facing down. It has a mate connector on its output,
 * pointing into the part, and one on its input face, or the 180 Degree Gearbox's motor face, pointing out.
 */
annotation { "Feature Type Name" : "Block PlanetaryX",
        "Feature Type Description" : "A simplified PlanetaryX." ~ CREDIT }
export const blockPlanetaryX = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Input", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.input is PlanetaryXInput;

        annotation { "Name" : "Stages", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.stages is PlanetaryXStages;

        if (definition.input == PlanetaryXInput.MOTOR || definition.input == PlanetaryXInput.GEARBOX_180_DEGREE)
        {
            annotation { "Name" : "Motor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
            definition.motor is LibraryMotor;

            if (definition.motor == LibraryMotor.KRAKEN_X60)
            {
                annotation { "Name" : "Wiring", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
                definition.wiring is MotorWiring;
            }
        }
    }
    {
        const stages = PX_STAGE_COUNTS[definition.stages];
        const outputTop = -(stages + 1) * PX_BLOCK_HEIGHT;
        const bottom = outputTop - PX_BLOCK_HEIGHT;
        const hasGearbox = definition.input == PlanetaryXInput.GEARBOX_180_DEGREE;
        const top = hasGearbox ? PX_180.thickness : 0 * inch;

        // 1. The housing, with the gearbox's plate and boss, and the male hex, joined on
        const body = extrudeUp(context, id + "housing", bottom, top - bottom, sketch => drawPxOutline(sketch, "outline", 0 * inch));
        if (hasGearbox)
        {
            const plate = extrudeUp(context, id + "plate", 0 * inch, PX_180.thickness, sketch => drawPx180Plate(sketch));
            join(context, id + "joinPlate", body, plate);
            const boss = extrudeUp(context, id + "boss", top, PX_180.bossHeight, function(sketch)
                {
                    skCircle(sketch, "boss", { "center" : vector(0, 0) * inch, "radius" : PX_180.bossDiameter / 2 });
                });
            join(context, id + "joinBoss", body, boss);
        }
        if (hasGearbox || definition.input == PlanetaryXInput.HEX_MALE)
        {
            const hexBottom = hasGearbox ? top + PX_180.bossHeight : top;
            const hex = extrudeUp(context, id + "hex", hexBottom, PX_MALE_HEX_HEIGHT - hexBottom, sketch => drawPolygon(sketch, "hex", hexagon(HEX_ACROSS_FLATS)));
            join(context, id + "joinHex", body, hex);
        }

        // 2. The seams between its input, stages and output
        for (var i = 1; i <= stages + 1; i += 1)
        {
            cutSeam(context, id + ("seam" ~ i), body, -i * PX_BLOCK_HEIGHT, (sketch, name, inset) => drawPxOutline(sketch, name, inset));
        }

        // 3. Its input's holes, which the gearbox's plate or a motor covers on its face
        const inputFace = plane(WORLD_ORIGIN, -Z_DIRECTION, X_DIRECTION);
        const hasMotor = definition.input == PlanetaryXInput.MOTOR && definition.motor != LibraryMotor.NONE;
        if (!hasGearbox && !hasMotor)
        {
            const y = PX_INPUT_FACE_HOLES.length;
            tapHoles(context, id + "inputFaceHoles", body, inputFace,
                [vector(-PX_HOLE_SPACING, -y), vector(PX_HOLE_SPACING, -y), vector(PX_HOLE_SPACING, y), vector(-PX_HOLE_SPACING, y)],
                PX_INPUT_FACE_HOLES.depth);
        }
        if (definition.input == PlanetaryXInput.HEX_FEMALE)
        {
            cutInto(context, id + "femaleHex", body, inputFace, PX_FEMALE_HEX_DEPTH, sketch => drawPolygon(sketch, "hex", hexagon(HEX_ACROSS_FLATS)));
        }
        cutPxSideHoles(context, id + "inputHoles", body, 0 * inch, PX_INPUT_HOLES);

        // 4. Its output's bore, carrier and holes
        cutPxSideHoles(context, id + "outputHoles", body, outputTop, PX_OUTPUT_HOLES);
        cutPxOutput(context, id + "output", body, bottom);

        // The gearbox's motor hangs below its plate, its bump away from the stages
        const input = hasGearbox ? coordSystem(vector(-PX_180.motorDistance, 0 * inch, 0 * inch), -X_DIRECTION, -Z_DIRECTION) :
            coordSystem(WORLD_ORIGIN, X_DIRECTION, Z_DIRECTION);
        if (hasGearbox || definition.input == PlanetaryXInput.MOTOR)
        {
            addMotor(context, id + "motor", body, definition, input);
        }

        finish(context, id, body, {
                    "name" : "PlanetaryX (Block)",
                    "vendor" : "West Coast Products",
                    "url" : "https://wcproducts.com/products/wcp-planetaryx",
                    "mount" : coordSystem(vector(0 * inch, 0 * inch, bottom), X_DIRECTION, Z_DIRECTION),
                    "input" : hasGearbox ? coordSystem(input.origin, X_DIRECTION, input.zAxis) : input
                });
    });

// MAXPlanetary

/** MAXPlanetary's outline about its axis, counter-clockwise. */
export function maxOutline() returns array
{
    return concatenateArrays([MAX_HALF_OUTLINE, mapArray(MAX_HALF_OUTLINE, point => -point)]);
}

/** An input kit's adapter plate's outline about its axis, counter-clockwise. */
export function adapterOutline(adapter is map) returns array
{
    const x = adapter.width / 2;
    const y = adapter.length / 2;
    if (adapter.cornerWidth == 0 * inch)
    {
        return [vector(x, -y), vector(x, y), vector(-x, y), vector(-x, -y)];
    }
    const innerX = x - adapter.cornerWidth;
    const innerY = y - adapter.cornerLength;
    const half = [vector(x, -innerY), vector(x, innerY), vector(innerX, y), vector(-innerX, y)];
    return concatenateArrays([half, mapArray(half, point => -point)]);
}

function extrudeMaxEars(context is Context, id is Id, bottom is ValueWithUnits) returns Query
{
    const tip = MAX_HALF_WIDTH + MAX_EAR.width;
    const half = [
            vector(MAX_HALF_WIDTH, -MAX_EAR.baseLength / 2),
            vector(tip, -MAX_EAR.tipLength / 2),
            vector(tip, MAX_EAR.tipLength / 2),
            vector(MAX_HALF_WIDTH, MAX_EAR.baseLength / 2)
        ];
    const ears = extrudeUp(context, id + "extrude", bottom, MAX_OUTPUT_HEIGHT, function(sketch)
        {
            drawPolygon(sketch, "outline", concatenateArrays([half, mapArray(half, point => -point)]));
        });
    const front = plane(vector(0 * inch, -MAX_EAR.baseLength / 2, bottom), Y_DIRECTION, X_DIRECTION);
    // This plane's Y points down
    cutInto(context, id + "slopes", ears, front, MAX_EAR.baseLength, function(sketch)
        {
            for (var side in [-1, 1])
            {
                drawPolygon(sketch, side == 1 ? "right" : "left", [
                            vector(side * MAX_HALF_WIDTH, -MAX_OUTPUT_HEIGHT),
                            vector(side * tip, -MAX_EAR.tipHeight),
                            vector(side * tip, -MAX_OUTPUT_HEIGHT)
                        ]);
            }
        });
    return ears;
}

function extrudeMax90(context is Context, id is Id, top is ValueWithUnits) returns Query
{
    const x = MAX_90.width / 2;
    const bottom = top - MAX_90.height;
    // Its profile across its output, drawn on its front
    const front = plane(vector(0 * inch, -MAX_HALF_WIDTH, 0 * inch), -Y_DIRECTION, X_DIRECTION);
    return extrudeFrom(context, id, front, -front.normal, 2 * MAX_HALF_WIDTH, function(sketch)
        {
            drawPolygon(sketch, "profile", [
                        vector(-x + MAX_90.chamfer, bottom),
                        vector(x - MAX_90.chamfer, bottom),
                        vector(x, bottom + MAX_90.chamfer),
                        vector(x, top),
                        vector(-x, top),
                        vector(-x, bottom + MAX_90.chamfer)
                    ]);
        });
}

// PlanetaryX

function drawPxOutline(sketch is Sketch, name is string, inset is ValueWithUnits)
{
    const x = PX_HALF_WIDTH - inset;
    const y = PX_HALF_LENGTH - inset;
    const radius = PX_CORNER_RADIUS - inset;
    const right = vector(x - radius, 0 * inch);
    const up = vector(0 * inch, y - radius);
    drawRounded(sketch, name, [
                { "center" : right + up, "start" : 0 * degree, "end" : 90 * degree, "radius" : radius },
                { "center" : -right + up, "start" : 90 * degree, "end" : 180 * degree, "radius" : radius },
                { "center" : -right - up, "start" : 180 * degree, "end" : 270 * degree, "radius" : radius },
                { "center" : right - up, "start" : 270 * degree, "end" : 360 * degree, "radius" : radius }
            ]);
}

// Square with the housing at one end, and round about the motor's bore at the other
function drawPx180Plate(sketch is Sketch)
{
    const right = vector(PX_HALF_WIDTH - PX_CORNER_RADIUS, 0 * inch);
    const up = vector(0 * inch, PX_HALF_LENGTH - PX_CORNER_RADIUS);
    const motor = vector(-PX_180.motorDistance, 0 * inch);
    drawRounded(sketch, "outline", [
                { "center" : right + up, "start" : 0 * degree, "end" : 90 * degree, "radius" : PX_CORNER_RADIUS },
                { "center" : motor, "start" : 90 * degree, "end" : 270 * degree, "radius" : PX_HALF_LENGTH },
                { "center" : right - up, "start" : 270 * degree, "end" : 360 * degree, "radius" : PX_CORNER_RADIUS }
            ]);
    skCircle(sketch, "motorBore", { "center" : motor, "radius" : PX_180.motorBoreDiameter / 2 });
}

// The holes in the sides of the block whose top is at `top`: two in each end, and three in each long side
function cutPxSideHoles(context is Context, id is Id, body is Query, top is ValueWithUnits, holes is map)
{
    const pair = [-PX_HOLE_SPACING, PX_HOLE_SPACING];
    cutBothSides(context, id + "end", body, Y_DIRECTION, PX_HALF_LENGTH, top - holes.end.drop, pair, holes.end.depth);
    cutBothSides(context, id + "side", body, X_DIRECTION, PX_HALF_WIDTH, top - holes.side.drop, pair, holes.side.depth);
    cutBothSides(context, id + "middle", body, X_DIRECTION, PX_HALF_WIDTH, top - holes.middle.drop, [0 * inch], holes.middle.depth);
}

function cutPxOutput(context is Context, id is Id, body is Query, bottom is ValueWithUnits)
{
    const face = plane(vector(0 * inch, 0 * inch, bottom), Z_DIRECTION, X_DIRECTION);
    const center = vector(0, 0) * inch;
    tapHoles(context, id + "faceHoles", body, face, circlePoints(PX_OUTPUT_FACE_HOLES.radius, PX_OUTPUT_FACE_HOLES.angles), PX_OUTPUT_FACE_HOLES.depth);
    cutInto(context, id + "bore", body, face, PX_OUTPUT_BORE.depth, function(sketch)
        {
            skCircle(sketch, "bore", { "center" : center, "radius" : PX_OUTPUT_BORE.diameter / 2 });
            skCircle(sketch, "carrier", { "center" : center, "radius" : PX_CARRIER.diameter / 2 });
        });
    cutHoles(context, id + "carrier", body, face, [center], PX_CARRIER.diameter, PX_CARRIER.depth);
    const carrierFace = plane(face.origin + Z_DIRECTION * PX_CARRIER.depth, Z_DIRECTION, X_DIRECTION);
    cutInto(context, id + "hex", body, carrierFace, PX_CARRIER.hexDepth, sketch => drawPolygon(sketch, "hex", hexagon(PX_CARRIER.acrossFlats)));
    cutHoles(context, id + "carrierHoles", body, carrierFace, circlePoints(PX_CARRIER.holeRadius, [30, 90, 150, 210, 270, 330]),
        PX_CARRIER.holeDiameter, PX_CARRIER.holeDepth);
}

// Shapes

/** A hexagon about the origin, corners along X, counter-clockwise. */
export function hexagon(acrossFlats is ValueWithUnits) returns array
{
    return circlePoints(acrossFlats / sqrt(3), [0, 60, 120, 180, 240, 300]);
}

/** The points at `angles`, in degrees, round a circle about the origin. */
export function circlePoints(radius is ValueWithUnits, angles is array) returns array
{
    return mapArray(angles, angle => radius * vector(cos(angle * degree), sin(angle * degree)));
}

/** The counter-clockwise polygon `points` with each of its sides moved inward by `distance`. */
export function insetPolygon(points is array, distance is ValueWithUnits) returns array
{
    const count = size(points);
    var inset = [];
    for (var i, point in points)
    {
        const before = inwardNormal(points[(i + count - 1) % count], point);
        const after = inwardNormal(point, points[(i + 1) % count]);
        inset = append(inset, point + distance * (before + after) / (1 + dot(before, after)));
    }
    return inset;
}

function inwardNormal(start is Vector, end is Vector) returns Vector
{
    const direction = normalize(end - start);
    return vector(-direction[1], direction[0]);
}

function drawPolygon(sketch is Sketch, name is string, points is array)
{
    for (var i, point in points)
    {
        skLineSegment(sketch, name ~ i, { "start" : point, "end" : points[(i + 1) % size(points)] });
    }
}

// The closed outline round `corners`, each an arc, counter-clockwise, joined by lines
function drawRounded(sketch is Sketch, name is string, corners is array)
{
    const pointAt = (corner, angle) => corner.center + corner.radius * vector(cos(angle), sin(angle));
    for (var i, corner in corners)
    {
        const next = corners[(i + 1) % size(corners)];
        skArc(sketch, name ~ "Arc" ~ i, {
                    "start" : pointAt(corner, corner.start),
                    "mid" : pointAt(corner, (corner.start + corner.end) / 2),
                    "end" : pointAt(corner, corner.end)
                });
        skLineSegment(sketch, name ~ "Line" ~ i, { "start" : pointAt(corner, corner.end), "end" : pointAt(next, next.start) });
    }
}

// Operations

// The side of a block facing `direction`, `distance` from the axis, seen from inside with its Y up
function sidePlane(direction is Vector, distance is ValueWithUnits, height is ValueWithUnits) returns Plane
{
    return plane(direction * distance + Z_DIRECTION * height, -direction, cross(direction, Z_DIRECTION));
}

function extrudeUp(context is Context, id is Id, bottom is ValueWithUnits, height is ValueWithUnits, draw is function) returns Query
{
    return extrudeFrom(context, id, plane(vector(0 * inch, 0 * inch, bottom), Z_DIRECTION, X_DIRECTION), Z_DIRECTION, height, draw);
}

// Extrudes what `draw` sketches on `sketchPlane`, leaving out the loops inside it
function extrudeFrom(context is Context, id is Id, sketchPlane is Plane, direction is Vector, depth is ValueWithUnits, draw is function) returns Query
{
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : sketchPlane });
    draw(sketch);
    skSolve(sketch);
    opExtrude(context, id + "extrude", {
                "entities" : qSketchRegion(id + "sketch", true),
                "direction" : direction,
                "endBound" : BoundingType.BLIND,
                "endDepth" : depth
            });
    return qCreatedBy(id + "extrude", EntityType.BODY);
}

function join(context is Context, id is Id, body is Query, addition is Query)
{
    opBoolean(context, id, { "tools" : qUnion([body, addition]), "operationType" : BooleanOperationType.UNION });
}

// Cuts what `draw` sketches on `face`, whose normal points into `body`, `depth` deep
function cutInto(context is Context, id is Id, body is Query, face is Plane, depth is ValueWithUnits, draw is function)
{
    opBoolean(context, id + "cut", {
                "tools" : extrudeFrom(context, id, face, face.normal, depth, draw),
                "targets" : body,
                "operationType" : BooleanOperationType.SUBTRACTION
            });
}

function cutHoles(context is Context, id is Id, body is Query, face is Plane, centers is array, diameter is ValueWithUnits, depth is ValueWithUnits)
{
    cutInto(context, id, body, face, depth, function(sketch)
        {
            for (var i, center in centers)
            {
                skCircle(sketch, "hole" ~ i, { "center" : center, "radius" : diameter / 2 });
            }
        });
}

// Mounting holes, tapped as deep as they go. What's joined to `body` later could lose their marks.
function tapHoles(context is Context, id is Id, body is Query, face is Plane, centers is array, depth is ValueWithUnits)
{
    const spec = TAPPED_HOLE_10_32;
    cutHoles(context, id, body, face, centers, spec.holeDiameter, depth);
    markHolesAt(context, id + "mark", body, mapArray(centers, center => { "start" : planeToWorld(face, center), "direction" : face.normal, "length" : depth, "blind" : true }), spec);
}

// A row of holes in each of the two sides facing along `direction`
function cutBothSides(context is Context, id is Id, body is Query, direction is Vector, distance is ValueWithUnits, height is ValueWithUnits,
    offsets is array, depth is ValueWithUnits)
{
    const centers = mapArray(offsets, offset => vector(offset, 0 * inch));
    tapHoles(context, id + "front", body, sidePlane(-direction, distance, height), centers, depth);
    tapHoles(context, id + "back", body, sidePlane(direction, distance, height), centers, depth);
}

// Marks a seam round the housing below `height`, whose outline `drawOutline` draws inset
function cutSeam(context is Context, id is Id, body is Query, height is ValueWithUnits, drawOutline is function)
{
    cutInto(context, id, body, plane(vector(0 * inch, 0 * inch, height - MARK / 2), Z_DIRECTION, X_DIRECTION), MARK, function(sketch)
        {
            drawOutline(sketch, "outer", 0 * inch);
            drawOutline(sketch, "inner", MARK);
        });
}

// Joins the motor chosen to its motor face, `input`, whose Z points out: its bump toward `input`'s X
function addMotor(context is Context, id is Id, body is Query, definition is map, input is CoordSystem)
{
    if (definition.motor == LibraryMotor.NONE)
    {
        return;
    }
    const motor = buildBlockMotor(context, id + "build", {
                "motor" : BLOCK_MOTOR_TYPES[definition.motor],
                "powerpoleBoard" : definition.wiring == MotorWiring.POWERPOLE_BOARD,
                "spacer" : false,
                "pinion" : undefined,
                "nose" : false
            });
    // Sunk a little, so that the two overlap rather than only touch
    const origin = input.origin - 0.1 * millimeter * input.zAxis;
    opTransform(context, id + "place", { "bodies" : motor, "transform" : toWorld(coordSystem(origin, input.xAxis, -input.zAxis)) });
    join(context, id + "join", body, motor);
}

function finish(context is Context, id is Id, body is Query, planetary is map)
{
    opMateConnector(context, id + "mateConnector", { "coordSystem" : planetary.mount, "owner" : body });
    opMateConnector(context, id + "inputMateConnector", { "coordSystem" : planetary.input, "owner" : body });
    cleanup(context, id + "deleteSketches", qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES));

    setProperty(context, { "entities" : body, "propertyType" : PropertyType.NAME, "value" : planetary.name });
    setDescription(context, body, planetary);
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.VENDOR, "value" : planetary.vendor });
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.MATERIAL, "value" : ALUMINUM });
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.APPEARANCE, "value" : BLACK });
}
