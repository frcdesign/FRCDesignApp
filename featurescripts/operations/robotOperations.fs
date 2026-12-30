FeatureScript 2960;
/**
 * What the features build, as functions of plain numbers instead of a dialog's selections, for code (and FRCDesignApp's
 * assembly files) to call.
 */
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/cutStock.fs", version : "");
import(path : "core/linearStock.fs", version : "");
import(path : "core/sketchData.fs", version : "");
import(path : "released/belt/robotBeltCommon.fs", version : "");
import(path : "released/belt/robotPulley.fs", version : "");
import(path : "released/belt/robotPulleyCommon.fs", version : "");
import(path : "released/frame/robotFrame.fs", version : "");
import(path : "released/gear/gearCommon.fs", version : "");
import(path : "released/nutStrip/robotNutStrip.fs", version : "");
import(path : "released/printAdapter/robotPrintAdapter.fs", version : "");
import(path : "released/shaft/robotShaft.fs", version : "");
export import(path : "released/belt/robotBeltTables.gen.fs", version : "");
export import(path : "released/frame/frameTables.gen.fs", version : "");
export import(path : "released/nutStrip/nutStripTables.gen.fs", version : "");
export import(path : "released/shaft/robotShaftTables.gen.fs", version : "");

/**
 * Creates a length of FRC tube, channel, angle or extrusion as it's sold, holes and all: Robot frame's, cut to length.
 *
 * @param definition {{
 *      @field location {CoordSystem} : The middle of its start, its length along Z and its width along X.
 *      @field frame {LookupTablePath} : In `frcFrameTable`.
 *      @field length {ValueWithUnits} :
 *      @field holeStart {ValueWithUnits} : @optional From its start to its first hole. As it's sold without.
 * }}
 */
export function opRobotFrame(context is Context, id is Id, definition is map)
{
    const entry = getLookupTable(frcFrameTable, definition.frame);
    const shift = (definition.holeStart ?? entry.tieStart) - entry.tieStart;
    const stock = mergeMaps(entry, {
                "xRows" : holeRows(entry.xRows, shift),
                "yRows" : holeRows(entry.yRows, shift),
                "isFrame" : true,
                "tieStart" : entry.tieStart + shift
            }) as Stock;
    const placement = { "program" : Program.FRC, "tieHoles" : false, "flip" : false };
    const ends = { "lead" : 0 * meter, "cuts" : [], "parts" : [] };
    const made = buildCutStock(context, id, placement, stock, definition.location, definition.length, ends);
    setStockProperties(context, made.body, placement, stock, definition.length);
}

/**
 * Creates a length of FRC nut strip as it's sold, tapped holes and all: Robot nut strip's, cut to length.
 *
 * @param definition {{
 *      @field location {CoordSystem} : The middle of its start, its length along Z and its width along X.
 *      @field nutStrip {LookupTablePath} : In `frcNutStripTable`.
 *      @field length {ValueWithUnits} :
 * }}
 */
export function opRobotNutStrip(context is Context, id is Id, definition is map)
{
    const stock = nutStripStock(getLookupTable(frcNutStripTable, definition.nutStrip));
    const placement = { "program" : Program.FRC, "tieHoles" : false, "flip" : false };
    const ends = { "lead" : 0 * meter, "cuts" : [], "parts" : [] };
    const made = buildCutStock(context, id, placement, stock, definition.location, definition.length, ends);
    setStockProperties(context, made.body, placement, stock, definition.length);
}

/**
 * Creates a length of FRC shaft as it's sold, up along `plane`'s normal: Robot shaft's, its ends plain. `id` has to be a
 * feature's own, as Robot shaft's does.
 *
 * @param definition {{
 *      @field plane {Plane} :
 *      @field shaft {LookupTablePath} : In `frcShaftTable`.
 *      @field length {ValueWithUnits} :
 * }}
 */
export function opRobotShaft(context is Context, id is Id, definition is map)
{
    const location = sketchLocation(context, id + "location", definition.plane);
    // Which deletes the sketch, too
    robotShaft(context, id, {
                "program" : Program.FRC,
                "shaftSource" : ShaftSource.COTS,
                "presetShaft" : false,
                "factoryGrooved" : false,
                "factoryEnd" : false,
                "frcShaft" : definition.shaft,
                "location" : location,
                "endBound" : StockBoundingType.BLIND,
                "secondDirectionBound" : StockBoundingType.BLIND,
                "depth" : definition.length,
                "oppositeDirection" : false,
                "symmetric" : false,
                "hasSecondDirection" : false,
                "startOffset" : false,
                "mirrorShaft" : false,
                "modifyFirstEnd" : false,
                "modifySecondEnd" : false,
                "symmetricEnds" : false,
                "firstEndOperation" : EndOperation.TAPPED_HOLE,
                "firstEndMetricOperation" : MetricEndOperation.TAPPED_HOLE
            });
}

/**
 * Creates a gear centered on `plane`, up along its normal: Robot gear's involute teeth, straight or slanted.
 *
 * @param definition {{
 *      @field plane {Plane} :
 *      @field module {ValueWithUnits} : 1 in. over its diametral pitch.
 *      @field teeth {number} :
 *      @field pressureAngle {ValueWithUnits} :
 *      @field thickness {ValueWithUnits} :
 *      @field helix {ValueWithUnits} : @optional The angle its teeth slant at, negative for a left hand. Its mate's is the opposite.
 *      @field boreDiameter {ValueWithUnits} : @optional Across a hex's flats.
 *      @field hexBore {boolean} : @requiredif {`boreDiameter` is set}
 *      @field holes {array} : @optional Each a map of `center` (a Vector on the plane) and `diameter`.
 * }}
 */
