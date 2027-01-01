FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "core/robotFeature.fs", version : "");
// Also exports the enums used as parameter types
export import(path : "planetaries/maxPlanetary.fs", version : "");
import(path : "planetaries/max90Gearbox.fs", version : "");
export import(path : "planetaries/sportGearbox.fs", version : "");
export import(path : "planetaries/plateGearboxes.fs", version : "");
export import(path : "planetaries/ultraPlanetary.fs", version : "");
export import(path : "planetaries/planetaryX.fs", version : "");
export import(path : "planetaries/cycloidal.fs", version : "");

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

annotation { "Feature Type Name" : "MAX 180 Degree Gearbox",
        "Feature Type Description" : "A MAX 180 Degree Gearbox in full detail." ~ CREDIT }
export const max180Gearbox = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Ratio", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.ratio is Max180Ratio;

        annotation { "Name" : "Motor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.motor is LibraryMotor;

        if (definition.motor == LibraryMotor.KRAKEN_X60)
        {
            annotation { "Name" : "Wiring", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
            definition.wiring is MotorWiring;
        }
    }
    {
        buildMax180Gearbox(context, id, definition);
    });

annotation { "Feature Type Name" : "Through Bore Gearbox",
        "Feature Type Description" : "REV's Through Bore Gearbox for two motors, in full detail." ~ CREDIT }
export const throughBoreGearbox = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Ratio", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.ratio is ThroughBoreRatio;

        annotation { "Name" : "Motors", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.motor is LibraryMotor;

        if (definition.motor == LibraryMotor.KRAKEN_X60)
        {
            annotation { "Name" : "Wiring", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
            definition.wiring is MotorWiring;
        }
    }
    {
        buildThroughBoreGearbox(context, id, definition);
    });

annotation { "Feature Type Name" : "UltraPlanetary",
        "Feature Type Description" : "An UltraPlanetary gearbox in full detail." ~ CREDIT }
export const ultraPlanetary = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Stages", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.stages is UltraStages;

        annotation { "Name" : "Stage 1 ratio", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.ratio1 is UltraCartridge;

        if (definition.stages != UltraStages.STAGES_1)
        {
            annotation { "Name" : "Stage 2 ratio", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
            definition.ratio2 is UltraCartridge;
        }

        if (definition.stages == UltraStages.STAGES_3)
        {
            annotation { "Name" : "Stage 3 ratio", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
            definition.ratio3 is UltraCartridge;
        }

        annotation { "Name" : "Output", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.output is UltraOutput;

        annotation { "Name" : "Motor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.motor is LibraryMotor;
    }
    {
        buildUltraPlanetary(context, id, definition);
    });

annotation { "Feature Type Name" : "PlanetaryX",
        "Feature Type Description" : "A PlanetaryX gearbox in full detail." ~ CREDIT }
export const planetaryX = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Stages", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.stages is PlanetaryXStageCount;

        annotation { "Name" : "Stage 1 ratio", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.ratio1 is PlanetaryXRatio;

        if (definition.stages != PlanetaryXStageCount.STAGES_1)
        {
            annotation { "Name" : "Stage 2 ratio", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
            definition.ratio2 is PlanetaryXRatio;
        }

        if (definition.stages == PlanetaryXStageCount.STAGES_3)
        {
            annotation { "Name" : "Stage 3 ratio", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
            definition.ratio3 is PlanetaryXRatio;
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
        buildPlanetaryX(context, id, definition);
    });

annotation { "Feature Type Name" : "Thrifty Cycloidal",
        "Feature Type Description" : "A Thrifty Cycloidal gearbox in full detail." ~ CREDIT }
export const thriftyCycloidal = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Output", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.output is CycloidalOutput;

        annotation { "Name" : "Motor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.motor is LibraryMotor;

        if (definition.motor == LibraryMotor.KRAKEN_X60 || definition.motor == LibraryMotor.KRAKEN_X44)
        {
            annotation { "Name" : "Wiring", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
            definition.wiring is MotorWiring;
        }
    }
    {
        buildThriftyCycloidal(context, id, definition);
    });
