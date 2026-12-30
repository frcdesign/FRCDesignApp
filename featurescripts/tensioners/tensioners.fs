FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/coreUtils.fs", version : "");
import(path : "core/choices.fs", version : "");
import(path : "core/libraryPart.fs", version : "");
import(path : "core/robotFeature.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
blockShapes::import(path : "elevatorBlocks/blockShapes.fs", version : "");
// Also exports the enums used as parameter types
export import(path : "tensioners/tensionerTables.gen.fs", version : "");

/**
 * Chain tensioners, generated for FRCDesignApp: WCP's Spartan tensioners and cam, and WCP's, REV's and The Thrifty Bot's
 * turnbuckles, in a Part Studio whose configuration sets every parameter and offers only what's sold (see
 * tensionerTables.ts).
 *
 * Each is one part, built from a few measured dimensions. The chain runs along X in the XY plane, its pins along Z. A
 * turnbuckle lies along X, centered on the origin. A Spartan's blocks sit either side of the origin along X, their teeth out along
 * the chain. A cam turns about Z, its flat side on the origin. A mate connector at the origin points up.
 */
annotation { "Feature Type Name" : "Chain tensioner",
        "Feature Type Description" : "A chain tensioner." ~ CREDIT }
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
        if (tensioner.kind == "spartan")
        {
            buildSpartan(context, id + "spartan", tensioner);
        }
        else if (tensioner.kind == "cam")
        {
            buildCam(context, id + "cam", tensioner);
        }
        else
        {
            buildTurnbuckle(context, id + "turnbuckle", tensioner);
        }
        if (tensioner.kind != "cam")
        {
            opBoolean(context, id + "union", {
                        "tools" : qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID),
                        "operationType" : BooleanOperationType.UNION
                    });
        }
        const body = qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID);

        opMateConnector(context, id + "mateConnector", {
                    "coordSystem" : coordSystem(WORLD_ORIGIN, X_DIRECTION, Z_DIRECTION),
                    "owner" : body
                });
        cleanup(context, id + "deleteSketches", qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES));

        setPartProperties(context, body, tensioner, tensioner.material == "STEEL" ? STEEL : ALUMINUM, BLACK);
    });

/**
 * A Spartan tensioner's pieces: two blocks, mirrored across the YZ plane, and two screws through them, heads on the +X
 * block and nuts on the -X one.
 */
function buildSpartan(context is Context, id is Id, spartan is map)
{
    const face = spartan.gap / 2 + spartan.base;
    for (var side in [1, -1])
    {
        buildBlock(context, id + (side > 0 ? "top" : "bottom"), spartan, side);
    }
    for (var side in [1, -1])
    {
        const screwId = id + (side > 0 ? "plusScrew" : "minusScrew");
        const y = side * spartan.holeSpacing / 2;
        // Its shank ends inside its head and nut
        cylinder(context, screwId + "shank", vector(-face - spartan.nutThickness / 2, y, 0 * meter), vector(face + spartan.headHeight / 2, y, 0 * meter), spartan.screwDiameter);
        cylinder(context, screwId + "head", vector(face, y, 0 * meter), vector(face + spartan.headHeight, y, 0 * meter), spartan.headDiameter);
        // Flats toward the tooth and the end tab, which it only just clears
        const nut = hexPrism(context, screwId + "nut", plane(vector(-face, y, 0 * meter), -X_DIRECTION, Y_DIRECTION), spartan.nutThickness, spartan.nutFlats);
        colorFaces(context, nut, ZINC_COATED_STEEL);
    }
}

/**
 * One of a Spartan's blocks, out from the YZ plane along `side` * X: its base, with a low tab at each end, and its tooth.
 */