export function opRobotGear(context is Context, id is Id, definition is map)
{
    const form = getGearForm(definition.module, definition.teeth, definition.pressureAngle, 1, 0 * meter);
    const helix = definition.helix ?? 0 * degree;
    if (helix == 0 * degree)
    {
        opExtrude(context, id + "gear", {
                    "entities" : sketchGearProfile(context, id + "profile", definition.plane, form, undefined),
                    "direction" : definition.plane.normal,
                    "endBound" : BoundingType.BLIND,
                    "endDepth" : definition.thickness
                });
    }
    else
    {
        loftHelicalGear(context, id, definition, form);
    }

    const holes = definition.holes ?? [];
    if (definition.boreDiameter != undefined || holes != [])
    {
        const sketch = newSketchOnPlane(context, id + "holes", { "sketchPlane" : definition.plane });
        if (definition.boreDiameter != undefined && definition.hexBore)
        {
            const radius = definition.boreDiameter / sqrt(3);
            skRegularPolygon(sketch, "bore", { "center" : vector(0, 0) * meter, "firstVertex" : vector(radius, 0 * meter), "sides" : 6 });
        }
        else if (definition.boreDiameter != undefined)
        {
            skCircle(sketch, "bore", { "center" : vector(0, 0) * meter, "radius" : definition.boreDiameter / 2 });
        }
        for (var i, hole in holes)
        {
            skCircle(sketch, "hole" ~ i, { "center" : hole.center, "radius" : hole.diameter / 2 });
        }
        skSolve(sketch);
        opExtrude(context, id + "cutters", {
                    "entities" : qSketchRegion(id + "holes"),
                    "direction" : definition.plane.normal,
                    "endBound" : BoundingType.BLIND,
                    "endDepth" : definition.thickness
                });
        opBoolean(context, id + "cut", {
                    "targets" : qCreatedBy(id + "gear", EntityType.BODY),
                    "tools" : qCreatedBy(id + "cutters", EntityType.BODY),
                    "operationType" : BooleanOperationType.SUBTRACTION
                });
    }
    opDeleteBodies(context, id + "cleanup", { "entities" : qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES) });
}

/** How far a helical gear's teeth turn between the profiles it's lofted through, at most. */
const HELIX_STEP = 10 * degree;

/** Lofts a helical gear's teeth through its profile, turned further each step up. */
function loftHelicalGear(context is Context, id is Id, definition is map, form is map)
{
    const gearPlane = definition.plane;
    const turn = definition.thickness * tan(definition.helix) / form.pitchRadius * radian;
    const steps = max(2, ceil(abs(turn) / HELIX_STEP));
    var profiles = [];
    for (var i = 0; i <= steps; i += 1)
    {
        const angle = turn * i / steps;
        const x = gearPlane.x * cos(angle) + cross(gearPlane.normal, gearPlane.x) * sin(angle);
        const at = plane(gearPlane.origin + gearPlane.normal * definition.thickness * i / steps, gearPlane.normal, x);
        profiles = append(profiles, sketchGearProfile(context, id + "profile" + i, at, form, undefined));
    }
    opLoft(context, id + "gear", { "profileSubqueries" : profiles });
}

/**
 * Creates a printed pulley centered on `plane`, its axis along its normal: Robot pulley's.
 *
 * @param definition {{
 *      @field plane {Plane} :
 *      @field belt {string} : In `frcBeltTypeTable`: `5mm HTD`, `3mm GT2` or `RT25`.
 *      @field beltWidth {ValueWithUnits} : @optional An RT25 belt has only one.
 *      @field teeth {number} :
 *      @field flangeSize {FlangeSize} : @optional Without, it has none.
 *      @field boreDiameter {ValueWithUnits} : @optional Of the shaft it goes on, across a hex's flats.
 *      @field hexBore {boolean} : @requiredif {`boreDiameter` is set}
 * }}
 */
export function opRobotPulley(context is Context, id is Id, definition is map)
{
    robotPulley(context, id, mergeMaps(robotPulleyBelt(definition), {
                    "creationMethod" : CreationMethod.MANUAL,
                    "location" : sketchLocation(context, id + "location", definition.plane),
                    "libraryPulley" : false,
                    "pulleyKind" : PulleyKind.PULLEY,
                    "isCustomBeltWidth" : definition.belt != "RT25",
                    "pulleyTeeth" : definition.teeth,
                    "startOffset" : false,
                    "addFlanges" : definition.flangeSize != undefined,
                    "flangeSize" : definition.flangeSize,
                    "addBore" : definition.boreDiameter != undefined,
                    "boreType" : definition.hexBore ?? false ? BoreType.HEX : BoreType.HOLE,
                    "hexWidth" : definition.boreDiameter,
                    "boreDiameter" : definition.boreDiameter,
                    "fit" : Fit.CLOSE,
                    "entranceChamfer" : false,
                    "addText" : false,
                    "twoBelts" : false,
                    "addProfileOffset" : false,
                    "addMateConnectors" : false,
                    "allowSimplification" : false,
                    "index" : 0
                }));
    opDeleteBodies(context, id + "deleteLocation", { "entities" : qCreatedBy(id + "location", EntityType.BODY) });
}

