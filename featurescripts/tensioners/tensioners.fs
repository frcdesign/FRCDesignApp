FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/coreUtils.fs", version : "");
import(path : "core/choices.fs", version : "");
import(path : "core/robotFeature.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
// Also exports the enums used as parameter types
export import(path : "tensioners/tensionerTables.gen.fs", version : "");
import(path : "fasteners/fasteners.fs", version : "");

/**
 * Chain tensioners, generated for FRCDesignApp: WCP's Spartan tensioners and WCP's, REV's and The Thrifty Bot's
 * turnbuckles, in a Part Studio whose configuration sets every parameter and offers only what's sold (see
 * tensionerTables.ts).
 *
 * Each is one part, built from a few measured dimensions. The chain runs along X in the XY plane, its pins along Z. A
 * turnbuckle lies along X, centered on the origin. A Spartan's blocks sit either side of the origin along Y, between the
 * chain's two runs. A mate connector at the origin points up.
 */
annotation { "Feature Type Name" : "Chain tensioner",
        "Feature Type Description" : "A chain tensioner from FRCDesign's library, centered on the origin." ~ CREDIT }
export const libraryTensioner = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Vendor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.vendor is TensionerVendor;

        annotation { "Name" : "Tensioner", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.tensioner is TensionerType;
    }
    {
        const choices = resolveChoices(TENSIONERS, definition, ["vendor", "tensioner"]);
        if (choices.unmade != undefined)
        {
            throw regenError("Selected vendor does not sell this tensioner, change the tensioner.", ["tensioner"]);
        }
        const tensioner = choices.made;
        const mass = tensioner.kind == "spartan" ? buildSpartan(context, id + "spartan", tensioner) : buildTurnbuckle(context, id + "turnbuckle", tensioner);

        const pieces = qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID);
        opBoolean(context, id + "union", { "tools" : pieces, "operationType" : BooleanOperationType.UNION });
        const body = qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID);

        opMateConnector(context, id + "mateConnector", {
                    "coordSystem" : coordSystem(WORLD_ORIGIN, X_DIRECTION, Z_DIRECTION),
                    "owner" : body
                });
        cleanup(context, id + "deleteSketches", qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES));

        setProperty(context, { "entities" : body, "propertyType" : PropertyType.NAME, "value" : tensioner.name });
        setProperty(context, { "entities" : body, "propertyType" : PropertyType.VENDOR, "value" : tensioner.vendor });
        setProperty(context, { "entities" : body, "propertyType" : PropertyType.PART_NUMBER, "value" : tensioner.partNumber });
        // Named for its main part's material, at the density that gives every piece's mass
        setProperty(context, {
                    "entities" : body,
                    "propertyType" : PropertyType.MATERIAL,
                    "value" : material(MATERIALS[tensioner.material].name, mass / evVolume(context, { "entities" : body }))
                });
        setProperty(context, { "entities" : body, "propertyType" : PropertyType.APPEARANCE, "value" : toColor(tensioner.color) });
    });

const MATERIALS = { "ALUMINUM" : ALUMINUM, "STEEL" : STEEL };

/**
 * A Spartan tensioner's two blocks, mirrored across the XZ plane, each with its screw holes; then the fasteners part
 * set's screws, heads on the +Y block, and nuts on the -Y one. Returns their mass.
 */
function buildSpartan(context is Context, id is Id, spartan is map) returns ValueWithUnits
{
    var mass = 0 * kilogram;
    for (var side in [1, -1])
    {
        const blockId = id + ("block" ~ (side > 0 ? "Top" : "Bottom"));
        const block = buildBlock(context, blockId, spartan, side);
        colorFaces(context, block, spartan.color);
        mass += evVolume(context, { "entities" : block }) * MATERIALS[spartan.material].density;
    }
    const face = spartan.gap / 2 + spartan.base;
    for (var i, x in [-spartan.holeSpacing / 2, spartan.holeSpacing / 2])
    {
        mass += placeFastener(context, id + ("screw" ~ i), coordSystem(vector(x, face, 0 * meter), X_DIRECTION, Y_DIRECTION), BLACK,
            function(partId is Id)
            {
                fastenerScrew(context, partId, mergeMaps({ "fullyThreaded" : false }, spartan.screw));
            });
        mass += placeFastener(context, id + ("nut" ~ i), coordSystem(vector(x, -face, 0 * meter), X_DIRECTION, -Y_DIRECTION), ZINC_COATED_STEEL,
            function(partId is Id)
            {
                fastenerNut(context, partId, spartan.nut);
            });
    }
    return mass;
}

