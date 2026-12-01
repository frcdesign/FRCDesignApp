FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/robotFeature.fs", version : "");
import(path : "core/coreUtils.fs", version : "");
import(path : "core/sketchData.fs", version : "");
import(path : "core/bore.fs", version : "");
import(path : "chain/chainCommon.fs", version : "");
// Also exports the enums used as parameter types
export import(path : "sprockets/sprocketTables.gen.fs", version : "");
// Resolving the configuration's hidden inputs, as the bearings' are
import(path : "bearings/bearings.fs", version : "");

/**
 * WCP's sprockets, generated for FRCDesignApp, in a Part Studio whose configuration sets every parameter and offers only
 * what WCP sells (see sprocketTables.ts), so this dialog is a flat list of enums, with no conditions.
 *
 * Each sprocket is built along the Z axis, centered on its plate (or between a chain in tube sprocket's two), with ANSI
 * teeth and WCP's hubs, bores, pockets and engraving. It has a mate connector at the origin pointing up, one on its top
 * pointing up, and one on its bottom pointing down.
 */

// The XZ plane, with the sketch's X along the radius and its Y along the axis
const PROFILE_PLANE = plane(WORLD_ORIGIN, -Y_DIRECTION, X_DIRECTION);

// How deep WCP's STEP files engrave
// fs check: ignore small-constant: a depth WCP models, not a tolerance
const ENGRAVING_DEPTH = 0.001 * inch;

annotation { "Feature Type Name" : "Sprocket",
        "Feature Type Description" : "A sprocket from WCP, centered at the origin." ~ CREDIT }
