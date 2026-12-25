FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "core/coreUtils.fs", version : "");

export import(path : "released/belt/robotPulleyUi.fs", version : "");
import(path : "core/robotFeature.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "core/bore.fs", version : "");
import(path : "released/belt/pulleyFlange.fs", version : "");

annotation {
        "Feature Type Name" : "Robot pulley",
        "Manipulator Change Function" : "robotPulleyManipulatorChange",
        "Auto Assembly" : true,
        "Simplification" : true,
        "Editing Logic Function" : "robotPulleyEditLogic",
        "Feature Type Description" : "Create GT2, HTD, and RT25 pulleys and idlers." ~
        "<br>See also the Robot belt FeatureScript, which works directly with this feature." ~ CREDIT,
        "Icon" : RobotIcon::BLOB_DATA
    }
export const robotPulley = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        pulleyPredicate(definition);
    }
    {
        // Sizes in FRC's inches, or FTC's millimeters
        definition.unitSystem = isFrc(definition) ? UnitSystem.IMPERIAL : UnitSystem.METRIC;
        doRobotPulley(context, id, definition);
    });

/**
 * Sets Custom belt width, which shows Belt width, from the belt chosen.
 */
export function robotPulleyEditLogic(context is Context, id is Id, oldDefinition is map, definition is map, isCreating is boolean) returns map
{
    definition.isCustomBeltWidth = isCustomWidthPulley(definition);
    return definition;
}

function doRobotPulley(context is Context, id is Id, definition is map)
{
    // Library pulleys have none of a printed pulley's options (hidden, they keep their values)
    const library = isLibraryPulley(definition);
    if (library)
    {
        definition = mergeMaps(definition, {
                    "twoBelts" : false,
                    "addFlanges" : false,
                    "addBore" : false,
                    "addText" : false,
                    "addProfileOffset" : false,
                    "allowSimplification" : false,
                    "addMateConnectors" : true
                });
    }

    var pulleyDefinitions;
    if (definition.creationMethod == CreationMethod.MANUAL)
    {
        const pointDistances = getPointDistances(definition);
        // Manual mode will only ever create a single pulley
        pulleyDefinitions = [getManualPulleyDefinition(context, definition, pointDistances)];
        addManualManipulators(context, id, definition, pulleyDefinitions[0], pointDistances);
    }
    else
    {
        pulleyDefinitions = getBeltPulleyDefinitions(context, definition);
    }

    // In Belt, each pulley is its vendor's for it (in Manual, the library pulley chosen is the pulley)
    if (library && definition.creationMethod == CreationMethod.BELT)
    {
        pulleyDefinitions = mapArray(pulleyDefinitions, function(pulleyDefinition)
            {
                return isIdlerDefinition(pulleyDefinition) ? pulleyDefinition : withLibraryProduct(definition, pulleyDefinition);
            });
    }

    // Simplified: its pitch circle, without teeth or engraving
    const simplified = isSimplified(context, definition);

    // Try to add manipulators as early as possible
    if (hasText(definition, pulleyDefinitions[0]) && !simplified)
    {
        addTextPositionManipulator(context, id, definition, pulleyDefinitions[0]);
    }

    const pulleys = createPulleys(context, id + "pulley", definition, pulleyDefinitions, simplified);

    if (offsetProfile(definition))
    {
        addProfileManipulator(context, id, definition, pulleyDefinitions[0].plane, pulleys[0]);
    }

    for (var i, pulleyDefinition in pulleyDefinitions)
    {
        if (!isLibraryDefinition(pulleyDefinition))
        {
            setPulleyProperties(context, definition, pulleyDefinition, pulleys[i]);
        }
    }

    if (definition.addFlanges)
    {
        addFlanges(context, id + "flange", definition, pulleyDefinitions, pulleys);
    }

    // A two belt pulley's belts are added to its mate connectors
    if (definition.addMateConnectors || definition.twoBelts)
    {
        addMateConnectors(context, id + "mateConnector", definition, pulleyDefinitions, pulleys);
    }

    if (definition.addBore)
    {
        addBores(context, id + "bore", definition, pulleyDefinitions, pulleys);
    }

    // Add last to allow handling bore overlap error
    if (!simplified && any(pulleyDefinitions, function(pulleyDefinition)
                {
                    return hasText(definition, pulleyDefinition);
                }))
    {
        addText(context, id + "text", definition, pulleyDefinitions, pulleys);
    }

    if (library)
    {
        reportMissingProducts(context, definition, pulleyDefinitions, pulleys);
        if (definition.showPreview)
        {
            for (var i, pulleyDefinition in pulleyDefinitions)
            {
                if (isLibraryDefinition(pulleyDefinition))
                {
                    addDebugEntities(context, pulleys[i], DebugColor.BLUE);
                }
            }
        }
    }
}