/**
 * Creates one printed part from `layers` stacked up from `plane`: pulleys, gears and plain rounds, with a bore through
 * them all and a seat for a bearing in each end.
 *
 * @param definition {{
 *      @field plane {Plane} :
 *      @field layers {array} : From the bottom, each what `opRobotPulley` or `opRobotGear` takes, or a round's `across` and `length`.
 *      @field boreDiameter {ValueWithUnits} : @optional Across a hex's flats.
 *      @field hexBore {boolean} : @requiredif {`boreDiameter` is set}
 *      @field seatDiameter {ValueWithUnits} : @optional
 *      @field seatDepth {ValueWithUnits} : @requiredif {`seatDiameter` is set}
 * }}
 */
export function opRobotHub(context is Context, id is Id, definition is map)
{
    const lengths = hubLayerLengths(definition.layers);
    const up = function(height) { return plane(definition.plane.origin + definition.plane.normal * height, definition.plane.normal, definition.plane.x); };
    const round = function(roundId, diameter, from, to)
        {
            fCylinder(context, roundId, { "bottomCenter" : up(from).origin, "topCenter" : up(to).origin, "radius" : diameter / 2 });
        };
    var height = 0 * meter;
    for (var i, layer in definition.layers)
    {
        const layerId = id + "layer" + i;
        if (layer.belt != undefined)
        {
            opRobotPulley(context, layerId, mergeMaps(layer, { "plane" : up(height + lengths[i] / 2) }));
        }
        else if (layer.module != undefined)
        {
            opRobotGear(context, layerId, mergeMaps(layer, { "plane" : up(height) }));
        }
        else
        {
            round(layerId, layer.across, height, height + lengths[i]);
        }
        height += lengths[i];
    }
    const hub = qCreatedBy(id + "layer", EntityType.BODY)->qBodyType(BodyType.SOLID);
    if (size(lengths) > 1)
    {
        opBoolean(context, id + "union", { "tools" : hub, "operationType" : BooleanOperationType.UNION });
    }
    if (definition.boreDiameter != undefined)
    {
        if (definition.hexBore)
        {
            const sketch = newSketchOnPlane(context, id + "boreSketch", { "sketchPlane" : definition.plane });
            skRegularPolygon(sketch, "bore", { "center" : vector(0, 0) * meter, "firstVertex" : vector(definition.boreDiameter / sqrt(3), 0 * meter), "sides" : 6 });
            skSolve(sketch);
            opExtrude(context, id + "cutter" + "bore", {
                        "entities" : qSketchRegion(id + "boreSketch"),
                        "direction" : definition.plane.normal,
                        "endBound" : BoundingType.BLIND,
                        "endDepth" : height
                    });
            opDeleteBodies(context, id + "deleteBoreSketch", { "entities" : qCreatedBy(id + "boreSketch", EntityType.BODY) });
        }
        else
        {
            round(id + "cutter" + "bore", definition.boreDiameter, 0 * meter, height);
        }
    }
    if (definition.seatDiameter != undefined)
    {
        round(id + "cutter" + "bottomSeat", definition.seatDiameter, 0 * meter, definition.seatDepth);
        round(id + "cutter" + "topSeat", definition.seatDiameter, height - definition.seatDepth, height);
    }
    const cutters = qCreatedBy(id + "cutter", EntityType.BODY)->qBodyType(BodyType.SOLID);
    if (definition.boreDiameter != undefined && definition.seatDiameter != undefined)
    {
        // Each cut takes as long as the hub has faces, so they're one
        opBoolean(context, id + "uniteCutters", { "tools" : cutters, "operationType" : BooleanOperationType.UNION });
    }
    if (!isQueryEmpty(context, cutters))
    {
        opBoolean(context, id + "cut", { "targets" : hub, "tools" : cutters, "operationType" : BooleanOperationType.SUBTRACTION });
    }
}

/** How long each layer of an `opRobotHub` is along its axis. */
export function hubLayerLengths(layers is array) returns array
{
    return mapArray(layers, function(layer)
        {
            if (layer.belt == undefined)
            {
                return layer.thickness ?? layer.length;
            }
            const belt = getBeltTypeValue(robotPulleyBelt(layer));
            const flanges = layer.flangeSize == undefined ? 0 * meter : 2 * getFlangeWidth(belt.beltType, layer.flangeSize, UnitSystem.IMPERIAL);
            return getBasePulleyTeethWidth(belt.beltType, belt.beltWidth, UnitSystem.IMPERIAL) + flanges;
        });
}

/** Robot pulley's belt, for `opRobotPulley`'s. */
function robotPulleyBelt(definition is map) returns map
{
    const path = definition.belt == "RT25" ? { "beltType" : definition.belt } : { "beltType" : definition.belt, "width" : "Custom" };
    return { "program" : Program.FRC, "frcBeltTypePath" : path as LookupTablePath, "customBeltWidth" : definition.beltWidth };
}

/**
 * Cuts the pocket for a 3D print adapter into the end of `body`: Robot print adapter's.
 *
 * @param definition {{
 *      @field body {Query} :
 *      @field plane {Plane} : On its axis, facing the end the adapter is pressed into.
 *      @field partNumber {string} : One of `PRINT_ADAPTERS`'.
 * }}
 */
