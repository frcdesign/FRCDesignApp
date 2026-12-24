FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "core/coreUtils.fs", version : "");
import(path : "core/location.fs", version : "");

import(path : "released/belt/robotBeltModel.fs", version : "");
import(path : "core/unitSystemDisplay.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "core/loop.fs", version : "");
import(path : "core/loopMove.fs", version : "");

export import(path : "released/belt/robotBeltUi.fs", version : "");

import(path : "core/robotFeature.fs", version : "");

// Custom icon by Eliza Barnett of Team 1745
Icon::import(path : "released/belt/beltIcon.svg", version : "");

annotation {
        "Feature Type Name" : "Robot belt",
        "Editing Logic Function" : "robotBeltEditLogic",
        "Manipulator Change Function" : "robotBeltManipulatorChange",
        "Icon" : Icon::BLOB_DATA,
        "Feature Type Description" : "Create GT2, HTD, and RT25 belts and position and size them automatically based on model geometry." ~
        "<br>See also the Robot pulley and Robot tensioner FeatureScripts, which work with this feature directly." ~ CREDIT
    }
export const frcBeltCalculator = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        robotBeltPredicate(definition);
    }
    {
        // Messages give lengths in FRC's inches, or FTC's millimeters
        definition.unitSystem = isFrc(definition) ? UnitSystem.IMPERIAL : UnitSystem.METRIC;
        doRobotBelt(context, id, definition);
    });

function doRobotBelt(context is Context, id is Id, definition is map)
{
    if (isOpenBelt(definition))
    {
        doOpenBelt(context, id, definition);
        return;
    }
    var beltDefinition;
    if (isStandaloneBelt(definition))
    {
        beltDefinition = getStandaloneBeltDefinition(context, id, definition);
    }
    else if (isSimpleBelt(definition))
    {
        beltDefinition = getSimpleBeltDefinition(context, id, definition);
        addStartOffsetManipulator(context, id, definition, beltDefinition.beltPlane);
    }
    else
    {
        beltDefinition = getComplexBeltDefinition(context, id, definition);
        addStartOffsetManipulator(context, id, definition, beltDefinition.beltPlane);
    }

    if (isSelectingPulley(definition))
    {
        addMovePulleyManipulator(context, id, beltDefinition);
        reportFeatureInfo(context, id, "Click the pulley to move.");
    }
    else if (isMovePulleyBelt(definition))
    {
        beltDefinition = movePulleyToFit(context, id, definition, beltDefinition);
    }
    const circles = getBoundaryCircles(beltDefinition);
    const counterClockwise = loopCounterClockwise(circles);
    var sketch;
    try
    {
        sketch = sketchLoop(context, id + "sketch", beltDefinition.beltPlane, circles, counterClockwise);
    }
    catch (error)
    {
        // There's no path around them (like one inside another): show them
        throw mergeMaps(error, { "entities" : sketchCircles(context, id + "errorCircles", beltDefinition.beltPlane, circles) });
    }

    if (isComplexBelt(definition) && !isSelectingPulley(definition))
    {
        addBeltFlipManipulators(context, id, beltDefinition, sketch.arcs, counterClockwise);
        // One moved to fit fits
        if (!isMovePulleyBelt(definition))
        {
            validateComplexBeltLength(context, id, definition, beltDefinition, loopLength(circles, counterClockwise));
        }
    }

    const belt = createBelt(context, id + "belt", definition, beltDefinition, sketch, counterClockwise);
    setAttribute(context, {
                "entities" : belt,
                "name" : LOOP_ATTRIBUTE,
                "attribute" : beltLoopAttribute(definition, beltDefinition, circles, counterClockwise)
            });

    if (definition.addMateConnectors)
    {
        createMateConnectors(context, id + "mateConnectors", beltDefinition, belt);
    }
    cleanup(context, id + "delete", qCreatedBy(id + "sketch", EntityType.BODY));
}

/**
 * A belt, and the pulleys and idlers it goes around.
 * @type {{
 *      @field beltPlane {Plane} : The plane of the belt's middle. Its `x` axis is arbitrary.
 *      @field outsideThickness {ValueWithUnits} : Its back's thickness, outside its pitch line (see
 *              `getBeltOutsideThickness`).
 *      @field rubberCoated {boolean} : Its back's rubber coated.
 *      @field pulleyDefinitions {array} : Its `PulleyDefinition`s, in order around it.
 * }}
 */
type BeltDefinition typecheck canBeBeltDefinition;

predicate canBeBeltDefinition(value)
{
    value is map;
    value.beltPlane is Plane;
    value.beltType is BeltType;
    value.beltWidth is ValueWithUnits;
    value.beltTeeth is number;
    value.outsideThickness is ValueWithUnits;
    value.rubberCoated is boolean;

    value.pulleyDefinitions is array;
    for (var pulleyDefinition in value.pulleyDefinitions)
    {
        pulleyDefinition is PulleyDefinition;
    }
}

/**
 * A pulley or idler of a belt.
 *
 * @type {{
 *      @field identity {Query} : @optional What it was selected with, to disambiguate what's made around it.
 *      @field location {Vector} : Its center, in the belt's plane.
 * }}
 */
type PulleyDefinition typecheck canBePulleyDefinition;

predicate canBePulleyDefinition(value)
{
    value is map;
    value.identity is Query || value.identity is undefined;
    is2dPoint(value.location);
    value.pulleyType is PulleyType;
    if (isPulley(value.pulleyType))
    {
        value.pulleyTeeth is number;
    }
    else
    {
        value.idlerRadius is ValueWithUnits;
    }
}

/**
 * An open belt: from its start, around its pulleys and idlers, to its end. Each is on the inside of the belt's turn
 * around it, so a pulley's on its teeth's side, and an idler's on its back's: an open belt's single sided, so its
 * pulleys must all be on one side, and its idlers on the other.
 */
