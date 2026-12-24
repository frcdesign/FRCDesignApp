FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

export import(path : "core/autoAssembly.fs", version : "");
import(path : "core/coreUtils.fs", version : "");
import(path : "core/location.fs", version : "");
import(path : "core/unitSystemDisplay.fs", version : "");
export import(path : "core/unitSystem.fs", version : "");
export import(path : "core/startOffset.fs", version : "");
import(path : "core/loop.fs", version : "");
// Exports LoopMovement, a parameter type
export import(path : "core/loopMove.fs", version : "");
import(path : "core/robotFeature.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
// Exports ChainType and SprocketType, parameter types
export import(path : "chain/chainCommon.fs", version : "");
// Exports the tables Tensioner chooses from
export import(path : "chain/tensionerProducts.gen.fs", version : "");

/**
 * Whether the chain goes around two sprockets, set as far apart as its links make them, or around any sprockets and
 * idlers, where they're selected.
 */
export enum ChainMode
{
    annotation { "Name" : "Simple" }
    SIMPLE,
    annotation { "Name" : "Complex" }
    COMPLEX
}

export predicate isSimpleChain(definition is map)
{
    definition.chainMode == ChainMode.SIMPLE;
}

export enum ChainSide
{
    annotation { "Name" : "Inside" }
    INSIDE,
    annotation { "Name" : "Outside" }
    OUTSIDE
}

/**
 * What a sprocket's location is: its center (with its teeth given), its pitch circle (which gives its teeth), or a
 * Robot sprocket (which has its own). Editing logic sets it from what's selected.
 */
export enum SprocketSelectionType
{
    annotation { "Name" : "Center" }
    CENTER,
    annotation { "Name" : "Pitch circle" }
    PITCH_CIRCLE,
    annotation { "Name" : "Robot sprocket" }
    ROBOT_SPROCKET
}

/**
 * The sprocket of a simple chain which an inline tensioner's target angle is of.
 */
export enum TargetSprocket
{
    annotation { "Name" : "Sprocket one" }
    ONE,
    annotation { "Name" : "Sprocket two" }
    TWO
}

const LINKS_BOUNDS = { (unitless) : [4, 100, 1e5] } as IntegerBoundSpec;
const SPROCKET_TEETH_BOUNDS = { (unitless) : [5, 16, 500] } as IntegerBoundSpec;
const IDLER_DIAMETER_BOUNDS = { (meter) : [1e-4, 0.0254, 500], (inch) : 1, (millimeter) : 25 } as LengthBoundSpec;
const TENSIONER_LENGTH_BOUNDS = { (meter) : [1e-4, 0.0508, 500], (inch) : 2, (millimeter) : 50 } as LengthBoundSpec;
const TARGET_ANGLE_BOUNDS = { (degree) : [0, 90, 36000] } as AngleBoundSpec;

annotation {
        "Feature Type Name" : "Robot chain",
        "Feature Type Description" : "Create #25, #25H, #35, and 8mm roller chain around sprockets and idlers, and check its length." ~
        "<br>See also the Robot sprocket FeatureScript, which works with this feature directly." ~ CREDIT,
        "Manipulator Change Function" : "robotChainManipulatorChange",
        "Editing Logic Function" : "robotChainEditLogic",
        "Auto Assembly" : true,
        "Icon" : RobotIcon::BLOB_DATA
    }
export const robotChain = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        unitSystemPredicate(definition);

        annotation { "Name" : "Chain mode", "UIHint" : ["HORIZONTAL_ENUM", "REMEMBER_PREVIOUS_VALUE"] }
        definition.chainMode is ChainMode;

        if (isSimpleChain(definition))
        {
            annotation { "Name" : "Sprocket one location type", "UIHint" : ["SHOW_LABEL"] }
            definition.sprocketOneSelectionType is SprocketSelectionType;

            annotation {
                        "Name" : "Sprocket one location",
                        "Filter" : (EntityType.VERTEX && SketchObject.YES) || BodyType.MATE_CONNECTOR || (EntityType.EDGE && GeometryType.CIRCLE) ||
                            (EntityType.FACE && GeometryType.CYLINDER) || (EntityType.BODY && BodyType.SOLID),
                        "MaxNumberOfPicks" : 1,
                        "Description" : "Its center (a sketch point, mate connector, or a circle or cylinder around it, like a sprocket's bore), its pitch circle, or a Robot sprocket."
                    }
            definition.sprocketOneLocation is Query;

            if (definition.sprocketOneSelectionType == SprocketSelectionType.CENTER)
            {
                annotation { "Name" : "Sprocket one teeth", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
                isInteger(definition.sprocketOneTeeth, SPROCKET_TEETH_BOUNDS);
            }

            annotation { "Name" : "Sprocket two location type", "UIHint" : ["SHOW_LABEL"] }
            definition.sprocketTwoSelectionType is SprocketSelectionType;

            annotation {
                        "Name" : "Sprocket two location",
                        "Filter" : (EntityType.VERTEX && SketchObject.YES) || BodyType.MATE_CONNECTOR || (EntityType.EDGE && GeometryType.CIRCLE) ||
                            (EntityType.FACE && GeometryType.CYLINDER) || (EntityType.BODY && BodyType.SOLID),
                        "MaxNumberOfPicks" : 1,
                        "Description" : "Its center (a sketch point, mate connector, or a circle or cylinder around it, like a sprocket's bore), its pitch circle, or a Robot sprocket."
                    }
            definition.sprocketTwoLocation is Query;

            if (definition.sprocketTwoSelectionType == SprocketSelectionType.CENTER)
            {
                annotation { "Name" : "Sprocket two teeth", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
                isInteger(definition.sprocketTwoTeeth, SPROCKET_TEETH_BOUNDS);
            }
        }
        else
        {
            annotation {
                        "Name" : "Sprockets",
                        "Item name" : "Sprocket",
                        "Item label template" : "#chainSide #sprocketType",
                        "Driven query" : "location"
                    }
            definition.sprockets is array;
            for (var sprocket in definition.sprockets)
            {
                annotation { "Name" : "Location type", "UIHint" : ["SHOW_LABEL"] }
                sprocket.selectionType is SprocketSelectionType;

                annotation {
                            "Name" : "Location",
                            "Filter" : (EntityType.VERTEX && SketchObject.YES) || BodyType.MATE_CONNECTOR || (EntityType.EDGE && GeometryType.CIRCLE) ||
                                (EntityType.FACE && GeometryType.CYLINDER) || (EntityType.BODY && BodyType.SOLID),
                            "MaxNumberOfPicks" : 1,
                            "Description" : "Its center (a sketch point, mate connector, or a circle or cylinder around it, like a sprocket's bore), its pitch circle, or a Robot sprocket."
                        }
                sprocket.location is Query;

                if (sprocket.selectionType != SprocketSelectionType.ROBOT_SPROCKET)
                {
                    annotation { "Name" : "Type", "UIHint" : ["SHOW_LABEL", "REMEMBER_PREVIOUS_VALUE"] }
                    sprocket.sprocketType is SprocketType;

                    if (sprocket.sprocketType == SprocketType.SPROCKET && sprocket.selectionType == SprocketSelectionType.CENTER)
                    {
                        annotation { "Name" : "Teeth", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
                        isInteger(sprocket.teeth, SPROCKET_TEETH_BOUNDS);
                    }
                    else if (sprocket.sprocketType == SprocketType.IDLER)
                    {
                        annotation { "Name" : "Idler diameter", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"], "Description" : "The diameter the chain's rollers run on." }
                        isLength(sprocket.idlerDiameter, IDLER_DIAMETER_BOUNDS);
                    }
                }

                annotation { "Name" : "Chain side", "UIHint" : ["SHOW_LABEL"] }
                sprocket.chainSide is ChainSide;

                // The one to move to fit (see core/loopMove.fs)
                annotation { "Name" : "Moved", "UIHint" : ["ALWAYS_HIDDEN"] }
                sprocket.isMoved is boolean;
            }
        }

        startOffsetPredicate(definition);

        annotation { "Group Name" : "Chain", "Collapsed By Default" : false }
        {
            annotation { "Name" : "Chain type", "UIHint" : ["SHOW_LABEL", "REMEMBER_PREVIOUS_VALUE"] }
            definition.chainType is ChainType;

            annotation { "Name" : "Links", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
            isInteger(definition.links, LINKS_BOUNDS);

            annotation { "Name" : "Select closest links" }
            isButton(definition.selectClosestLinks);
        }

        if (isSimpleChain(definition))
        {
            annotation { "Name" : "Inline tensioner", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
            definition.inlineTensioner is boolean;

            if (definition.inlineTensioner)
            {
                annotation { "Group Name" : "Inline tensioner", "Collapsed By Default" : false, "Driving Parameter" : "inlineTensioner" }
                {
                    if (definition.chainType == ChainType.ANSI_25 || definition.chainType == ChainType.ANSI_25H)
                    {
                        annotation { "Name" : "Tensioner", "Lookup Table" : tensioner25Table, "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
                        definition.tensioner25 is LookupTablePath;
                    }
                    else if (definition.chainType == ChainType.ANSI_35)
                    {
                        annotation { "Name" : "Tensioner", "Lookup Table" : tensioner35Table, "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
                        definition.tensioner35 is LookupTablePath;
                    }

                    // Set by editing logic, as Onshape can't show parameters by a lookup table's value
                    annotation { "Name" : "Custom tensioner", "UIHint" : ["ALWAYS_HIDDEN"], "Set By" : "isCustomTensionerChosen" }
                    definition.isCustomTensioner is boolean;

                    if (definition.isCustomTensioner)
                    {
                        annotation { "Name" : "Tensioner length", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"],
                                    "Description" : "How much of the chain the tensioner holds straight, end to end: it can't go around a sprocket." }
                        isLength(definition.tensionerLength, TENSIONER_LENGTH_BOUNDS);
                    }
                    else
                    {
                        showPreviewPredicate(definition);
                    }

                    annotation { "Name" : "Other chain run" }
                    definition.tensionerOtherRun is boolean;

                    annotation { "Name" : "Opposite end", "UIHint" : ["OPPOSITE_DIRECTION"] }
                    definition.tensionerOppositeEnd is boolean;

                    annotation { "Name" : "Show target angle", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
                    definition.showTargetAngle is boolean;

                    if (definition.showTargetAngle)
                    {
                        annotation { "Name" : "Target sprocket", "UIHint" : ["SHOW_LABEL", "REMEMBER_PREVIOUS_VALUE"] }
                        definition.targetSprocket is TargetSprocket;

                        annotation { "Name" : "Target angle", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"],
                                    "Description" : "How far the sprocket turns from where it's modeled: the tensioner's shown where it is then." }
                        isAngle(definition.targetAngle, TARGET_ANGLE_BOUNDS);
                    }
                }
            }
        }

        if (!isSimpleChain(definition))
        {
            loopMoveStatePredicate(definition);

            annotation { "Group Name" : "Move a sprocket to fit", "Collapsed By Default" : false }
            {
                annotation { "Name" : "Select sprocket to move" }
                isButton(definition.selectMoved);

                if (definition.selectingMoved || definition.hasMoved)
                {
                    annotation { "Name" : "Don't move a sprocket" }
                    isButton(definition.clearMoved);
                }

                loopMovementPredicate(definition);
            }
        }

        annotation { "Group Name" : "Other options", "Collapsed By Default" : true }
        {
            annotation { "Name" : "Add mate connectors", "Default" : true, "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
            definition.addMateConnectors is boolean;

            if (isSimpleChain(definition))
            {
                annotation { "Name" : "Center to center adjustment", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
                isLength(definition.centerToCenterAdjustment, ZERO_DEFAULT_LENGTH_BOUNDS);
            }
            else
            {
                annotation { "Name" : "Chain fit adjustment", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"],
                            "Description" : "How much longer the path around the sprockets should be than the chain: positive for a looser chain." }
                isLength(definition.fitAdjustment, ZERO_DEFAULT_LENGTH_BOUNDS);
            }
        }
    }
    {
        const info = getChainInfo(definition.chainType);
        const sprockets = isSimpleChain(definition) ? getSimpleSprockets(context, id, definition, info) : getSprockets(context, definition, info);
        reportSprocketWarnings(context, id, sprockets);
        const chainPlane = sprockets.plane;
        addStartOffsetManipulator(context, id, definition, chainPlane);

        const isSelectingMoved = !isSimpleChain(definition) && definition.selectingMoved;
        const movesToFit = !isSimpleChain(definition) && definition.hasMoved && !definition.selectingMoved;
        if (isSelectingMoved)
        {
            addSelectMovedManipulator(context, id, chainPlane, sprockets.circles);
            reportFeatureInfo(context, id, "Click the sprocket to move.");
        }
        const circles = movesToFit ? moveSprocketToFit(context, id, definition, sprockets) : sprockets.circles;
        const counterClockwise = loopCounterClockwise(circles);
        var sketch;
        try
        {
            sketch = sketchLoop(context, id + "sketch", chainPlane, circles, counterClockwise);
        }
        catch (error)
        {
            // There's no path around them (like one inside another): show them
            throw mergeMaps(error, { "entities" : sketchCircles(context, id + "errorCircles", chainPlane, circles) });
        }
        if (isSimpleChain(definition))
        {
            reportSimpleFit(context, id, definition, sprockets);
        }
        else if (!isSelectingMoved)
        {
            addSideFlipManipulators(context, id, chainPlane, sketch.arcs, counterClockwise);
            // One moved to fit fits
            if (!movesToFit)
            {
                reportLength(context, id, definition, info, loopLength(circles, counterClockwise));
            }
        }
        var tensioner;
        if (isSimpleChain(definition) && definition.inlineTensioner)
        {
            tensioner = chosenTensioner(definition, info);
            tensioner.coordSystem = showInlineTensioner(context, id, definition, tensioner, chainPlane, circles, counterClockwise);
        }

        const chain = createChain(context, id + "chain", definition, info, chainPlane, sketch, sprockets.faceAttributes);
        const name = definition.links ~ " link " ~ getChainTypeName(definition.chainType) ~ " chain";
        var loopCircles = [];
        for (var circle in circles)
        {
            circle.identity = undefined;
            loopCircles = append(loopCircles, circle);
        }
        setAttribute(context, {
                    "entities" : chain,
                    "name" : LOOP_ATTRIBUTE,
                    "attribute" : loopAttribute(name, chainPlane, sprockets.length, loopCircles, counterClockwise)
                });
        setChainProperties(context, chain, definition);

        if (definition.addMateConnectors)
        {
            addMateConnectors(context, id + "mateConnector", chainPlane, circles, sprockets.faceAttributes, chain);
        }
        if (tensioner != undefined && tensioner.product != undefined && tensioner.coordSystem != undefined)
        {
            if (isInLibrary(tensioner))
            {
                declareTensioner(context, id + "tensioner", definition, tensioner, chain);
            }
            if (definition.showPreview)
            {
                previewTensioner(context, id + "tensionerPreview", tensioner);
            }
        }
        cleanup(context, id + "delete", qCreatedBy(id + "sketch", EntityType.BODY));
    });

/**
 * What's chosen for each sprocket or idler: a complex chain's `sprockets`' items, or a simple chain's two sprockets, as
 * maps of their `location`, `selectionType`, `sprocketType`, `teeth`, `idlerDiameter`, and `chainSide`, and the
 * `parameterName` of the location and `teethParameterName` of the teeth, and the `identity` to disambiguate what's
 * made around it (a simple chain's sprockets have none, so changing what's selected doesn't change what the chain's
 * faces are).
 */
function sprocketChoices(definition is map) returns array
{
    if (isSimpleChain(definition))
    {
        return mapArray(["sprocketOne", "sprocketTwo"], function(name)
            {
                return {
                        "location" : definition[name ~ "Location"],
                        "selectionType" : definition[name ~ "SelectionType"],
                        "sprocketType" : SprocketType.SPROCKET,
                        "teeth" : definition[name ~ "Teeth"],
                        "chainSide" : ChainSide.INSIDE,
                        "parameterName" : name ~ "Location",
                        "teethParameterName" : name ~ "Teeth"
                    };
            });
    }
    var choices = [];
    for (var i, sprocket in definition.sprockets)
    {
        sprocket.parameterName = arrayParameterId("sprockets", i, "location");
        sprocket.teethParameterName = arrayParameterId("sprockets", i, "teeth");
        sprocket.identity = sprocket.location;
        choices = append(choices, sprocket);
    }
    return choices;
}

/**
 * Where each sprocket or idler is, and what it is (see `sprocketChoices`): a Robot sprocket's from its attribute, a
 * center's with its teeth, or a pitch circle's, from its size.
 *
 * @returns {{
 *      @field planes {array} : Each one's plane, at its center.
 *      @field faceAttributes {array} : Each one's `ChainFaceAttribute`.
 *      @field fractional {array} : The parameters of pitch circles which aren't a whole number of teeth.
 *      @field otherChain {array} : The parameters of Robot sprockets for another chain.
 *      @field oddTeeth {array} : The parameters of entered teeth (or pitch circles) which are odd.
 * }}
 */
function readSprockets(context is Context, definition is map, info is map, choices is array) returns map
{
    var planes = [];
    var faceAttributes = [];
    var fractional = [];
    var otherChain = [];
    var oddTeeth = [];
    for (var sprocket in choices)
    {
        const parameterName = sprocket.parameterName;
        var faceAttribute = { "chainType" : definition.chainType, "sprocketType" : sprocket.sprocketType };
        if (sprocket.selectionType == SprocketSelectionType.ROBOT_SPROCKET)
        {
            const attribute = getAttribute(context, { "entity" : sprocket.location, "name" : SPROCKET_ATTRIBUTE });
            if (attribute == undefined || !canBeSprocketAttribute(attribute) || attribute.coordSystem.coordSystem == undefined)
            {
                throw regenError("Select a sprocket made by Robot sprocket, or one of its mate connectors.", [parameterName], sprocket.location);
            }
            if (!sameSprockets(attribute.chainType, definition.chainType))
            {
                otherChain = append(otherChain, parameterName);
            }
            planes = append(planes, attribute.coordSystem.coordSystem->plane());
            faceAttribute.sprocketType = SprocketType.SPROCKET;
            faceAttribute.teeth = attribute.teeth;
        }
        else
        {
            planes = append(planes, getLocationPlane(context, sprocket.location, parameterName));
            if (sprocket.sprocketType == SprocketType.IDLER)
            {
                faceAttribute.idlerRadius = sprocket.idlerDiameter / 2;
            }
            else if (sprocket.selectionType == SprocketSelectionType.PITCH_CIRCLE)
            {
                if (!isCircle(context, sprocket.location))
                {
                    throw regenError("Select a circle the size of the sprocket's pitch circle.", [parameterName], sprocket.location);
                }
                const pitchTeeth = pitchCircleTeeth(info.pitch, evCurveDefinition(context, { "edge" : sprocket.location }).radius);
                if (pitchTeeth == undefined)
                {
                    throw regenError("The selected pitch circle is too small for the chain.", [parameterName], sprocket.location);
                }
                // Exactly a whole number of teeth's pitch circle, to within std's length tolerance
                if (!tolerantEquals(getSprocketRadius(info.pitch, round(pitchTeeth)), evCurveDefinition(context, { "edge" : sprocket.location }).radius))
                {
                    fractional = append(fractional, parameterName);
                }
                faceAttribute.teeth = round(pitchTeeth);
                if (faceAttribute.teeth % 2 == 1)
                {
                    oddTeeth = append(oddTeeth, parameterName);
                }
            }
            else
            {
                faceAttribute.teeth = sprocket.teeth;
                if (faceAttribute.teeth % 2 == 1)
                {
                    oddTeeth = append(oddTeeth, sprocket.teethParameterName);
                }
            }
        }
        faceAttributes = append(faceAttributes, faceAttribute as ChainFaceAttribute);
    }
    return {
            "planes" : planes,
            "faceAttributes" : faceAttributes,
            "fractional" : fractional,
            "otherChain" : otherChain,
            "oddTeeth" : oddTeeth
        };
}

/**
 * The circle the chain's path goes around for a sprocket or idler (see `readSprockets`), at `location` in the chain's
 * plane: a sprocket's pitch circle, or an idler, with the chain's rollers on it (with its `idlerRadius`).
 */
function sprocketCircle(info is map, sprocket is map, faceAttribute is ChainFaceAttribute, location is Vector) returns BoundaryCircle
{
    var circle = {
        "identity" : sprocket.identity,
        "location" : location,
        "flipped" : sprocket.chainSide == ChainSide.OUTSIDE
    };
    if (faceAttribute.sprocketType == SprocketType.SPROCKET)
    {
        circle.radius = getSprocketRadius(info.pitch, faceAttribute.teeth);
    }
    else
    {
        circle.idlerRadius = faceAttribute.idlerRadius;
        circle.radius = circle.idlerRadius + info.rollerDiameter / 2;
    }
    return circle as BoundaryCircle;
}

/**
 * A complex chain's sprockets and idlers, where they're selected.
 *
 * @returns {{
 *      @field plane {Plane} : The chain's plane: the first sprocket's, with the start offset.
 *      @field circles {array} : The `BoundaryCircle`s its path goes around (see `sprocketCircle`).
 *      @field faceAttributes {array} : Each one's `ChainFaceAttribute`.
 *      @field length {ValueWithUnits} : The length the path should be: the chain's, with the fit adjustment.
 *      @field fractional {array} : The parameters of pitch circles which aren't a whole number of teeth.
 *      @field otherChain {array} : The parameters of Robot sprockets for another chain.
 *      @field oddTeeth {array} : The parameters of entered teeth (or pitch circles) which are odd.
 *      @field misaligned {array} : The parameters of sprockets and idlers not in the first one's plane.
 * }}
 */
function getSprockets(context is Context, definition is map, info is map) returns map
{
    verifyNonemptyArray(context, definition, "sprockets", "Add the sprockets and idlers the chain goes around.");
    if (size(definition.sprockets) < 2)
    {
        throw regenError("Add at least two sprockets.", ["sprockets"]);
    }
    const choices = sprocketChoices(definition);
    for (var sprocket in choices)
    {
        verifyNonemptyArrayQuery(context, definition, sprocket.parameterName, "Select the sprocket's or idler's center, pitch circle, or Robot sprocket.");
    }
    var result = readSprockets(context, definition, info, choices);
    const planes = result.planes;

    // Each is projected onto the chain's plane: those which aren't in the first one's are warned about
    result.misaligned = [];
    for (var i, sprocketPlane in planes)
    {
        if (!coplanarPlanes(sprocketPlane, planes[0]))
        {
            result.misaligned = append(result.misaligned, choices[i].parameterName);
        }
    }
    result.plane = applyStartOffset(context, definition, planes[0]);
    result.circles = [];
    for (var i, sprocket in choices)
    {
        result.circles = append(result.circles, sprocketCircle(info, sprocket, result.faceAttributes[i], worldToPlane(result.plane, planes[i].origin)));
    }
    result.length = info.pitch * definition.links + definition.fitAdjustment;
    return result;
}

/**
 * A simple chain's two sprockets: sprocket one's where it's selected, and sprocket two toward its selection, as far
 * as the chain's links make it (with the center to center adjustment), unless it's selected about that far already
 * (to the display's precision), when it's where it's selected, so other parts line up with it.
 *
 * @returns {{
 *      @field measured {ValueWithUnits} : How far apart the sprockets are selected.
 *      @field ideal {ValueWithUnits} : How far apart the chain makes them, with the adjustment.
 *      @field fits {boolean} : Whether they're selected that far apart (so they're where they're selected).
 * }}
 *      and the rest as `getSprockets` returns.
 */
function getSimpleSprockets(context is Context, id is Id, definition is map, info is map) returns map
{
    verifyNonemptyQuery(context, definition, "sprocketOneLocation", "Select sprocket one's center, pitch circle, or Robot sprocket.");
    verifyNonemptyQuery(context, definition, "sprocketTwoLocation", "Select sprocket two's center, pitch circle, or Robot sprocket.");
    const choices = sprocketChoices(definition);
    var result = readSprockets(context, definition, info, choices);
    const planes = result.planes;
    const plane = applyStartOffset(context, definition, planes[0]);
    const toSecond = project(plane, planes[1].origin) - plane.origin;
    if (tolerantEqualsZero(norm(toSecond)))
    {
        throw regenError("The selected sprockets are on the same axis.", ["sprocketOneLocation", "sprocketTwoLocation"],
            qUnion(definition.sprocketOneLocation, definition.sprocketTwoLocation));
    }
    result.misaligned = coplanarPlanes(planes[1], planes[0]) ? [] : ["sprocketTwoLocation"];

    const radii = mapArray(result.faceAttributes, function(faceAttribute)
        {
            return getSprocketRadius(info.pitch, faceAttribute.teeth);
        });
    const measured = norm(toSecond);
    // The sprockets' pitch circles where they're selected, to show what an error's about
    const selected = function()
        {
            return sketchCircles(context, id + "errorCircles", plane, [
                        { "location" : zeroVector(2) * meter, "radius" : radii[0] },
                        { "location" : worldToPlane(plane, plane.origin + toSecond), "radius" : radii[1] }
                    ]);
        };
    const chainDistance = twoCircleDistance(radii, info.pitch * definition.links, measured);
    if (chainDistance == undefined)
    {
        throw regenError("The " ~ definition.links ~ " link chain is too short for its sprockets.", ["links"], selected());
    }
    result.ideal = chainDistance + definition.centerToCenterAdjustment;
    result.measured = measured;
    result.fits = withinDisplayPrecision(definition, measured, result.ideal);
    const distance = result.fits ? measured : result.ideal;

    result.plane = plane;
    result.circles = [
            sprocketCircle(info, choices[0], result.faceAttributes[0], zeroVector(2) * meter),
            sprocketCircle(info, choices[1], result.faceAttributes[1], worldToPlane(plane, plane.origin + normalize(toSecond) * distance))
        ];
    // The path at the chain's distance (with the adjustment), for `LOOP_ATTRIBUTE`
    result.length = tryTwoCircleLength(radii, result.ideal);
    if (result.length == undefined)
    {
        throw regenError("Center to center adjustment is too large, decrease the value.", ["centerToCenterAdjustment"], selected());
    }
    return result;
}

/**
 * What messages about an odd number of links end with.
 */
function oddLinksNote(definition is map) returns string
{
    return definition.links % 2 == 1 ? " An odd number of links needs an offset link." : "";
}

/**
 * A complex chain's circles, with its chosen sprocket's or idler's moved to fit it (see `moveToFit`).
 */
function moveSprocketToFit(context is Context, id is Id, definition is map, sprockets is map) returns array
{
    const index = indexOf(mapArray(definition.sprockets, sprocket => sprocket.isMoved), true);
    var circles = sprockets.circles;
    circles[index].location = moveToFit(context, id, definition, "sprockets", {
                "plane" : sprockets.plane,
                "circles" : circles,
                "length" : sprockets.length,
                "name" : "chain",
                "itemName" : "sprocket",
                "note" : oddLinksNote(definition)
            });
    return circles;
}

/**
 * Reports whether a simple chain's sprockets are selected as far apart as its links make them: info if they are, and
 * if they aren't, a warning of how far apart they should be.
 */
function reportSimpleFit(context is Context, id is Id, definition is map, sprockets is map)
{
    const oddNote = oddLinksNote(definition);
    if (sprockets.fits)
    {
        reportFeatureInfo(context, id, "The " ~ definition.links ~ " link chain fits the sprockets." ~ oddNote);
        return;
    }
    // Doesn't end with a period, to make copying the distance easier, as Robot belt's
    reportFeatureWarning(context, id, "To use this chain, update the part studio so the distance between the sprockets is " ~
            makeValueString(definition.unitSystem, sprockets.ideal) ~ oddNote, ["sprocketTwoLocation"]);
}

/**
 * Reports a warning for each problem with the sprockets: pitch circles of a fraction of teeth, Robot sprockets for
 * another chain, sprockets not in the first one's plane, and odd teeth. Only the last of them reported shows.
 */
function reportSprocketWarnings(context is Context, id is Id, sprockets is map)
{
    if (sprockets.fractional != [])
    {
        reportFeatureWarning(context, id, "A selected pitch circle isn't the size of a sprocket with a whole number of teeth: it's used as the nearest one.",
            sprockets.fractional);
    }
    if (sprockets.otherChain != [])
    {
        reportFeatureWarning(context, id, "A selected Robot sprocket is for another type of chain.", sprockets.otherChain);
    }
    if (sprockets.misaligned != [])
    {
        reportFeatureWarning(context, id, "A selected sprocket or idler isn't lined up with the first: the chain goes around where it is in the first one's plane.",
            sprockets.misaligned);
    }
    if (sprockets.oddTeeth != [])
    {
        // Odd tooth sprockets work, but few are sold: most have an even number of teeth
        reportFeatureWarning(context, id, "A sprocket has an odd number of teeth, which few sold sprockets have: check that one's available.",
            sprockets.oddTeeth);
    }
}

/**
 * The plane of a sketch point, mate connector, circle, or cylinder, at its center (a cylinder's, in its middle).
 */
function getLocationPlane(context is Context, selection is Query, parameterName is string) returns Plane
{
    const result = selectionPlane(context, selection);
    if (result != undefined)
    {
        return result;
    }
    throw regenError("Select a sketch point, mate connector, circle, or cylinder (or set the location type to Robot sprocket).", [parameterName], selection);
}

/**
 * Reports whether the chain's length (with the fit adjustment) is the length of the path around the sprockets: info
 * if it is, and if it isn't, a warning of how many links are closest.
 */
function reportLength(context is Context, id is Id, definition is map, info is map, pathLength is ValueWithUnits)
{
    const chainLength = info.pitch * definition.links + definition.fitAdjustment;
    const oddNote = oddLinksNote(definition);
    if (withinDisplayPrecision(definition, pathLength, chainLength))
    {
        reportFeatureInfo(context, id, "The " ~ definition.links ~ " link chain fits the sprockets." ~ oddNote);
        return;
    }
    const tooLong = chainLength > pathLength;
    // The 100 link chain is 0.25 in too long for the sprockets: 98 links are closest. Get the distance close, then
    // move a sprocket to fit.
    reportFeatureWarning(context, id, "The " ~ definition.links ~ " link chain is " ~ makeValueString(definition.unitSystem, abs(chainLength - pathLength)) ~
            " too " ~ (tooLong ? "long" : "short") ~ " for the sprockets: " ~ closestLinks(info, pathLength - definition.fitAdjustment) ~
            " links are closest. Get the distance close, then move a sprocket to fit." ~ oddNote, ["links"]);
}

/**
 * The even number of links (as chain is joined with a master link) nearest `length`.
 */
function closestLinks(info is map, length is ValueWithUnits) returns number
{
    return max(2 * round(length / info.pitch / 2), 2);
}

/**
 * The chain's body: the path, thickened by its plates' height, and as wide as the chain. Its curved faces around each
 * sprocket get its `ChainFaceAttribute`, so Robot sprocket can make sprockets on them.
 */
function createChain(context is Context, id is Id, definition is map, info is map, chainPlane is Plane, sketch is map, faceAttributes is array) returns Query
{
    const arcTracking = mapArray(sketch.arcs, function(arc)
        {
            return startTracking(context, arc);
        });
    opOffsetWire(context, id + "offset", {
                "edges" : sketch.path,
                "normal" : chainPlane.normal,
                "offset1" : info.plateHeight / 2,
                "offset2" : info.plateHeight / 2,
                "makeRegions" : true
            });
    opExtrude(context, id + "extrude", {
                "entities" : qCreatedBy(id + "offset", EntityType.FACE),
                "direction" : chainPlane.normal,
                "endBound" : BoundingType.BLIND,
                "endDepth" : info.width / 2,
                "startBound" : BoundingType.BLIND,
                "startDepth" : info.width / 2
            });
    cleanup(context, id + "delete", qCreatedBy(id + "offset", EntityType.BODY));
    for (var i, tracking in arcTracking)
    {
        const faces = tracking->qEntityFilter(EntityType.FACE)->qGeometry(GeometryType.CYLINDER);
        if (!isQueryEmpty(context, faces))
        {
            setAttribute(context, {
                        "entities" : faces,
                        "name" : CHAIN_SPROCKET_FACE_ATTRIBUTE,
                        "attribute" : faceAttributes[i]
                    });
        }
    }
    return qCreatedBy(id + "extrude", EntityType.BODY);
}

function setChainProperties(context is Context, chain is Query, definition is map)
{
    setProperty(context, {
                "entities" : chain,
                "propertyType" : PropertyType.NAME,
                // 100 Link #25 Chain
                "value" : definition.links ~ " Link " ~ getChainTypeName(definition.chainType) ~ " Chain"
            });
    setProperty(context, {
                "entities" : chain,
                "propertyType" : PropertyType.MATERIAL,
                "value" : STEEL
            });
    setProperty(context, {
                "entities" : chain,
                "propertyType" : PropertyType.APPEARANCE,
                "value" : STEEL_GRAY
            });
}

function addMateConnectors(context is Context, id is Id, chainPlane is Plane, circles is array, faceAttributes is array, chain is Query)
{
    var mateConnectorSystem = coordSystem(chainPlane);
    for (var i, circle in circles)
    {
        const mateConnectorId = id + unstableIdComponent(i);
        if (circle.identity != undefined)
        {
            setExternalDisambiguation(context, mateConnectorId, circle.identity);
        }
        mateConnectorSystem.origin = planeToWorld(chainPlane, circle.location);
        opMateConnector(context, mateConnectorId, {
                    "coordSystem" : mateConnectorSystem,
                    "owner" : chain
                });
        setAttribute(context, {
                    "entities" : qCreatedBy(mateConnectorId, EntityType.BODY),
                    "name" : CHAIN_SPROCKET_FACE_ATTRIBUTE,
                    "attribute" : faceAttributes[i]
                });
    }
}

const CHAIN_SIDE_FLIP_MANIPULATOR = "chainSideFlipManipulator";

/**
 * A flip manipulator on each arc, which moves the chain to the sprocket's other side.
 */
function addSideFlipManipulators(context is Context, id is Id, chainPlane is Plane, arcs is array, counterClockwise is boolean)
{
    var manipulators = {};
    for (var i, arc in arcs)
    {
        const tangentLine = evEdgeTangentLine(context, {
                    "edge" : arc,
                    "parameter" : 0.5
                });
        manipulators[CHAIN_SIDE_FLIP_MANIPULATOR ~ "." ~ i] = flipManipulator({
                    "base" : tangentLine.origin,
                    // Out of the chain's loop
                    "direction" : cross(chainPlane.normal, tangentLine.direction) * (counterClockwise ? 1 : -1),
                    "flipped" : false
                });
    }
    addManipulators(context, id, manipulators);
}

/**
 * The table an inline tensioner is chosen from for the chain, and what's chosen: `undefined` for a chain no tensioner in
 * FRCDesign's set fits.
 */
function tensionerChoice(definition is map)
{
    return switch (definition.chainType) {
                ChainType.ANSI_25 : { "table" : tensioner25Table, "parameterName" : "tensioner25" },
                ChainType.ANSI_25H : { "table" : tensioner25Table, "parameterName" : "tensioner25" },
                ChainType.ANSI_35 : { "table" : tensioner35Table, "parameterName" : "tensioner35" },
                ChainType.ISO_05B : undefined
            };
}

/**
 * Custom tensioner: whether Tensioner length gives its size, so it shows.
 */
export function isCustomTensionerChosen(definition is map) returns boolean
{
    const choice = tensionerChoice(definition);
    return choice == undefined || showsCustomTensioner(definition[choice.parameterName]);
}

/**
 * The inline tensioner chosen: its size, in the chain's plane with x along the chain.
 *
 * @returns {{
 *      @field parameterName {string} : The parameter which sets its length.
 *      @field from {ValueWithUnits} : Its ends along the chain, from its connector.
 *      @field to {ValueWithUnits} :
 *      @field halfHeight {ValueWithUnits} : How far it goes each side of the chain's path.
 *      @field halfDepth {ValueWithUnits} : How far it goes each side of the chain's plane.
 *      @field product {map} : FRCDesign's part. A custom tensioner has none, nor the rest.
 *      @field pieces {array} : Its pieces (see tensionerProducts.ts).
 * }}
 */
function chosenTensioner(definition is map, info is map) returns map
{
    if (isCustomTensionerChosen(definition))
    {
        return {
                "parameterName" : "tensionerLength",
                "from" : -definition.tensionerLength / 2,
                "to" : definition.tensionerLength / 2,
                // Taller than its plates, to show around them
                "halfHeight" : info.plateHeight,
                "halfDepth" : info.width / 2
            };
    }
    const choice = tensionerChoice(definition);
    const tensioner = getLookupTable(choice.table, definition[choice.parameterName]);
    return mergeMaps(tensioner, {
                "parameterName" : choice.parameterName,
                "from" : min(mapArray(tensioner.pieces, piece => piece.from)),
                "to" : max(mapArray(tensioner.pieces, piece => piece.to)),
                "halfHeight" : max(mapArray(tensioner.pieces, piece => abs(piece.offset) + piece.height / 2)),
                "halfDepth" : max(mapArray(tensioner.pieces, piece => piece.depth / 2))
            });
}

/**
 * Whether FRCDesign's library has a tensioner's part: a part set's part has no document until its set is released.
 */
function isInLibrary(tensioner is map) returns boolean
{
    return tensioner.product.documentId != "";
}

/**
 * Declares the tensioner for Auto Assembly, on the chain, where it's modeled.
 */
function declareTensioner(context is Context, id is Id, definition is map, tensioner is map, chain is Query)
{
    declarePart(context, id, {
                "owner" : chain,
                "coordSystem" : tensioner.coordSystem,
                "connector" : "mateConnector",
                "declaration" : autoAssemblyDeclaration(AutoAssemblyKind.TENSIONER, tensioner.product as Product, {
                            "chainType" : definition.chainType,
                            "length" : tensioner.to - tensioner.from
                        })
            });
}

/**
 * Draws the tensioner as a box for each of its pieces.
 */
function previewTensioner(context is Context, id is Id, tensioner is map)
{
    for (var i, piece in tensioner.pieces)
    {
        const pieceId = id + ("piece" ~ i);
        const sketch = newSketchOnPlane(context, pieceId + "sketch", { "sketchPlane" : plane(tensioner.coordSystem) });
        skRectangle(sketch, "rectangle", {
                    "firstCorner" : vector(piece.from, piece.offset - piece.height / 2),
                    "secondCorner" : vector(piece.to, piece.offset + piece.height / 2)
                });
        skSolve(sketch);
        opExtrude(context, pieceId + "extrude", {
                    "entities" : qSketchRegion(pieceId + "sketch"),
                    "direction" : tensioner.coordSystem.zAxis,
                    "endBound" : BoundingType.BLIND,
                    "endDepth" : piece.depth / 2,
                    "startBound" : BoundingType.BLIND,
                    "startDepth" : piece.depth / 2
                });
    }
    drawPreview(context, id, qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID));
}

const TENSIONER_END_MANIPULATOR = "tensionerEndManipulator";

/**
 * An inline tensioner's run: the line of a simple chain's path from sprocket one to sprocket two (or back from two to one,
 * if `otherRun`), with the tensioner at its start (or its end, if `oppositeEnd`), and how far it can travel along it
 * before it reaches the sprocket at its other end.
 *
 * @returns {{
 *      @field base {Vector} : The tensioner's end of the run, in the chain's plane.
 *      @field along {Vector} : The unit direction it travels in, toward the run's other end.
 *      @field runLength {ValueWithUnits} :
 *      @field travel {ValueWithUnits} : How far it can travel: negative if it's longer than the run.
 * }}
 */
export function tensionerRun(circles is array, counterClockwise is boolean, otherRun is boolean, oppositeEnd is boolean, length is ValueWithUnits) returns map
{
    // The line into each circle from the other
    const line = loopConnectingPoints(circles, counterClockwise)[otherRun ? 0 : 1];
    const runLength = norm(line[1] - line[0]);
    const direction = (line[1] - line[0]) / runLength;
    return {
            "base" : oppositeEnd ? line[1] : line[0],
            "along" : oppositeEnd ? -direction : direction,
            "runLength" : runLength,
            "travel" : runLength - length
        };
}

/**
 * Which way the sprockets turn, around the chain's plane's normal (1 counter clockwise, -1 clockwise), as the tensioner
 * travels away from its end: the chain moves forward along the path from a run's start.
 */
export function tensionerTurnDirection(counterClockwise is boolean, oppositeEnd is boolean) returns number
{
    return counterClockwise == oppositeEnd ? -1 : 1;
}

/**
 * How far a circle turns as the chain moves `travel` around it.
 */
export function chainTravelAngle(circle is BoundaryCircle, travel is ValueWithUnits) returns ValueWithUnits
{
    return travel / circle.radius * radian;
}

/**
 * Shows a simple chain's inline tensioner on its run (see `tensionerRun`): where it is (blue), the farthest it can travel
 * (orange), with an arc of how far that turns each sprocket, and where it is at the target angle (green, or red if it's
 * run into a sprocket by then). Reports how far it can travel as info, or a warning if it's longer than its run or
 * can't reach the target angle. A flip manipulator moves it to the run's other end.
 *
 * @param tensioner {map} : From `chosenTensioner`.
 * @returns : Where it is, as a `CoordSystem` with x along the chain and z out of its plane, or `undefined` if it's longer
 *      than its run.
 */
function showInlineTensioner(context is Context, id is Id, definition is map, tensioner is map, chainPlane is Plane, circles is array,
    counterClockwise is boolean)
{
    const length = tensioner.to - tensioner.from;
    const run = tensionerRun(circles, counterClockwise, definition.tensionerOtherRun, definition.tensionerOppositeEnd, length);
    const turn = tensionerTurnDirection(counterClockwise, definition.tensionerOppositeEnd);

    // The tensioner `offset` along the run from its end, as a box around it
    const showTensioner = function(offset is ValueWithUnits, color is DebugColor)
        {
            showChainBox(context, chainPlane, run.base + run.along * offset, run.base + run.along * (offset + length),
                tensioner.halfHeight, tensioner.halfDepth, color);
        };
    const middle = run.base + run.along * length / 2;
    // Inside a sprocket's circle, starting toward the tensioner
    const arcRadius = circle => circle.radius * 0.75;
    const startAngle = circle => atan2(middle[1] - circle.location[1], middle[0] - circle.location[0]);

    const forward = run.along * (definition.tensionerOppositeEnd ? -1 : 1);
    addManipulators(context, id, {
                (TENSIONER_END_MANIPULATOR) : flipManipulator({
                        "base" : planeToWorld(chainPlane, middle),
                        // Along the run, start to end: flipped, it points back, the way the tensioner travels from the end
                        "direction" : (chainPlane.x * forward[0] + yAxis(chainPlane) * forward[1]),
                        "flipped" : definition.tensionerOppositeEnd
                    })
            });

    if (run.travel < 0 * meter)
    {
        showTensioner(0 * meter, DebugColor.RED);
        reportFeatureWarning(context, id, "The tensioner is " ~ makeValueString(definition.unitSystem, -run.travel) ~
                " longer than the chain between the sprockets.", [tensioner.parameterName]);
        return undefined;
    }
    const worldAlong = chainPlane.x * run.along[0] + yAxis(chainPlane) * run.along[1];
    const tensionerSystem = coordSystem(planeToWorld(chainPlane, run.base - run.along * tensioner.from), worldAlong, chainPlane.normal);
    showTensioner(0 * meter, DebugColor.BLUE);
    showTensioner(run.travel, DebugColor.ORANGE);
    const maxAngles = mapArray(circles, circle => chainTravelAngle(circle, run.travel));
    for (var i, circle in circles)
    {
        showArc(context, chainPlane, circle.location, arcRadius(circle), startAngle(circle), turn * maxAngles[i], DebugColor.ORANGE);
    }

    if (definition.showTargetAngle)
    {
        const isOne = definition.targetSprocket == TargetSprocket.ONE;
        const target = circles[isOne ? 0 : 1];
        const targetTravel = definition.targetAngle / radian * target.radius;
        const reaches = tolerantLessThanOrEqual(targetTravel, run.travel);
        const color = reaches ? DebugColor.GREEN : DebugColor.RED;
        showTensioner(targetTravel, color);
        showSpoke(context, chainPlane, target.location, arcRadius(target), startAngle(target) + turn * definition.targetAngle, color);
        if (!reaches)
        {
            // The tensioner reaches a sprocket after sprocket one turns 95.2°, short of the target angle.
            reportFeatureWarning(context, id, "The tensioner reaches a sprocket after sprocket " ~ (isOne ? "one" : "two") ~ " turns " ~
                    angleString(maxAngles[isOne ? 0 : 1]) ~ ", short of the target angle.", ["targetAngle"]);
            return tensionerSystem;
        }
    }
    // The tensioner can travel 2.35 in before it reaches a sprocket: 95.2° of sprocket one, 47.6° of sprocket two.
    reportFeatureInfo(context, id, "The tensioner can travel " ~ makeValueString(definition.unitSystem, run.travel) ~
            " before it reaches a sprocket: " ~ angleString(maxAngles[0]) ~ " of sprocket one, " ~ angleString(maxAngles[1]) ~ " of sprocket two." ~
            (tensioner.product == undefined || isInLibrary(tensioner) ? "" :
                    " FRCDesign's library doesn't have this tensioner yet, so it isn't declared for Auto Assembly."));
    return tensionerSystem;
}

/**
 * An angle in degrees, to a tenth of a degree, for messages.
 */
function angleString(angle is ValueWithUnits) returns string
{
    return roundToPrecision(angle / degree, 1) ~ "°";
}

/**
 * Shows a box (as debug lines) around a section of the chain from `start` to `end` (in its plane), `halfHeight` each side
 * of its path and `halfWidth` each side of its plane.
 */
function showChainBox(context is Context, chainPlane is Plane, start is Vector, end is Vector, halfHeight is ValueWithUnits,
    halfWidth is ValueWithUnits, color is DebugColor)
{
    const direction = normalize(end - start);
    const across = vector(-direction[1], direction[0]) * halfHeight;
    const corners2d = [start + across, end + across, end - across, start - across];
    var faces = [];
    for (var side in [-1, 1])
    {
        faces = append(faces, mapArray(corners2d, function(corner)
                {
                    return planeToWorld(chainPlane, corner) + chainPlane.normal * side * halfWidth;
                }));
    }
    for (var i = 0; i < 4; i += 1)
    {
        for (var face in faces)
        {
            addDebugLine(context, face[i], face[(i + 1) % 4], color);
        }
        addDebugLine(context, faces[0][i], faces[1][i], color);
    }
}

/**
 * Shows an arc (as debug lines) around `center` (in the chain's plane), from `startAngle`, `sweep` around (counter
 * clockwise if it's positive), with a spoke at each end; once around at most.
 */
function showArc(context is Context, chainPlane is Plane, center is Vector, radius is ValueWithUnits, startAngle is ValueWithUnits,
    sweep is ValueWithUnits, color is DebugColor)
{
    const clamped = sweep > 0 * radian ? min(sweep, 360 * degree) : max(sweep, -360 * degree);
    const segments = max(ceil(abs(clamped) / (10 * degree)), 1);
    const at = function(angle is ValueWithUnits) returns Vector
        {
            return planeToWorld(chainPlane, center + vector(cos(angle), sin(angle)) * radius);
        };
    for (var i = 0; i < segments; i += 1)
    {
        addDebugLine(context, at(startAngle + clamped * i / segments), at(startAngle + clamped * (i + 1) / segments), color);
    }
    showSpoke(context, chainPlane, center, radius, startAngle, color);
    showSpoke(context, chainPlane, center, radius, startAngle + clamped, color);
}

/**
 * Shows a line (as a debug line) from `center` (in the chain's plane) out `radius` at `angle`.
 */
function showSpoke(context is Context, chainPlane is Plane, center is Vector, radius is ValueWithUnits, angle is ValueWithUnits, color is DebugColor)
{
    addDebugLine(context, planeToWorld(chainPlane, center), planeToWorld(chainPlane, center + vector(cos(angle), sin(angle)) * radius), color);
}

export function robotChainManipulatorChange(context is Context, definition is map, newManipulators is map) returns map
{
    const tensionerEnd = newManipulators[TENSIONER_END_MANIPULATOR];
    if (tensionerEnd != undefined)
    {
        definition.tensionerOppositeEnd = tensionerEnd.flipped;
        return definition;
    }
    for (var key, manipulator in newManipulators)
    {
        const parsed = match(key, CHAIN_SIDE_FLIP_MANIPULATOR ~ "\\.(\\d+)");
        if (parsed.hasMatch && manipulator.flipped)
        {
            const index = stringToNumber(parsed.captures[1]);
            const side = definition.sprockets[index].chainSide;
            definition.sprockets[index].chainSide = side == ChainSide.INSIDE ? ChainSide.OUTSIDE : ChainSide.INSIDE;
        }
    }
    definition = selectMovedManipulatorChange(definition, "sprockets", newManipulators);
    return startOffsetManipulatorChange(definition, newManipulators);
}

/**
 * Sets each sprocket's location type from what's selected, when its selection changes (see `locationKind`); and
 * Select closest links sets Links to the even number nearest the path's length, where the sprockets are selected
 * (less the fit or center to center adjustment).
 */
export function robotChainEditLogic(context is Context, id is Id, oldDefinition is map, definition is map, isCreating is boolean,
    specifiedParameters is map, hiddenBodies is Query, clickedButton is string) returns map
{
    definition.isCustomTensioner = isCustomTensionerChosen(definition);
    definition = selectMovedEditLogic(definition, "sprockets", clickedButton);
    const pitch = getChainInfo(definition.chainType).pitch;
    const kindOf = function(selection is Query)
        {
            const kind = locationKind(context, selection, SPROCKET_ATTRIBUTE, function(radius)
                {
                    return pitchCircleTeeth(pitch, radius);
                });
            if (kind == undefined)
            {
                return undefined;
            }
            return switch (kind) {
                        "part" : SprocketSelectionType.ROBOT_SPROCKET,
                        "pitchCircle" : SprocketSelectionType.PITCH_CIRCLE,
                        "center" : SprocketSelectionType.CENTER
                    };
        };
    if (isSimpleChain(definition))
    {
        for (var name in ["sprocketOne", "sprocketTwo"])
        {
            const selection = definition[name ~ "Location"];
            const old = oldDefinition[name ~ "Location"];
            if (old != undefined && areQueriesEquivalent(context, old, selection))
            {
                continue;
            }
            const selectionType = kindOf(selection);
            if (selectionType != undefined)
            {
                definition[name ~ "SelectionType"] = selectionType;
            }
        }
    }
    else
    {
        for (var i, sprocket in definition.sprockets)
        {
            if (!selectionChanged(context, oldDefinition.sprockets, i, "location", sprocket.location))
            {
                continue;
            }
            const selectionType = kindOf(sprocket.location);
            if (selectionType != undefined)
            {
                definition.sprockets[i].selectionType = selectionType;
            }
        }
    }

    if (clickedButton == "selectClosestLinks")
    {
        // A guard: if the sprockets aren't all selected (or are wrong), there's no closest chain
        try silent
        {
            definition.links = closestLinks(getChainInfo(definition.chainType), selectedPathLength(context, definition));
        }
    }
    return definition;
}

/**
 * The length the chain should be for the sprockets where they're selected: the path's around them, less the fit
 * adjustment, or a simple chain's, less the center to center adjustment.
 */
function selectedPathLength(context is Context, definition is map) returns ValueWithUnits
{
    const info = getChainInfo(definition.chainType);
    if (!isSimpleChain(definition))
    {
        const circles = getSprockets(context, definition, info).circles;
        return loopLength(circles, loopCounterClockwise(circles)) - definition.fitAdjustment;
    }
    verifyNonemptyQuery(context, definition, "sprocketOneLocation", "Select sprocket one's center, pitch circle, or Robot sprocket.");
    verifyNonemptyQuery(context, definition, "sprocketTwoLocation", "Select sprocket two's center, pitch circle, or Robot sprocket.");
    const sprockets = readSprockets(context, definition, info, sprocketChoices(definition));
    const plane = sprockets.planes[0];
    const radii = mapArray(sprockets.faceAttributes, function(faceAttribute)
        {
            return getSprocketRadius(info.pitch, faceAttribute.teeth);
        });
    // Its start offset moves the chain along the sprockets' axis, not their distance apart
    const distance = norm(project(plane, sprockets.planes[1].origin) - plane.origin) - definition.centerToCenterAdjustment;
    const length = tryTwoCircleLength(radii, distance);
    if (length == undefined)
    {
        throw regenError("There's no path around the sprockets.");
    }
    return length;
}