export function opRobotPrintAdapterPocket(context is Context, id is Id, definition is map)
{
    const bounds = evBox3d(context, { "topology" : definition.body, "cSys" : planeToCSys(definition.plane), "tight" : true });
    const end = plane(definition.plane.origin + definition.plane.normal * bounds.maxCorner[2], definition.plane.normal, definition.plane.x);
    robotPrintAdapter(context, id, mergeMaps(printAdapterChoice(definition.partNumber), {
                    "useBoss" : true,
                    "location" : sketchLocation(context, id + "location", end),
                    "oppositeDirection" : false,
                    "fit" : Fit.CLOSE,
                    "scope" : definition.body,
                    "addBore" : false
                }));
    opDeleteBodies(context, id + "deleteLocation", { "entities" : qCreatedBy(id + "location", EntityType.BODY) });
}

/**
 * Creates a 3D print adapter itself, up from `plane`: the one Robot print adapter cuts a pocket for.
 *
 * @param definition {{
 *      @field plane {Plane} :
 *      @field partNumber {string} : One of `PRINT_ADAPTERS`'.
 * }}
 */
export function opRobotPrintAdapter(context is Context, id is Id, definition is map)
{
    const choice = printAdapterChoice(definition.partNumber);
    const adapter = getPrintAdapter(choice);
    createSketchDataArray(context, id + "profile", { "plane" : definition.plane, "sketchDataArray" : adapter.profile });
    const bore = sketchBoreProfile(context, id + "bore", mergeMaps(choice, { "boreType" : PrintBoreType.SPLINE_XS }), definition.plane);
    for (var name, faces in { "adapter" : qCreatedBy(id + "profile", EntityType.FACE), "cutter" : bore })
    {
        opExtrude(context, id + name, {
                    "entities" : faces,
                    "direction" : definition.plane.normal,
                    "endBound" : BoundingType.BLIND,
                    "endDepth" : adapter.depth
                });
    }
    opBoolean(context, id + "cut", {
                "targets" : qCreatedBy(id + "adapter", EntityType.BODY),
                "tools" : qCreatedBy(id + "cutter", EntityType.BODY),
                "operationType" : BooleanOperationType.SUBTRACTION
            });
    opDeleteBodies(context, id + "cleanup", { "entities" : qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES) });
}

/**
 * A sketch point at the origin facing up, for a feature to be placed at.
 */
export function pointUp(context is Context, id is Id) returns map
{
    return { "location" : sketchLocation(context, id + "sketch", XY_PLANE) };
}

/**
 * A sketch point at the origin facing along X, with its own X up, for a feature that makes cut stock.
 */
export function pointAlongX(context is Context, id is Id) returns map
{
    return { "location" : sketchLocation(context, id + "sketch", plane(vector(0, 0, 0) * meter, X_DIRECTION, Z_DIRECTION)) };
}

/**
 * What a 3D print adapter is called, how far into a print it goes, and Robot print adapter's choice of it.
 */
export function printAdapterInfo(partNumber is string) returns map
{
    const choice = printAdapterChoice(partNumber);
    const adapter = getPrintAdapter(choice);
    return {
            "partNumber" : adapter.partNumber,
            "url" : adapter.url,
            "vendor" : adapter.vendor,
            "pocket" : getPocketDepth(mergeMaps(choice, { "useBoss" : true })),
            "choice" : choice
        };
}

/**
 * The part number of every 3D print adapter.
 */
export function printAdapterNumbers() returns array
{
    var numbers = [];
    for (var adapters in values(PRINT_ADAPTERS))
    {
        numbers = concatenateArrays([numbers, mapArray(values(adapters), adapter => adapter.partNumber)]);
    }
    return numbers;
}

/** Robot print adapter's choice of the adapter sold as `partNumber`. */
function printAdapterChoice(partNumber is string) returns map
{
    for (var vendor, adapters in PRINT_ADAPTERS)
    {
        for (var value, adapter in adapters)
        {
            if (adapter.partNumber == partNumber)
            {
                return { "adapterVendor" : vendor, (PRINT_ADAPTER_PARAMETERS[vendor]) : value };
            }
        }
    }
    throw regenError("No 3D print adapter is sold as " ~ partNumber ~ ". There are " ~ join(printAdapterNumbers(), ", ") ~ ".");
}

/** A sketch point at `plane`'s origin, for a feature to go on. */
function sketchLocation(context is Context, id is Id, location is Plane) returns Query
{
    const sketch = newSketchOnPlane(context, id, { "sketchPlane" : location });
    skPoint(sketch, "point", { "position" : vector(0, 0) * meter });
    skSolve(sketch);
    return sketchEntityQuery(id, EntityType.VERTEX, "point");
}

/**
 * Creates a belt or chain pulled tight around pulleys, all inside it, as a smooth band.
 *
 * @param definition {{
 *      @field plane {Plane} : The middle of its width.
 *      @field pulleys {array} : Each a map of `center` (a Vector on the plane) and pitch `radius`.
 *      @field inside {ValueWithUnits} : How far inside its pitch line it reaches.
 *      @field outside {ValueWithUnits} : How far outside.
 *      @field width {ValueWithUnits} :
 * }}
 * @returns {ValueWithUnits} : The length of its pitch line.
 */
