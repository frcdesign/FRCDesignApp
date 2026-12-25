FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/coreUtils.fs", version : "");
import(path : "core/boundary.fs", version : "");
import(path : "core/robotFeature.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "core/stockTags.fs", version : "");
import(path : "core/stdHole.fs", version : "");
// FRCDesign's bearing hats part set: a COTS hat's outline
import(path : "bearingHats/bearingHats.fs", version : "");
import(path : "bearings/bearings.fs", version : "");
// Exports MateConnectorAxisType, a parameter type
export import(path : "core/mounting.fs", version : "");
export import(path : "core/autoAssembly.fs", version : "");
export import(path : "released/bearing/bearingHatTables.gen.fs", version : "");
export import(path : "released/bearing/robotBearingTables.gen.fs", version : "");

export enum RetentionType
{
    annotation { "Name" : "Hat" }
    HAT,
    annotation { "Name" : "Screws" }
    SCREWS
}

export enum HatType
{
    annotation { "Name" : "COTS" }
    COTS,
    annotation { "Name" : "Standard hat" }
    STANDARD,
    annotation { "Name" : "Custom hat" }
    CUSTOM
}

/** A standard hat's mounting holes' centers, as WCP makes them. */
export enum HatCenters
{
    annotation { "Name" : "1.25 in" }
    _1_25_IN,
    annotation { "Name" : "1.5 in" }
    _1_5_IN,
    annotation { "Name" : "2 in" }
    _2_IN
}

export enum ScrewsType
{
    annotation { "Name" : "Standard screws" }
    STANDARD,
    annotation { "Name" : "Custom screws" }
    CUSTOM
}

predicate isCustomHat(definition is map)
{
    definition.retentionType == RetentionType.HAT;
    definition.hatType == HatType.CUSTOM;
}

/** A custom hat or custom screws, which their selections place, with no angle. */
predicate isCustom(definition is map)
{
    (definition.retentionType == RetentionType.HAT && definition.hatType == HatType.CUSTOM) ||
        (definition.retentionType == RetentionType.SCREWS && definition.screwsType == ScrewsType.CUSTOM);
}

/** A COTS hat, which is declared itself, whether its screws are or not. */
predicate declaresHat(definition is map)
{
    definition.retentionType == RetentionType.HAT;
    definition.hatType == HatType.COTS;
}

predicate useSingleHoleTable(definition is map)
{
    definition.retentionType == RetentionType.HAT;
    definition.hatType == HatType.COTS;
}

predicate useSingleClearanceHoleTable(definition is map)
{
    definition.retentionType == RetentionType.HAT;
    definition.hatType != HatType.COTS;
    !definition.cutMountingHoles;
}

/**
 * Whether the mounting holes are tapped, so a screw needs no nut: in the bearing's part, or a hat's alone when the
 * part's aren't cut.
 */
export function isTappedHoles(definition is map) returns boolean
{
    return !useSingleClearanceHoleTable(definition) && getHolePathAndValue(definition).path.holeType == "Tapped";
}

/**
 * Auto assembly: the screws a retention declares, FRCDesign's fasteners' in the holes' size, and their nuts.
 */
predicate autoAssemblyPredicate(definition is map)
{
    annotation { "Name" : "Auto assembly", "Default" : true, "UIHint" : ["REMEMBER_PREVIOUS_VALUE"],
                "Description" : "Declare a screw in each hole, for FRCDesign's Auto Assembly to insert." }
    definition.autoAssembly is boolean;

    annotation { "Group Name" : "Auto assembly", "Driving Parameter" : "autoAssembly", "Collapsed By Default" : false }
    {
        if (definition.autoAssembly)
        {
            annotation { "Group Name" : "Screw", "Collapsed By Default" : false }
            {
                annotation { "Name" : "Screw", "Lookup Table" : screwTable, "UIHint" : ["REMEMBER_PREVIOUS_VALUE"],
                            "Description" : "Automatic lets Auto Assembly choose each screw's length from what its hole goes through." }
                definition.screw is LookupTablePath;
            }

            if (!definition.holesTapped)
            {
                annotation { "Group Name" : "Nut", "Collapsed By Default" : false }
                {
                    annotation { "Name" : "Nut", "Lookup Table" : nutTable, "UIHint" : ["REMEMBER_PREVIOUS_VALUE"],
                                "Description" : "The nut on each screw, where it comes out the far side." }
                    definition.nut is LookupTablePath;
                }
            }
        }
    }

    if (definition.autoAssembly || declaresHat(definition))
    {
        showPreviewPredicate(definition);
    }
}

const SCREW_COUNT_BOUNDS = { (unitless) : [1, 2, 100] } as IntegerBoundSpec;

const HOLE_CIRCLE_BOUNDS = { (meter) : [1e-5, 0.0254 * 1.5, 500], (inch) : 1.5, (millimeter) : 38 } as LengthBoundSpec;

annotation { "Feature Type Name" : "Robot bearing retention",
        "Feature Type Description" : "Retain a bearing with a hat or screws." ~ CREDIT,
        "Manipulator Change Function" : "robotBearingHatManipulatorChange",
        "Editing Logic Function" : "robotBearingHatEditLogic",
        "Auto Assembly" : true,
        "Icon" : RobotIcon::BLOB_DATA
    }
export const robotBearingHat = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        // Set by editing logic, as conditions can't read lookup tables
        annotation { "Name" : "Has clearance", "UIHint" : ["ALWAYS_HIDDEN"], "Set By" : "hasTappedHoles" }
        definition.hasClearance is boolean;

        annotation { "Name" : "Holes tapped", "UIHint" : ["ALWAYS_HIDDEN"], "Set By" : "isTappedHoles" }
        definition.holesTapped is boolean;

        annotation { "Name" : "Retention type", "UIHint" : ["REMEMBER_PREVIOUS_VALUE", "HORIZONTAL_ENUM"] }
        definition.retentionType is RetentionType;

        if (definition.retentionType == RetentionType.HAT)
        {
            annotation { "Name" : "Hat type", "UIHint" : ["REMEMBER_PREVIOUS_VALUE", "HORIZONTAL_ENUM"] }
            definition.hatType is HatType;
        }
        else
        {
            annotation { "Name" : "Screws type", "UIHint" : ["REMEMBER_PREVIOUS_VALUE", "HORIZONTAL_ENUM"] }
            definition.screwsType is ScrewsType;
        }

        annotation { "Group Name" : "Selections", "Collapsed By Default" : false }
        {
            annotation {
                        "Name" : "Bearing edge to place retention",
                        "Filter" : GeometryType.CIRCLE && SketchObject.NO && EdgeTopology.TWO_SIDED && ConstructionObject.NO && ModifiableEntityOnly.YES && AllowMeshGeometry.NO && ActiveSheetMetal.NO,
                        "MaxNumberOfPicks" : 1
                    }
            definition.bearingEdge is Query;

            axisOrientationPredicate(definition);

            if (!isCustom(definition))
            {
                angleReferencePredicate(definition);
                angleOffsetPredicate(definition);
            }
        }

        if (definition.retentionType == RetentionType.HAT)
        {
            annotation { "Group Name" : "Bearing hat", "Collapsed By Default" : false }
            {
                if (definition.hatType == HatType.CUSTOM)
                {
                    annotation {
                                "Name" : "First mounting location",
                                "Filter" : ((EntityType.VERTEX || GeometryType.CIRCLE) && ModifiableEntityOnly.YES) || BodyType.MATE_CONNECTOR,
                                "MaxNumberOfPicks" : 1
                            }
                    definition.firstMountingLocation is Query;

                    annotation {
                                "Name" : "Second mounting location",
                                "Filter" : ((EntityType.VERTEX || GeometryType.CIRCLE) && ModifiableEntityOnly.YES) || BodyType.MATE_CONNECTOR,
                                "MaxNumberOfPicks" : 1
                            }
                    definition.secondMountingLocation is Query;

                    annotation { "Name" : "Connect mounting locations" }
                    definition.connectMountingLocations is boolean;
                }
                else if (definition.hatType == HatType.COTS)
                {
                    annotation { "Name" : "Hat", "Lookup Table" : hatTable, "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
                    definition.cotsHat is LookupTablePath;
                }
                else
                {
                    annotation { "Name" : "Hat centers", "Default" : HatCenters._2_IN, "UIHint" : ["REMEMBER_PREVIOUS_VALUE", "SHOW_LABEL"] }
                    definition.hatCenters is HatCenters;
                }

                if (definition.hatType != HatType.COTS)
                {
                    annotation { "Name" : "Cut mounting holes", "Default" : true, "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
                    definition.cutMountingHoles is boolean;
                }
            }
        }
        else
        {
            annotation { "Group Name" : "Screws", "Collapsed By Default" : false }
            {
                if (definition.screwsType == ScrewsType.CUSTOM)
                {
                    annotation {
                                "Name" : "Screw locations",
                                "Filter" : ((EntityType.VERTEX || GeometryType.CIRCLE) && ModifiableEntityOnly.YES) || BodyType.MATE_CONNECTOR
                            }
                    definition.screwLocations is Query;
                }
                else
                {
                    annotation { "Name" : "Screw count", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
                    isInteger(definition.screwCount, SCREW_COUNT_BOUNDS);

                    annotation { "Name" : "Override hole circle", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
                    definition.overrideHoleCircle is boolean;

                    if (definition.overrideHoleCircle)
                    {
                        annotation { "Name" : "Hole circle diameter" }
                        isLength(definition.holeCircleDiameter, HOLE_CIRCLE_BOUNDS);
                    }
                }
            }
        }

        annotation { "Group Name" : "Mounting holes", "Collapsed By Default" : false }
        {
            if (useSingleHoleTable(definition))
            {
                annotation { "Name" : "Hole table", "Lookup Table" : singleHoleTable, "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
                definition.singleHolePath is LookupTablePath;
            }
            else if (useSingleClearanceHoleTable(definition))
            {
                annotation { "Name" : "Hole table", "Lookup Table" : singleClearanceHoleTable, "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
                definition.singleClearanceHolePath is LookupTablePath;
            }
            else
            {
                annotation { "Name" : "Hole table", "Lookup Table" : holeTable, "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
                definition.holePath is LookupTablePath;
            }

            holeDiameterPredicate(definition);

            if (definition.hasClearance)
            {
                annotation { "Name" : "Tap drill diameter", "UIHint" : ["REMEMBER_PREVIOUS_VALUE", "SHOW_EXPRESSION"] }
                isLength(definition.tapDrillDiameter, HOLE_DIAMETER_BOUNDS);
            }
        }

        autoAssemblyPredicate(definition);
    }
    {
        const bearing = bearingFromEdge(context, id, definition);
        verifyHoleDiameter(context, id, definition);
        if (definition.retentionType == RetentionType.HAT)
        {
            retainWithHat(context, id, definition, bearing);
        }
        else
        {
            retainWithScrews(context, id, definition, bearing);
        }
        cleanup(context, id + "delete", qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES));
    });

/**
 * The bearing's bore, from its edge: the part it's in (`host`), its `diameter`, and the `plane` the retention sits on,
 * at its center, its normal out of the part, flipped, and turned to the angle reference and Angle (but for a custom hat
 * or screws, whose selections place them).
 */
function bearingFromEdge(context is Context, id is Id, definition is map) returns map
{
    verifyNonemptyQuery(context, definition, "bearingEdge", "Select a bearing edge to use.");

    const host = qOwnerBody(definition.bearingEdge)->qBodyType(BodyType.SOLID);
    if (isQueryEmpty(context, host))
    {
        throw regenError("The bearing edge must belong to a solid part.", ["bearingEdge"], definition.bearingEdge);
    }

    const holeFace = qAdjacent(definition.bearingEdge, AdjacencyType.EDGE, EntityType.FACE)->qGeometry(GeometryType.CYLINDER);
    if (evaluateQueryCount(context, holeFace) != 1)
    {
        throw regenError("The bearing edge must be adjacent to a single hole.", ["bearingEdge"], definition.bearingEdge);
    }

    const edgeCoordSystem = edgeOutOfHole(context, holeFace, definition.bearingEdge);
    var plane = plane(edgeCoordSystem);
    if (!isCustom(definition))
    {
        plane = applyAngleReference(context, definition, plane, "bearingEdge");
    }
    plane = applyAxisOrientation(definition, plane);
    const diameter = 2 * evCurveDefinition(context, { "edge" : definition.bearingEdge }).radius;
    if (!isCustom(definition))
    {
        addAngleOffsetManipulator(context, id, definition, plane, diameter);
        plane = applyAngleOffset(definition, plane);
    }
    return { "host" : host, "diameter" : diameter, "plane" : plane };
}

/**
 * The edge's coordinate system, its z axis out of the hole it's on.
 */
function edgeOutOfHole(context is Context, holeFace is Query, edge is Query) returns CoordSystem
{
    var coordSys = evCurveDefinition(context, { "edge" : edge }).coordSystem;
    const holeBox = evBox3d(context, {
                "topology" : holeFace,
                "cSys" : coordSystem(coordSys.origin, perpendicularVector(coordSys.zAxis), coordSys.zAxis),
                "tight" : true
            });
    if (tolerantGreaterThan(holeBox.maxCorner[2], 0 * meter))
    {
        coordSys.zAxis *= -1;
    }
    return coordSys;
}

/**
 * @param bearing {map} : From `bearingFromEdge`.
 */
function retainWithHat(context is Context, id is Id, definition is map, bearing is map)
{
    const plane = bearing.plane;
    var mountingLocations;
    if (definition.hatType == HatType.CUSTOM)
    {
        mountingLocations = getCustomMountingLocations(context, definition, plane);
    }
    else if (definition.hatType == HatType.COTS)
    {
        const hat = getLookupTable(hatTable, definition.cotsHat);
        mountingLocations = [vector(hat.holeNear, 0 * meter), vector(hat.holeFar, 0 * meter)];
    }
    else
    {
        const width = hatCenters(definition.hatCenters);
        mountingLocations = [vector(-width / 2, 0 * meter), vector(width / 2, 0 * meter)];
    }

    // The screws seat on the hat's top
    var top = plane;
    var owner;
    var seat = {};
    if (definition.hatType == HatType.COTS)
    {
        const hat = getLookupTable(hatTable, definition.cotsHat);
        const fitting = cotsHatBore(bearing.diameter);
        if (cotsHatBore(hat.outerDiameter) != fitting)
        {
            throw regenError("This hat is for a different bearing. Choose a " ~ fitting ~ " hat.", ["cotsHat", "bearingEdge"], definition.bearingEdge);
        }
        if (hat.product.documentId == "")
        {
            reportFeatureInfo(context, id, "FRCDesign's library doesn't have this hat yet, so it isn't declared for Auto Assembly.");
        }
        else
        {
            declarePart(context, id + "hat", {
                        "owner" : bearing.host,
                        "coordSystem" : coordSystem(plane.origin, plane.x, plane.normal),
                        "connector" : "mateConnector",
                        "declaration" : autoAssemblyDeclaration(AutoAssemblyKind.BEARING_HAT, hat.product as Product, {
                                    "boreDiameter" : bearing.diameter,
                                    "thickness" : hat.thickness
                                })
                    });
        }
        if (definition.showPreview)
        {
            previewHat(context, id + "hatPreview", plane, madeHat(hat.product));
        }
        // The hat isn't in the Part Studio: Auto Assembly goes through as thick a hole as it
        top.origin += plane.normal * hat.thickness;
        owner = bearing.host;
        seat = { "seatHeight" : hat.thickness, "seatHoleDiameter" : hat.holeDiameter };
    }
    else
    {
        owner = createBearingHat(context, id + "bearingHat", definition, plane, getBoreValues(bearing.diameter), mountingLocations);
        top.origin += plane.normal * BEARING_HAT_DEPTH;
    }
    if (definition.autoAssembly)
    {
        declareScrews(context, id + "screws", definition, top, mountingLocations, owner, bearing.host, seat);
    }

    if (definition.hatType == HatType.COTS || definition.cutMountingHoles)
    {
        cutMountingHoles(context, id, definition, plane, mountingLocations, bearing.host);
    }
}

/**
 * The outer diameter (`"1.125 in"`) of the hats table's bearing nearest a bore's diameter.
 */
export function cotsHatBore(boreDiameter is ValueWithUnits) returns string
{
    var nearest;
    var nearestGap;
    for (var hat in hatLeaves(hatTable))
    {
        const gap = abs(boreDiameter - hat.outerDiameter);
        if (nearestGap == undefined || gap < nearestGap)
        {
            nearest = hat.outerDiameter;
            nearestGap = gap;
        }
    }
    return toString(roundToPrecision(nearest / inch, 4)) ~ " in";
}

function hatLeaves(level is map) returns array
{
    if (level.entries == undefined)
    {
        return [level];
    }
    var found = [];
    for (var _, entry in level.entries)
    {
        found = concatenateArrays([found, hatLeaves(entry)]);
    }
    return found;
}

function hatCenters(centers is HatCenters) returns ValueWithUnits
{
    return {
                HatCenters._1_25_IN : 1.25 * inch,
                HatCenters._1_5_IN : 1.5 * inch,
                HatCenters._2_IN : 2 * inch
            }[centers];
}

/** How far a screw retention's holes clear the bore. */
const SCREW_WALL = 0.03 * inch;

/**
 * Where a screw retention's holes go: evenly around the bore from the plane's x axis, on a circle clearing the bore by
 * a wall, so a screw head over each overlaps the bearing, unless overridden.
 */
export function screwPositions(definition is map, boreDiameter is ValueWithUnits) returns array
{
    const count = definition.screwCount;
    const diameter = definition.overrideHoleCircle ? definition.holeCircleDiameter :
        boreDiameter + 2 * SCREW_WALL + definition.holeDiameter;
    return mapArray(range(0, count - 1), i => vector(cos(i * 360 * degree / count), sin(i * 360 * degree / count)) * diameter / 2);
}

/**
 * @param bearing {map} : From `bearingFromEdge`.
 */
function retainWithScrews(context is Context, id is Id, definition is map, bearing is map)
{
    const positions = definition.screwsType == ScrewsType.CUSTOM ?
        selectedPositions(context, definition, "screwLocations", "Select locations for the screws.", bearing.plane) :
        screwPositions(definition, bearing.diameter);
    if (definition.autoAssembly)
    {
        declareScrews(context, id + "screws", definition, bearing.plane, positions, bearing.host, bearing.host, {});
    }
    cutMountingHoles(context, id, definition, bearing.plane, positions, bearing.host);
}

/**
 * Declares a screw at each position, seated on `plane` (its z axis out of the hole), on `owner`: the Screw chosen, and
 * the Nut where the holes aren't tapped. With an Automatic length, Auto Assembly picks each from what its hole goes
 * through. Run it before the holes are cut: the preview measures what each goes through.
 * @param host {Query} : The bearing's part, which the screws go into.
 * @param seat {{
 *      @field seatHeight {ValueWithUnits} : @optional How far below the seat the Part Studio's holes start, through a
 *              part that isn't in it (a COTS hat).
 *      @field seatHoleDiameter {ValueWithUnits} : @requiredif {`seatHeight` is given.} That part's hole.
 * }}
 */
function declareScrews(context is Context, id is Id, definition is map, plane is Plane, positions is array, owner is Query, host is Query, seat is map)
{
    const path = getHoleTableAndPath(definition).path;
    if (path.holeType == "Tapped" && path.pitch != "32 tpi (UNF)")
    {
        reportFeatureInfo(context, id, "FRCDesign's fasteners have no #10-24 screws, so the screws aren't declared.");
        return;
    }
    const screw = getLookupTable(screwTable, definition.screw);
    var spec = { "holeType" : path.holeType };
    if (seat.seatHeight != undefined)
    {
        spec.seatHeight = seat.seatHeight;
        spec.seatHoleDiameter = seat.seatHoleDiameter;
    }
    var declaration = autoAssemblyDeclaration(AutoAssemblyKind.SCREW, screw.product as Product, spec);
    const nut = definition.holesTapped ? undefined : getLookupTable(nutTable, definition.nut);
    if (nut != undefined)
    {
        declaration.nut = nut.product;
    }
    for (var i, position in positions)
    {
        declarePart(context, id + ("screw" ~ (i + 1)), {
                    "owner" : owner,
                    "coordSystem" : coordSystem(planeToWorld(plane, position), plane.x, plane.normal),
                    "connector" : "mateConnector",
                    "declaration" : declaration
                });
    }
    if (definition.showPreview)
    {
        previewScrews(context, id + "preview", plane, positions, host, screw, nut);
    }
}

/** A #10 screw's thread's. */
const SCREW_DIAMETER = 0.19 * inch;

/**
 * Draws a screw at each position on `seatPlane`, and its nut on the far side of `host`. An Automatic
 * length is drawn just long enough: through the host, and the nut.
 * @param screw {map} : From `screwTable`.
 * @param nut : From `nutTable`, or undefined for tapped holes.
 */
function previewScrews(context is Context, id is Id, seatPlane is Plane, positions is array, host is Query, screw is map, nut)
{
    for (var i, position in positions)
    {
        const seat = planeToWorld(seatPlane, position);
        const crossings = evRaycast(context, { "entities" : host, "ray" : line(seat, -seatPlane.normal), "closest" : false });
        if (crossings == [])
        {
            // A custom screw picked off the part
            continue;
        }
        const depth = crossings[size(crossings) - 1].distance;
        const screwId = id + ("screw" ~ (i + 1));
        const length = screw.length ?? (depth + (nut == undefined ? 0 * meter : nut.height));
        const headRadius = screw.headDiameter / 2;
        const none = 0 * meter;
        // Half its section, from its axis: a flat head's top is at its seat, and any other's is above
        const headPoints = screw.countersunk != undefined ?
            [vector(none, none), vector(headRadius, none), vector(SCREW_DIAMETER / 2, -screw.headHeight)] :
            [vector(none, screw.headHeight), vector(headRadius, screw.headHeight), vector(headRadius, none), vector(SCREW_DIAMETER / 2, none)];
        const points = concatenateArrays([headPoints, [vector(SCREW_DIAMETER / 2, -length), vector(none, -length)]]);
        const section = newSketchOnPlane(context, screwId + "section", {
                    "sketchPlane" : plane(seat, cross(seatPlane.x, seatPlane.normal), seatPlane.x)
                });
        skPolyline(section, "section", { "points" : append(points, points[0]) });
        skSolve(section);
        opRevolve(context, screwId + "screw", {
                    "entities" : qSketchRegion(screwId + "section"),
                    "axis" : line(seat, seatPlane.normal),
                    "angleForward" : 360 * degree
                });
        if (nut != undefined)
        {
            var nutPlane = seatPlane;
            nutPlane.origin = seat - seatPlane.normal * depth;
            const nutSketch = newSketchOnPlane(context, screwId + "nutSketch", { "sketchPlane" : nutPlane });
            skRegularPolygon(nutSketch, "nut", {
                        "center" : vector(0, 0) * meter,
                        "firstVertex" : vector(nut.acrossFlats / 2 / cos(180 * degree / nut.sides), 0 * meter),
                        "sides" : nut.sides
                    });
            skSolve(nutSketch);
            opExtrude(context, screwId + "nut", {
                        "entities" : qSketchRegion(screwId + "nutSketch"),
                        "direction" : -seatPlane.normal,
                        "endBound" : BoundingType.BLIND,
                        "endDepth" : nut.height
                    });
        }
    }
    const drawn = qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID);
    if (!isQueryEmpty(context, drawn))
    {
        drawPreview(context, id, drawn);
    }
}

/**
 * A COTS hat as FRCDesign's bearing hats part set makes it, by its product's configuration, which leaves out the inputs
 * its studio hides.
 */
export function madeHat(product is map) returns map
{
    const chosen = product.configuration;
    return resolveChoices(BEARING_HATS, {
                    "vendor" : chosen.vendor == undefined ? undefined : BearingHatVendor[chosen.vendor],
                    "plateType" : chosen.plateType == undefined ? undefined : BearingHatType[chosen.plateType],
                    "style" : chosen.style == undefined ? undefined : BearingHatStyle[chosen.style],
                    "size" : chosen.size == undefined ? undefined : BearingHatSize[chosen.size],
                    "centers" : chosen.centers == undefined ? undefined : BearingHatCenters[chosen.centers]
                }, ["vendor", "plateType", "style", "size", "centers"]).made;
}

/**
 * Draws a COTS hat on `plane`: its outline, bore and holes, as thick as it is.
 * @param hat {map} : From `madeHat`.
 */
function previewHat(context is Context, id is Id, plane is Plane, hat is map)
{
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : plane });
    sketchHatOutline(sketch, hat);
    skCircle(sketch, "bore", { "center" : vector(0, 0) * meter, "radius" : hat.boreDiameter / 2 });
    for (var i, hole in hatHoles(hat))
    {
        skCircle(sketch, "hole" ~ i, { "center" : hole, "radius" : hat.holeDiameter / 2 });
    }
    skSolve(sketch);
    opExtrude(context, id + "plate", {
                "entities" : qSketchRegion(id + "sketch", true),
                "direction" : plane.normal,
                "endBound" : BoundingType.BLIND,
                "endDepth" : hat.thickness
            });
    drawPreview(context, id, qCreatedBy(id + "plate", EntityType.BODY));
}

const BEARING_HAT_ATTRIBUTE = "robotBearingHatAttribute";

/**
 * Verifies the hole diameter specified in the lookup table matches the parameter.
 * Note we don't need to do this for tapped holes since the std hole feature will always check that for us.
 */
function verifyHoleDiameter(context is Context, id is Id, definition is map)
{
    const lookupHoleDiameter = getHolePathAndValue(definition).value.holeDiameter->lookupTableEvaluate();
    if (!tolerantEquals(definition.holeDiameter, lookupHoleDiameter))
    {
        reportFeatureInfo(context, id, ErrorStringEnum.HOLE_PARAMS_OVERRIDDEN_INFO);
    }
}

function getBoreValues(boreDiameter is ValueWithUnits) returns map
{
    return {
            "boreDiameter" : boreDiameter,
            "outerDiameter" : boreDiameter + 0.25 * inch,
            "cBoreDiameter" : boreDiameter + 0.125 * inch,
        };
}

function getCustomMountingLocations(context is Context, definition is map, circlePlane is Plane) returns array
{
    return concatenateArrays([
                selectedPositions(context, definition, "firstMountingLocation", "Select a location for the first mounting hole.", circlePlane),
                selectedPositions(context, definition, "secondMountingLocation", "Select a location for the second mounting hole.", circlePlane)
            ]);
}

/**
 * Where each of a selection's vertices, mate connectors and circles' centers is on `plane`, or `message` for none.
 */
function selectedPositions(context is Context, definition is map, parameter is string, message is string, plane is Plane) returns array
{
    return mapArray(verifyNonemptyQuery(context, definition, parameter, message), function(location is Query)
        {
            if (!isQueryEmpty(context, location->qGeometry(GeometryType.CIRCLE)))
            {
                return worldToPlane(plane, evCurveDefinition(context, { "edge" : location }).coordSystem.origin);
            }
            return worldToPlane(plane, evVertexPoint(context, { "vertex" : location }));
        });
}

function sketchMountingHoleFaces(context is Context, id is Id, circlePlane is Plane, mountingLocations is array, holeDiameter is ValueWithUnits) returns Query
{
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : circlePlane });

    skCircle(sketch, "firsMountingHole", {
                "center" : mountingLocations[0],
                "radius" : holeDiameter / 2
            });

    skCircle(sketch, "secondMountingHole", {
                "center" : mountingLocations[1],
                "radius" : holeDiameter / 2
            });

    skSolve(sketch);
    return qSketchRegion(id);
}


