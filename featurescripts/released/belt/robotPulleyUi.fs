FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

export import(path : "released/belt/robotPulleyCommon.fs", version : "");
export import(path : "released/belt/robotBeltCommon.fs", version : "");

export import(path : "released/splineProfile/splineProfileCommon.fs", version : "");
export import(path : "core/unitSystem.fs", version : "");
export import(path : "core/location.fs", version : "");
export import(path : "core/simplify.fs", version : "");
export import(path : "core/autoAssembly.fs", version : "");
// Exports pulleyProductTable and PULLEY_PRODUCTS, FRCDesignLib's pulleys
export import(path : "released/belt/pulleyProducts.gen.fs", version : "");
export import(path : "core/stdHole.fs", version : "");
export import(path : "core/pointManipulator.fs", version : "");
export import(path : "core/startOffset.fs", version : "");
export import(path : "core/text.fs", version : "");
export import(path : "core/profileOffset.fs", version : "");
// Exports Fit, a parameter type
export import(path : "core/fit.fs", version : "");

export enum CreationMethod
{
    annotation { "Name" : "Manual" }
    MANUAL,
    annotation { "Name" : "Belt" }
    BELT
}

export enum PulleyKind
{
    annotation { "Name" : "Pulley" }
    PULLEY,
    annotation { "Name" : "Idler" }
    IDLER
}

/**
 * Whether the feature makes an idler (in Manual; in Belt, each is whatever the belt has at the face).
 */
export predicate isManualIdler(definition is map)
{
    definition.creationMethod == CreationMethod.MANUAL && definition.pulleyKind == PulleyKind.IDLER;
    // A library pulley is a pulley (isLibraryPulley, which a precondition's condition can't call)
    definition.program != Program.FRC || !definition.libraryPulley;
}

/**
 * Whether it builds Auto Assembly bodies for FRCDesignLib's pulleys (FRC's), rather than pulleys to print. In Manual, the library pulley chosen is the pulley; in Belt, each is its vendor's for the belt's
 * pulley there, and idlers are made as they are otherwise.
 */
export predicate isLibraryPulley(definition is map)
{
    // isFrc, which a precondition's condition can't call
    definition.program == Program.FRC;
    definition.libraryPulley;
}