/**
 * Manual's library pulley: the one chosen.
 */
function getManualLibraryPulley(definition is map) returns map
{
    const choice = getLookupTable(libraryPulleyTable, definition.libraryPulleyPath);
    return PULLEY_PRODUCTS[choice.vendor][choice.bore][choice.index];
}

/**
 * `pulleyDefinition` with the library pulley it's built as (`product`, its vendor's and bore's, of its belt type and
 * teeth, the narrowest at least as wide as its belt), or `missing` if its vendor has none.
 */
function withLibraryProduct(definition is map, pulleyDefinition is PulleyDefinition) returns PulleyDefinition
{
    const choice = getLookupTable(pulleyProductTable, definition.pulleyProduct);
    const products = PULLEY_PRODUCTS[choice.vendor][choice.bore];
    const product = findProduct(products, function(product)
        {
            return product.beltType == pulleyDefinition.beltType && product.teeth == pulleyDefinition.teeth &&
                product.width >= pulleyDefinition.beltWidth - TOLERANCE.zeroLength * meter;
        }, function(product)
        {
            return product.width;
        });
    if (product == undefined)
    {
        pulleyDefinition.missing = true;
    }
    else
    {
        pulleyDefinition.product = product;
    }
    return pulleyDefinition;
}

/**
 * Whether it's built as a library pulley's Auto Assembly body (or, its vendor having none, as one would be, to show).
 */
predicate isLibraryDefinition(pulleyDefinition is PulleyDefinition)
{
    pulleyDefinition.product != undefined || pulleyDefinition.missing != undefined;
}

/**
 * Errors if a pulley's vendor has none of its belt type and teeth, at least as wide as its belt, showing where
 * those would be, and the teeth and widths it has.
 */
function reportMissingProducts(context is Context, definition is map, pulleyDefinitions is array, pulleys is array)
{
    var missing = [];
    for (var i, pulleyDefinition in pulleyDefinitions)
    {
        if (pulleyDefinition.missing != undefined)
        {
            missing = append(missing, i);
        }
    }
    if (missing == [])
    {
        return;
    }
    const pulleyDefinition = pulleyDefinitions[missing[0]];
    const choice = getLookupTable(pulleyProductTable, definition.pulleyProduct);
    const beltName = getBeltTypeName(pulleyDefinition.beltType);
    // Its teeth and widths, once each, in order
    var teeth = [];
    var widths = [];
    for (var product in PULLEY_PRODUCTS[choice.vendor][choice.bore])
    {
        if (product.beltType == pulleyDefinition.beltType)
        {
            teeth = isIn(product.teeth ~ "T", teeth) ? teeth : append(teeth, product.teeth ~ "T");
            widths = isIn(widthString(product.width), widths) ? widths : append(widths, widthString(product.width));
        }
    }
    const what = choice.vendorName ~ " has no " ~ pulleyDefinition.teeth ~ "T " ~ beltName ~ " pulley " ~ widthString(pulleyDefinition.beltWidth) ~
        " or wider with a " ~ choice.bore ~ " bore";
    const has = teeth == [] ? "it has no " ~ beltName ~ " pulleys with that bore." :
        "its " ~ beltName ~ " ones have " ~ join(teeth, ", ") ~ " (" ~ join(widths, ", ") ~ " wide).";
    throw regenError(what ~ ": " ~ has, ["pulleyProduct"], qUnion(mapArray(missing, function(i)
                    {
                        return pulleys[i];
                    })));
}

/**
 * A pulley's width, as its vendor gives it: like `9 mm`, or `0.5 in`.
 */
function widthString(width is ValueWithUnits) returns string
{
    // The width in millimeters, if it's a whole or half number of them
    const millimeters = round(width / millimeter * 2) / 2;
    if (tolerantEquals(width, millimeters * millimeter))
    {
        return millimeters ~ " mm";
    }
    return roundToPrecision(width / inch, 3) ~ " in";
}

