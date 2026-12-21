FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/robotFeature.fs", version : "");
import(path : "color/colors.fs", version : "");
// Exports StandardColor, the Standard color parameter's type
export import(path : "color/colorTables.gen.fs", version : "");

export enum ColorScope
{
    annotation { "Name" : "Selected" }
    SELECTED,
    annotation { "Name" : "All" }
    ALL
}

annotation { "Feature Type Name" : "Robot color",
        "Feature Type Description" : "Give parts one of FRCDesign's standard appearances, or any color by hex code or RGB." ~ CREDIT,
        "Icon" : RobotIcon::BLOB_DATA }
export const robotColor = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Parts", "UIHint" : ["HORIZONTAL_ENUM", "REMEMBER_PREVIOUS_VALUE"] }
        definition.scope is ColorScope;

        if (colorsSelectedParts(definition))
        {
            annotation { "Name" : "Parts to color", "Filter" : EntityType.BODY && BodyType.SOLID && ModifiableEntityOnly.YES }
            definition.parts is Query;
        }

        annotation { "Name" : "Custom color", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.customColor is boolean;

        if (definition.customColor)
        {
            annotation { "Name" : "Color", "Default" : "#373737", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"],
                        "Description" : "A hex code, like #373737, #FFF or #37373780 with opacity, or RGB from 0 to 255, like 55, 55, 55." }
            definition.color is string;
        }
        else
        {
            annotation { "Name" : "Standard color", "Default" : StandardColor.GENERAL_BLACK, "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
            definition.standardColor is StandardColor;
        }
    }
    {
        const parts = colorsSelectedParts(definition) ? definition.parts : qAllModifiableSolidBodies();
        if (isQueryEmpty(context, parts))
        {
            if (colorsSelectedParts(definition))
            {
                throw regenError("Select parts to color.", ["parts"]);
            }
            reportFeatureInfo(context, id, "There are no parts to color.");
            return;
        }
        setProperty(context, { "entities" : parts, "propertyType" : PropertyType.APPEARANCE, "value" : chosenColor(definition) });
    });

predicate colorsSelectedParts(definition is map)
{
    definition.scope == ColorScope.SELECTED;
}

function chosenColor(definition is map) returns Color
{
    if (!definition.customColor)
    {
        return STANDARD_COLORS[definition.standardColor];
    }
    const parsed = parseColor(definition.color);
    if (parsed == undefined)
    {
        throw regenError("Enter a hex code, like #373737, or RGB from 0 to 255, like 55, 55, 55.", ["color"]);
    }
    return parsed;
}
