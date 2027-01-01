FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

/* Generated from elevatorHardwareTables.ts by `fs gen` -- DO NOT EDIT */

export enum ElevatorHardwareVendor
{
    annotation { "Name" : "ThriftyBot" }
    THRIFTYBOT,
    annotation { "Name" : "WCP" }
    WCP,
    annotation { "Name" : "AndyMark" }
    ANDYMARK
}

export enum ElevatorHardwareType
{
    annotation { "Name" : "Top bearing plate" }
    TOP_BEARING_PLATE,
    annotation { "Name" : "Planetary mount plate" }
    PLANETARY_PLATE,
    annotation { "Name" : "Planetary mount spacer" }
    PLANETARY_SPACER,
    annotation { "Name" : "Crossbar spacer" }
    CROSSBAR_SPACER,
    annotation { "Name" : "#25 chain attachment" }
    CHAIN_ATTACHMENT,
    annotation { "Name" : "Gusset" }
    GUSSET,
    annotation { "Name" : "Thin gusset" }
    THIN_GUSSET,
    annotation { "Name" : "Cable pulley" }
    PULLEY,
    annotation { "Name" : "Cable pulley bracket" }
    PULLEY_BRACKET,
    annotation { "Name" : "Cable tensioning cam" }
    TENSIONING_CAM,
    annotation { "Name" : "Cable clamp base" }
    CLAMP_BASE,
    annotation { "Name" : "Cable clamp top" }
    CLAMP_TOP,
    annotation { "Name" : "Constant force spring" }
    SPRING,
    annotation { "Name" : "Spring bracket" }
    SPRING_BRACKET,
    annotation { "Name" : "Spring spool" }
    SPRING_SPOOL,
    annotation { "Name" : "Spring retainer" }
    SPRING_RETAINER,
    annotation { "Name" : "Constant force spring kit" }
    SPRING_KIT,
    annotation { "Name" : "Belt in tube hardstop" }
    HARDSTOP,
    annotation { "Name" : "Climber winch kit (2 in tube)" }
    CLIMBER_WINCH_KIT_2,
    annotation { "Name" : "Climber winch kit (1.5 in tube)" }
    CLIMBER_WINCH_KIT_1_5,
    annotation { "Name" : "Climber bearing kit (1.5 in into 2 in tube)" }
    CLIMBER_BEARING_KIT_2,
    annotation { "Name" : "Climber bearing kit (1 in into 1.5 in tube)" }
    CLIMBER_BEARING_KIT_1_5,
    annotation { "Name" : "Climber slider block (1.5 in tube)" }
    CLIMBER_SLIDER_BLOCK,
    annotation { "Name" : "Climber hook kit (1 in tube)" }
    CLIMBER_HOOK_KIT
}