function addManualManipulators(context is Context, id is Id, definition is map, pulleyDefinition is PulleyDefinition, pointDistances is array)
{
    const plane = pulleyDefinition.plane;

    var startPlane = plane;
    startPlane.origin += startPlane.normal * getPointDistance(definition, pointDistances);
    addStartOffsetManipulator(context, id, definition, startPlane);

    const points = mapArray(pointDistances, function(distance)
        {
            return plane.origin + plane.normal * distance;
        });
    addPointManipulator(context, id, definition, points);
}

function addProfileManipulator(context is Context, id is Id, definition is map, plane is Plane, pulley is Query)
{
    const profileAxis = line(plane.origin, -plane.x);
    const pulleyFaces = qOwnedByBody(pulley, EntityType.FACE);
    const outsideFaces = pulleyFaces->qSubtraction(pulleyFaces->qParallelPlanes(plane));
    addProfileOffsetManipulator(context, id, PROFILE_OFFSET_MANIPULATOR, profileAxis, outsideFaces, definition.profileOffsetOppositeDirection);
}

/**
 * Whether a pulley's tooth count is engraved on it (an idler's has none).
 */
predicate hasText(definition is map, pulleyDefinition is PulleyDefinition)
{
    definition.addFlanges && definition.addText && !isIdlerDefinition(pulleyDefinition);
}

predicate isIdlerDefinition(pulleyDefinition is PulleyDefinition)
{
    pulleyDefinition.idlerRadius != undefined;
}

/**
 * How far out the belt on it reaches, less the thickness of its back (which a flange's offset covers): a pulley's
 * pitch radius, or an idler's radius plus the belt's teeth, which point out from it.
 */
function getBeltReach(pulleyDefinition is PulleyDefinition) returns ValueWithUnits
{
    if (isIdlerDefinition(pulleyDefinition))
    {
        const belt = getBeltModelInfo(pulleyDefinition.beltType);
        return pulleyDefinition.idlerRadius + belt.toothOffset + belt.toothRadius;
    }
    return getPulleyRadius(getBeltPitch(pulleyDefinition.beltType), pulleyDefinition.teeth);
}

/**
 * Computes the radius of a flange.
 */
function getFlangeRadius(definition is map, pulleyDefinition is PulleyDefinition) returns ValueWithUnits
{
    const reach = getBeltReach(pulleyDefinition) + getProfileOffset(definition);
    return reach + getFlangeRadiusOffset(pulleyDefinition.beltType, definition.flangeSize, definition.unitSystem);
}

/**
 * Returns the width of just the toothed portion of a pulley.
 */
function getPulleyTeethWidth(definition is map, beltType is BeltType, beltWidth is ValueWithUnits) returns ValueWithUnits
{
    var baseWidth = getBasePulleyTeethWidth(beltType, beltWidth, definition.unitSystem);
    baseWidth += definition.twoBelts ? getTwoBeltPulleyExtraWidth(beltType, beltWidth, definition.unitSystem) : 0 * meter;
    return baseWidth;
}

/**
 * Returns the total width of a pulley, including flanges.
 */
function getPulleyWidth(definition is map, beltType is BeltType, beltWidth is ValueWithUnits) returns ValueWithUnits
{
    var teethWidth = getPulleyTeethWidth(definition, beltType, beltWidth);
    if (definition.addFlanges)
    {
        return teethWidth + getFlangeWidth(beltType, definition.flangeSize, definition.unitSystem) * 2;
    }
    return teethWidth;
}

/**
 * Returns an array of distances each point in the point manipulator should be relative to the center of the pulley.
 */
function getPointDistances(definition is map) returns array
{
    if (isLibraryPulley(definition))
    {
        const pulleyWidth = getManualLibraryPulley(definition).width;
        return vector([0 * meter, pulleyWidth, -pulleyWidth]) / 2;
    }
    const beltValue = getBeltTypeValue(definition);
    const pulleyWidth = getPulleyWidth(definition, beltValue.beltType, beltValue.beltWidth);
    if (!definition.twoBelts)
    {
        return vector([0 * meter, pulleyWidth, -pulleyWidth]) / 2;
    }
    const extraWidth = getTwoBeltPulleyExtraWidth(beltValue.beltType, beltValue.beltWidth, definition.unitSystem);
    return vector([extraWidth, pulleyWidth, -pulleyWidth, -extraWidth]) / 2;
}