export const librarySprocket = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Bore", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.bore is SprocketBore;

        annotation { "Name" : "Teeth", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.teeth is SprocketTeeth;

        annotation { "Name" : "Chain", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.chain is SprocketChain;

        annotation { "Name" : "Material", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.material is SprocketMaterial;

        annotation { "Name" : "Type", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.design is SprocketDesign;
    }
    {
        const choices = resolveChoices(SPROCKETS, definition, ["bore", "teeth", "chain", "material", "design"]);
        if (choices.unmade == "teeth")
        {
            throw regenError("WCP does not make this sprocket with this many teeth, change the teeth.", ["teeth"]);
        }
        if (choices.unmade == "chain")
        {
            throw regenError("WCP does not make this sprocket for this chain, change the chain.", ["chain"]);
        }
        if (choices.unmade == "material")
        {
            throw regenError("WCP does not make this sprocket in this material, change the material.", ["material"]);
        }
        if (choices.unmade != undefined)
        {
            throw regenError("WCP does not make this sprocket in this type, change the type.", ["design"]);
        }
        const sprocket = choices.made;

        // 1. Its plates, toothed, and its hub through them
        var bodies = [];
        for (var i, plate in sprocket.plates)
        {
            const plateId = id + ("plate" ~ i);
            const bottom = plane(vector(0 * meter, 0 * meter, plate.center - plate.thickness / 2), Z_DIRECTION, X_DIRECTION);
            const profile = sketchAnsiSprocketProfile(context, plateId + "profile", bottom, sprocket.chainType, sprocket.teeth, sprocket.clocking);
            opExtrude(context, plateId + "extrude", {
                        "entities" : profile,
                        "direction" : Z_DIRECTION,
                        "endBound" : BoundingType.BLIND,
                        "endDepth" : plate.thickness
                    });
            bodies = append(bodies, qCreatedBy(plateId + "extrude", EntityType.BODY));
        }
        if (sprocket.hub != undefined)
        {
            bodies = append(bodies, revolveSections(context, id + "hub", [sprocket.hub]));
        }
        if (size(bodies) > 1)
        {
            opBoolean(context, id + "union", { "tools" : qUnion(bodies), "operationType" : BooleanOperationType.UNION });
        }
        // The sprocket alone: each cut's tool is made under an id of its own
        var toolIds = [];
        for (var tool in ["chamferTool", "boreTool", "keyTool", "grooveTool", "pocketTool", "engravingTool"])
        {
            toolIds = append(toolIds, qCreatedBy(id + tool, EntityType.BODY));
        }
        const sprocketBody = qSubtraction(qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID), qUnion(toolIds));

        // 2. Its teeth's chamfers
        if (sprocket.chamfer != undefined)
        {
            const tipRadius = ansiOutsideDiameter(sprocket.chainType, sprocket.teeth) / 2;
            subtract(context, id + "chamfer", sprocketBody, revolveSections(context, id + "chamferTool", chamferSections(sprocket.plates, sprocket.chamfer, tipRadius)));
        }

        // 3. Its bore, and its keyway where it has one
        const boreAngle = sprocket.bore.angle;
        const borePlane = plane(WORLD_ORIGIN, Z_DIRECTION, vector(cos(boreAngle), sin(boreAngle), 0));
        subtract(context, id + "bore", sprocketBody, boreTool(context, id + "boreTool", sprocket.bore.shape, borePlane));
        if (sprocket.bore.key != undefined)
        {
            const key = sprocket.bore.key;
            subtract(context, id + "key", sprocketBody, extrudeSketch(context, id + "keyTool", XY_PLANE, function(sketch is Sketch)
                    {
                        skRectangle(sketch, "key", { "firstCorner" : vector(-key.width / 2, 0 * meter), "secondCorner" : vector(key.width / 2, key.reach) });
                    }, undefined));
        }

        // 4. The slot across its hub's top, its plate's pockets, and its engraving
        if (sprocket.groove != undefined)
        {
            const groove = sprocket.groove;
            const top = plane(vector(0 * meter, 0 * meter, groove.top), Z_DIRECTION, X_DIRECTION);
            subtract(context, id + "groove", sprocketBody, extrudeSketch(context, id + "grooveTool", top, function(sketch is Sketch)
                    {
                        skRectangle(sketch, "groove", { "firstCorner" : vector(-groove.width / 2, 0 * meter), "secondCorner" : vector(groove.width / 2, groove.reach) });
                    }, groove.depth));
        }
        if (sprocket.pockets != undefined)
        {
            subtract(context, id + "pockets", sprocketBody, extrudeSketch(context, id + "pocketTool", XY_PLANE, function(sketch is Sketch)
                    {
                        for (var i, pocket in sprocket.pockets)
                        {
                            for (var j, angle in pocket.angles)
                            {
                                skDataArray(sketch, "pocket" ~ i ~ "_" ~ j, { "sketchDataArray" : transformSketchData(pocket.outline, rotation2d(angle)) });
                            }
                        }
                    }, undefined));
        }
        if (sprocket.text != undefined)
        {
            const text = sprocket.text;
            const face = plane(vector(0 * meter, 0 * meter, text.face), Z_DIRECTION, X_DIRECTION);
            subtract(context, id + "engrave", sprocketBody, extrudeSketch(context, id + "engravingTool", face, function(sketch is Sketch)
                    {
                        for (var i, letter in text.letters)
                        {
                            skDataArray(sketch, "letter" ~ i, { "sketchDataArray" : letterSketchData(letter[0], letter[1], text.inner, text.height) });
                        }
                    }, ENGRAVING_DEPTH));
        }

        // 5. Seat it, and mark its top and bottom, each pointing out of it
        opMateConnector(context, id + "mateConnector", {
                    "coordSystem" : coordSystem(WORLD_ORIGIN, X_DIRECTION, Z_DIRECTION),
                    "owner" : sprocketBody
                });
        opMateConnector(context, id + "topMateConnector", {
                    "coordSystem" : coordSystem(vector(0 * meter, 0 * meter, sprocket.top), X_DIRECTION, Z_DIRECTION),
                    "owner" : sprocketBody
                });
        opMateConnector(context, id + "bottomMateConnector", {
                    "coordSystem" : coordSystem(vector(0 * meter, 0 * meter, sprocket.bottom), X_DIRECTION, -Z_DIRECTION),
                    "owner" : sprocketBody
                });

        cleanup(context, id + "deleteSketches", qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES));
        setBearingProperties(context, sprocketBody, sprocket);
    });

/**
 * ANSI B29.1's outside diameter: where the teeth's tips are cut off.
 */
export function ansiOutsideDiameter(chainType is ChainType, teeth is number) returns ValueWithUnits
{
    return getChainInfo(chainType).pitch * (0.6 + 1 / tan(180 * degree / teeth));
}

