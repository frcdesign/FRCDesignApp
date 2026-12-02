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
 * Every vendor's sprockets FRCDesignLib carries, generated for FRCDesignApp, in a Part Studio whose configuration sets
 * every parameter and offers only what each vendor sells (see sprocketTables.ts), so this dialog is a flat list of
 * enums, with no conditions.
 *
 * Each sprocket is built along the Z axis, centered on its teeth, with ANSI teeth. WCP's have WCP's hubs, bores, pockets
 * and engraving; the rest, and WCP's Falcon pinion, the layers measured from their vendors' STEP files. It has a mate
 * connector at the origin pointing up, one on its top pointing up, and one on its bottom pointing down.
 */

// The XZ plane, with the sketch's X along the radius and its Y along the axis
const PROFILE_PLANE = plane(WORLD_ORIGIN, -Y_DIRECTION, X_DIRECTION);

// How deep WCP's STEP files engrave
// fs check: ignore small-constant: a depth WCP models, not a tolerance
const ENGRAVING_DEPTH = 0.001 * inch;

// How far a measured sprocket's rows of teeth reach into its layers
// fs check: ignore small-constant: an overlap, so the bodies unite
const CORE_OVERLAP = 0.002 * inch;

// A body smaller than this across is a speck, not a sprocket
const SPECK_SIZE = 0.25 * inch;

annotation { "Feature Type Name" : "Sprocket",
        "Feature Type Description" : "A sprocket from FRCDesign's library, centered on the origin." ~ CREDIT }