function doOpenBelt(context is Context, id is Id, definition is map)
{
    const beltDefinition = getComplexBeltDefinition(context, id, definition);
    const plane = beltDefinition.beltPlane;
    addStartOffsetManipulator(context, id, definition, plane);
    verifyNonemptyQuery(context, definition, "endPoint", "Select where the belt ends.");
    const start = worldToPlane(plane, evVertexCoordSystem(context, { "vertex" : definition.startPoint }).origin);
    const end = worldToPlane(plane, evVertexCoordSystem(context, { "vertex" : definition.endPoint }).origin);

    var circles = getBoundaryCircles(beltDefinition);
    var teethLeft = [];
    for (var i, circle in circles)
    {
        const before = i == 0 ? start : circles[i - 1].location;
        const after = i == size(circles) - 1 ? end : circles[i + 1].location;
        const into = circle.location - before;
        const out = after - circle.location;
        // The belt turns left around it: it's on the belt's left
        const left = into[0] * out[1] - into[1] * out[0] >= 0 * meter ^ 2;
        circles[i].flipped = !left;
        teethLeft = append(teethLeft, isPulley(beltDefinition.pulleyDefinitions[i].pulleyType) ? left : !left);
    }

    var path;
    try
    {
        path = openPath(start, circles, end);
    }
    catch (error)
    {
        // There's no path to show: show its start, pulleys, and end
        const points = concatenateArrays([[{ "location" : start, "radius" : 0 * meter }], circles, [{ "location" : end, "radius" : 0 * meter }]]);
        throw mergeMaps(error, { "faultyParameters" : ["pulleys"], "entities" : sketchCircles(context, id + "errorCircles", plane, points) });
    }
    // Before any error, so they're there to fix it with
    addOpenBeltFlipManipulators(context, id, plane, path);
    // Its teeth are on the first's side: the pulleys and idlers it goes around the other way are on the wrong side
    var wrongSide = [];
    var wrongParameters = [];
    for (var i, left in teethLeft)
    {
        if (left != teethLeft[0])
        {
            wrongSide = append(wrongSide, circles[i]);
            wrongParameters = append(wrongParameters, arrayParameterId("pulleys", i, "beltSide"));
        }
    }
    if (wrongSide != [])
    {
        throw regenError("An open belt's teeth face its pulleys, and its back its idlers, so its pulleys must all be on one side of it, and its idlers on the other.",
            wrongParameters, qUnion([sketchOpenPath(context, id + "errorPath", plane, path), sketchCircles(context, id + "errorCircles", plane, wrongSide)]));
    }

    const beltInfo = getBeltModelInfo(beltDefinition.beltType);
    const teethSide = getBeltModelInsideThickness(beltInfo, false);
    var profile;
    try
    {
        profile = sketchOpenPathProfile(context, id + "sketch", plane, path, teethLeft[0] ? teethSide : beltDefinition.outsideThickness,
            teethLeft[0] ? beltDefinition.outsideThickness : teethSide);
    }
    catch (error)
    {
        throw mergeMaps(error, { "faultyParameters" : ["pulleys"], "entities" : sketchOpenPath(context, id + "errorPath", plane, path) });
    }
    const arcTracking = mapArray(profile.arcs, function(arc)
        {
            return startTracking(context, arc);
        });
    opExtrude(context, id + "belt", {
                "entities" : profile.faces,
                "direction" : plane.normal,
                "endBound" : BoundingType.BLIND,
                "endDepth" : beltDefinition.beltWidth / 2,
                "startBound" : BoundingType.BLIND,
                "startDepth" : beltDefinition.beltWidth / 2
            });
    const belt = qCreatedBy(id + "belt", EntityType.BODY);
    for (var i, tracking in arcTracking)
    {
        const faces = tracking->qEntityFilter(EntityType.FACE)->qGeometry(GeometryType.CYLINDER);
        if (!isQueryEmpty(context, faces))
        {
            setAttribute(context, {
                        "entities" : faces,
                        "name" : BELT_PULLEY_FACE_ATTRIBUTE,
                        "attribute" : beltFaceAttribute(beltDefinition, beltDefinition.pulleyDefinitions[i])
                    });
        }
    }

    const lengthString = makeValueString(definition.unitSystem, path.length);
    setBeltProperties(context, belt, getBeltTypeName(beltDefinition.beltType) ~ " Belt (" ~ lengthString ~ ")");
    // The belt is 34.567 in long: 175 teeth.
    reportFeatureInfo(context, id, "The belt is " ~ lengthString ~ " long: " ~ floor(path.length / getBeltPitch(beltDefinition.beltType)) ~ " teeth.");

    if (definition.addMateConnectors)
    {
        createMateConnectors(context, id + "mateConnectors", beltDefinition, belt);
    }
    cleanup(context, id + "delete", qCreatedBy(id + "sketch", EntityType.BODY));
}

function getStandaloneBeltDefinition(context is Context, id is Id, definition is map) returns BeltDefinition
{
    const pulleyTeeth = [definition.pulleyOneTeeth, definition.pulleyTwoTeeth];
    const beltValue = getBeltValue(getBeltTableAndPath(definition));
    const centerToCenter = computeBeltCenterToCenter(beltValue.beltType, beltValue.beltTeeth, pulleyTeeth, 0 * meter);

    // The selected 100T belt has a 3.45 in center to center distance.
    reportFeatureInfo(context, id, "The selected belt has a " ~ makeValueString(definition.unitSystem, centerToCenter) ~ " center to center distance.");

    return {
                "beltPlane" : YZ_PLANE,
                "beltType" : beltValue.beltType,
                "beltWidth" : beltValue.beltWidth,
                "outsideThickness" : getBeltOutsideThickness(beltValue),
                "rubberCoated" : beltValue.rubberCoated ?? false,
                "beltTeeth" : beltValue.beltTeeth,
                "pulleyDefinitions" : [
                        twoPulleyDefinition(zeroVector(2) * meter, pulleyTeeth[0]),
                        twoPulleyDefinition(vector(centerToCenter, 0 * meter), pulleyTeeth[1])
                    ]
            } as BeltDefinition;
}

/**
 * One of a simple belt's two pulleys. Its selection isn't its identity, so changing what's selected doesn't change what
 * the belt's faces are.
 */
function twoPulleyDefinition(location is Vector, pulleyTeeth is number) returns PulleyDefinition
{
    return {
                "location" : location,
                "pulleyType" : PulleyType.INSIDE_PULLEY,
                "pulleyTeeth" : pulleyTeeth
            } as PulleyDefinition;
}

/**
 * A simple belt's pulleys: its plane (pulley one's, with the start offset), pulley two's center on it, and their
 * teeth.
 */
