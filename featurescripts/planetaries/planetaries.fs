FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "core/robotFeature.fs", version : "");
// Also exports the enums used as parameter types
export import(path : "planetaries/maxPlanetary.fs", version : "");
import(path : "planetaries/max90Gearbox.fs", version : "");
export import(path : "planetaries/sportGearbox.fs", version : "");

/**
 * FRCDesign's library planetaries, generated for FRCDesignApp: vendors' gearboxes in full detail, each in a Part Studio
 * whose configuration sets every parameter (see planetaryTables.ts). Each is one part, each piece in its own color, its
 * labels printed on it as decals. It sits as its block planetary (`blockPlanetaries/`) does, with the same mate connectors.
 */
annotation { "Feature Type Name" : "MAXPlanetary",
        "Feature Type Description" : "A MAXPlanetary gearbox in full detail." ~ CREDIT }
export const maxPlanetary = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Stages", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.stages is MaxPlanetaryStages;

        annotation { "Name" : "Stage 1 ratio", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.ratio1 is MaxCartridge;

        if (definition.stages != MaxPlanetaryStages.STAGES_1)
        {
            annotation { "Name" : "Stage 2 ratio", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
            definition.ratio2 is MaxCartridge;
        }

        if (definition.stages == MaxPlanetaryStages.STAGES_3 || definition.stages == MaxPlanetaryStages.STAGES_4)
        {
            annotation { "Name" : "Stage 3 ratio", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
            definition.ratio3 is MaxCartridge;
        }

        if (definition.stages == MaxPlanetaryStages.STAGES_4)
        {
            annotation { "Name" : "Stage 4 ratio", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
            definition.ratio4 is MaxCartridge;
        }

        annotation { "Name" : "Motor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.motor is LibraryMotor;

        if (definition.motor == LibraryMotor.KRAKEN_X60 || definition.motor == LibraryMotor.KRAKEN_X44)
        {
            annotation { "Name" : "Wiring", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
            definition.wiring is MotorWiring;
        }
    }
    {
        buildMaxPlanetary(context, id, definition);
    });

annotation { "Feature Type Name" : "MAX 90 Degree Gearbox",
        "Feature Type Description" : "A MAX 90 Degree Gearbox in full detail." ~ CREDIT }
export const max90Gearbox = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
    }
    {
        buildMax90Gearbox(context, id);
    });

annotation { "Feature Type Name" : "Sport Gearbox",
        "Feature Type Description" : "A Sport Gearbox in full detail." ~ CREDIT }
export const sportGearbox = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Ratio", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.ratio is SportRatio;

        annotation { "Name" : "Shaft length", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.shaftLength is SportShaft;

        annotation { "Name" : "Motor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.motor is LibraryMotor;

        if (definition.motor == LibraryMotor.KRAKEN_X60)
        {
            annotation { "Name" : "Wiring", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
            definition.wiring is MotorWiring;
        }
    }
    {
        buildSportGearbox(context, id, definition);
    });