export const librarySprocket = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Vendor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.vendor is SprocketVendor;

        annotation { "Name" : "Chain", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.chain is SprocketChain;

        annotation { "Name" : "Bore", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.bore is SprocketBore;

        annotation { "Name" : "Teeth", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.teeth is SprocketTeeth;
    }
    {
        const choices = resolveChoices(SPROCKETS, definition, ["vendor", "chain", "bore", "teeth"]);
        if (choices.unmade == "chain")
        {
            throw regenError("Selected vendor does not make this sprocket for this chain, change the chain.", ["chain"]);
        }
        if (choices.unmade == "bore")
        {
            throw regenError("Selected vendor does not make this sprocket with this bore, change the bore.", ["bore"]);
        }
        if (choices.unmade != undefined)
        {
            throw regenError("Selected vendor does not make this sprocket with these teeth, change the teeth.", ["teeth"]);
        }
        const sprocket = choices.made;
        const tipRadius = ansiOutsideDiameter(sprocket.chainType, sprocket.teeth) / 2;

        // 1. Its plate, toothed, and its hub through it; or its rows of teeth and the layers measured inside them
        if (sprocket.layers != undefined)
        {
            buildLayers(context, id, sprocket);
        }
        else
        {
            const bottom = plane(vector(0 * meter, 0 * meter, -sprocket.thickness / 2), Z_DIRECTION, X_DIRECTION);
            opExtrude(context, id + "plate", {
                        "entities" : sketchAnsiSprocketProfile(context, id + "profile", bottom, sprocket.chainType, sprocket.teeth, sprocket.clocking, undefined),
                        "direction" : Z_DIRECTION,
                        "endBound" : BoundingType.BLIND,
                        "endDepth" : sprocket.thickness
                    });
        }
        if (sprocket.hub != undefined)
        {
            opBoolean(context, id + "union", {
                        "tools" : qUnion([qCreatedBy(id + "plate", EntityType.BODY), revolveSections(context, id + "hub", [sprocket.hub])]),
                        "operationType" : BooleanOperationType.UNION
                    });
        }
        // The sprocket alone: each cut's tool is made under an id of its own
        var toolIds = [];
        for (var tool in ["chamferTool", "boreTool", "keyTool", "grooveTool", "pocketTool", "engravingTool"])
        {
            toolIds = append(toolIds, qCreatedBy(id + tool, EntityType.BODY));
        }
        for (var j = 0; j < size(sprocket.cones == undefined ? [] : sprocket.cones); j += 1)
        {
            toolIds = append(toolIds, qCreatedBy(id + ("coneTool" ~ j), EntityType.BODY));
        }
        const sprocketBody = qSubtraction(qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID), qUnion(toolIds));

        // 2. Its bore, and its keyway where it has one: before its chamfers, which the offline evaluator then fails to cut
        // some bores after
        const boreAngle = sprocket.bore.angle;
        const borePlane = plane(WORLD_ORIGIN, Z_DIRECTION, vector(cos(boreAngle), sin(boreAngle), 0));
        var bore;
        if (sprocket.bore.outline != undefined)
        {
            bore = extrudeSketch(context, id + "boreTool", borePlane, function(sketch is Sketch)
                {
                    sketchSection(sketch, "bore", sprocket.bore.outline);
                }, undefined);
        }
        else
        {
            bore = boreTool(context, id + "boreTool", sprocket.bore.shape, borePlane);
        }
        subtract(context, id + "bore", sprocketBody, bore);
        if (sprocket.bore.key != undefined)
        {
            const key = sprocket.bore.key;
            subtract(context, id + "key", sprocketBody, extrudeSketch(context, id + "keyTool", XY_PLANE, function(sketch is Sketch)
                    {
                        skRectangle(sketch, "key", { "firstCorner" : vector(-key.width / 2, 0 * meter), "secondCorner" : vector(key.width / 2, key.reach) });
                    }, undefined));
        }

        // 3. Its teeth's chamfers
        var chamfers = [];
        if (sprocket.chamfer != undefined)
        {
            chamfers = chamferSections(-sprocket.thickness / 2, sprocket.thickness / 2, sprocket.chamfer, tipRadius);
        }
        for (var row in sprocket.rows == undefined ? [] : sprocket.rows)
        {
            if (row.chamfer != undefined)
            {
                chamfers = concatenateArrays([chamfers, chamferSections(row.bottom, row.top, row.chamfer, tipRadius)]);
            }
        }
        if (chamfers != [])
        {
            subtract(context, id + "chamfer", sprocketBody, revolveSections(context, id + "chamferTool", chamfers));
        }
        // A measured sprocket's cones: what's past each, a triangle in the profile plane, cut one by one, as the offline
        // evaluator fails at some together
        for (var j, cone in sprocket.cones == undefined ? [] : sprocket.cones)
        {
            var section = [];
            for (var i, point in cone)
            {
                section = append(section, { "operation" : SketchOperation.LINE, "start" : point, "end" : cone[(i + 1) % size(cone)] });
            }
            subtract(context, id + ("cone" ~ j), sprocketBody, revolveSections(context, id + ("coneTool" ~ j), [section as SketchDataArray]));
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

        // OpenCascade can leave specks of a measured sprocket where its teeth's chamfers meet its layers
        if (sprocket.layers != undefined)
        {
            var specks = [];
            for (var body in evaluateQuery(context, sprocketBody))
            {
                const bounds = evBox3d(context, { "topology" : body });
                if (norm(bounds.maxCorner - bounds.minCorner) < SPECK_SIZE)
                {
                    specks = append(specks, body);
                }
            }
            if (specks != [])
            {
                opDeleteBodies(context, id + "deleteSpecks", { "entities" : qUnion(specks) });
            }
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
 * a roller's seat at `clocking` from its X axis, and returns its face: outside a circle of radius `core`, where it's
 * defined.
 */
export function sketchAnsiSprocketProfile(context is Context, id is Id, plane is Plane, chainType is ChainType, teeth is number,
    clocking is ValueWithUnits, core) returns Query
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
    if (core != undefined)
    {
        skCircle(sketch, "core", { "center" : vector(0, 0) * meter, "radius" : core });
    }
    skSolve(sketch);
    if (core != undefined)
    {
        return qCreatedBy(id, EntityType.FACE)->qSubtraction(qCreatedBy(id, EntityType.FACE)->qContainsPoint(plane.origin));
    }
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
 * The teeth's chamfers' tool sections, revolved about the axis: a wedge past each face of a row of teeth from `bottom`
 * to `top`, cutting `chamfer.radial` in from the tips at the face, back to the tips `chamfer.axial` in from it.
 */
export function chamferSections(bottom is ValueWithUnits, top is ValueWithUnits, chamfer is map, tipRadius is ValueWithUnits) returns array
{
    const past = 0.05 * inch;
    var sections = [];
    for (var side in [1, -1])
    {
        const face = side == 1 ? top : bottom;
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
    return sections;
}

/**
 * A sprocket measured from its vendor's STEP file: each row of its teeth, inside out to its `core`, and each of its
 * layers (see sprocketTables.ts's `measureLayers`), united.
 */
function buildLayers(context is Context, id is Id, sprocket is map)
{
    for (var i, row in sprocket.rows)
    {
        const bottom = plane(vector(0 * meter, 0 * meter, row.bottom), Z_DIRECTION, X_DIRECTION);
        // Into its layers a little, so they unite
        const profile = sketchAnsiSprocketProfile(context, id + ("row" ~ i), bottom, sprocket.chainType, sprocket.teeth, sprocket.clocking,
            sprocket.core - CORE_OVERLAP);
        opExtrude(context, id + ("rows" ~ i), {
                    "entities" : profile,
                    "direction" : Z_DIRECTION,
                    "endBound" : BoundingType.BLIND,
                    "endDepth" : row.top - row.bottom
                });
    }
    for (var i, layer in sprocket.layers)
    {
        if (layer.points == [])
        {
            continue;
        }
        const bottom = plane(vector(0 * meter, 0 * meter, layer.bottom), Z_DIRECTION, X_DIRECTION);
        const sketchId = id + ("layer" ~ i);
        const sketch = newSketchOnPlane(context, sketchId, { "sketchPlane" : bottom });
        sketchSection(sketch, "section", layer.profile);
        skSolve(sketch);
        var regions = [];
        for (var point in layer.points)
        {
            regions = append(regions, qSketchRegion(sketchId)->qContainsPoint(planeToWorld(bottom, point)));
        }
        opExtrude(context, id + ("layers" ~ i), {
                    "entities" : qUnion(regions),
                    "direction" : Z_DIRECTION,
                    "endBound" : BoundingType.BLIND,
                    "endDepth" : layer.top - layer.bottom
                });
    }
    var bodies = [];
    for (var i = 0; i < size(sprocket.rows); i += 1)
    {
        bodies = append(bodies, qCreatedBy(id + ("rows" ~ i), EntityType.BODY));
    }
    for (var i = 0; i < size(sprocket.layers); i += 1)
    {
        bodies = append(bodies, qCreatedBy(id + ("layers" ~ i), EntityType.BODY));
    }
    opBoolean(context, id + "layersUnion", {
                "tools" : qUnion(bodies),
                "operationType" : BooleanOperationType.UNION
            });
}

/**
 * Sketches a measured section's entities (sprocketTables.ts's `SectionEntity`), in inches: a line `[0, its ends]`, an
 * arc `[1, its start, middle and end]`, a circle `[2, its center, its radius]`, a spline `[3, its points]`.
 */
function sketchSection(sketch is Sketch, name is string, entities is array)
{
    const at = function(x is number, y is number) returns Vector
        {
            return vector(x, y) * inch;
        };
    for (var i, entity in entities)
    {
        const entityId = name ~ i;
        if (entity[0] == 0)
        {
            skLineSegment(sketch, entityId, { "start" : at(entity[1], entity[2]), "end" : at(entity[3], entity[4]) });
        }
        else if (entity[0] == 1)
        {
            skArc(sketch, entityId, { "start" : at(entity[1], entity[2]), "mid" : at(entity[3], entity[4]), "end" : at(entity[5], entity[6]) });
        }
        else if (entity[0] == 2)
        {
            skCircle(sketch, entityId, { "center" : at(entity[1], entity[2]), "radius" : entity[3] * inch });
        }
        else
        {
            var points = [];
            for (var j = 1; j < size(entity); j += 2)
            {
                points = append(points, at(entity[j], entity[j + 1]));
            }
            skFitSpline(sketch, entityId, { "points" : points });
        }
    }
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