function getSimpleBeltPulleys(context is Context, definition is map, beltType is BeltType) returns map
{
    verifyNonemptyQuery(context, definition, "pulleyOneSelection", "Select a sketch point, circle, mate connector, or Robot pulley to use for pulley one.");
    verifyNonemptyQuery(context, definition, "pulleyTwoSelection", "Select a sketch point, circle, mate connector, or Robot pulley to use for pulley two.");
    const one = getPulleySelection(context, definition, beltType, definition.pulleyOneSelectionType, "pulleyOneSelection", definition.pulleyOneTeeth);
    const two = getPulleySelection(context, definition, beltType, definition.pulleyTwoSelectionType, "pulleyTwoSelection", definition.pulleyTwoTeeth);
    for (var selection in [[one, "pulleyOneSelection"], [two, "pulleyTwoSelection"]])
    {
        if (selection[0].idler)
        {
            throw regenError("A simple belt's pulleys are both inside it: select a pulley, not an idler.", [selection[1]], definition[selection[1]]);
        }
    }
    const beltPlane = applyStartOffset(context, definition, one.plane);
    const secondPoint = project(beltPlane, two.plane.origin);
    if (tolerantEquals(secondPoint, beltPlane.origin))
    {
        throw regenError("The selected pulleys are on the same axis.", ["pulleyOneSelection", "pulleyTwoSelection"],
            qUnion(definition.pulleyOneSelection, definition.pulleyTwoSelection));
    }
    return {
            "beltPlane" : beltPlane,
            "secondPoint" : secondPoint,
            "selections" : [one, two]
        };
}

/**
 * A simple belt's definition: its pulleys are as far apart as its belt makes them, unless they're selected about that
 * far apart already (as `validateCenterToCenter` says), when they're where they're selected, so other parts line up
 * with them.
 */
function getSimpleBeltDefinition(context is Context, id is Id, definition is map) returns BeltDefinition
{
    var beltValue = getBeltValue(getBeltTableAndPath(definition));
    if (isClosestBelt(definition))
    {
        // The belt whose path is nearest the selections' distance: of those its supplier sells, or any
        beltValue.beltTeeth = closestBeltTeeth(context, definition);
    }
    const pulleys = getSimpleBeltPulleys(context, definition, beltValue.beltType);
    reportSelectionWarnings(context, id, definition, pulleys.selections, ["pulleyOneSelection", "pulleyTwoSelection"]);
    if (pulleys.selections[1].selectionType != SelectionType.GEOMETRY && !isPointOnPlane(pulleys.selections[1].plane.origin, pulleys.beltPlane))
    {
        reportFeatureWarning(context, id, "The selected pulleys aren't lined up with each other.", ["pulleyTwoSelection"]);
    }

    const pulleyTeeth = [pulleys.selections[0].pulleyTeeth, pulleys.selections[1].pulleyTeeth];
    const toSecond = pulleys.secondPoint - pulleys.beltPlane.origin;
    const measuredCenterToCenter = norm(toSecond);
    var idealCenterToCenter;
    try
    {
        idealCenterToCenter = computeBeltCenterToCenter(beltValue.beltType, beltValue.beltTeeth, pulleyTeeth, measuredCenterToCenter) + definition.centerToCenterAdjustment;
    }
    catch (error)
    {
        // Show the pulleys' pitch circles where they're selected
        const pitch = getBeltPitch(beltValue.beltType);
        const circles = [
                { "location" : zeroVector(2) * meter, "radius" : getPulleyRadius(pitch, pulleyTeeth[0]) },
                { "location" : worldToPlane(pulleys.beltPlane, pulleys.secondPoint), "radius" : getPulleyRadius(pitch, pulleyTeeth[1]) }
            ];
        throw mergeMaps(error, { "faultyParameters" : ["beltTeeth"], "entities" : sketchCircles(context, id + "errorCircles", pulleys.beltPlane, circles) });
    }
    // If the measured center to center is way off, fall back to the ideal center to center
    const fits = isClosestBelt(definition) ?
        validateClosestBelt(context, id, definition, beltValue, measuredCenterToCenter, idealCenterToCenter) :
        validateCenterToCenter(context, id, definition, measuredCenterToCenter, idealCenterToCenter);
    const centerToCenter = fits ? measuredCenterToCenter : idealCenterToCenter;

    return {
                "beltPlane" : pulleys.beltPlane,
                "beltType" : beltValue.beltType,
                "beltWidth" : beltValue.beltWidth,
                "outsideThickness" : getBeltOutsideThickness(beltValue),
                "rubberCoated" : beltValue.rubberCoated ?? false,
                "beltTeeth" : beltValue.beltTeeth,
                "pulleyDefinitions" : [
                        twoPulleyDefinition(zeroVector(2) * meter, pulleyTeeth[0]),
                        twoPulleyDefinition(worldToPlane(pulleys.beltPlane, pulleys.beltPlane.origin + normalize(toSecond) * centerToCenter), pulleyTeeth[1])
                    ]
            } as BeltDefinition;
}

function getPulleyType(definition is map, pulley is map) returns PulleyType
{
    if (pulley.beltSide == BeltSide.INSIDE)
    {
        return PulleyType.INSIDE_PULLEY;
    }
    return isDoubleSidedBelt(definition) ? PulleyType.OUTSIDE_PULLEY : PulleyType.IDLER;
}

/**
 * A complex belt's pulleys and idlers, as selected: their selections, and the belt's plane (the first's, with the
 * start offset).
 */
function getComplexBeltPulleys(context is Context, definition is map, beltType is BeltType) returns map
{
    verifyNonemptyArray(context, definition, "pulleys", "Add pulley locations.");
    if (size(definition.pulleys) < 2 && !isOpenBelt(definition))
    {
        throw regenError("Add at least two pulleys.", ["pulleys"]);
    }
    var selections = [];
    for (var i, pulley in definition.pulleys)
    {
        const parameterName = arrayParameterId("pulleys", i, "pulleySelection");
        verifyNonemptyArrayQuery(context, definition, parameterName, "Select a pulley location.");
        selections = append(selections, getPulleySelection(context, definition, beltType, pulley.selectionType, parameterName, pulley.pulleyTeeth));
    }
    // An open belt's plane is its start's
    var basePlane = selections[0].plane;
    if (isOpenBelt(definition))
    {
        verifyNonemptyQuery(context, definition, "startPoint", "Select where the belt starts.");
        basePlane = evVertexCoordSystem(context, { "vertex" : definition.startPoint })->plane();
    }
    return {
            "beltPlane" : applyStartOffset(context, definition, basePlane),
            "selections" : selections
        };
}