/**
 * One of a Spartan's blocks, out from the XZ plane along `side` * Y: its base, the low tabs at its ends, and its tooth,
 * united, with its screw holes cut through.
 */
function buildBlock(context is Context, id is Id, spartan is map, side is number) returns Query
{
    const normal = side * Y_DIRECTION;
    const start = spartan.gap / 2;
    const top = start + spartan.base;
    const halfLength = spartan.length / 2;
    const halfWidth = spartan.width / 2;

    extrudeLoops(context, id + "base", plane(start * normal, normal, X_DIRECTION), spartan.base, [
                roundedRectangle(halfLength, halfWidth, spartan.cornerRadius)
            ]);
    var tabs = [];
    for (var end in [1, -1])
    {
        tabs = append(tabs, endTab(spartan, end));
    }
    extrudeLoops(context, id + "tabs", plane(top * normal, normal, X_DIRECTION), spartan.tabHeight, tabs);
    extrudeLoops(context, id + "tooth", plane(top * normal, normal, X_DIRECTION), spartan.toothHeight, [
                rectangle(-spartan.toothWidth / 2, spartan.toothWidth / 2, spartan.toothDepth / 2)
            ]);
    var tips = [rectangle(-spartan.tipWidth / 2, spartan.tipWidth / 2, spartan.toothDepth / 2)];
    if (spartan.slot > 0 * meter)
    {
        tips = [rectangle(-spartan.tipWidth / 2, -spartan.slot / 2, spartan.toothDepth / 2), rectangle(spartan.slot / 2, spartan.tipWidth / 2, spartan.toothDepth / 2)];
    }
    extrudeLoops(context, id + "tip", plane((top + spartan.toothHeight) * normal, normal, X_DIRECTION), spartan.tipHeight, tips);

    const block = qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID);
    opBoolean(context, id + "union", { "tools" : block, "operationType" : BooleanOperationType.UNION });
    var holes = [];
    for (var x in [-spartan.holeSpacing / 2, spartan.holeSpacing / 2])
    {
        holes = append(holes, circle(x, 0 * meter, spartan.holeDiameter / 2));
    }
    extrudeLoops(context, id + "holes", plane(start * normal, normal, X_DIRECTION), spartan.base, holes);
    const tools = qCreatedBy(id + "holes", EntityType.BODY)->qBodyType(BodyType.SOLID);
    opBoolean(context, id + "cut", {
                "tools" : tools,
                "targets" : qSubtraction(qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID), tools),
                "operationType" : BooleanOperationType.SUBTRACTION
            });
    return qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID);
}

/** A Spartan block's tab at `end` (1 or -1) of its length: its outline from `tabStart` out, round its corners. */
function endTab(spartan is map, end is number) returns array
{
    const halfLength = spartan.length / 2;
    const halfWidth = spartan.width / 2;
    const r = spartan.cornerRadius;
    const bend = r * (1 - sqrt(0.5));
    return [
            [end * spartan.tabStart, -halfWidth],
            [end * (halfLength - r), -halfWidth],
            [end * halfLength, -halfWidth + r, end * (halfLength - bend), -halfWidth + bend],
            [end * halfLength, halfWidth - r],
            [end * (halfLength - r), halfWidth, end * (halfLength - bend), halfWidth - bend],
            [end * spartan.tabStart, halfWidth]
        ];
}

/**
 * A turnbuckle's pieces along X: its body, its jam nuts, and each side's rod, neck and tab, with the tabs' pin holes
 * cut through. Returns their mass: the body in its material, the rest steel.
 */