function buildBlock(context is Context, id is Id, spartan is map, side is number)
{
    const start = spartan.gap / 2;
    const top = start + spartan.base;
    // Between two opposite corners, their x out from the YZ plane
    const cuboid = function(name is string, x1 is ValueWithUnits, y1 is ValueWithUnits, x2 is ValueWithUnits, y2 is ValueWithUnits, depth is ValueWithUnits) returns Query
        {
            return prism(context, id + name, plane(-depth / 2 * Z_DIRECTION, Z_DIRECTION, X_DIRECTION), depth, function(sketch is Sketch)
                {
                    skRectangle(sketch, "rectangle", { "firstCorner" : vector(side * x1, y1), "secondCorner" : vector(side * x2, y2) });
                });
        };

    const base = plane(side * start * X_DIRECTION, side * X_DIRECTION, Y_DIRECTION);
    const block = prism(context, id + "block", base, spartan.base + spartan.tabHeight, function(sketch is Sketch)
        {
            skRoundedRectangle(sketch, spartan.length, spartan.width, spartan.cornerRadius);
        });

    const betweenTabs = cuboid("betweenTabs", top, -spartan.tabStart, top + 2 * spartan.tabHeight, spartan.tabStart, 2 * spartan.width);
    subtract(context, id + "cutBetweenTabs", block, betweenTabs);

    const tooth = cuboid("tooth", start + spartan.base / 2, -spartan.toothWidth / 2, top + spartan.toothHeight, spartan.toothWidth / 2, spartan.toothDepth);
    if (spartan.slotDepth > 0 * meter)
    {
        const tip = top + spartan.toothHeight;
        const slot = cuboid("slot", tip - spartan.slotDepth, -spartan.slotWidth / 2, tip + spartan.slotDepth, spartan.slotWidth / 2, 2 * spartan.toothDepth);
        subtract(context, id + "cutSlot", tooth, slot);
    }
    colorFaces(context, qUnion(block, tooth), BLACK);
}

/**
 * A turnbuckle's pieces along X: its hex body, a threaded rod right through it, its jam nuts, and a tab with a pin hole
 * on each end of the rod.
 */
function buildTurnbuckle(context is Context, id is Id, turnbuckle is map)
{
    const half = turnbuckle.bodyLength / 2;
    const bodyHex = hexPrism(context, id + "body", plane(-half * X_DIRECTION, X_DIRECTION, Z_DIRECTION), turnbuckle.bodyLength, turnbuckle.bodyFlats);
    colorFaces(context, bodyHex, BLACK);

    // Turned 30 degrees from the body, whose flats would otherwise merge with its nuts' and take one color
    const nutPlane = plane(half * X_DIRECTION, X_DIRECTION, Y_DIRECTION);
    const nutColor = turnbuckle.nutColor == "BLACK" ? BLACK : ZINC_COATED_STEEL;
    colorFaces(context, hexPrism(context, id + "plusNut", nutPlane, turnbuckle.nutThickness, turnbuckle.nutFlats), nutColor);
    if (turnbuckle.nuts == 2)
    {
        const nut = hexPrism(context, id + "minusNut", plane(-nutPlane.origin, -X_DIRECTION, Y_DIRECTION), turnbuckle.nutThickness, turnbuckle.nutFlats);
        colorFaces(context, nut, nutColor);
    }

    const plusStart = half + turnbuckle.nutThickness + turnbuckle.standoff;
    const minusStart = turnbuckle.nuts == 2 ? plusStart : half + turnbuckle.standoff;
    const rod = cylinder(context, id + "rod", -minusStart * X_DIRECTION, plusStart * X_DIRECTION, turnbuckle.rodDiameter);
    const plusTab = buildTab(context, id + "plusTab", turnbuckle, plusStart, 1);
    const minusTab = buildTab(context, id + "minusTab", turnbuckle, minusStart, -1);
    colorFaces(context, qUnion([rod, plusTab, minusTab]), BLACK);
}

/** A turnbuckle's tab on `side` of its body, in the XY plane: from `start` out, its end round about its pin hole. */
function buildTab(context is Context, id is Id, turnbuckle is map, start is ValueWithUnits, side is number) returns Query
{
    const radius = turnbuckle.tabWidth / 2;
    const tip = start + turnbuckle.tabLength;
    const pin = side * (tip - radius);
    return prism(context, id, plane(-turnbuckle.tabThickness / 2 * Z_DIRECTION, Z_DIRECTION, X_DIRECTION), turnbuckle.tabThickness, function(sketch is Sketch)
        {
            skPolyline(sketch, "sides", {
                        "points" : [vector(pin, radius), vector(side * start, radius), vector(side * start, -radius), vector(pin, -radius)]
                    });
            skArc(sketch, "end", { "start" : vector(pin, -radius), "mid" : vector(side * tip, 0 * meter), "end" : vector(pin, radius) });
            skCircle(sketch, "pin", { "center" : vector(pin, 0 * meter), "radius" : turnbuckle.pinDiameter / 2 });
        });
}