function getComplexBeltDefinition(context is Context, id is Id, definition is map) returns BeltDefinition
{
    const beltValue = getBeltValue(getBeltTableAndPath(definition));
    const pulleys = getComplexBeltPulleys(context, definition, beltValue.beltType);
    const beltPlane = pulleys.beltPlane;
    var selections = pulleys.selections;

    var pulleyDefinitions = [];
    var parameterNames = [];
    for (var i, pulley in definition.pulleys)
    {
        const selection = selections[i];
        const parameterName = arrayParameterId("pulleys", i, "pulleySelection");
        parameterNames = append(parameterNames, parameterName);
        var pulleyDefinition = {
            "identity" : pulley.pulleySelection,
            // Projected onto the belt's plane
            "location" : worldToPlane(beltPlane, selection.plane.origin),
            "pulleyType" : getPulleyType(definition, pulley)
        };

        if (selection.selectionType == SelectionType.ROBOT_PULLEY)
        {
            if (!isPointOnPlane(selection.plane.origin, beltPlane))
            {
                reportFeatureWarning(context, id, "A selected Robot pulley isn't lined up with the belt.", [parameterName]);
            }
            if (pulleyDefinition.pulleyType == PulleyType.IDLER && !selection.idler)
            {
                reportFeatureInfo(context, id, "A Robot pulley is being used as an idler.");
            }
        }

        if (isPulley(pulleyDefinition.pulleyType))
        {
            if (selection.idler)
            {
                throw regenError("The selected Robot pulley is an idler, which only goes on a single sided belt's outside.", [parameterName], pulley.pulleySelection);
            }
            pulleyDefinition.pulleyTeeth = selection.pulleyTeeth;
        }
        else
        {
            pulleyDefinition.idlerRadius = getIdlerRadius(pulley, selection);
            // An idler's teeth don't matter
            selections[i].fractionalTeeth = false;
        }
        pulleyDefinitions = append(pulleyDefinitions, pulleyDefinition as PulleyDefinition);
    }
    reportSelectionWarnings(context, id, definition, selections, parameterNames);

    return {
                "beltPlane" : beltPlane,
                "beltType" : beltValue.beltType,
                "beltWidth" : beltValue.beltWidth,
                "outsideThickness" : getBeltOutsideThickness(beltValue),
                "rubberCoated" : beltValue.rubberCoated ?? false,
                "beltTeeth" : beltValue.beltTeeth,
                "pulleyDefinitions" : pulleyDefinitions
            } as BeltDefinition;
}

/**
 * An idler's radius: a Robot pulley's (see `getPulleySelection`), or its Idler diameter's.
 */
function getIdlerRadius(pulley is map, selection is map) returns ValueWithUnits
{
    return selection.selectionType == SelectionType.ROBOT_PULLEY ? selection.idlerRadius : pulley.idlerDiameter / 2;
}

/**
 * Where a pulley is, and its teeth, from its selection of `selectionType` (the parameter `parameterName`): a sketch
 * point, circle, or mate connector (geometry, with `teeth`), a Robot pulley or one of its mate connectors, or a
 * pitch circle (whose size gives its teeth).
 *
 * @returns {{
 *      @field selectionType {SelectionType} :
 *      @field plane {Plane} : Its plane, at its center.
 *      @field pulleyTeeth {number} : `undefined` for a Robot pulley idler.
 *      @field idler {boolean} : It's a Robot pulley idler.
 *      @field idlerRadius {ValueWithUnits} : A Robot pulley's, as an idler: an idler's radius, or a pulley's teeth's
 *              tips'.
 *      @field fractionalTeeth {boolean} : A pitch circle's teeth aren't a whole number (`pulleyTeeth` is rounded).
 *      @field otherBeltType {boolean} : A Robot pulley's for another type of belt.
 * }}
 */
function getPulleySelection(context is Context, definition is map, beltType is BeltType, selectionType is SelectionType, parameterName is string, teeth) returns map
{
    const selection = getParameter(definition, parameterName);
    var result = { "selectionType" : selectionType, "idler" : false, "fractionalTeeth" : false, "otherBeltType" : false };
    if (selectionType == SelectionType.ROBOT_PULLEY)
    {
        // A two belt pulley's mate connectors have attributes of their own, for each belt
        const attribute = getAttribute(context, {
                    "entity" : selection,
                    "name" : PULLEY_ATTRIBUTE
                });
        if (attribute == undefined || !canBePulleyAttribute(attribute) || attribute.coordSystem.coordSystem == undefined)
        {
            throw regenError("Select a pulley made by Robot pulley, or one of its mate connectors.", [parameterName], selection);
        }
        if (attribute.twoBelts && !isMateConnector(context, selection))
        {
            throw regenError("A pulley for two belts has a mate connector for each: select one.", [parameterName], selection);
        }
        result.plane = attribute.coordSystem.coordSystem->plane();
        result.idler = attribute.idlerRadius != undefined;
        result.pulleyTeeth = attribute.pulleyTeeth;
        // A pulley used as an idler has the belt's back on its teeth's tips
        result.idlerRadius = result.idler ? attribute.idlerRadius :
            getPulleyRadius(getBeltPitch(attribute.beltType), attribute.pulleyTeeth) - getBeltModelInfo(attribute.beltType).insideThickness;
        result.otherBeltType = attribute.beltType != beltType;
    }
    else if (selectionType == SelectionType.PITCH_CIRCLE)
    {
        if (!isCircle(context, selection))
        {
            throw regenError("Select a circle the size of the pulley's pitch circle.", [parameterName], selection);
        }
        const circle = evCurveDefinition(context, { "edge" : selection });
        const pitchTeeth = computeTargetPulleyTeeth(getBeltPitch(beltType), circle.radius);
        result.plane = circle.coordSystem->plane();
        result.pulleyTeeth = max(round(pitchTeeth), 1);
        // Exactly a whole number of teeth's pitch circle, to within std's length tolerance
        result.fractionalTeeth = !tolerantEquals(getPulleyRadius(getBeltPitch(beltType), round(pitchTeeth)), circle.radius);
    }
    else
    {
        result.plane = getGeometryPlane(context, selection, parameterName);
        result.pulleyTeeth = teeth;
    }
    return result;
}

/**
 * Reports the warnings `getPulleySelection`'s results call for.
 */