const BEARING_HAT_DEPTH = 0.125 * inch;

function createBearingHat(context is Context, id is Id, definition is map, circlePlane is Plane, boreValues is map, mountingLocations is array) returns Query
{
    const bearingHat = createBearingHatBase(context, id + "bearingHat", definition, circlePlane, boreValues, mountingLocations);

    const mountingHoleFaces = sketchMountingHoleFaces(context, id + "mountingHoleFaces", circlePlane, mountingLocations, definition.holeDiameter);
    opExtrude(context, id + "extrude", {
                "entities" : mountingHoleFaces,
                "direction" : circlePlane.normal,
                "endBound" : BoundingType.BLIND,
                "endDepth" : BEARING_HAT_DEPTH
            });

    opBoolean(context, id + "cutHoles", {
                "tools" : qCreatedBy(id + "extrude", EntityType.BODY),
                "targets" : bearingHat,
                "operationType" : BooleanOperationType.SUBTRACTION
            });

    const holeDefinition = holeDefinition([
                holeProfile(HolePositionReference.AXIS_POINT, 0 * inch, boreValues.cBoreDiameter / 2),
                holeProfile(HolePositionReference.AXIS_POINT, 0.0625 * inch, boreValues.cBoreDiameter / 2),
                holeProfile(HolePositionReference.AXIS_POINT, 0.0625 * inch, boreValues.boreDiameter / 2),
                holeProfile(HolePositionReference.AXIS_POINT, 0.125 * inch, boreValues.boreDiameter / 2),
                // hole definitions must have a tip
                holeProfile(HolePositionReference.AXIS_POINT, 3 / 16 * inch, 0 * meter),
            ]);
    opHole(context, id + "bearingHole", {
                "holeDefinition" : holeDefinition,
                "axes" : [line(circlePlane.origin, circlePlane.normal)],
                "targets" : bearingHat
            });

    if (isCustomHat(definition))
    {
        filletConcaveEdges(context, id + "fillet", bearingHat, circlePlane.normal);
    }

    setBearingHatProperties(context, bearingHat);
    return bearingHat;
}