/** What each vendor sells, by vendor and type: what builds it (elevatorHardware.fs) and its properties. */
export const ELEVATOR_HARDWARE = {
    ElevatorHardwareVendor.THRIFTYBOT : {
        ElevatorHardwareType.TOP_BEARING_PLATE : { "builder" : "buildTopBearingPlate", "material" : "ALUMINUM", "finish" : "BLACK", "url" : "https://www.thethriftybot.com/products/elevator-25h-chain-drive-kit", "name" : "Top Elevator Bearing Plate", "vendor" : "The Thrifty Bot", "partNumber" : "ELEV-DRIVE-002" },
        ElevatorHardwareType.PLANETARY_PLATE : { "builder" : "buildPlanetaryPlate", "material" : "ALUMINUM", "finish" : "BLACK", "url" : "https://www.thethriftybot.com/products/elevator-25h-chain-drive-kit", "name" : "Thrifty Planetary Mount Plate", "vendor" : "The Thrifty Bot", "partNumber" : "ELEV-DRIVE-004" },
        ElevatorHardwareType.PLANETARY_SPACER : { "builder" : "buildPlanetarySpacer", "material" : "ALUMINUM", "finish" : "BARE_ALUMINUM", "url" : "https://www.thethriftybot.com/products/elevator-25h-chain-drive-kit", "name" : "Planetary Mount Spacer", "vendor" : "The Thrifty Bot", "partNumber" : "ELEV-DRIVE-005" },
        ElevatorHardwareType.CROSSBAR_SPACER : { "builder" : "buildCrossbarSpacer", "material" : "ALUMINUM", "finish" : "BARE_ALUMINUM", "url" : "https://www.thethriftybot.com/products/elevator-25h-chain-drive-kit", "name" : "1.375\" Long Aluminum Spacer for Crossbar", "vendor" : "The Thrifty Bot", "partNumber" : "ELEV-DRIVE-008" },
        ElevatorHardwareType.CHAIN_ATTACHMENT : { "builder" : "buildChainAttachment", "material" : "STEEL", "finish" : "BARE_STEEL", "url" : "https://www.thethriftybot.com/products/elevator-25h-chain-drive-kit", "name" : "25 Chain Attachment Part", "vendor" : "The Thrifty Bot", "partNumber" : "ELEV-DRIVE-001" },
        ElevatorHardwareType.GUSSET : { "builder" : "buildGusset", "material" : "ALUMINUM", "finish" : "BARE_ALUMINUM", "url" : "https://www.thethriftybot.com/products/elevator-gusset-kit", "name" : "Regular 90 Degree Elevator Gusset", "vendor" : "The Thrifty Bot", "partNumber" : "ELEV-GUSSETS-001" },
        ElevatorHardwareType.THIN_GUSSET : { "builder" : "buildThinGusset", "material" : "ALUMINUM", "finish" : "BARE_ALUMINUM", "url" : "https://www.thethriftybot.com/products/elevator-gusset-kit", "name" : "2nd Stage Elevator Gusset", "vendor" : "The Thrifty Bot", "partNumber" : "ELEV-GUSSETS-002" },
        ElevatorHardwareType.PULLEY : { "builder" : "buildPulley", "material" : "ALUMINUM", "finish" : "BLACK", "url" : "https://www.thethriftybot.com/products/elevator-dyneema-pulley-kit", "name" : "4mm Dyneema Cable Pulley Assembly", "vendor" : "The Thrifty Bot", "partNumber" : "ELEV-PULLEY-002" },
        ElevatorHardwareType.PULLEY_BRACKET : { "builder" : "buildPulleyBracket", "material" : "ALUMINUM", "finish" : "BLACK", "url" : "https://www.thethriftybot.com/products/elevator-dyneema-pulley-kit", "name" : "4mm Dyneema Cable Pulley Bracket", "vendor" : "The Thrifty Bot", "partNumber" : "ELEV-PULLEY-001" },
        ElevatorHardwareType.TENSIONING_CAM : { "builder" : "buildTensioningCam", "material" : "ALUMINUM", "finish" : "BLACK", "url" : "https://www.thethriftybot.com/products/elevator-dyneema-pulley-kit", "name" : "Dyneema Tensioning CAM", "vendor" : "The Thrifty Bot", "partNumber" : "ELEV-PULLEY-003" },
        ElevatorHardwareType.CLAMP_BASE : { "builder" : "buildClampBase", "material" : "ALUMINUM", "finish" : "BLACK", "url" : "https://www.thethriftybot.com/products/elevator-dyneema-pulley-kit", "name" : "Cable Clamp Base Plate", "vendor" : "The Thrifty Bot", "partNumber" : "ELEV-PULLEY-004" },
        ElevatorHardwareType.CLAMP_TOP : { "builder" : "buildClampTop", "material" : "ALUMINUM", "finish" : "BLACK", "url" : "https://www.thethriftybot.com/products/elevator-dyneema-pulley-kit", "name" : "Cable Clamp Top Plate", "vendor" : "The Thrifty Bot", "partNumber" : "ELEV-PULLEY-005" },
        ElevatorHardwareType.SPRING : { "builder" : "buildSpring", "material" : "STEEL", "finish" : "GOLD", "url" : "https://www.thethriftybot.com/products/constant-force-spring-kit", "name" : "Constant Force Spring 50\" Travel 16.5 lbs", "vendor" : "The Thrifty Bot", "partNumber" : "ELEV-SPRING-002" },
        ElevatorHardwareType.SPRING_BRACKET : { "builder" : "buildSpringBracket", "material" : "ALUMINUM", "finish" : "BLACK", "url" : "https://www.thethriftybot.com/products/constant-force-spring-kit", "name" : "Constant Force Spring Holder", "vendor" : "The Thrifty Bot", "partNumber" : "ELEV-SPRING-001" },
        ElevatorHardwareType.SPRING_SPOOL : { "builder" : "buildSpringSpool", "material" : "PRINTED", "finish" : "BLACK", "url" : "https://www.thethriftybot.com/products/constant-force-spring-kit", "name" : "Constant Force Spring Spool", "vendor" : "The Thrifty Bot", "partNumber" : "ELEV-SPRING-003" },
        ElevatorHardwareType.SPRING_RETAINER : { "builder" : "buildSpringRetainer", "material" : "PRINTED", "finish" : "BLACK", "url" : "https://www.thethriftybot.com/products/constant-force-spring-kit", "name" : "Constant Force Spring Retainer", "vendor" : "The Thrifty Bot", "partNumber" : "ELEV-SPRING-004" },
        ElevatorHardwareType.SPRING_KIT : { "builder" : "buildSpringKit", "material" : "ALUMINUM", "finish" : "BLACK", "url" : "https://www.thethriftybot.com/products/constant-force-spring-kit", "name" : "Constant Force Spring Kit", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-ELEV-SPRING", "mass" : 0.6 * pound }
    },
    ElevatorHardwareVendor.WCP : {
        ElevatorHardwareType.HARDSTOP : { "builder" : "buildHardstop", "material" : "ALUMINUM", "finish" : "BLACK", "url" : "https://wcproducts.com/products/elevator-components", "name" : "Elevator Belt in Tube Block Hardstop", "vendor" : "West Coast Products", "partNumber" : "WCP-2169" }
    },
    ElevatorHardwareVendor.ANDYMARK : {
        ElevatorHardwareType.CLIMBER_WINCH_KIT_2 : { "builder" : "buildClimberWinchKit2", "material" : "ALUMINUM", "finish" : "BARE_ALUMINUM", "url" : "https://andymark.com/products/climber-in-a-box-winch-kits", "name" : "Climber in a Box Winch Kit (2 x 2 in. Extrusion)", "vendor" : "AndyMark", "partNumber" : "am-4664", "mass" : 0.78 * pound },
        ElevatorHardwareType.CLIMBER_WINCH_KIT_1_5 : { "builder" : "buildClimberWinchKit15", "material" : "ALUMINUM", "finish" : "BARE_ALUMINUM", "url" : "https://andymark.com/products/climber-in-a-box-winch-kits", "name" : "Climber in a Box Winch Kit (1.5 x 1.5 in. Extrusion)", "vendor" : "AndyMark", "partNumber" : "am-4663", "mass" : 0.72 * pound },
        ElevatorHardwareType.CLIMBER_BEARING_KIT_2 : { "builder" : "buildClimberBearingKit2", "material" : "ALUMINUM", "finish" : "BARE_ALUMINUM", "url" : "https://andymark.com/products/climber-in-a-box-bearing-kits", "name" : "Climber in a Box Bearing Kit (1.5 to 2 in. Extrusion)", "vendor" : "AndyMark", "partNumber" : "am-4662", "mass" : 0.79 * pound },
        ElevatorHardwareType.CLIMBER_BEARING_KIT_1_5 : { "builder" : "buildClimberBearingKit15", "material" : "ALUMINUM", "finish" : "BARE_ALUMINUM", "url" : "https://andymark.com/products/climber-in-a-box-bearing-kits", "name" : "Climber in a Box Bearing Kit (1 to 1.5 in. Extrusion)", "vendor" : "AndyMark", "partNumber" : "am-4661", "mass" : 0.7 * pound },
        ElevatorHardwareType.CLIMBER_SLIDER_BLOCK : { "builder" : "buildClimberSliderBlock", "material" : "PRINTED", "finish" : "BLACK", "url" : "https://andymark.com/products/climber-in-a-box-bearing-kits", "name" : "1.5 x 1.5 in. Clamp Slider Block", "vendor" : "AndyMark", "partNumber" : "am-4631" },
        ElevatorHardwareType.CLIMBER_HOOK_KIT : { "builder" : "buildClimberHookKit", "material" : "ALUMINUM", "finish" : "BARE_ALUMINUM", "url" : "https://andymark.com/products/climber-in-a-box-hook-kit", "name" : "Climber in a Box Hook Kit", "vendor" : "AndyMark", "partNumber" : "am-4660", "mass" : 0.45 * pound }
    }
};
