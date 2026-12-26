FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/robotFeature.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "core/coreUtils.fs", version : "");
import(path : "core/tappedHole.fs", version : "");
import(path : "core/libraryPart.fs", version : "");
import(path : "core/bore.fs", version : "");
import(path : "core/choices.fs", version : "");
import(path : "chain/chainCommon.fs", version : "");
// Also exports the enums used as parameter types
export import(path : "sprockets/sprocketTables.gen.fs", version : "");
import(path : "sprockets/sprocketCutouts.fs", version : "");

/**
 * Every vendor's sprockets FRCDesignLib carries, generated for FRCDesignApp, in a Part Studio whose configuration sets
 * every parameter and offers only what each vendor sells (see sprocketTables.ts), so this dialog is a flat list of
 * enums, with no conditions.
 *
 * Each sprocket is built along the Z axis, centered on its teeth, from its dimensions in `SPROCKETS`: plates with ANSI
 * teeth, round hubs, a bore, and what's cut from them. It has a mate connector at the origin pointing up, one on its top
 * pointing up, and one on its bottom pointing down.
 */

// How far a tool reaches past what it cuts
const PAST = 0.05 * inch;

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
        const rows = sprocket.rows == undefined ? [0 * meter] : sprocket.rows;
        const hubs = sprocket.hubs == undefined ? [] : sprocket.hubs;
        const cutouts = sprocket.cutouts == undefined ? [] : sprocket.cutouts;
        const pockets = sprocket.pockets == undefined ? [] : sprocket.pockets;
        // A billet is cut before its toothed rim goes on: cutting it with its teeth is far slower
        const isBillet = sprocket.rimInner != undefined;
        const halfThickness = sprocket.thickness / 2;
        const top = max(append(mapArray(hubs, function(hub) { return hub.top; }), last(rows) + halfThickness));
        const bottom = min(append(mapArray(hubs, function(hub) { return hub.bottom; }), rows[0] - halfThickness));

        // 1. Its hubs, and its toothed plates, their cutouts in the profile
        var bodies = [];
        for (var i = 0; i < size(hubs); i += 1)
        {
            const hub = hubs[i];
            bodies = append(bodies, extrudeBetween(context, id + ("hub" ~ i), hub.bottom, hub.top, function(sketch is Sketch)
                    {
                        skCircle(sketch, "hub", { "center" : vector(0, 0) * meter, "radius" : hub.diameter / 2 });
                        skCutouts(sketch, "cutout", cutouts);
                    }));
        }
        for (var i, row in isBillet ? [] : rows)
        {
            bodies = append(bodies, extrudeBetween(context, id + ("row" ~ i), row - halfThickness, row + halfThickness, function(sketch is Sketch)
                    {
                        skAnsiSprocketProfile(sketch, sprocket.chainType, sprocket.teeth, sprocket.clocking);
                        skCutouts(sketch, "cutout", cutouts);
                    }));
        }
        unite(context, id + "union", bodies);
        const body = bodies[0];

        // 2. Its bore
        const boreAngle = sprocket.boreAngle;
        const borePlane = plane(WORLD_ORIGIN, Z_DIRECTION, vector(cos(boreAngle), sin(boreAngle), 0));
        subtract(context, id + "bore", body, boreTool(context, id + "boreTool", sprocket.bore, borePlane));

        // 3. A billet's pockets, from both faces, and its toothed rim
        for (var i, pocket in pockets)
        {
            for (var side in [-1, 1])
            {
                const shapes = side == -1 && pocket.bottomShapes != undefined ? pocket.bottomShapes : pocket.shapes;
                const ends = side == 1 ? [pocket.floor, top + PAST] : [bottom - PAST, -pocket.floor];
                const pocketId = id + ("pocket" ~ i ~ (side == 1 ? "Top" : "Bottom"));
                subtract(context, pocketId + "cut", body, extrudeBetween(context, pocketId, ends[0], ends[1], function(sketch is Sketch)
                        {
                            skCutouts(sketch, "pocket", shapes);
                        }));
            }
        }
        if (isBillet)
        {
            const rim = extrudeBetween(context, id + "rim", -halfThickness, halfThickness, function(sketch is Sketch)
                {
                    skAnsiSprocketProfile(sketch, sprocket.chainType, sprocket.teeth, sprocket.clocking);
                    skCircle(sketch, "inner", { "center" : vector(0, 0) * meter, "radius" : sprocket.rimInner });
                });
            unite(context, id + "rimUnion", [body, rim]);
        }

        // 4. Its mate connectors, its screws' holes, and its properties
        markCutoutHoles(context, id + "holes", body, cutouts);
        addEndConnectors(context, id, body, 0 * meter, bottom, top);
        cleanup(context, id + "deleteSketches", qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES));
        setPartProperties(context, body, sprocket, sprocket.material, BLACK);
    });

