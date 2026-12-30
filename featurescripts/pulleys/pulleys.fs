FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/choices.fs", version : "");
import(path : "core/libraryPart.fs", version : "");
import(path : "core/robotFeature.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "pulleys/pulleyBody.fs", version : "");
// Also exports the enums used as parameter types
export import(path : "pulleys/pulleyTables.gen.fs", version : "");

/**
 * FRCDesign's library pulleys, generated for FRCDesignApp: WCP's, AndyMark's, Last Anvil's, REV's and The Thrifty
 * Bot's HTD 5mm, GT2 3mm and RT25 timing pulleys, in a Part Studio whose configuration sets every parameter and offers only
 * what's made (see pulleyTables.ts), so this dialog is a flat list of enums, with no conditions.
 *
 * Each pulley is centered on the origin, along the Z axis, and built from a few dimensions (`buildPulley`). Its mate
 * connector is at the origin, with Z along the axis and X toward +X, and ones on its +Z and -Z ends point out of it. The
 * toothless ones, a belt idler and winch spools, are a second Part Studio's, placed alike.
 */
annotation { "Feature Type Name" : "Pulley",
        "Feature Type Description" : "A pulley." ~ CREDIT }
export const libraryPulley = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Vendor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.vendor is PulleyVendor;

        annotation { "Name" : "Belt", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.belt is PulleyBelt;

        annotation { "Name" : "Bore", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.bore is PulleyBore;

        annotation { "Name" : "Teeth", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.teeth is PulleyTeeth;

        annotation { "Name" : "Width", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.width is PulleyWidth;
    }
    {
        const choices = resolveChoices(PULLEYS, definition, ["vendor", "belt", "bore", "teeth", "width"]);
        if (choices.unmade == "belt")
        {
            throw regenError("Selected vendor does not make this pulley for this belt, change the belt.", ["belt"]);
        }
        if (choices.unmade == "bore")
        {
            throw regenError("Selected vendor does not make this pulley with this bore, change the bore.", ["bore"]);
        }
        if (choices.unmade == "teeth")
        {
            throw regenError("Selected vendor does not make this pulley with these teeth, change the teeth.", ["teeth"]);
        }
        if (choices.unmade != undefined)
        {
            throw regenError("Selected vendor does not make this pulley in this width, change the width.", ["width"]);
        }
        const pulley = choices.made;

        const body = buildPulley(context, id + "body", pulley);
        addEndConnectors(context, id, body, 0 * meter, -pulley.halfWidth, pulley.halfWidth);

        // Aluminum ones are 6061-T6, black anodized but AndyMark's, which are clear; plastic ones black
        setPartProperties(context, body, pulley, { "aluminum" : ALUMINUM, "polycarbonate" : POLYCARBONATE, "nylon12" : NYLON_12, "nylon" : NYLON }[pulley.material], pulley.clear ? MEDIUM_GRAY : BLACK);
    });

annotation { "Feature Type Name" : "Toothless pulley",
        "Feature Type Description" : "A belt idler or winch spool." ~ CREDIT }
export const libraryPlainPulley = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Vendor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.vendor is PulleyVendor;

        annotation { "Name" : "Type", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.pulleyType is PlainPulleyType;

        annotation { "Name" : "Length", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.length is PlainPulleyLength;
    }
    {
        const choices = resolveChoices(PLAIN_PULLEYS, definition, ["vendor", "pulleyType", "length"]);
        if (choices.unmade != undefined)
        {
            throw regenError("Selected vendor does not sell this combination, change the highlighted input.", [choices.unmade]);
        }
        const pulley = choices.made;
        const body = buildPlainPulley(context, id + "body", pulley);
        addEndConnectors(context, id, body, 0 * meter, -pulley.length / 2, pulley.length / 2);
        setPartProperties(context, body, pulley, ALUMINUM, pulley.clear ? MEDIUM_GRAY : BLACK);
    });