function reportSelectionWarnings(context is Context, id is Id, definition is map, selections is array, parameterNames is array)
{
    var fractional = [];
    var otherBeltType = [];
    for (var i, selection in selections)
    {
        if (selection.fractionalTeeth)
        {
            fractional = append(fractional, parameterNames[i]);
        }
        if (selection.otherBeltType)
        {
            otherBeltType = append(otherBeltType, parameterNames[i]);
        }
    }
    if (fractional != [])
    {
        reportFeatureWarning(context, id, "A selected pitch circle isn't the size of a pulley with a whole number of teeth: it's used as the nearest one.", fractional);
    }
    if (otherBeltType != [])
    {
        reportFeatureWarning(context, id, "A selected Robot pulley is for another type of belt.", otherBeltType);
    }
}

/**
 * The plane of a sketch point, circle, or mate connector, at its center.
 */
function getGeometryPlane(context is Context, selection is Query, parameterName is string) returns Plane
{
    const result = selectionPlane(context, selection);
    if (result != undefined)
    {
        return result;
    }
    throw regenError("Select a sketch point, circle, or mate connector.", [parameterName], selection);
}

/**
 * Reports a warning if the measuredCenterToCenter does not closely match the idealCenterToCenter.
 */
function validateCenterToCenter(context is Context, id is Id, definition is map, measuredCenterToCenter is ValueWithUnits, idealCenterToCenter is ValueWithUnits) returns boolean
{
    if (definition.disableBeltValidation || withinDisplayPrecision(definition, measuredCenterToCenter, idealCenterToCenter))
    {
        return true;
    }

    // Doesn't end with a period, to make copying the distance easier:
    // To use this belt, update the part studio so the distance between your selections is 4.5 in
    const centerToCenterString = makeValueString(definition.unitSystem, idealCenterToCenter);
    // fs check: ignore wording (no period, to copy the distance)
    reportFeatureWarning(context, id, "To use this belt, update the part studio so the distance between your selections is " ~ centerToCenterString);
    return false;
}

/**
 * Whether the closest belt fits the selections' distance (to the display's precision), as info, or if it doesn't (no
 * belt is on pitch for it), a warning of the distance it needs. Its validation disabled, it fits.
 */
function validateClosestBelt(context is Context, id is Id, definition is map, beltValue is map, measuredCenterToCenter is ValueWithUnits,
    idealCenterToCenter is ValueWithUnits) returns boolean
{
    // A 100T 5mm HTD belt
    const name = "a " ~ beltValue.beltTeeth ~ "T " ~ getBeltTypeName(beltValue.beltType) ~ " belt";
    if (withinDisplayPrecision(definition, measuredCenterToCenter, idealCenterToCenter))
    {
        reportFeatureInfo(context, id, "The closest belt, " ~ name ~ ", fits the selections.");
        return true;
    }
    if (definition.disableBeltValidation)
    {
        return true;
    }
    // Doesn't end with a period, to make copying the distance easier, as validateCenterToCenter's
    reportFeatureWarning(context, id, "No belt is on pitch for the selections: the closest, " ~ name ~ ", puts the pulleys " ~
            makeValueString(definition.unitSystem, idealCenterToCenter) ~ " apart", ["pulleyTwoSelection"]);
    return false;
}

function validateComplexBeltLength(context is Context, id is Id, definition is map, beltDefinition is BeltDefinition, actualLength is ValueWithUnits)
{
    if (definition.disableBeltValidation)
    {
        return;
    }
    const idealLength = getBeltPitch(beltDefinition.beltType) * beltDefinition.beltTeeth + definition.beltFitAdjustment;

    if (withinDisplayPrecision(definition, actualLength, idealLength))
    {
        reportFeatureInfo(context, id, "Your selections match the selected " ~ beltDefinition.beltTeeth ~ "T belt. Note you may still want to design an adjustable tensioner to ensure proper fit.");
        return;
    }

    // The belt is longer than the path, so its path should be bigger, or the belt smaller
    const tooLong = idealLength > actualLength;
    // The selected belt is 0.25 in too long. To use this belt, get the distance close by selecting a smaller belt
    // and/or increasing the total perimeter, then use Robot tensioner to compute an exact solution.
    // fs check: ignore wording (long, as there are several ways to fix it)
    reportFeatureWarning(context, id, "The selected belt is " ~ makeValueString(definition.unitSystem, abs(idealLength - actualLength)) ~
            " too " ~ (tooLong ? "long" : "short") ~ ". To use this belt, get the distance close by selecting a " ~
            (tooLong ? "smaller" : "larger") ~ " belt and/or " ~ (tooLong ? "increasing" : "decreasing") ~
            " the total perimeter, then use Robot tensioner to compute an exact solution.");
}

/**
 * The number of teeth a pulley whose pitch circle has a radius of `pitchRadius` has: not a whole number, unless it's
 * just right.
 */
function computeTargetPulleyTeeth(pitch is ValueWithUnits, pitchRadius is ValueWithUnits) returns number
{
    return 2 * PI * pitchRadius / pitch;
}

/**
 * The center to center distance of a belt with `teeth` teeth on two pulleys with `pulleyTeethArray` teeth: exactly,
 * nearest `nearDistance` (from the usual formula's, if it's zero). Belts' center to center formulas only approximate
 * the path around their pulleys, while Robot tensioner measures it exactly.
 */
function computeBeltCenterToCenter(beltType is BeltType, teeth is number, pulleyTeethArray is array, nearDistance is ValueWithUnits) returns ValueWithUnits
{
    const pitch = getBeltPitch(beltType);
    const radii = mapArray(pulleyTeethArray, function(pulleyTeeth)
        {
            return getPulleyRadius(pitch, pulleyTeeth);
        });
    const distance = twoCircleDistance(radii, pitch * teeth, nearDistance);
    if (distance == undefined)
    {
        // The selected belt is way too small, e.g., it's smaller than the circumference of one of the pulleys
        throw regenError("The selected belt is too small for its pulleys.", ["pulleyOneTeeth", "pulleyTwoTeeth", "beltTeeth"]);
    }
    return distance;
}

/**
 * Creates the belt, with its attributes and properties, from the sketch of its path (see `sketchLoop`).
 */