/**
 * A pulley or idler to make.
 * @type {{
 *      @field identity {Query} : @optional What it was selected with, to disambiguate what's made for it.
 *      @field plane {Plane} : A plane at its center.
 *      @field teeth {number} : A pulley's teeth. An idler has none, but an `idlerRadius`.
 *      @field idlerRadius {ValueWithUnits} : An idler's radius.
 * }}
 */
type PulleyDefinition typecheck canBePulleyDefinition;

predicate canBePulleyDefinition(value)
{
    value is map;
    value.identity is Query || value.identity == undefined;
    value.plane is Plane;
    value.beltType is BeltType;
    value.beltWidth is ValueWithUnits;
    value.teeth is number || isLength(value.idlerRadius);
}

function getManualPulleyDefinition(context is Context, definition is map, pointDistances is array) returns PulleyDefinition
{
    const basePlane = getLocationPlane(context, definition);

    var plane = applyStartOffset(context, definition, basePlane);
    plane = applyPointManipulator(definition, plane, pointDistances);

    if (isLibraryPulley(definition))
    {
        // The library pulley chosen: its belt is as wide as it, for its attributes
        const product = getManualLibraryPulley(definition);
        return {
                    "plane" : plane,
                    "beltType" : product.beltType,
                    "beltWidth" : product.width,
                    "teeth" : product.teeth,
                    "product" : product
                } as PulleyDefinition;
    }

    const beltValue = getBeltTypeValue(definition);
    var pulleyDefinition = {
        // No identity, to improve robustness
        "plane" : plane,
        "beltType" : beltValue.beltType,
        "beltWidth" : beltValue.beltWidth
    };
    if (isManualIdler(definition))
    {
        pulleyDefinition.idlerRadius = definition.idlerDiameter / 2;
    }
    else
    {
        pulleyDefinition.teeth = definition.pulleyTeeth;
    }
    return pulleyDefinition as PulleyDefinition;
}

function getBeltPulleyDefinitions(context is Context, definition is map) returns array
{
    const beltSelections = verifyNonemptyQuery(context, definition, "beltSelections", "Select curved belt faces or belt mate connectors to use.");
    // Deduplicate belts by location to prevent duplicate pulley creation
    // Also handles case where belt teeth are added to selected face, resulting in duplicate pulleys
    var usedLocations = {};
    var pulleyDefinitions = [];
    for (var selection in beltSelections)
    {
        const attribute = getBeltPulleyFaceAttribute(context, selection);
        if (attribute == undefined || !canBeBeltFaceAttribute(attribute))
        {
            throw regenError("Select a curved face or mate connector of a belt made by Robot belt (one made by an older Robot belt needs updating first).", ["beltSelections"], selection);
        }

        var pulleyPlane = selectionPlane(context, selection); // Avoid shadowing the plane function
        if (!isMateConnector(context, selection))
        {
            pulleyPlane.x = pulleyPlane->yAxis(); // Rotate plane to be consistent with belts
        }
        if (definition.twoBelts)
        {
            // The selected belt runs on the pulley's first side (see addMateConnectors), or its second, flipped
            const extraWidth = getTwoBeltPulleyExtraWidth(attribute.beltType, attribute.beltWidth, definition.unitSystem);
            pulleyPlane.origin += pulleyPlane.normal * extraWidth / 2 * (definition.flipTwoBeltSide ? -1 : 1);
        }

        if (usedLocations[pulleyPlane.origin] != undefined)
        {
            continue;
        }
        usedLocations[pulleyPlane.origin] = true;

        var pulleyDefinition = {
            "identity" : selection,
            "plane" : pulleyPlane,
            "beltType" : attribute.beltType,
            "beltWidth" : attribute.beltWidth
        };
        if (isIdler(attribute.pulleyType))
        {
            pulleyDefinition.idlerRadius = attribute.idlerRadius;
        }
        else
        {
            pulleyDefinition.teeth = attribute.pulleyTeeth;
        }
        pulleyDefinitions = append(pulleyDefinitions, pulleyDefinition as PulleyDefinition);
    }
    return pulleyDefinitions;
}

function getBeltPulleyFaceAttribute(context is Context, selection is Query)
{
    return getAttribute(context, {
                "entity" : isMateConnector(context, selection) ? selection->qOwnerBody() : selection,
                "name" : BELT_PULLEY_FACE_ATTRIBUTE
            });
}