function createBearingHatBase(context is Context, id is Id, definition is map, circlePlane is Plane, boreValues is map, mountingLocations is array) returns Query
{
    const centerCircle = {
                "location" : zeroVector(2) * meter,
                "radius" : boreValues.outerDiameter / 2,
                "flipped" : false
            } as BoundaryCircle;

    var mountingCircles = [];
    for (var i, mountingLocation in mountingLocations)
    {
        const circle = {
                    "location" : mountingLocation,
                    "radius" : 0.25 * inch,
                    "flipped" : false
                } as BoundaryCircle;

        mountingCircles = append(mountingCircles, circle);
        if (isCustomHat(definition) && definition.connectMountingLocations && i == 0)
        {
            // Skip adding circle on first iteration:
            // mounting location -> mounting location -> center
            continue;
        }
        mountingCircles = append(mountingCircles, centerCircle);
    }

    const locations = extractFromArrayOfMaps(mountingCircles, "location");
    const counterClockwise = isCounterClockwise(locations);

    var connectingPoints = [];
    for (var i, curr in mountingCircles)
    {
        const prev = getPrevious(mountingCircles, i);
        connectingPoints = append(connectingPoints, circleToCircle(prev, curr, counterClockwise));
    }

    sketchConnectingLines(context, id + "connectingLines", mountingCircles, circlePlane, connectingPoints);
    sketchConnectingArcs(context, id + "connectingArcs", mountingCircles, circlePlane, connectingPoints, counterClockwise);

    const face = extractFaces(context, id + "faces", qCreatedBy(id, EntityType.EDGE), circlePlane);
    opExtrude(context, id + "bearingHatExtrude", {
                "entities" : face,
                "direction" : circlePlane.normal,
                "endBound" : BoundingType.BLIND,
                "endDepth" : BEARING_HAT_DEPTH
            });

    const bearingHat = qCreatedBy(id + "bearingHatExtrude", EntityType.BODY);
    cleanup(context, id + "delete", qCreatedBy(id, EntityType.BODY)->qSubtraction(bearingHat));
    return bearingHat;
}