/**
 * ANSI B29.1's tooth form, for one gap: its roller's seat on the +X axis, at the pitch radius. Each side of the gap is a
 * seating curve, then a working curve, a straight line, and a topping curve out to the outside diameter; these are its
 * side toward +Y.
 *
 * @returns {{
 *      @field seat {Vector} : The bottom of the gap, on the X axis.
 *      @field seatEnd {Vector} : Where the seating curve meets the working curve.
 *      @field working {map} : The working curve: its `center` and `radius`, and its end, `end`.
 *      @field topping {map} : The topping curve: its `center` and `radius`, from `start` (where the line meets it) to
 *              `end`, at the tip.
 *      @field tipRadius {ValueWithUnits} : Where the tips are cut off: the outside diameter's radius, or less, where the
 *              topping curves meet first.
 * }}
 */
export function ansiToothForm(chainType is ChainType, teeth is number) returns map
{
    const info = getChainInfo(chainType);
    const roller = info.rollerDiameter;
    const half = 180 * degree / teeth;
    const center = vector(getSprocketRadius(info.pitch, teeth), 0 * meter);
    const seatRadius = (1.005 * roller + 0.003 * inch) / 2;
    const angleA = 35 * degree + 60 * degree / teeth;
    const workingRadius = 1.3025 * roller + 0.0015 * inch;
    const toppingRadius = roller * (0.8 * cos(18 * degree - 56 * degree / teeth) + 1.4 * cos(17 * degree - 64 * degree / teeth) - 1.3025) - 0.0015 * inch;
    // The working curve's center is 0.8 Dr from the roller's, outward and toward -Y; the topping curve's is 1.4 Dr
    // toward the next roller, along the line between them
    const workingCenter = center + 0.8 * roller * vector(sin(angleA), -cos(angleA));
    const toppingCenter = center + 1.4 * roller * vector(-sin(half), cos(half));
    const seatEnd = center + seatRadius * normalize(center - workingCenter);
    // The line is tangent to both curves, between them: crossing the line between their centers
    const between = toppingCenter - workingCenter;
    const distance = norm(between);
    const along = (workingRadius + toppingRadius) / distance;
    const direction = between / distance;
    const across = vector(-direction[1], direction[0]);
    var normal = along * direction + sqrt(1 - along ^ 2) * across;
    const other = along * direction - sqrt(1 - along ^ 2) * across;
    if (norm(workingCenter + workingRadius * other - seatEnd) < norm(workingCenter + workingRadius * normal - seatEnd))
    {
        normal = other;
    }
    const workingEnd = workingCenter + workingRadius * normal;
    const toppingStart = toppingCenter - toppingRadius * normal;
    // The tip: where the topping curve reaches the outside diameter, or the tooth's middle, if it gets there first
    var tipRadius = ansiOutsideDiameter(chainType, teeth) / 2;
    var tip = circleCrossing(toppingCenter, toppingRadius, tipRadius, toppingStart);
    const middle = vector(cos(half), sin(half));
    if (tip == undefined || atan2(tip[1], tip[0]) > half)
    {
        // Where the topping curve crosses the tooth's middle line
        const foot = dot(toppingCenter, middle);
        const off = squaredNorm(toppingCenter) - foot ^ 2;
        tipRadius = foot + sqrt(toppingRadius ^ 2 - off);
        tip = middle * tipRadius;
    }
    return {
            "seat" : center - vector(seatRadius, 0 * meter),
            "seatRadius" : seatRadius,
            "center" : center,
            "seatEnd" : seatEnd,
            "working" : { "center" : workingCenter, "radius" : workingRadius, "end" : workingEnd },
            "topping" : { "center" : toppingCenter, "radius" : toppingRadius, "start" : toppingStart, "end" : tip },
            "tipRadius" : tipRadius
        };
}

/**
 * Where a circle around `center` crosses the circle around the origin of `radius`: the crossing nearer `near`, or
 * `undefined` if they don't cross.
 */