function createPulleys(context is Context, id is Id, definition is map, pulleyDefinitions is array, simplified is boolean) returns array
{
    const profileOffset = getProfileOffset(definition);
    var pulleys = [];
    for (var i, pulleyDefinition in pulleyDefinitions)
    {
        const pulleyId = id + unstableIdComponent(i);
        if (pulleyDefinition.identity != undefined)
        {
            setExternalDisambiguation(context, pulleyId, pulleyDefinition.identity);
        }
        const plane = pulleyDefinition.plane;
        var profile;
        if (isIdlerDefinition(pulleyDefinition))
        {
            const sketch = newSketchOnPlane(context, pulleyId + "profile", { "sketchPlane" : plane });
            skCircle(sketch, "idler", {
                        "center" : vector(0, 0) * meter,
                        "radius" : pulleyDefinition.idlerRadius + profileOffset
                    });
            skSolve(sketch);
            profile = qCreatedBy(pulleyId + "profile", EntityType.FACE);
        }
        else if (pulleyDefinition.product != undefined)
        {
            pulleys = append(pulleys, addLibraryPulley(context, pulleyId, definition, pulleyDefinition));
            continue;
        }
        else if (simplified || pulleyDefinition.missing != undefined)
        {
            // Its pitch circle, without teeth (or as a missing library pulley would be, to show)
            const sketch = newSketchOnPlane(context, pulleyId + "profile", { "sketchPlane" : plane });
            skCircle(sketch, "pitchCircle", {
                        "center" : vector(0, 0) * meter,
                        "radius" : getPulleyRadius(getBeltPitch(pulleyDefinition.beltType), pulleyDefinition.teeth) + profileOffset
                    });
            skSolve(sketch);
            profile = qCreatedBy(pulleyId + "profile", EntityType.FACE);
        }
        else
        {
            profile = sketchPulleyProfile(context, pulleyId + "profile", plane, pulleyDefinition.beltType, pulleyDefinition.teeth, profileOffset);
        }
        const teethWidth = getPulleyTeethWidth(definition, pulleyDefinition.beltType, pulleyDefinition.beltWidth);
        opExtrude(context, pulleyId + "extrude", {
                    "entities" : profile,
                    "direction" : plane.normal,
                    "endBound" : BoundingType.BLIND,
                    "endDepth" : teethWidth / 2,
                    "startBound" : BoundingType.BLIND,
                    "startDepth" : teethWidth / 2
                });
        const pulley = qCreatedBy(pulleyId + "extrude", EntityType.BODY);
        setAttribute(context, {
                    "entities" : pulley,
                    "name" : PULLEY_ATTRIBUTE,
                    "attribute" : pulleyAttribute(definition, pulleyDefinition, "body")
                });
        pulleys = append(pulleys, pulley);
    }
    cleanup(context, id + "deleteSketches", qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES));
    return pulleys;
}

/**
 * A library pulley's Auto Assembly body, as wide as it is, with its pulley attributes, on its body and its mate
 * connectors, so a belt goes around it as around a pulley.
 */
function addLibraryPulley(context is Context, id is Id, definition is map, pulleyDefinition is PulleyDefinition) returns Query
{
    const product = pulleyDefinition.product;
    const added = addRoundAutoAssemblyBody(context, id + "autoAssembly", {
                "plane" : pulleyDefinition.plane,
                "radius" : getPulleyRadius(getBeltPitch(pulleyDefinition.beltType), pulleyDefinition.teeth),
                "width" : product.width,
                "boreDiameter" : product.boreDiameter,
                "kind" : AutoAssemblyKind.PULLEY,
                "product" : product as Product,
                "spec" : {
                    "beltType" : pulleyDefinition.beltType,
                    "teeth" : pulleyDefinition.teeth,
                    "beltWidth" : pulleyDefinition.beltWidth
                }
            });
    setAttribute(context, {
                "entities" : added.body,
                "name" : PULLEY_ATTRIBUTE,
                "attribute" : pulleyAttribute(definition, pulleyDefinition, "body")
            });
    setAttribute(context, {
                "entities" : added.connectors,
                "name" : PULLEY_ATTRIBUTE,
                "attribute" : pulleyAttribute(definition, pulleyDefinition, "libraryMateConnector")
            });
    return added.body;
}