export function opRobotBelt(context is Context, id is Id, definition is map) returns ValueWithUnits
{
    const path = beltPath(definition.pulleys);
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : definition.plane });
    for (var side, offset in { "outside" : definition.outside, "inside" : -definition.inside })
    {
        for (var i, arc in path)
        {
            const next = path[(i + 1) % size(path)];
            const radius = arc.radius + offset;
            skArc(sketch, side ~ "Arc" ~ i, {
                        "start" : arc.center + toward(arc.from) * radius,
                        "mid" : arc.center + toward((arc.from + arc.to) / 2) * radius,
                        "end" : arc.center + toward(arc.to) * radius
                    });
            skLineSegment(sketch, side ~ "Line" ~ i, {
                        "start" : arc.center + toward(arc.to) * radius,
                        "end" : next.center + toward(arc.to) * (next.radius + offset)
                    });
        }
    }
    skSolve(sketch);
    opExtrude(context, id + "belt", {
                "entities" : qSketchRegion(id + "sketch", true),
                "direction" : definition.plane.normal,
                "startBound" : BoundingType.BLIND,
                "startDepth" : definition.width / 2,
                "endBound" : BoundingType.BLIND,
                "endDepth" : definition.width / 2
            });
    opDeleteBodies(context, id + "cleanup", { "entities" : qCreatedBy(id + "sketch", EntityType.BODY) });
    return beltLength(definition.pulleys);
}

/**
 * Opens a chain where an inline tensioner joins it: takes out what's between its two pins, and leaves a round end on each,
 * slotted for the tensioner's tab.
 *
 * @param definition {{
 *      @field chain {Query} : What `opRobotBelt` made.
 *      @field plane {Plane} : The middle of its width.
 *      @field pins {array} : The two pins' centers, each a Vector on the plane.
 *      @field pinRadius {ValueWithUnits} :
 *      @field thickness {ValueWithUnits} : The chain's, from inside to outside.
 *      @field width {ValueWithUnits} : The chain's.
 *      @field slotWidth {ValueWithUnits} : How much of its width the slot takes.
 *      @field slotRadius {ValueWithUnits} : The slot's round end's.
 * }}
 */
export function opRobotChainEnds(context is Context, id is Id, definition is map)
{
    const pins = definition.pins;
    const along = normalize(pins[1] - pins[0]);
    const across = vector(-along[1], along[0]);
    const extrude = function(name is string, width is ValueWithUnits, draw is function) returns Query
        {
            const sketch = newSketchOnPlane(context, id + name + "sketch", { "sketchPlane" : definition.plane });
            draw(sketch);
            skSolve(sketch);
            opExtrude(context, id + name + "extrude", {
                        "entities" : qSketchRegion(id + name + "sketch"),
                        "direction" : definition.plane.normal,
                        "startBound" : BoundingType.BLIND,
                        "startDepth" : width / 2,
                        "endBound" : BoundingType.BLIND,
                        "endDepth" : width / 2
                    });
            opDeleteBodies(context, id + name + "cleanup", { "entities" : qCreatedBy(id + name + "sketch", EntityType.BODY) });
            return qCreatedBy(id + name + "extrude", EntityType.BODY);
        };
    const circles = function(name is string, radius is ValueWithUnits) returns Query
        {
            return extrude(name, definition.width, function(sketch is Sketch)
                {
                    for (var i, pin in pins)
                    {
                        skCircle(sketch, "circle" ~ i, { "center" : pin, "radius" : radius });
                    }
                });
        };
    const between = function(name is string, width is ValueWithUnits, half is ValueWithUnits, isRound is boolean) returns Query
        {
            return extrude(name, width, function(sketch is Sketch)
                {
                    for (var i, pin in pins)
                    {
                        const out = (i == 0 ? -1 : 1) * along * half;
                        const side = across * half;
                        if (isRound)
                        {
                            skArc(sketch, "end" ~ i, { "start" : pin - side, "mid" : pin + out, "end" : pin + side });
                        }
                        else
                        {
                            skLineSegment(sketch, "end" ~ i, { "start" : pin - side, "end" : pin + side });
                        }
                        const edge = (i == 0 ? -1 : 1) * side;
                        skLineSegment(sketch, "side" ~ i, { "start" : pins[0] + edge, "end" : pins[1] + edge });
                    }
                });
        };
    const combine = function(name is string, tools is Query, operation is BooleanOperationType)
        {
            const isUnion = operation == BooleanOperationType.UNION;
            opBoolean(context, id + name, isUnion
                        ? { "tools" : qUnion(definition.chain, tools), "operationType" : operation }
                        : { "tools" : tools, "targets" : definition.chain, "operationType" : operation });
        };
    combine("open", between("gap", 2 * definition.width, definition.thickness, false), BooleanOperationType.SUBTRACTION);
    combine("round", circles("ends", definition.thickness / 2), BooleanOperationType.UNION);
    combine("cutSlot", between("slot", definition.slotWidth, definition.slotRadius, true), BooleanOperationType.SUBTRACTION);
    combine("join", circles("pins", definition.pinRadius), BooleanOperationType.UNION);
}

/**
 * Creates the end of a rope: it comes a quarter turn around the first of its wheels, goes counterclockwise around each, and
 * winds once around the last. One with no radius is only a point it starts at.
 *
 * @param definition {{
 *      @field plane {Plane} : The middle of the rope.
 *      @field pulleys {array} : As `opRobotBelt`'s, each `radius` to the middle of the rope, and `height` how far above the
 *          plane the rope is there.
 *      @field diameter {ValueWithUnits} : The rope's.
 * }}
 */