export predicate libraryPulleyPredicate(definition is map)
{
    annotation { "Name" : "Library pulley", "Default" : false, "UIHint" : ["REMEMBER_PREVIOUS_VALUE"],
                "Description" : "Model a simple body for one of FRCDesignLib's pulleys, which FRCDesign's Auto Assembly swaps for the part." }
    definition.libraryPulley is boolean;

    if (definition.libraryPulley)
    {
        annotation { "Group Name" : "Library pulley", "Collapsed By Default" : false, "Driving Parameter" : "libraryPulley" }
        {
            // In Manual, the pulley; in Belt, the belt sets each pulley's type and teeth, so a vendor and bore
            if (definition.creationMethod == CreationMethod.MANUAL)
            {
                annotation { "Name" : "Pulley", "Lookup Table" : libraryPulleyTable, "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
                definition.libraryPulleyPath is LookupTablePath;
            }
            else
            {
                annotation { "Name" : "Vendor and bore", "Lookup Table" : pulleyProductTable, "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
                definition.pulleyProduct is LookupTablePath;
            }

            showPreviewPredicate(definition);
        }
    }
}

/**
 * Custom belt width: whether Manual's belt's width is Custom, so its Belt width shows.
 */
export function isCustomWidthPulley(definition is map) returns boolean
{
    return showsCustomBelt(getBeltTypeTableAndPath(definition).path);
}

export predicate pulleyGeneralPredicate(definition is map)
{
    annotation { "Group Name" : "Pulley", "Collapsed By Default" : false }
    {
        annotation { "Name" : "Type", "UIHint" : ["SHOW_LABEL", "REMEMBER_PREVIOUS_VALUE"] }
        definition.pulleyKind is PulleyKind;

        beltTypePredicate(definition);

        // Set by editing logic, as Onshape can't show parameters by a lookup table's value
        annotation { "Name" : "Custom belt width", "UIHint" : ["ALWAYS_HIDDEN"], "Set By" : "isCustomWidthPulley" }
        definition.isCustomBeltWidth is boolean;

        if (definition.isCustomBeltWidth)
        {
            customBeltWidthPredicate(definition);
        }

        if (definition.pulleyKind == PulleyKind.PULLEY)
        {
            annotation { "Name" : "Pulley teeth", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
            isInteger(definition.pulleyTeeth, PULLEY_TEETH_BOUNDS);
        }
        else
        {
            annotation { "Name" : "Idler diameter", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
            isLength(definition.idlerDiameter, IDLER_DIAMETER_BOUNDS);
        }
    }
}

export predicate pulleyFlangePredicate(definition is map)
{
    annotation { "Name" : "Add flanges", "Default" : true, "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
    definition.addFlanges is boolean;

    if (definition.addFlanges)
    {
        annotation { "Group Name" : "Add flanges", "Collapsed By Default" : false, "Driving Parameter" : "addFlanges" }
        {
            annotation { "Name" : "Flange size", "UIHint" : ["SHOW_LABEL", "REMEMBER_PREVIOUS_VALUE"] }
            definition.flangeSize is FlangeSize;
        }
    }
}

const TEXT_POSITION_BOUNDS =
{
            (unitless) : [0.0, 0.75, 1.0]
        } as RealBoundSpec;

export predicate pulleyTextPredicate(definition is map)
{
    annotation { "Name" : "Engrave tooth count", "Default" : false, "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
    definition.addText is boolean;

    if (definition.addText)
    {
        annotation { "Group Name" : "Engrave tooth count", "Collapsed By Default" : false, "Driving Parameter" : "addText" }
        {
            textPredicate(definition);

            annotation { "Name" : "Engrave both sides", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
            definition.engraveBothSides is boolean;

            annotation { "Name" : "Text position", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
            isReal(definition.textPosition, TEXT_POSITION_BOUNDS);

            // annotation { "Name" : "Extra text", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
            // definition.text is string;
        }
    }
}

export enum BoreType
{
    annotation { "Name" : "Hex" }
    HEX,
    annotation { "Name" : "Hole" }
    HOLE,
    annotation { "Name" : "Spline" }
    SPLINE
}

const ENTRANCE_CHAMFER_BOUNDS =
{
            (meter) : [1e-5, 0.001, 500],
            (centimeter) : 0.1,
            (millimeter) : 1,
            (inch) : 1 / 32,
        } as LengthBoundSpec;

export predicate pulleyBorePredicate(definition is map)
{
    annotation { "Name" : "Add bore", "Default" : false, "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
    definition.addBore is boolean;

    if (definition.addBore)
    {
        annotation { "Group Name" : "Add bore", "Collapsed By Default" : false, "Driving Parameter" : "addBore" }
        {
            annotation { "Name" : "Bore type", "UIHint" : ["SHOW_LABEL", "REMEMBER_PREVIOUS_VALUE"] }
            definition.boreType is BoreType;

            if (definition.boreType == BoreType.HEX)
            {
                annotation { "Name" : "Width", "UIHint" : ["REMEMBER_PREVIOUS_VALUE", "SHOW_EXPRESSION"] }
                isLength(definition.hexWidth, NONNEGATIVE_LENGTH_BOUNDS);
            }
            else if (definition.boreType == BoreType.HOLE)
            {
                annotation { "Name" : "Diameter", "UIHint" : ["REMEMBER_PREVIOUS_VALUE", "SHOW_EXPRESSION"], "Description" : "The diameter of the shaft it goes on." }
                isLength(definition.boreDiameter, HOLE_DIAMETER_BOUNDS);
            }
            else if (definition.boreType == BoreType.SPLINE)
            {
                annotation { "Name" : "Spline type", "UIHint" : ["SHOW_LABEL", "REMEMBER_PREVIOUS_VALUE"] }
                definition.splineType is SplineType;
            }

            // Of the bore on its shaft
            fitPredicate(definition);

            annotation { "Name" : "Entrance chamfer", "Default" : true, "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
            definition.entranceChamfer is boolean;

            if (definition.entranceChamfer)
            {
                annotation { "Group Name" : "Entrance chamfer", "Collapsed By Default" : false, "Driving Parameter" : "entranceChamfer" }
                {
                    annotation { "Name" : "Chamfer distance" }
                    isLength(definition.chamferDistance, ENTRANCE_CHAMFER_BOUNDS);
                }
            }
        }
    }
}

export predicate pulleyPredicate(definition is map)
{
    programPredicate(definition);

    annotation { "Name" : "Creation method", "UIHint" : ["HORIZONTAL_ENUM", "REMEMBER_PREVIOUS_VALUE"], "Default" : "BELT" }
    definition.creationMethod is CreationMethod;

    if (definition.creationMethod == CreationMethod.MANUAL)
    {
        locationPredicate(definition, "pulley");
    }
    else
    {
        annotation { "Name" : "Curved belt faces or mate connectors", "Filter" : (EntityType.FACE && GeometryType.CYLINDER) || BodyType.MATE_CONNECTOR, "UIHint" : UIHint.PREVENT_CREATING_NEW_MATE_CONNECTORS }
        definition.beltSelections is Query;
    }

    // FRCDesignLib's pulleys are FRC's
    if (isFrc(definition))
    {
        libraryPulleyPredicate(definition);
    }

    if (definition.creationMethod == CreationMethod.MANUAL)
    {
        // A library pulley is the pulley
        if (!isLibraryPulley(definition))
        {
            pulleyGeneralPredicate(definition);
        }

        startOffsetPredicate(definition);
    }

    // A library pulley has none of a printed pulley's options
    if (!isLibraryPulley(definition))
    {
        pulleyFlangePredicate(definition);

        pulleyBorePredicate(definition);

        // An idler has no teeth to engrave the count of
        if (definition.addFlanges && !isManualIdler(definition))
        {
            pulleyTextPredicate(definition);
        }

        annotation { "Group Name" : "Other options", "Collapsed By Default" : true }
        {
            annotation { "Name" : "Two belts" }
            definition.twoBelts is boolean;

            if (definition.twoBelts && definition.creationMethod == CreationMethod.BELT)
            {
                annotation { "Name" : "Flip side", "UIHint" : ["REMEMBER_PREVIOUS_VALUE", "OPPOSITE_DIRECTION"] }
                definition.flipTwoBeltSide is boolean;
            }

            profileOffsetPredicate(definition);

            // A two belt pulley always has them, for its belts
            if (!definition.twoBelts)
            {
                annotation { "Name" : "Add mate connectors", "Default" : true, "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
                definition.addMateConnectors is boolean;
            }

            simplificationPredicate(definition);
        }
    }

    pointManipulatorPredicate(definition);
}