/** A cam from the XY plane up, its hex on top, and the threaded hole it turns about, right through. */
function buildCam(context is Context, id is Id, cam is map)
{
    const hole = blockShapes::tappedHole(Z_DIRECTION, [0, 0], cam.height, 0);
    // The hex's flats are across Y, as its STEP file has them
    blockShapes::buildPiece(context, id, BLACK, [
                [
                    blockShapes::prism(Z_DIRECTION, 0, cam.thickness, [cam.outline]),
                    blockShapes::prism(Z_DIRECTION, cam.thickness / 2, cam.height, [blockShapes::hexagon([0, 0], cam.hexFlats)])
                ],
                [hole]
            ]);
    blockShapes::markHoles(context, id + "mark", qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID), [hole]);
}

/** A hexagonal prism from `base` along its normal, `flats` across its flats, two of which face along `base`'s x axis. */
function hexPrism(context is Context, id is Id, base is Plane, length is ValueWithUnits, flats is ValueWithUnits) returns Query
{
    return prism(context, id, base, length, function(sketch is Sketch)
        {
            skRegularPolygon(sketch, "hex", {
                        "center" : vector(0, 0) * meter,
                        "firstVertex" : vector(0 * meter, flats / sqrt(3)),
                        "sides" : 6
                    });
        });
}

function cylinder(context is Context, id is Id, from is Vector, to is Vector, diameter is ValueWithUnits) returns Query
{
    return prism(context, id, plane(from, normalize(to - from)), norm(to - from), function(sketch is Sketch)
        {
            skCircle(sketch, "circle", { "center" : vector(0, 0) * meter, "radius" : diameter / 2 });
        });
}

/** Extrudes the outline `draw` sketches on `base`, less any loops inside it, along its normal by `length`. */
function prism(context is Context, id is Id, base is Plane, length is ValueWithUnits, draw is function) returns Query
{
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : base });
    draw(sketch);
    skSolve(sketch);
    opExtrude(context, id + "extrude", {
                "entities" : qSketchRegion(id + "sketch", true),
                "direction" : base.normal,
                "endBound" : BoundingType.BLIND,
                "endDepth" : length
            });
    return qCreatedBy(id + "extrude", EntityType.BODY);
}

/** A `length` by `width` rectangle centered on the sketch's origin, its corners rounded to `radius`. */
function skRoundedRectangle(sketch is Sketch, length is ValueWithUnits, width is ValueWithUnits, radius is ValueWithUnits)
{
    // Each corner's center, counterclockwise from the top right
    const x = length / 2 - radius;
    const y = width / 2 - radius;
    const centers = [vector(x, y), vector(-x, y), vector(-x, -y), vector(x, -y)];
    const onCorner = function(i is number, angle is ValueWithUnits) returns Vector
        {
            return centers[i % 4] + radius * vector(cos(angle), sin(angle));
        };
    for (var i = 0; i < 4; i += 1)
    {
        const start = i * 90 * degree;
        const end = start + 90 * degree;
        skArc(sketch, "arc" ~ i, { "start" : onCorner(i, start), "mid" : onCorner(i, start + 45 * degree), "end" : onCorner(i, end) });
        skLineSegment(sketch, "line" ~ i, { "start" : onCorner(i, end), "end" : onCorner(i + 1, end) });
    }
}

function colorFaces(context is Context, bodies is Query, appearance is Color)
{
    setProperty(context, { "entities" : qOwnedByBody(bodies, EntityType.FACE), "propertyType" : PropertyType.APPEARANCE, "value" : appearance });
}