export function opRobotCableEnd(context is Context, id is Id, definition is map)
{
    const loop = beltPath(definition.pulleys);
    const first = indexOf(mapArray(loop, function(arc is map)
            {
                return arc.center;
            }), definition.pulleys[0].center);
    const path = concatenateArrays([subArray(loop, first), subArray(loop, 0, first)]);
    const heightOf = function(arc is map) returns Vector
        {
            for (var pulley in definition.pulleys)
            {
                if (pulley.center == arc.center)
                {
                    return pulley.height * definition.plane.normal;
                }
            }
        };
    const last = size(path) - 1;
    for (var i, arc in path)
    {
        const onPlane = function(point is Vector) returns Vector
            {
                return planeToWorld(definition.plane, point) + heightOf(arc);
            };
        if (i < last)
        {
            const next = path[i + 1];
            fCylinder(context, id + ("line" ~ i), {
                        "bottomCenter" : onPlane(arc.center + toward(arc.to) * arc.radius),
                        "topCenter" : planeToWorld(definition.plane, next.center + toward(arc.to) * next.radius) + heightOf(next),
                        "radius" : definition.diameter / 2
                    });
        }
        if (arc.radius <= definition.diameter / 2)
        {
            continue;
        }
        const from = i == 0 ? arc.to - 90 * degree : arc.from;
        const turn = i == last ? 360 * degree : arc.to - from;
        const out = toward(from);
        const profile = newSketchOnPlane(context, id + ("sketch" ~ i), {
                    "sketchPlane" : plane(onPlane(arc.center + out * arc.radius),
                        planeToWorld(definition.plane, vector(-out[1], out[0]) * meter) - definition.plane.origin)
                });
        skCircle(profile, "rope", { "center" : vector(0, 0) * meter, "radius" : definition.diameter / 2 });
        skSolve(profile);
        opRevolve(context, id + ("arc" ~ i), {
                    "entities" : qSketchRegion(id + ("sketch" ~ i)),
                    "axis" : line(onPlane(arc.center), definition.plane.normal),
                    "angleForward" : turn
                });
        opDeleteBodies(context, id + ("cleanup" ~ i), { "entities" : qCreatedBy(id + ("sketch" ~ i), EntityType.BODY) });
    }
}

/** The length of the pitch line of a belt pulled tight around `pulleys` (see `opRobotBelt`). */
export function beltLength(pulleys is array) returns ValueWithUnits
{
    const path = beltPath(pulleys);
    var length = 0 * meter;
    for (var i, arc in path)
    {
        const next = path[(i + 1) % size(path)];
        const start = arc.center + toward(arc.to) * arc.radius;
        length += arc.radius * (arc.to - arc.from) / radian + norm(next.center + toward(arc.to) * next.radius - start);
    }
    return length;
}

/** A belt type's pitch, and how far its band reaches inside and outside its pitch line. */
export function beltBand(beltType is BeltType) returns map
{
    const info = getBeltModelInfo(beltType);
    return { "pitch" : getBeltPitch(beltType), "inside" : info.insideThickness, "outside" : info.outsideThickness };
}

function toward(angle is ValueWithUnits) returns Vector
{
    return vector(cos(angle), sin(angle));
}

/**
 * The arcs a belt lies on, counterclockwise: each pulley's, `from` one angle `to` another. A side leaves two pulleys at the
 * same angle, where they reach equally far that way.
 */
function beltPath(pulleys is array) returns array
{
    if (size(pulleys) < 2)
    {
        throw regenError("A belt goes around two pulleys or more.");
    }
    var angles = [];
    for (var i, pulley in pulleys)
    {
        for (var j, other in pulleys)
        {
            const away = other.center - pulley.center;
            const distance = norm(away);
            if (i == j)
            {
                continue;
            }
            if (distance <= abs(pulley.radius - other.radius))
            {
                throw regenError("A belt's pulleys can't be inside each other.");
            }
            // From this one to the other, its side is square to where the belt faces
            const angle = atan2(away[1], away[0]) - acos((pulley.radius - other.radius) / distance);
            const reach = dot(pulley.center, toward(angle)) + pulley.radius;
            var isOutside = true;
            for (var each in pulleys)
            {
                isOutside = isOutside && dot(each.center, toward(angle)) + each.radius <= reach + TOLERANCE.zeroLength * meter;
            }
            if (isOutside)
            {
                angles = append(angles, { "from" : i, "to" : j, "angle" : angle, "distance" : distance });
            }
        }
    }
    var path = [];
    var at = 0;
    while (at < size(angles) && size(path) < size(pulleys))
    {
        const side = angles[at];
        const pulley = pulleys[side.to];
        // The side it leaves by: the first one counterclockwise, and the nearest pulley where several are in line
        var next = undefined;
        var turn = undefined;
        for (var i, each in angles)
        {
            if (each.from != side.to)
            {
                continue;
            }
            var angle = each.angle - side.angle;
            while (angle < -TOLERANCE.zeroAngle * radian)
            {
                angle += 360 * degree;
            }
            const isNearer = next == undefined || angle < turn - TOLERANCE.zeroAngle * radian ||
                (abs(angle - turn) <= TOLERANCE.zeroAngle * radian && each.distance < angles[next].distance);
            if (isNearer)
            {
                next = i;
                turn = angle;
            }
        }
        if (next == undefined)
        {
            break;
        }
        path = append(path, { "center" : pulley.center, "radius" : pulley.radius, "from" : side.angle, "to" : side.angle + turn });
        at = next;
        if (at == 0)
        {
            break;
        }
    }
    return path;
}