function filletConcaveEdges(context is Context, id is Id, body is Query, direction is Vector)
{
    const edges = qOwnedByBody(body, EntityType.EDGE)->qParallelEdges(direction);
    var concaveEdges = [];
    for (var edge in evaluateQuery(context, edges))
    {
        const convexity = evEdgeConvexity(context, { "edge" : edge });
        if (convexity == EdgeConvexityType.CONCAVE)
        {
            concaveEdges = append(concaveEdges, edge);
        }
    }

    if (concaveEdges != [])
    {
        try
        {
            opFillet(context, id + "fillet", {
                        "entities" : qUnion(concaveEdges),
                        "radius" : 0.375 * inch
                    });
        }
    }
}

function setBearingHatProperties(context is Context, bearingHat is Query)
{
    setAttribute(context, {
                "entities" : bearingHat,
                "name" : BEARING_HAT_ATTRIBUTE,
                "attribute" : {}
            });
    const numBearingHats = evaluateQueryCount(context, qHasAttribute(BEARING_HAT_ATTRIBUTE));
    setProperty(context, {
                "entities" : bearingHat,
                "propertyType" : PropertyType.NAME,
                "value" : "Bearing Hat " ~ numBearingHats
            });

    setProperty(context, {
                "entities" : bearingHat,
                "propertyType" : PropertyType.APPEARANCE,
                "value" : PRINTED_GREEN
            });

    setProperty(context, {
                "entities" : bearingHat,
                "propertyType" : PropertyType.MATERIAL,
                "value" : PLASTIC
            });
    tagPrinted(context, bearingHat, PLASTIC);
}