function buildTurnbuckle(context is Context, id is Id, turnbuckle is map) returns ValueWithUnits
{
    const half = turnbuckle.bodyLength / 2;
    const body = hexPrism(context, id + "body", -half, turnbuckle.bodyLength, turnbuckle.bodyFlats, turnbuckle.turnedDiameter);
    colorFaces(context, body, turnbuckle.color);
    var mass = evVolume(context, { "entities" : body }) * MATERIALS[turnbuckle.material].density;

    var pins = [];
    for (var side in [1, -1])
    {
        const sideId = id + (side > 0 ? "plus" : "minus");
        var face = half;
        if (side > 0 || turnbuckle.nuts == 2)
        {
            hexPrism(context, sideId + "nut", side > 0 ? half : -half - turnbuckle.nutThickness, turnbuckle.nutThickness, turnbuckle.nutFlats, undefined);
            face += turnbuckle.nutThickness;
        }
        const tabStart = face + turnbuckle.standoff;
        const neckStart = tabStart - turnbuckle.neckLength;
        cylinder(context, sideId + "rod", side > 0 ? 0 * meter : -neckStart, neckStart, turnbuckle.rodDiameter);
        const neck = cylinder(context, sideId + "neck", side > 0 ? neckStart : -tabStart, turnbuckle.neckLength, turnbuckle.neckDiameter);
        if (turnbuckle.neckThickness < turnbuckle.neckDiameter)
        {
            const slab = extrudeLoops(context, sideId + "neckSlab", plane(vector(0, 0, -1) * turnbuckle.neckThickness / 2, Z_DIRECTION, X_DIRECTION),
                turnbuckle.neckThickness, [rectangle(side * neckStart, side * tabStart, turnbuckle.neckDiameter / 2)]);
            opBoolean(context, sideId + "neckFlats", { "tools" : qUnion([neck, slab]), "operationType" : BooleanOperationType.INTERSECTION });
        }
        extrudeLoops(context, sideId + "tab", plane(vector(0, 0, -1) * turnbuckle.tabThickness / 2, Z_DIRECTION, X_DIRECTION), turnbuckle.tabThickness,
            [tabOutline(turnbuckle, tabStart, side)]);
        pins = append(pins, circle(side * (tabStart + turnbuckle.tabLength - turnbuckle.tabWidth / 2), 0 * meter, turnbuckle.pinDiameter / 2));
    }
    const rest = qSubtraction(qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID), body);
    colorFaces(context, rest, STEEL_COLOR);
    mass += evVolume(context, { "entities" : rest }) * STEEL.density;

    // Its pin holes, through both tabs once the rods and tabs are one
    opBoolean(context, id + "union", { "tools" : rest, "operationType" : BooleanOperationType.UNION });
    extrudeLoops(context, id + "pins", plane(vector(0, 0, -1) * turnbuckle.tabThickness, Z_DIRECTION, X_DIRECTION), 2 * turnbuckle.tabThickness, pins);
    const tools = qCreatedBy(id + "pins", EntityType.BODY)->qBodyType(BodyType.SOLID);
    opBoolean(context, id + "cut", {
                "tools" : tools,
                "targets" : qSubtraction(qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID), qUnion([tools, body])),
                "operationType" : BooleanOperationType.SUBTRACTION
            });
    return mass;
}

const STEEL_COLOR = [0.702, 0.702, 0.702];

/** A turnbuckle's tab on `side` of its body, in the XY plane: from `start` out, its end round. */
function tabOutline(turnbuckle is map, start is ValueWithUnits, side is number) returns array
{
    const w = turnbuckle.tabWidth / 2;
    const tip = start + turnbuckle.tabLength;
    return [
            [side * start, -w],
            [side * (tip - w), -w],
            [side * (tip - w), w, side * tip, 0 * meter],
            [side * start, w]
        ];
}

/**
 * A hexagonal prism along X, from `start` for `length`, `flats` across its flats, which face ±Z; its corners turned to
 * `turnedDiameter` where that's set.
 */
function hexPrism(context is Context, id is Id, start is ValueWithUnits, length is ValueWithUnits, flats is ValueWithUnits, turnedDiameter) returns Query
{
    const sketchPlane = plane(vector(start, 0 * meter, 0 * meter), X_DIRECTION, Y_DIRECTION);
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : sketchPlane });
    skRegularPolygon(sketch, "hex", { "center" : vector(0, 0) * meter, "firstVertex" : vector(flats / sqrt(3), 0 * meter), "sides" : 6 });
    skSolve(sketch);
    extrude(context, id + "prism", qSketchRegion(id + "sketch"), X_DIRECTION, length);
    const prism = qCreatedBy(id + "prism", EntityType.BODY);
    if (turnedDiameter == undefined)
    {
        return prism;
    }
    const round = cylinder(context, id + "turned", start, length, turnedDiameter);
    opBoolean(context, id + "turn", { "tools" : qUnion([prism, round]), "operationType" : BooleanOperationType.INTERSECTION });
    return qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID);
}

/** A cylinder along X, from `start` for `length`. */
function cylinder(context is Context, id is Id, start is ValueWithUnits, length is ValueWithUnits, diameter is ValueWithUnits) returns Query
{
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : plane(vector(start, 0 * meter, 0 * meter), X_DIRECTION, Y_DIRECTION) });
    skCircle(sketch, "circle", { "center" : vector(0, 0) * meter, "radius" : diameter / 2 });
    skSolve(sketch);
    extrude(context, id + "extrude", qSketchRegion(id + "sketch"), X_DIRECTION, length);
    return qCreatedBy(id + "extrude", EntityType.BODY);
}