/**
 * Cuts a triangular grid of pockets through a plate: `lightenPockets`.
 *
 * @param definition {{
 *      @field body {Query} : The plate.
 *      @field plane {Plane} : Its bottom, which `loops` and `holes` are on.
 *      @field thickness {ValueWithUnits} :
 *      @field unit {ValueWithUnits} : What the numbers `lightenPockets` takes are in.
 * }} : And what `lightenPockets` takes.
 */
export function opRobotLighten(context is Context, id is Id, definition is map)
{
    const pockets = lightenPockets(definition);
    if (pockets == [])
    {
        throw regenError("Walls and ribs do not leave room for pockets.");
    }
    const sketch = newSketchOnPlane(context, id + "pockets", { "sketchPlane" : definition.plane });
    for (var i, pocket in pockets)
    {
        for (var j, side in roundedSides(pocket, definition.corner))
        {
            skLineSegment(sketch, "line" ~ i ~ "_" ~ j, { "start" : side.start * definition.unit, "end" : side.end * definition.unit });
            skArc(sketch, "arc" ~ i ~ "_" ~ j, {
                        "start" : side.end * definition.unit,
                        "mid" : side.mid * definition.unit,
                        "end" : side.next * definition.unit
                    });
        }
    }
    skSolve(sketch);
    opExtrude(context, id + "cutters", {
                "entities" : qSketchRegion(id + "pockets"),
                "direction" : definition.plane.normal,
                "endBound" : BoundingType.BLIND,
                "endDepth" : definition.thickness
            });
    opBoolean(context, id + "cut", {
                "targets" : definition.body,
                "tools" : qCreatedBy(id + "cutters", EntityType.BODY),
                "operationType" : BooleanOperationType.SUBTRACTION
            });
    opDeleteBodies(context, id + "cleanup", { "entities" : qCreatedBy(id + "pockets", EntityType.BODY) });
}

/**
 * The pockets that lighten a plate: a grid of triangles, each cut back to leave its walls and ribs. Every number is in one
 * unit, whichever it is.
 *
 * @param definition {{
 *      @field loops {array} : The plate's outline, counterclockwise, then each cutout, clockwise, as arrays of points.
 *      @field holes {array} : Each a map of `center` and `radius`.
 *      @field wall {number} : What's left along the edges and around the holes, at least.
 *      @field rib {number} : What's left between pockets.
 *      @field spacing {number} : Along each side of a triangle, from rib to rib.
 *      @field corner {number} : The pockets' corners' radius, which each has room for.
 * }}
 * @returns {array} : Each pocket's corners, counterclockwise, sharp.
 */
export function lightenPockets(definition is map) returns array
{
    const outline = definition.loops[0];
    const xs = mapArray(outline, point => point[0]);
    const ys = mapArray(outline, point => point[1]);
    const height = definition.spacing * sqrt(3) / 2;
    const rows = ceil((max(ys) - min(ys)) / height);
    const columns = ceil((max(xs) - min(xs)) / definition.spacing) + 1;
    // Centered, so that a plate the same on both sides stays so
    const left = (max(xs) + min(xs) - columns * definition.spacing) / 2;
    const bottom = (max(ys) + min(ys) - rows * height) / 2;
    var pockets = [];
    for (var row = 0; row < rows; row += 1)
    {
        for (var column = -1; column <= 2 * columns; column += 1)
        {
            const isUp = (row + column) % 2 == 0;
            const x = left + column * definition.spacing / 2;
            const low = bottom + row * height;
            const flat = isUp ? low : low + height;
            const point = isUp ? low + height : low;
            const triangle = isUp ?
                [vector(x, flat), vector(x + definition.spacing, flat), vector(x + definition.spacing / 2, point)] :
                [vector(x, flat), vector(x + definition.spacing / 2, point), vector(x + definition.spacing, flat)];
            const pocket = withRoom(trimmed(triangle, definition), definition.corner);
            if (pocket != [])
            {
                pockets = append(pockets, pocket);
            }
        }
    }
    return pockets;
}

/** A triangle of the grid, less its ribs and the walls that reach into it; `[]` where nothing's left. */
function trimmed(triangle is array, definition is map) returns array
{
    var pocket = triangle;
    for (var i, start in triangle)
    {
        pocket = cutBack(pocket, start, inward(start, triangle[(i + 1) % 3]), definition.rib / 2);
    }
    for (var loop in definition.loops)
    {
        for (var i, start in loop)
        {
            const end = loop[(i + 1) % size(loop)];
            if (pocket != [] && awayFrom(pocket, start, end) < definition.wall)
            {
                pocket = cutBack(pocket, start, inward(start, end), definition.wall);
            }
        }
    }
    for (var hole in definition.holes)
    {
        const clear = hole.radius + definition.wall;
        if (pocket == [] || awayFrom(pocket, hole.center, hole.center) >= clear)
        {
            continue;
        }
        // Cut square to the way that leaves the most
        var best = [];
        for (var corner in append(pocket, middleOf(pocket)))
        {
            if (corner == hole.center)
            {
                continue;
            }
            const left = cutBack(pocket, hole.center, normalize(corner - hole.center), clear);
            if (areaOf(left) > areaOf(best))
            {
                best = left;
            }
        }
        pocket = best;
    }
    if (pocket == [])
    {
        return [];
    }
    // One past the outline, or in a cutout, has no wall near it to be cut back from
    const middle = middleOf(pocket);
    for (var i, loop in definition.loops)
    {
        if (isInside(loop, middle) != (i == 0))
        {
            return [];
        }
    }
    return pocket;
}