function addMateConnectors(context is Context, id is Id, definition is map, pulleyDefinitions is array, pulleys is array)
{
    for (var i, pulleyDefinition in pulleyDefinitions)
    {
        // A library pulley has its own
        if (isLibraryDefinition(pulleyDefinition))
        {
            continue;
        }
        const mateConnectorId = id + unstableIdComponent(i);
        if (pulleyDefinition.identity != undefined)
        {
            setExternalDisambiguation(context, mateConnectorId, pulleyDefinition.identity);
        }
        const extraWidth = definition.twoBelts ? getTwoBeltPulleyExtraWidth(pulleyDefinition.beltType, pulleyDefinition.beltWidth, definition.unitSystem) : 0 * meter;

        var firstDefinition = pulleyDefinition;
        firstDefinition.plane.origin -= firstDefinition.plane.normal * extraWidth / 2;

        opMateConnector(context, mateConnectorId + "first", {
                    "coordSystem" : firstDefinition.plane->coordSystem(),
                    "owner" : pulleys[i]
                });

        setAttribute(context, {
                    "entities" : qCreatedBy(mateConnectorId + "first", EntityType.BODY),
                    "name" : PULLEY_ATTRIBUTE,
                    "attribute" : pulleyAttribute(definition, firstDefinition, "firstMateConnector")
                });

        if (definition.twoBelts)
        {
            var secondDefinition = pulleyDefinition;
            secondDefinition.plane.origin += secondDefinition.plane.normal * extraWidth / 2;

            opMateConnector(context, mateConnectorId + "second", {
                        "coordSystem" : secondDefinition.plane->coordSystem(),
                        "owner" : pulleys[i]
                    });
            setAttribute(context, {
                        "entities" : qCreatedBy(mateConnectorId + "second", EntityType.BODY),
                        "name" : PULLEY_ATTRIBUTE,
                        "attribute" : pulleyAttribute(definition, secondDefinition, "secondMateConnector")
                    });
        }
    }
}

/**
 * A constructor for a pulley attribute.
 */
function pulleyAttribute(definition is map, pulleyDefinition is PulleyDefinition, coordSystemId is string) returns PulleyAttribute
{
    return {
                "beltType" : pulleyDefinition.beltType,
                "pulleyTeeth" : pulleyDefinition.teeth,
                "idlerRadius" : pulleyDefinition.idlerRadius,
                "twoBelts" : definition.twoBelts,
                "coordSystem" : persistentCoordSystem(pulleyDefinition.plane->coordSystem(), coordSystemId, true)
            } as PulleyAttribute;
}

function addFlanges(context is Context, id is Id, definition is map, pulleyDefinitions is array, pulleys is array)
{
    for (var i, pulleyDefinition in pulleyDefinitions)
    {
        const beltType = pulleyDefinition.beltType;
        const flange = standardPulleyFlange(beltType, definition.flangeSize, definition.unitSystem);
        const flangeId = id + unstableIdComponent(i);
        if (pulleyDefinition.identity != undefined)
        {
            setExternalDisambiguation(context, flangeId, pulleyDefinition.identity);
        }
        addPulleyFlanges(context, flangeId, pulleyDefinition.plane, getPulleyTeethWidth(definition, beltType, pulleyDefinition.beltWidth),
            getFlangeRadius(definition, pulleyDefinition) - flange.height, flange, pulleys[i], ["flangeSize"]);
    }
}

/**
 * An idler's diameter, for its name: like `1.125 in` or `28.5 mm`.
 */
function idlerSizeString(definition is map, diameter is ValueWithUnits) returns string
{
    if (isImperial(definition))
    {
        return roundToPrecision(diameter / inch, 3) ~ " in";
    }
    return roundToPrecision(diameter / millimeter, 2) ~ " mm";
}

function setPulleyProperties(context is Context, definition is map, pulleyDefinition is PulleyDefinition, pulley is Query)
{
    setProperty(context, {
                "entities" : pulley,
                "propertyType" : PropertyType.NAME,
                // 24T RT25 Pulley, or 1.125 in 5mm HTD Idler
                "value" : isIdlerDefinition(pulleyDefinition) ?
                    idlerSizeString(definition, pulleyDefinition.idlerRadius * 2) ~ " " ~ getBeltTypeName(pulleyDefinition.beltType) ~ " Idler" :
                    pulleyDefinition.teeth ~ "T " ~ getBeltTypeName(pulleyDefinition.beltType) ~ " Pulley"
            });

    setProperty(context, {
                "entities" : pulley,
                "propertyType" : PropertyType.MATERIAL,
                "value" : PLASTIC
            });

    setProperty(context, {
                "entities" : pulley,
                "propertyType" : PropertyType.APPEARANCE,
                "value" : PRINTED_GREEN
            });
}

