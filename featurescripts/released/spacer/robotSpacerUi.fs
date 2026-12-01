FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
export import(path : "core/stdExtrude.fs", version : "");
export import(path : "core/stdHole.fs", version : "");

export import(path : "core/wallType.fs", version : "");
export import(path : "released/splineProfile/splineProfileCommon.fs", version : "");
export import(path : "core/location.fs", version : "");
export import(path : "core/unitSystem.fs", version : "");


import(path : "released/shaft/robotShaftTables.gen.fs", version : "");
// Exports Fit, a parameter type
export import(path : "core/fit.fs", version : "");


export enum SpacerType
{
    annotation { "Name" : "Hex" }
    HEX,
    annotation { "Name" : "Round" }
    ROUND,
    annotation { "Name" : "Spline" }
    SPLINE
}

export predicate hexSpacer(definition is map)
{
    definition.spacerType == SpacerType.HEX;
}

export predicate roundSpacer(definition is map)
{
    definition.spacerType == SpacerType.ROUND;
}

export predicate splineSpacer(definition is map)
{
    definition.spacerType == SpacerType.SPLINE;
}

// export predicate squareSpacer(definition is map)
// {
//     definition.spacerType == SpacerType.SQUARE;
// }

export enum HexSize
{
    annotation { "Name" : "1/2 in." }
    _1_2_IN,
    annotation { "Name" : "3/8 in." }
    _3_8_IN,
    annotation { "Name" : "Custom" }
    CUSTOM
}


export predicate robotSpacerPredicate(definition is map)
{
    unitSystemPredicate(definition);

    locationPredicate(definition, "spacer");

    generalPredicate(definition);

    annotation { "Group Name" : "Extrude", "Collapsed By Default" : false }
    {
        newExtrudePredicate(definition);
    }
}


export predicate generalPredicate(definition is map)
{
    annotation { "Group Name" : "Spacer", "Collapsed By Default" : false }
    {
        annotation { "Name" : "Spacer type", "UIHint" : ["REMEMBER_PREVIOUS_VALUE", "SHOW_LABEL"] }
        definition.spacerType is SpacerType;

        if (hexSpacer(definition))
        {
            hexSizePredicate(definition);
        }
        else if (roundSpacer(definition))
        {
            holeSizePredicate(definition);
        }
        else if (splineSpacer(definition))
        {
            annotation { "Name" : "Spline type", "UIHint" : ["REMEMBER_PREVIOUS_VALUE", "SHOW_LABEL"] }
            definition.splineType is SplineType;
        }

        if (canBeSnapOnSpacer(definition))
        {
            snapOnPredicate(definition);
        }

        // else if (squareSpacer(definition))
        // {
        //     annotation { "Name" : "Width" }
        //     isLength(definition.width, LENGTH_BOUNDS);
        // }

        // Of its bore on the shaft (a round spacer's hole table has its fits)
        if (!roundSpacer(definition))
        {
            fitPredicate(definition);
        }

        // Option is required for custom spacers
        if (!isCustomSizeSpacer(definition))
        {
            annotation { "Name" : "Custom wall", "Default" : false, "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
            definition.customWall is boolean;
        }
        // isCustomSizeSpacer(definition) ? true : definition.customWall
        if (isCustomSizeSpacer(definition) || definition.customWall)
        {
            annotation { "Group Name" : "Custom wall", "Collapsed By Default" : false, "Driving Parameter" : "customWall" }
            {
                wallPredicate(definition);
            }
        }
    }
}

export predicate isCustomSizeSpacer(definition is map)
{
    (definition.spacerType == SpacerType.HEX && definition.hexSize == HexSize.CUSTOM);
}

export predicate hexSizePredicate(definition is map)
{
    annotation { "Name" : "Hex size", "UIHint" : ["REMEMBER_PREVIOUS_VALUE", "SHOW_LABEL"] }
    definition.hexSize is HexSize;

    if (definition.hexSize == HexSize.CUSTOM)
    {
        annotation { "Name" : "Width", "UIHint" : ["REMEMBER_PREVIOUS_VALUE", "SHOW_EXPRESSION"] }
        isLength(definition.hexWidth, NONNEGATIVE_LENGTH_BOUNDS);
    }
}

function getHexWidth(definition is map) returns ValueWithUnits
{
    if (definition.hexSize == HexSize._1_2_IN)
    {
        return 0.5 * inch;
    }
    else if (definition.hexSize == HexSize._3_8_IN)
    {
        return 0.375 * inch;
    }
    else if (definition.hexSize == HexSize.CUSTOM)
    {
        return definition.hexWidth;
    }
}

export predicate holeSizePredicate(definition is map)
{
    annotation { "Name" : "Hole table", "Lookup Table" : clearanceHoleTable, "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
    definition.clearanceHolePath is LookupTablePath;

    // Editing logic sets it from the hole table; it can be overridden
    holeDiameterPredicate(definition);
}


export function getTableAndPath(definition is map) returns map
{
    return { "table" : clearanceHoleTable, "path" : definition.clearanceHolePath };
}

export predicate snapOnPredicate(definition is map)
{
    annotation { "Name" : "Snap on", "Default" : false, "UIHint" : ["REMEMBER_PREVIOUS_VALUE"], "Description" : "Use a snap on design." }
    definition.snapOn is boolean;
}

export predicate canBeSnapOnSpacer(definition is map)
{
    definition.spacerType == SpacerType.HEX && definition.hexSize != HexSize.CUSTOM;
}

export predicate isSnapOnSpacer(definition is map)
{
    canBeSnapOnSpacer(definition) && definition.snapOn;
}

/**
 * The size across a spacer's bore, with its fit: a hex's width across its flats, a round spacer's Hole diameter (from
 * its hole table, or overridden), or a spline's major diameter.
 */
export function getInnerDiameter(definition is map) returns ValueWithUnits
{
    if (hexSpacer(definition))
    {
        return getHexWidth(definition) + fitClearance(definition, getHexWidth(definition));
    }
    else if (roundSpacer(definition))
    {
        return definition.holeDiameter;
    }
    const diameter = splineDiameter(definition.splineType);
    return diameter + fitClearance(definition, diameter);
}

export function getOuterDiameter(definition is map, innerDiameter is ValueWithUnits) returns ValueWithUnits
{
    if (isCustomSizeSpacer(definition) || definition.customWall)
    {
        return getWallDiameter(definition, innerDiameter);
    }
    if (hexSpacer(definition))
    {
        return switch (definition.hexSize)
            {
                    HexSize._3_8_IN : 0.625 * inch,
                    HexSize._1_2_IN : 0.75 * inch
                };
    }
    else if (roundSpacer(definition))
    {
        const size = getTableAndPath(definition).path.size;
        return switch (size) {
                    "#8" : 0.3125 * inch,
                    "#10" : 0.375 * inch,
                    "1/4" : 0.5 * inch
                };
    }
    else if (splineSpacer(definition))
    {
        return 1.625 * inch;
    }
}