/** A pocket with fewer corners where they're too close to be rounded; `[]` where it's too small to be. */
function withRoom(pocket is array, corner is number) returns array
{
    var left = pocket;
    while (size(left) >= 3)
    {
        const count = size(left);
        const backs = mapArray(range(0, count - 1), i => corner / tan(cornerAngle(left, i) / 2));
        var tight = undefined;
        for (var i = 0; i < count; i += 1)
        {
            const next = (i + 1) % count;
            if (norm(left[next] - left[i]) < backs[i] + backs[next])
            {
                tight = i;
                break;
            }
        }
        if (tight == undefined)
        {
            return left;
        }
        const either = mapArray([tight, (tight + 1) % count], i => removeElementAt(left, i));
        left = areaOf(either[0]) > areaOf(either[1]) ? either[0] : either[1];
    }
    return [];
}

/** Each side of a pocket between its rounded corners, then the arc after it: `start`, `end`, `mid` and `next`. */
function roundedSides(pocket is array, corner is number) returns array
{
    const count = size(pocket);
    return mapArray(range(0, count - 1), function(i)
        {
            const start = pocket[i];
            const end = pocket[(i + 1) % count];
            const after = pocket[(i + 2) % count];
            const half = cornerAngle(pocket, (i + 1) % count) / 2;
            const back = corner / tan(half);
            const before = normalize(end - start);
            const beyond = normalize(after - end);
            const middle = normalize(beyond - before);
            return {
                    "start" : start + before * corner / tan(cornerAngle(pocket, i) / 2),
                    "end" : end - before * back,
                    "mid" : end + middle * (corner / sin(half) - corner),
                    "next" : end + beyond * back
                };
        });
}

function cornerAngle(pocket is array, i is number) returns ValueWithUnits
{
    const count = size(pocket);
    const before = normalize(pocket[(i + count - 1) % count] - pocket[i]);
    const after = normalize(pocket[(i + 1) % count] - pocket[i]);
    return acos(clamp(dot(before, after), -1, 1));
}

/** The way into a counterclockwise loop, square to its side from `start` to `end`. */
function inward(start is Vector, end is Vector) returns Vector
{
    return normalize(vector(start[1] - end[1], end[0] - start[0]));
}

/** What's left of a convex pocket at least `distance` past `start` along `way`. */
function cutBack(pocket is array, start is Vector, way is Vector, distance is number) returns array
{
    var left = [];
    for (var i, point in pocket)
    {
        const next = pocket[(i + 1) % size(pocket)];
        const depth = dot(point - start, way) - distance;
        const nextDepth = dot(next - start, way) - distance;
        // A corner right on the cut is one corner, not two
        if (depth >= -TOLERANCE.zeroLength)
        {
            left = append(left, point);
        }
        else if (nextDepth > TOLERANCE.zeroLength)
        {
            left = append(left, point + (next - point) * depth / (depth - nextDepth));
        }
        if (depth > TOLERANCE.zeroLength && nextDepth < -TOLERANCE.zeroLength)
        {
            left = append(left, point + (next - point) * depth / (depth - nextDepth));
        }
    }
    return size(left) < 3 ? [] : left;
}

/** How far a convex pocket is from a segment: 0 where they meet. */
function awayFrom(pocket is array, start is Vector, end is Vector) returns number
{
    if (isInside(pocket, start))
    {
        return 0;
    }
    var least = undefined;
    for (var i, point in pocket)
    {
        const next = pocket[(i + 1) % size(pocket)];
        if (side(point, next, start) * side(point, next, end) < 0 && side(start, end, point) * side(start, end, next) < 0)
        {
            return 0;
        }
        const near = min([toSegment(point, start, end), toSegment(start, point, next), toSegment(end, point, next)]);
        least = least == undefined ? near : min(least, near);
    }
    return least;
}

function side(start is Vector, end is Vector, point is Vector) returns number
{
    return (end[0] - start[0]) * (point[1] - start[1]) - (end[1] - start[1]) * (point[0] - start[0]);
}

function toSegment(point is Vector, start is Vector, end is Vector) returns number
{
    const along = end - start;
    const length = squaredNorm(along);
    const part = length == 0 ? 0 : clamp(dot(point - start, along) / length, 0, 1);
    return norm(point - start - along * part);
}

function isInside(loop is array, point is Vector) returns boolean
{
    var isIn = false;
    for (var i, start in loop)
    {
        const end = loop[(i + 1) % size(loop)];
        if ((start[1] > point[1]) != (end[1] > point[1]) &&
            point[0] < (end[0] - start[0]) * (point[1] - start[1]) / (end[1] - start[1]) + start[0])
        {
            isIn = !isIn;
        }
    }
    return isIn;
}

function areaOf(pocket is array) returns number
{
    var area = 0;
    for (var i, point in pocket)
    {
        const next = pocket[(i + 1) % size(pocket)];
        area += (point[0] * next[1] - next[0] * point[1]) / 2;
    }
    return area;
}

function middleOf(pocket is array) returns Vector
{
    return sum(pocket) / size(pocket);
}