/**
 * Sketches closed `loops` on `sketchPlane` and extrudes each region along its normal by `depth`. A loop is a circle,
 * `[x, y, radius]`, or a path: its start `[x, y]`, then each point's `[x, y]` for a line to it, `[x, y, mx, my]` for an
 * arc to it through (mx, my), closing back to its start.
 */
function extrudeLoops(context is Context, id is Id, sketchPlane is Plane, depth is ValueWithUnits, loops is array) returns Query
{
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : sketchPlane });
    for (var i, loop in loops)
    {
        if (loop[0] is ValueWithUnits)
        {
            skCircle(sketch, "circle" ~ i, { "center" : vector(loop[0], loop[1]), "radius" : loop[2] });
            continue;
        }
        for (var j, point in loop)
        {
            const from = vector(point[0], point[1]);
            const next = loop[(j + 1) % size(loop)];
            const to = vector(next[0], next[1]);
            if (size(next) == 4)
            {
                skArc(sketch, "arc" ~ i ~ "." ~ j, { "start" : from, "mid" : vector(next[2], next[3]), "end" : to });
            }
            else
            {
                skLineSegment(sketch, "line" ~ i ~ "." ~ j, { "start" : from, "end" : to });
            }
        }
    }
    skSolve(sketch);
    extrude(context, id + "extrude", qSketchRegion(id + "sketch"), sketchPlane.normal, depth);
    return qCreatedBy(id + "extrude", EntityType.BODY);
}

function extrude(context is Context, id is Id, regions is Query, direction is Vector, depth is ValueWithUnits)
{
    opExtrude(context, id, { "entities" : regions, "direction" : direction, "endBound" : BoundingType.BLIND, "endDepth" : depth });
}

/** A rectangle from x `left` to `right`, `halfHeight` either side of the sketch's x axis. */
function rectangle(left is ValueWithUnits, right is ValueWithUnits, halfHeight is ValueWithUnits) returns array
{
    return [[left, -halfHeight], [right, -halfHeight], [right, halfHeight], [left, halfHeight]];
}

/** A rectangle centered on the sketch's origin, its corners rounded to `r`. */
function roundedRectangle(halfLength is ValueWithUnits, halfWidth is ValueWithUnits, r is ValueWithUnits) returns array
{
    const bend = r * (1 - sqrt(0.5));
    return [
            [-halfLength + r, -halfWidth],
            [halfLength - r, -halfWidth],
            [halfLength, -halfWidth + r, halfLength - bend, -halfWidth + bend],
            [halfLength, halfWidth - r],
            [halfLength - r, halfWidth, halfLength - bend, halfWidth - bend],
            [-halfLength + r, halfWidth],
            [-halfLength, halfWidth - r, -halfLength + bend, halfWidth - bend],
            [-halfLength, -halfWidth + r],
            [-halfLength + r, -halfWidth, -halfLength + bend, -halfWidth + bend]
        ];
}

function circle(x is ValueWithUnits, y is ValueWithUnits, radius is ValueWithUnits) returns array
{
    return [x, y, radius];
}

/**
 * Builds a fastener with `build` at the origin, deletes its mate connectors, and moves it onto `placement`, coloured
 * `appearance`. Returns its mass, in steel.
 */
function placeFastener(context is Context, id is Id, placement is CoordSystem, appearance is Color, build is function) returns ValueWithUnits
{
    const partId = id + "part";
    build(partId);
    opDeleteBodies(context, id + "deleteConnectors", {
                "entities" : qCreatedBy(partId, EntityType.BODY)->qBodyType(BodyType.MATE_CONNECTOR)
            });
    const part = qCreatedBy(partId, EntityType.BODY)->qBodyType(BodyType.SOLID);
    opTransform(context, id + "place", { "bodies" : part, "transform" : toWorld(placement) });
    setProperty(context, { "entities" : qOwnedByBody(part, EntityType.FACE), "propertyType" : PropertyType.APPEARANCE, "value" : appearance });
    return evVolume(context, { "entities" : part }) * STEEL.density;
}

function colorFaces(context is Context, bodies is Query, rgb is array)
{
    setProperty(context, { "entities" : qOwnedByBody(bodies, EntityType.FACE), "propertyType" : PropertyType.APPEARANCE, "value" : toColor(rgb) });
}

function toColor(rgb is array) returns Color
{
    return color(rgb[0], rgb[1], rgb[2]);
}