/**
 * Marks the holes in `cutouts`, each a #10 screw's clearance. No double sprocket has any.
 */
function markCutoutHoles(context is Context, id is Id, body is Query, cutouts is array)
{
    // Just the web's middle, as a billet's pockets take the rest
    const length = 0.01 * inch;
    for (var i, holes in cutoutHoles(cutouts))
    {
        markHolesAt(context, id + ("ring" ~ i), body, mapArray(holes.centers, function(hole)
                {
                    return {
                            "start" : vector(hole.center[0], hole.center[1], -length / 2),
                            "direction" : Z_DIRECTION,
                            "length" : length,
                            "wallDirection" : vector(hole.wall[0], hole.wall[1], 0)
                        };
                }), mergeMaps(CLEARANCE_HOLE_10, { "holeDiameter" : holes.diameter }));
    }
}

/**
 * Joins `bodies` into the first, where there's more than one.
 */
function unite(context is Context, id is Id, bodies is array)
{
    if (size(bodies) > 1)
    {
        opBoolean(context, id, { "tools" : qUnion(bodies), "operationType" : BooleanOperationType.UNION });
    }
}

/**
 * Sketches with `draw` (a function of the sketch), and extrudes its regions between the heights `bottom` and `top`.
 */
function extrudeBetween(context is Context, id is Id, bottom is ValueWithUnits, top is ValueWithUnits, draw is function) returns Query
{
    const sketch = newSketchOnPlane(context, id + "sketch", {
                "sketchPlane" : plane(vector(0 * meter, 0 * meter, bottom), Z_DIRECTION, X_DIRECTION)
            });
    draw(sketch);
    skSolve(sketch);
    opExtrude(context, id + "extrude", {
                "entities" : qSketchRegion(id + "sketch", true),
                "direction" : Z_DIRECTION,
                "endBound" : BoundingType.BLIND,
                "endDepth" : top - bottom
            });
    return qCreatedBy(id + "extrude", EntityType.BODY);
}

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
 * Sketches a sprocket's toothed profile with ANSI B29.1's tooth form (see `ansiToothForm`), a roller's seat at
 * `clocking` from X.
 */
export function skAnsiSprocketProfile(sketch is Sketch, chainType is ChainType, teeth is number, clocking is ValueWithUnits)
{
    const form = ansiToothForm(chainType, teeth);
    const toothAngle = 360 * degree / teeth;
    const working = form.working;
    const topping = form.topping;
    // The gap's side toward +Y, from its seat out to the tip
    const side = [
            { "start" : form.seatEnd, "mid" : arcMiddle(working.center, form.seatEnd, working.end), "end" : working.end },
            { "start" : working.end, "end" : topping.start },
            { "start" : topping.start, "mid" : arcMiddle(topping.center, topping.start, topping.end), "end" : topping.end }
        ];
    const tipEnd = rotation2d(toothAngle)(mirrorY(topping.end));
    const tipMiddle = vector(cos(toothAngle / 2), sin(toothAngle / 2)) * form.tipRadius;
    for (var tooth = 0; tooth < teeth; tooth += 1)
    {
        const turn = rotation2d(clocking + tooth * toothAngle);
        // The gap's side toward -Y, from the tip in, its seating curve, then its side toward +Y
        for (var i = size(side) - 1; i >= 0; i -= 1)
        {
            skSegment(sketch, "in" ~ tooth ~ "_" ~ i, side[i], function(point)
                {
                    return turn(mirrorY(point));
                }, true);
        }
        skArc(sketch, "seat" ~ tooth, { "start" : turn(mirrorY(form.seatEnd)), "mid" : turn(form.seat), "end" : turn(form.seatEnd) });
        for (var i, segment in side)
        {
            skSegment(sketch, "out" ~ tooth ~ "_" ~ i, segment, turn, false);
        }
        if (!tolerantEquals(topping.end, tipEnd))
        {
            skArc(sketch, "tip" ~ tooth, { "start" : turn(topping.end), "mid" : turn(tipMiddle), "end" : turn(tipEnd) });
        }
    }
}