function circleCrossing(center is Vector, circleRadius is ValueWithUnits, radius is ValueWithUnits, near is Vector)
{
    const distance = norm(center);
    const along = (distance ^ 2 + radius ^ 2 - circleRadius ^ 2) / (2 * distance);
    const offSquared = radius ^ 2 - along ^ 2;
    if (offSquared < 0 * meter ^ 2)
    {
        return undefined;
    }
    const direction = center / distance;
    const normal = vector(-direction[1], direction[0]);
    const first = direction * along + normal * sqrt(offSquared);
    const second = direction * along - normal * sqrt(offSquared);
    return squaredNorm(first - near) < squaredNorm(second - near) ? first : second;
}

/**
 * The middle of an arc around `center` from `start` to `end`, the shorter way.
 */
function arcMiddle(center is Vector, start is Vector, end is Vector) returns Vector
{
    return center + normalize(normalize(start - center) + normalize(end - center)) * norm(start - center);
}

/**
 * Sketches a sprocket's toothed profile with ANSI B29.1's tooth form (see `ansiToothForm`) on `plane`, centered on it,
 * a roller's seat at `clocking` from its X axis, and returns its face.
 */
export function sketchAnsiSprocketProfile(context is Context, id is Id, plane is Plane, chainType is ChainType, teeth is number,
    clocking is ValueWithUnits) returns Query
{
    const form = ansiToothForm(chainType, teeth);
    const toothAngle = 360 * degree / teeth;
    const working = form.working;
    const topping = form.topping;
    const mirror = function(point is Vector) returns Vector
        {
            return vector(point[0], -point[1]);
        };
    // The gap's side toward +Y, from its seat out to the tip
    const side = [
            { "start" : form.seatEnd, "mid" : arcMiddle(working.center, form.seatEnd, working.end), "end" : working.end },
            { "start" : working.end, "end" : topping.start },
            { "start" : topping.start, "mid" : arcMiddle(topping.center, topping.start, topping.end), "end" : topping.end }
        ];
    const tipEnd = rotation2d(toothAngle)(mirror(topping.end));
    const tipMiddle = vector(cos(toothAngle / 2), sin(toothAngle / 2)) * form.tipRadius;

    const sketch = newSketchOnPlane(context, id, { "sketchPlane" : plane });
    for (var tooth = 0; tooth < teeth; tooth += 1)
    {
        const turn = rotation2d(clocking + tooth * toothAngle);
        // The gap's side toward -Y, from the tip in, its seating curve, then its side toward +Y
        for (var i = size(side) - 1; i >= 0; i -= 1)
        {
            sketchSegment(sketch, "in" ~ tooth ~ "_" ~ i, side[i], function(point)
                {
                    return turn(mirror(point));
                }, true);
        }
        skArc(sketch, "seat" ~ tooth, { "start" : turn(mirror(form.seatEnd)), "mid" : turn(form.seat), "end" : turn(form.seatEnd) });
        for (var i, segment in side)
        {
            sketchSegment(sketch, "out" ~ tooth ~ "_" ~ i, segment, turn, false);
        }
        if (!tolerantEquals(topping.end, tipEnd))
        {
            skArc(sketch, "tip" ~ tooth, { "start" : turn(topping.end), "mid" : turn(tipMiddle), "end" : turn(tipEnd) });
        }
    }
    skSolve(sketch);
    return qCreatedBy(id, EntityType.FACE);
}

/**
 * Sketches a line (`start` and `end`) or arc (and `mid`), its points mapped by `transform`, and reversed if `reversed`.
 */
function sketchSegment(sketch is Sketch, segmentId is string, segment is map, transform is function, reversed is boolean)
{
    const start = transform(reversed ? segment.end : segment.start);
    const end = transform(reversed ? segment.start : segment.end);
    if (segment.mid == undefined)
    {
        skLineSegment(sketch, segmentId, { "start" : start, "end" : end });
    }
    else
    {
        skArc(sketch, segmentId, { "start" : start, "mid" : transform(segment.mid), "end" : end });
    }
}

/**
 * A rotation of the sketch plane by `angle`, counterclockwise, as a function of a point.
 */
export function rotation2d(angle is ValueWithUnits) returns function
{
    return function(point is Vector) returns Vector
        {
            return vector(point[0] * cos(angle) - point[1] * sin(angle), point[0] * sin(angle) + point[1] * cos(angle));
        };
}