function cutMountingHoles(context is Context, id is Id, definition is map, circlePlane is Plane, mountingLocations is array, scope is Query)
precondition
{
    isTopLevelId(id);
}
{
    const locations = sketchHoleLocations(context, id + "locations", circlePlane, mountingLocations);

    const holeDiameter = definition.hasClearance ? definition.tapDrillDiameter : definition.holeDiameter;
    var path = getHoleTableAndPath(definition).path;

    const isTappedHole = useSingleClearanceHoleTable(definition) ? false : path.holeType == "Tapped";
    if (isTappedHole)
    {
        path.size = "#10";
        path["type"] = "Straight tap";
        path.fit = "None";
    }
    else
    {
        path["type"] = "Clearance";
    }

    const holeDefinition = {
            "isV2" : true,
            "unitsSystem" : UnitsSystem.INCH,
            "endStyleV2" : HoleEndStyleV2.THROUGH,
            "locations" : locations,
            "isTappedThrough" : true,
            // Not strictly required
            //"ansiHoleTableEx" : lookupTablePath({ "fit" : "None", "holeType" : "Tapped", "pitch" : "24 tpi (UNC)", "size" : "#10", "type" : "Straight tap" }),
            "ansiHoleTableEx" : path,
            "holeDiameterV2" : holeDiameter,
            // tapDrillDiameter used when tapping via a single hole
            "majorDiameter" : SCREW_DIAMETER, // Appears on the attribute, feature crashes without it
            "holeDiameterV2Precision" : PrecisionType.DEFAULT,
            "holeDiameterV2ToleranceType" : ToleranceTypeExtended.NONE,
            "scope" : scope
        };

    callSubfeatureAndProcessStatus(id, hole, context, id + "cutHoles", holeDefinition, {
                "propagateErrorDisplay" : true,
                "featureParameterMap" : { "scope" : "bearingEdge" }
            });
}