function createBelt(context is Context, id is Id, definition is map, beltDefinition is BeltDefinition, sketch is map, counterClockwise is boolean) returns Query
{
    const arcTracking = mapArray(sketch.arcs, function(arc)
        {
            return startTracking(context, arc);
        });

    const beltModel = {
                "modelBeltTeeth" : definition.modelBeltTeeth,
                "isDoubleSidedBelt" : isDoubleSidedBelt(definition),
                "beltType" : beltDefinition.beltType,
                "beltTeeth" : beltDefinition.beltTeeth,
                "beltWidth" : beltDefinition.beltWidth,
                "outsideThickness" : beltDefinition.outsideThickness
            } as BeltModel;

    const belt = extrudeBelt(context, id, beltModel, beltDefinition.beltPlane, sketch.path, counterClockwise).belt;

    for (var i, tracking in arcTracking)
    {
        // Both of its curved faces, but a double sided belt's around many teeth has none
        const faces = tracking->qEntityFilter(EntityType.FACE)->qGeometry(GeometryType.CYLINDER);
        if (!isQueryEmpty(context, faces))
        {
            setAttribute(context, {
                        "entities" : faces,
                        "name" : BELT_PULLEY_FACE_ATTRIBUTE,
                        "attribute" : beltFaceAttribute(beltDefinition, beltDefinition.pulleyDefinitions[i])
                    });
        }
    }

    setBeltProperties(context, belt, getBeltName(beltDefinition, beltModel.isDoubleSidedBelt));
    return belt;
}

function beltFaceAttribute(beltDefinition is BeltDefinition, pulleyDefinition is PulleyDefinition) returns BeltFaceAttribute
{
    return {
                "beltType" : beltDefinition.beltType,
                "beltWidth" : beltDefinition.beltWidth,
                "pulleyType" : pulleyDefinition.pulleyType,
                "pulleyTeeth" : pulleyDefinition.pulleyTeeth,
                "idlerRadius" : pulleyDefinition.idlerRadius
            } as BeltFaceAttribute;
}

function beltLoopAttribute(definition is map, beltDefinition is BeltDefinition, circles is array, counterClockwise is boolean) returns LoopAttribute
{
    var length = getBeltPitch(beltDefinition.beltType) * beltDefinition.beltTeeth;
    if (isComplexBelt(definition))
    {
        length += definition.beltFitAdjustment;
    }
    var loopCircles = [];
    for (var i, circle in circles)
    {
        circle.identity = undefined;
        circle.idlerRadius = beltDefinition.pulleyDefinitions[i].idlerRadius;
        loopCircles = append(loopCircles, circle);
    }
    // Like "100T double sided 5mm HTD belt"
    const name = beltDefinition.beltTeeth ~ "T " ~ (isDoubleSidedBelt(definition) ? "double sided " : "") ~ getBeltTypeName(beltDefinition.beltType) ~ " belt";
    return loopAttribute(name, beltDefinition.beltPlane, length, loopCircles, counterClockwise);
}

/**
 * The circles a belt's path goes around: a pulley's pitch circle, or an idler, with the belt's back over it.
 */
function getBoundaryCircles(beltDefinition is BeltDefinition) returns array
{
    return mapArray(beltDefinition.pulleyDefinitions, function(pulleyDefinition)
        {
            var radius;
            if (isPulley(pulleyDefinition.pulleyType))
            {
                radius = getPulleyRadius(getBeltPitch(beltDefinition.beltType), pulleyDefinition.pulleyTeeth);
            }
            else
            {
                radius = pulleyDefinition.idlerRadius + beltDefinition.outsideThickness;
            }
            return {
                        "location" : pulleyDefinition.location,
                        "identity" : pulleyDefinition.identity,
                        "radius" : radius,
                        "flipped" : isOutside(pulleyDefinition.pulleyType)
                    } as BoundaryCircle;
        });
}

function setBeltProperties(context is Context, belt is Query, name is string)
{
    setProperty(context, {
                "entities" : belt,
                "propertyType" : PropertyType.MATERIAL,
                "value" : material("Viton Rubber", 1827 * kilogram / meter ^ 3) // default belt material and density
            });
    setProperty(context, {
                "entities" : belt,
                "propertyType" : PropertyType.APPEARANCE,
                "value" : BLACK
            });
    setProperty(context, {
                "entities" : belt,
                "propertyType" : PropertyType.NAME,
                "value" : name
            });
}

/**
 * Like `100T Double Sided 5mm HTD Belt`, or `100T Rubber Coated 5mm HTD Belt`.
 */
function getBeltName(beltDefinition is BeltDefinition, isDoubleSidedBelt is boolean) returns string
{
    return beltDefinition.beltTeeth ~ "T " ~ (isDoubleSidedBelt ? "Double Sided " : "") ~ (beltDefinition.rubberCoated ? "Rubber Coated " : "") ~
        getBeltTypeName(beltDefinition.beltType) ~ " Belt";
}

function createMateConnectors(context is Context, id is Id, beltDefinition is BeltDefinition, belt is Query)
{
    var coordSystem = beltDefinition.beltPlane->coordSystem();
    for (var i, pulleyDefinition in beltDefinition.pulleyDefinitions)
    {
        const mateConnectorId = id + unstableIdComponent(i);
        if (pulleyDefinition.identity != undefined)
        {
            setExternalDisambiguation(context, mateConnectorId, pulleyDefinition.identity);
        }

        coordSystem.origin = planeToWorld(beltDefinition.beltPlane, pulleyDefinition.location);
        opMateConnector(context, mateConnectorId, {
                    "coordSystem" : coordSystem,
                    "owner" : belt
                });
        setAttribute(context, {
                    "entities" : qCreatedBy(mateConnectorId, EntityType.BODY),
                    "name" : BELT_PULLEY_FACE_ATTRIBUTE,
                    "attribute" : beltFaceAttribute(beltDefinition, pulleyDefinition)
                });
    }
}

const MOVE_PULLEY_MANIPULATOR = "movePulleyManipulator";

/**
 * A point on each of the belt's pulleys and idlers, to click the one to move.
 */
function addMovePulleyManipulator(context is Context, id is Id, beltDefinition is BeltDefinition)
{
    addManipulators(context, id, {
                (MOVE_PULLEY_MANIPULATOR) : togglePointsManipulator({
                        "points" : mapArray(beltDefinition.pulleyDefinitions, pulley => planeToWorld(beltDefinition.beltPlane, pulley.location)),
                        "selectedIndices" : [],
                        "suppressedIndices" : []
                    })
            });
}