/**
 * `data` with each of its points mapped by `transform`, which keeps arcs arcs: a rotation, or a scale.
 */
export function transformSketchData(data is SketchDataArray, transform is function) returns SketchDataArray
{
    var mapped = [];
    for (var entity in data)
    {
        for (var field in ["start", "mid", "end", "center"])
        {
            if (entity[field] != undefined)
            {
                entity[field] = transform(entity[field]);
            }
        }
        if (entity.points != undefined)
        {
            entity.points = mapArray(entity.points, transform);
        }
        mapped = append(mapped, entity);
    }
    return mapped as SketchDataArray;
}

/**
 * One of WCP's engraved letters (`SPROCKET_GLYPHS`), `height` tall, its bottom `inner` from the axis, centered on
 * `angle` and upright, facing out.
 */
export function letterSketchData(letter is string, angle is ValueWithUnits, inner is ValueWithUnits, height is ValueWithUnits) returns SketchDataArray
{
    const turn = rotation2d(angle - 90 * degree);
    return transformSketchData(SPROCKET_GLYPHS[letter], function(point is Vector) returns Vector
        {
            return turn(vector(point[0] / inch * height, inner + point[1] / inch * height));
        });
}

/**
 * The teeth's chamfers' tool sections, revolved about the axis: a wedge past each face of each plate, cutting
 * `chamfer.radial` in from the tips at the face, back to the tips `chamfer.axial` in from it.
 */
export function chamferSections(plates is array, chamfer is map, tipRadius is ValueWithUnits) returns array
{
    const past = 0.05 * inch;
    var sections = [];
    for (var plate in plates)
    {
        for (var side in [1, -1])
        {
            const face = plate.center + side * plate.thickness / 2;
            const points = [
                    vector(tipRadius - chamfer.radial, face),
                    vector(tipRadius - chamfer.radial, face + side * past),
                    vector(tipRadius + past, face + side * past),
                    vector(tipRadius + past, face - side * chamfer.axial * (chamfer.radial + past) / chamfer.radial)
                ];
            var section = [];
            for (var i, point in points)
            {
                section = append(section, { "operation" : SketchOperation.LINE, "start" : point, "end" : points[(i + 1) % size(points)] });
            }
            sections = append(sections, section as SketchDataArray);
        }
    }
    return sections;
}

/**
 * Revolves each of `sections` (in `PROFILE_PLANE`) all the way around the Z axis, and returns the bodies.
 */
function revolveSections(context is Context, id is Id, sections is array) returns Query
{
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : PROFILE_PLANE });
    for (var i, section in sections)
    {
        skDataArray(sketch, "section" ~ i, { "sketchDataArray" : section });
    }
    skSolve(sketch);
    opRevolve(context, id + "revolve", {
                "entities" : qSketchRegion(id + "sketch"),
                "axis" : line(WORLD_ORIGIN, Z_DIRECTION),
                "angleForward" : 2 * PI * radian
            });
    return qCreatedBy(id + "revolve", EntityType.BODY);
}

/**
 * Sketches on `plane` with `draw` (a function of the sketch), and extrudes its regions `depth` into the part (down from
 * the plane), or through everything both ways if it's `undefined`.
 */
function extrudeSketch(context is Context, id is Id, plane is Plane, draw is function, depth) returns Query
{
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : plane });
    draw(sketch);
    skSolve(sketch);
    opExtrude(context, id + "extrude", depth == undefined ? {
                    "entities" : qSketchRegion(id + "sketch", true),
                    "direction" : plane.normal,
                    "endBound" : BoundingType.THROUGH_ALL,
                    "startBound" : BoundingType.THROUGH_ALL
                } : {
                    "entities" : qSketchRegion(id + "sketch", true),
                    "direction" : -plane.normal,
                    "endBound" : BoundingType.BLIND,
                    "endDepth" : depth
                });
    return qCreatedBy(id + "extrude", EntityType.BODY);
}

function subtract(context is Context, id is Id, target is Query, tools is Query)
{
    opBoolean(context, id, {
                "tools" : tools,
                "targets" : target,
                "operationType" : BooleanOperationType.SUBTRACTION
            });
}