export function robotBearingHatManipulatorChange(context is Context, definition is map, newManipulators is map) returns map
{
    return angleOffsetManipulatorChange(definition, newManipulators);
}

/**
 * Has clearance: whether the mounting holes are tapped (from its hole table), which shows Tap drill diameter.
 */
function hasTappedHoles(definition is map) returns boolean
{
    return !useSingleHoleTable(definition) && getHolePathAndValue(definition).path.holeType == "Tapped";
}

export function robotBearingHatEditLogic(context is Context, id is Id, oldDefinition is map, definition is map,
    isCreating is boolean) returns map
{
    definition.hasClearance = hasTappedHoles(definition);
    definition.holesTapped = isTappedHoles(definition);
    if (getActivePath(oldDefinition) != getActivePath(definition))
    {
        const pathAndValue = getHolePathAndValue(definition);
        definition.holeDiameter = lookupTableEvaluate(pathAndValue.value.holeDiameter);
        if (pathAndValue.value.tapDrillDiameter != undefined)
        {
            definition.tapDrillDiameter = lookupTableEvaluate(pathAndValue.value.tapDrillDiameter);
        }
    }
    return definition;
}

function getHoleTableAndPath(definition is map) returns map
{
    var table;
    var path;
    if (useSingleHoleTable(definition))
    {
        path = definition.singleHolePath;
        table = singleHoleTable;
    }
    else if (useSingleClearanceHoleTable(definition))
    {
        path = definition.singleClearanceHolePath;
        table = singleClearanceHoleTable;
    }
    else
    {
        path = definition.holePath;
        table = holeTable;
    }
    return { "table" : table, "path" : path };
}

function getHolePathAndValue(definition is map) returns map
{
    var table;
    var path;
    if (useSingleHoleTable(definition))
    {
        path = definition.singleHolePath;
        table = singleHoleTable;
    }
    else if (useSingleClearanceHoleTable(definition))
    {
        path = definition.singleClearanceHolePath;
        table = singleClearanceHoleTable;
    }
    else
    {
        path = definition.holePath;
        table = holeTable;
    }

    return {
            "path" : path,
            "value" : getLookupTable(table, path)
        };
}

function getActivePath(definition is map)
{
    if (definition != {})
    {
        return getHoleTableAndPath(definition).path;
    }
    return undefined;
}