/**
 * A complex belt's definition with its chosen pulley moved along its Direction, or around its Pivot, as far as makes the
 * path around its pulleys and idlers the belt's length (with the fit adjustment), nearest where it's selected. How far
 * is reported as info, with an arrow from where it's selected, and its circle where it's moved to.
 */
function movePulleyToFit(context is Context, id is Id, definition is map, beltDefinition is BeltDefinition) returns BeltDefinition
{
    const plane = beltDefinition.beltPlane;
    const circles = getBoundaryCircles(beltDefinition);
    const index = indexOf(mapArray(definition.pulleys, pulley => pulley.isMoved), true);
    const swings = definition.pulleyMovement == PulleyMovement.SWING_ARM;
    const location = circles[index].location;
    const move = swings ? swingMove(context, definition, plane, location) : slideMove(context, definition, plane, location);

    const length = getBeltPitch(beltDefinition.beltType) * beltDefinition.beltTeeth + definition.beltFitAdjustment;
    // How much longer the path is than the belt, with the pulley moved `offset`
    const tooLongBy = function(offset is ValueWithUnits)
        {
            const location = move.locationAt(offset);
            if (location == undefined)
            {
                return undefined;
            }
            var moved = circles;
            moved[index].location = location;
            const pathLength = tryLoopLength(moved, loopCounterClockwise(moved));
            return pathLength == undefined ? undefined : pathLength - length;
        };
    const offset = nearestRoot(tooLongBy, 0.1 * millimeter, TOLERANCE.zeroLength * meter, move.maxStep);
    if (offset == undefined)
    {
        const parameterName = swings ? "movePivot" : "moveDirection";
        // Show the pulleys where they're selected
        throw regenError(swings ? "Swinging the pulley around the pivot doesn't make the belt fit: try another pivot, or another belt." :
                "Moving the pulley that way doesn't make the belt fit: try another direction, or another belt.", [parameterName],
            qUnion([definition[parameterName], sketchCircles(context, id + "errorCircles", plane, circles)]));
    }

    beltDefinition.pulleyDefinitions[index].location = move.locationAt(offset);
    if (withinDisplayPrecision(definition, abs(offset), 0 * meter, true))
    {
        reportFeatureInfo(context, id, "The pulley fits the belt where it is.");
        return beltDefinition;
    }
    showMove(context, plane, move, offset);
    const movedCircle = { "location" : move.locationAt(offset), "radius" : circles[index].radius };
    addDebugEntities(context, sketchCircles(context, id + "movedPulley", plane, [movedCircle]), DebugColor.GREEN);
    opDeleteBodies(context, id + "deleteMovedPulley", { "entities" : qCreatedBy(id + "movedPulley", EntityType.BODY) });
    // The pulley moves 0.1234 in as shown to fit the belt.
    reportFeatureInfo(context, id, "The pulley " ~ (swings ? "swings " : "moves ") ~ moveString(definition, move, offset) ~ " as shown to fit the belt.");
    return beltDefinition;
}

const BELT_SIDE_FLIP_MANIPULATOR = "beltSideFlipManipulator";

function addBeltFlipManipulators(context is Context, id is Id, beltDefinition is BeltDefinition, arcs is array, counterClockwise is boolean)
{
    var manipulators = {};
    for (var i, pulleyDefinition in beltDefinition.pulleyDefinitions)
    {
        const tangentLine = evEdgeTangentLine(context, {
                    "edge" : arcs[i],
                    "parameter" : 0.5
                });
        var base = tangentLine.origin;
        // Points outwards from the belt
        const direction = cross(beltDefinition.beltPlane.normal, tangentLine.direction) * (counterClockwise ? 1 : -1);

        if (pulleyDefinition.pulleyType == PulleyType.IDLER)
        {
            // On the idler, inside the belt's back
            base += direction * beltDefinition.outsideThickness;
        }
        manipulators[BELT_SIDE_FLIP_MANIPULATOR ~ "." ~ i] = flipManipulator({
                    "base" : base,
                    "direction" : direction,
                    "flipped" : false
                });
    }
    addManipulators(context, id, manipulators);
}

/**
 * A flip manipulator on each of an open belt's arcs (see `openPath`), pointing out from its pulley or idler, which
 * swaps it between a pulley and an idler, as a complex belt's do.
 */
function addOpenBeltFlipManipulators(context is Context, id is Id, plane is Plane, path is map)
{
    var manipulators = {};
    for (var i, arc in path.arcs)
    {
        const middle = arc.startAngle + (arc.counterClockwise ? 1 : -1) * arc.sweep / 2;
        const outward = vector(cos(middle), sin(middle));
        manipulators[BELT_SIDE_FLIP_MANIPULATOR ~ "." ~ i] = flipManipulator({
                    "base" : planeToWorld(plane, arc.center + outward * arc.radius),
                    "direction" : plane.x * outward[0] + yAxis(plane) * outward[1],
                    "flipped" : false
                });
    }
    addManipulators(context, id, manipulators);
}

/**
 * The definition with the pulley at `index` the one to move, or none for `undefined`.
 */
function setMovedPulley(definition is map, index) returns map
{
    for (var i, _ in definition.pulleys)
    {
        definition.pulleys[i].isMoved = i == index;
    }
    definition.movesPulley = hasMovedPulley(definition);
    definition.selectingPulley = false;
    return definition;
}

export function robotBeltManipulatorChange(context is Context, definition is map, newManipulators is map) returns map
{
    for (var key, manipulator in newManipulators)
    {
        const parsed = match(key, BELT_SIDE_FLIP_MANIPULATOR ~ "\\.(\\d+)");
        if (parsed.hasMatch && manipulator.flipped)
        {
            const index = stringToNumber(parsed.captures[1]);
            const currentSide = definition.pulleys[index].beltSide;
            // Swap the side each time the manipulator is clicked
            definition.pulleys[index].beltSide = currentSide == BeltSide.INSIDE ? BeltSide.OUTSIDE : BeltSide.INSIDE;
        }
    }
    const pointChosen = newManipulators[MOVE_PULLEY_MANIPULATOR];
    if (pointChosen != undefined && pointChosen.selectedIndices != [])
    {
        definition = setMovedPulley(definition, pointChosen.selectedIndices[0]);
    }
    definition = startOffsetManipulatorChange(definition, newManipulators);
    return definition;
}

/**
 * Sets each pulley's location type from what's selected, when its selection changes (see `locationKind`); Belt teeth
 * to the belt chosen, unless it's Generic; and the belt to the one which fits the selections best when
 * Select closest belt's clicked, or (while the feature's being created) the selections change and no belt's been
 * chosen.
 */