/**
 * The pulley's bore, as `cutBores` takes it: its Bore type, as `core/bore.fs`'s shapes, each with its fit (unlike
 * `definitionBore`'s, whose round and custom hex bores have none).
 */
function pulleyBore(definition is map) returns Bore
{
    const shape = switch (definition.boreType) {
                BoreType.HEX : BoreShape.HEX,
                BoreType.HOLE : BoreShape.ROUND,
                BoreType.SPLINE : BoreShape.SPLINE
            };
    const across = switch (shape) {
                BoreShape.HEX : definition.hexWidth,
                BoreShape.ROUND : definition.boreDiameter,
                BoreShape.SPLINE : splineDiameter(definition.splineType)
            };
    return {
                "shape" : shape,
                "across" : across,
                "splineType" : definition.splineType,
                "clearance" : fitClearance(definition, across),
                "fit" : definition.fit,
                "chamfer" : definition.entranceChamfer ? definition.chamferDistance : undefined,
                "parameters" : ["boreType", "hexWidth", "boreDiameter", "splineType", "fit", "fitClearance"],
                "chamferParameters" : ["chamferDistance"]
            } as Bore;
}

function addBores(context is Context, id is Id, definition is map, pulleyDefinitions is array, pulleys is array)
{
    cutBores(context, id, pulleyBore(definition),
        mapArray(pulleyDefinitions, function(pulleyDefinition) { return pulleyDefinition.plane; }),
        mapArray(pulleyDefinitions, function(pulleyDefinition) { return pulleyDefinition.identity; }),
        pulleys,
        // The pulleys again, if the bore uses them up, to show
        function(errorId is Id)
        {
            createPulleys(context, errorId, definition, pulleyDefinitions);
        });
}

function addText(context is Context, id is Id, definition is map, pulleyDefinitions is array, pulleys is array)
{
    const textId = id + "text";
    createAllText(context, textId, definition, pulleyDefinitions);
    const text = qCreatedBy(textId, EntityType.BODY)->qBodyType(BodyType.SOLID);

    const textFaces = startTracking(context, qCreatedBy(textId, EntityType.FACE));
    try
    {
        opBoolean(context, id + "cutText", {
                    "tools" : text,
                    "targets" : qUnion(pulleys),
                    "operationType" : BooleanOperationType.SUBTRACTION,
                    "targetsAndToolsNeedGrouping" : true
                });
    }
    catch
    {
        // A failed boolean changes nothing, so the text is still there to show
        throw regenError("Failed to engrave text.", ["textPosition", "textSize"], text);
    }
    if (isQueryEmpty(context, textFaces))
    {
        // The cut used the text up, so it's made again to show
        createAllText(context, id + "error", definition, pulleyDefinitions);
        throw regenError("The text doesn't reach the pulley.", ["textPosition"], qCreatedBy(id + "error", EntityType.BODY)->qBodyType(BodyType.SOLID));
    }
}

function createAllText(context is Context, id is Id, definition is map, pulleyDefinitions is array)
{
    for (var i, pulleyDefinition in pulleyDefinitions)
    {
        if (!hasText(definition, pulleyDefinition))
        {
            continue;
        }
        const textId = id + unstableIdComponent(i);
        if (pulleyDefinition.identity != undefined)
        {
            setExternalDisambiguation(context, textId, pulleyDefinition.identity);
        }
        createText(context, textId, definition, pulleyDefinition);
    }
    cleanup(context, id + "delete", qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES));
}

function createText(context is Context, id is Id, definition is map, pulleyDefinition is PulleyDefinition)
{
    var text = pulleyDefinition.teeth ~ "T";

    const plane = pulleyDefinition.plane;

    const pulleyWidth = getPulleyWidth(definition, pulleyDefinition.beltType, pulleyDefinition.beltWidth);
    var textPlane = plane;
    textPlane.origin += textPlane.normal * pulleyWidth / 2;

    const flangeRadius = getFlangeRadius(definition, pulleyDefinition);
    const textPosition = flangeRadius * definition.textPosition;

    textPlane.origin += textPlane->yAxis() * textPosition;
    const sketchRegions = opText(context, id + "text", {
                "text" : text,
                "bold" : definition.boldText,
                "height" : getTextHeight(definition),
                "plane" : textPlane
            });

    opExtrude(context, id + "extrudeText", {
                "entities" : sketchRegions,
                "direction" : -textPlane.normal,
                "endBound" : BoundingType.BLIND,
                "endDepth" : getTextDepth(definition)
            });

    if (definition.engraveBothSides)
    {
        var oppositeTextPlane = plane;
        oppositeTextPlane.origin -= oppositeTextPlane.normal * pulleyWidth / 2;
        oppositeTextPlane.origin += oppositeTextPlane->yAxis() * textPosition;

        const sketchRegions = opText(context, id + "oppositeText", {
                    "text" : text,
                    "height" : getTextHeight(definition),
                    "plane" : oppositeTextPlane,
                    "mirrorHorizontal" : true
                });

        opExtrude(context, id + "extrudeOppositeText", {
                    "entities" : sketchRegions,
                    "direction" : textPlane.normal,
                    "endBound" : BoundingType.BLIND,
                    "endDepth" : getTextDepth(definition)
                });
    }

    opPattern(context, id + "copyText", {
                "entities" : qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID),
                "transforms" : [rotationAround(line(plane.origin, plane.normal), 180 * degree)],
                "instanceNames" : ["copy"]
            });
}

const TEXT_POSITION_MANIPULATOR = "textPositionManipulator";

function addTextPositionManipulator(context is Context, id is Id, definition is map, pulleyDefinition is PulleyDefinition)
{
    const pulleyWidth = getPulleyWidth(definition, pulleyDefinition.beltType, pulleyDefinition.beltWidth);
    var textPlane = pulleyDefinition.plane;
    textPlane.origin += textPlane.normal * pulleyWidth / 2;

    const flangeRadius = getFlangeRadius(definition, pulleyDefinition);

    addManipulators(context, id, {
                (TEXT_POSITION_MANIPULATOR) : linearManipulator({
                        "base" : textPlane.origin,
                        "direction" : textPlane->yAxis(),
                        "offset" : flangeRadius * definition.textPosition,
                        "minValue" : 0 * meter,
                        "maxValue" : flangeRadius,
                        "style" : ManipulatorStyleEnum.TANGENTIAL,
                        "primaryParameterId" : "textPosition"
                    })
            });
}

function textPositionManipulatorChange(context is Context, definition is map, newManipulators is map) returns map
{
    const manipulator = newManipulators[TEXT_POSITION_MANIPULATOR];
    if (manipulator == undefined)
    {
        return definition;
    }

    // Only on a pulley (see hasText): its flange's radius is all that matters here
    var pulleyDefinition = { "plane" : XY_PLANE, "beltWidth" : 0 * meter };
    if (definition.creationMethod == CreationMethod.MANUAL)
    {
        pulleyDefinition.beltType = getBeltTypeValue(definition).beltType;
        pulleyDefinition.teeth = definition.pulleyTeeth;
    }
    else
    {
        const attribute = getBeltPulleyFaceAttribute(context, definition.beltSelections->qNthElement(0));
        if (attribute == undefined || !canBeBeltFaceAttribute(attribute) || isIdler(attribute.pulleyType))
        {
            return definition;
        }
        pulleyDefinition.beltType = attribute.beltType;
        pulleyDefinition.teeth = attribute.pulleyTeeth;
    }

    definition.textPosition = roundToPrecision(manipulator.offset / getFlangeRadius(definition, pulleyDefinition as PulleyDefinition), 2);
    return definition;
}

export function robotPulleyManipulatorChange(context is Context, definition is map, newManipulators is map) returns map
{
    definition = profileOffsetManipulatorChange(definition, newManipulators[PROFILE_OFFSET_MANIPULATOR], PROFILE_OFFSET_FLIP);
    definition = startOffsetManipulatorChange(definition, newManipulators);
    definition = pointManipulatorChange(definition, newManipulators);
    definition = textPositionManipulatorChange(context, definition, newManipulators);
    return definition;
}