export function robotBeltEditLogic(context is Context, id is Id, oldDefinition is map, definition is map, isCreating is boolean,
    specifiedParameters is map, hiddenBodies is Query, clickedButton is string) returns map
{
    definition.isCustomBelt = isCustomBeltChosen(definition);
    if (clickedButton == "clearMovedPulley")
    {
        definition = setMovedPulley(definition, undefined);
    }
    else if (clickedButton == "selectPulley")
    {
        definition.selectingPulley = true;
    }
    definition.movesPulley = hasMovedPulley(definition);
    const selections = setSelectionTypes(context, oldDefinition, definition);
    definition = selections.definition;

    if (oldDefinition != {} && beltChanged(oldDefinition, definition))
    {
        const tableAndPath = getBeltTableAndPath(definition);
        if (!isOpenBelt(definition) && !hasCustomTeeth(tableAndPath.path))
        {
            definition.beltTeeth = getBeltValue(tableAndPath).beltTeeth;
        }
    }

    const beltChosen = (specifiedParameters[getBeltPathName(definition)] ?? false) || (specifiedParameters.beltTeeth ?? false);
    const autoChoose = isCreating && selections.changed && !beltChosen;
    // A closest belt's chosen by the feature itself
    if (!isOpenBelt(definition) && !isStandaloneBelt(definition) && !isClosestBelt(definition) && (clickedButton == "selectClosestBelt" || autoChoose))
    {
        // A guard: if the selections aren't all there (or are wrong), there's no closest belt
        try silent
        {
            definition = setBeltTeeth(definition, closestBeltTeeth(context, definition));
        }
    }
    return definition;
}

/**
 * Sets the location type of each pulley whose selection changed, from what it is (see `locationKind`).
 *
 * @returns {{
 *      @field definition {map} :
 *      @field changed {boolean} : Whether any selection changed.
 * }}
 */
function setSelectionTypes(context is Context, oldDefinition is map, definition is map) returns map
{
    const pitch = getBeltPitch(getBeltValue(getBeltTableAndPath(definition)).beltType);
    const kindOf = function(selection is Query)
        {
            const kind = locationKind(context, selection, PULLEY_ATTRIBUTE, function(radius)
                {
                    return computeTargetPulleyTeeth(pitch, radius);
                });
            if (kind == undefined)
            {
                return undefined;
            }
            return switch (kind) {
                        "part" : SelectionType.ROBOT_PULLEY,
                        "pitchCircle" : SelectionType.PITCH_CIRCLE,
                        "center" : SelectionType.GEOMETRY
                    };
        };
    var changed = false;
    if (isSimpleBelt(definition))
    {
        if (!isStandaloneBelt(definition))
        {
            for (var name in ["pulleyOne", "pulleyTwo"])
            {
                const selection = definition[name ~ "Selection"];
                const old = oldDefinition[name ~ "Selection"];
                if (old != undefined && areQueriesEquivalent(context, old, selection))
                {
                    continue;
                }
                const selectionType = kindOf(selection);
                if (selectionType != undefined)
                {
                    definition[name ~ "SelectionType"] = selectionType;
                    changed = true;
                }
            }
        }
    }
    else
    {
        for (var i, pulley in definition.pulleys)
        {
            if (!selectionChanged(context, oldDefinition.pulleys, i, "pulleySelection", pulley.pulleySelection))
            {
                continue;
            }
            const selectionType = kindOf(pulley.pulleySelection);
            if (selectionType != undefined)
            {
                definition.pulleys[i].selectionType = selectionType;
                changed = true;
            }
        }
    }
    return { "definition" : definition, "changed" : changed };
}

function beltChanged(oldDefinition is map, definition is map) returns boolean
{
    return getBeltTableAndPath(oldDefinition).path != getBeltTableAndPath(definition).path;
}

/**
 * The teeth of the belt (of the type chosen) which fits the selections best: of those its supplier sells, or any.
 */
function closestBeltTeeth(context is Context, definition is map) returns number
{
    const tableAndPath = getBeltTableAndPath(definition);
    const beltValue = getBeltValue(tableAndPath);
    const pitch = getBeltPitch(beltValue.beltType);

    var length;
    if (isSimpleBelt(definition))
    {
        const pulleys = getSimpleBeltPulleys(context, definition, beltValue.beltType);
        const radii = mapArray(pulleys.selections, function(selection)
            {
                return getPulleyRadius(pitch, selection.pulleyTeeth);
            });
        const distance = norm(pulleys.secondPoint - pulleys.beltPlane.origin) - definition.centerToCenterAdjustment;
        length = tryTwoCircleLength(radii, distance);
    }
    else
    {
        const pulleys = getComplexBeltPulleys(context, definition, beltValue.beltType);
        var circles = [];
        for (var i, pulley in definition.pulleys)
        {
            const pulleyType = getPulleyType(definition, pulley);
            circles = append(circles, {
                            "location" : worldToPlane(pulleys.beltPlane, pulleys.selections[i].plane.origin),
                            "radius" : isPulley(pulleyType) ? getPulleyRadius(pitch, pulleys.selections[i].pulleyTeeth) :
                                getIdlerRadius(pulley, pulleys.selections[i]) + getBeltOutsideThickness(beltValue),
                            "flipped" : isOutside(pulleyType)
                        } as BoundaryCircle);
        }
        length = tryLoopLength(circles, loopCounterClockwise(circles));
        if (length != undefined)
        {
            length -= definition.beltFitAdjustment;
        }
    }
    if (length == undefined)
    {
        throw regenError("There's no path around the selections.");
    }

    const teeth = length / pitch;
    const options = getCurrentBeltOptionsArray(tableAndPath);
    if (options == undefined)
    {
        return max(round(teeth), 1);
    }
    var closest = options[0];
    for (var option in options)
    {
        if (abs(option - teeth) < abs(closest - teeth))
        {
            closest = option;
        }
    }
    return closest;
}

/**
 * Sets the belt, and Belt teeth, to `teeth`.
 */
function setBeltTeeth(definition is map, teeth is number) returns map
{
    const pathName = getBeltPathName(definition);
    if (!hasCustomTeeth(definition[pathName]))
    {
        definition[pathName].teeth = teeth ~ "T";
    }
    definition.beltTeeth = teeth;
    return definition;
}
