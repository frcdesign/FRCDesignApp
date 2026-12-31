FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "released/printAdapter/printAdapterProfiles.gen.fs", version : "");
import(path : "released/splineProfile/splineProfiles.gen.fs", version : "");
import(path : "core/profileSide.fs", version : "");

/* Generated from shaftHardwareTables.ts by `fs gen` -- DO NOT EDIT */

export enum ShaftHardwareVendor
{
    annotation { "Name" : "WCP" }
    WCP,
    annotation { "Name" : "AndyMark" }
    ANDYMARK,
    annotation { "Name" : "REV" }
    REV,
    annotation { "Name" : "ThriftyBot" }
    THRIFTYBOT,
    annotation { "Name" : "Swyft" }
    SWYFT,
    annotation { "Name" : "LAI" }
    LAI
}

export enum HubType
{
    annotation { "Name" : "MotionX hub" }
    MOTIONX,
    annotation { "Name" : "Bolt circle hub" }
    BOLT_CIRCLE,
    annotation { "Name" : "Thin bolt circle hub" }
    THIN_BOLT_CIRCLE,
    annotation { "Name" : "MAXHub" }
    MAX_HUB,
    annotation { "Name" : "Structural MAXHub" }
    STRUCTURAL_MAX_HUB,
    annotation { "Name" : "Double-sided MAXHub" }
    DOUBLE_MAX_HUB,
    annotation { "Name" : "Endcap" }
    END_CAP,
    annotation { "Name" : "Ratchet plate" }
    RATCHET_PLATE
}

export enum RollerHubType
{
    annotation { "Name" : "Roller hub" }
    ROLLER,
    annotation { "Name" : "Stub roller hub" }
    STUB_ROLLER,
    annotation { "Name" : "Roller sleeve" }
    ROLLER_SLEEVE
}

export enum HubMaterial
{
    annotation { "Name" : "Aluminum" }
    ALUMINUM,
    annotation { "Name" : "Plastic" }
    PLASTIC,
    annotation { "Name" : "SLS plastic" }
    SLS
}

export enum HubBore
{
    annotation { "Name" : "1/2 in hex" }
    HEX_1_2,
    annotation { "Name" : "3/8 in hex" }
    HEX_3_8,
    annotation { "Name" : "8 mm keyed" }
    KEY_8MM,
    annotation { "Name" : "HXL" }
    HXL,
    annotation { "Name" : "0.159 in round" }
    ROUND_0_159,
    annotation { "Name" : "1/2 in round" }
    ROUND_1_2,
    annotation { "Name" : "7/8 in bearing" }
    ROUND_7_8,
    annotation { "Name" : "1 in bearing" }
    ROUND_1,
    annotation { "Name" : "1-1/8 in bearing" }
    ROUND_1_1_8,
    annotation { "Name" : "None" }
    NONE
}

export enum HubOutside
{
    annotation { "Name" : "HXL" }
    HXL,
    annotation { "Name" : "SplineXL" }
    SPLINE_XL,
    annotation { "Name" : "MAXSpline" }
    MAX_SPLINE,
    annotation { "Name" : "1 in hex" }
    HEX_1,
    annotation { "Name" : "1-1/16 in hex" }
    HEX_1_1_16,
    annotation { "Name" : "7/8 in round" }
    ROUND_7_8,
    annotation { "Name" : "1-1/8 in round" }
    ROUND_1_1_8,
    annotation { "Name" : "1-3/8 in round" }
    ROUND_1_3_8,
    annotation { "Name" : "1-1/2 in round" }
    ROUND_1_1_2,
    annotation { "Name" : "None" }
    NONE
}

export enum HubEnd
{
    annotation { "Name" : "Flange" }
    FLANGE,
    annotation { "Name" : "HXL" }
    HXL,
    annotation { "Name" : "20t pulley (HTD 5mm)" }
    PULLEY_20T,
    annotation { "Name" : "24t pulley (HTD 5mm)" }
    PULLEY_24T
}

export enum HubHoles
{
    annotation { "Name" : "#10-32 tapped" }
    TAPPED,
    annotation { "Name" : "#10 clearance" }
    CLEARANCE,
    annotation { "Name" : "#8 clearance" }
    CLEARANCE_8,
    annotation { "Name" : "None" }
    NONE
}

export enum StubShaftDiameter
{
    annotation { "Name" : "1/2 in" }
    IN_1_2,
    annotation { "Name" : "3/8 in" }
    IN_3_8
}

export enum StubShaftLength
{
    annotation { "Name" : "1-3/4 in" }
    IN_1_3_4,
    annotation { "Name" : "2-1/4 in" }
    IN_2_1_4,
    annotation { "Name" : "2-3/4 in" }
    IN_2_3_4
}

export enum AdapterBore
{
    annotation { "Name" : "SplineXS" }
    SPLINE_XS,
    annotation { "Name" : "8 mm keyed" }
    KEY_8MM,
    annotation { "Name" : "Falcon spline" }
    FALCON,
    annotation { "Name" : "3/8 in hex" }
    HEX_3_8,
    annotation { "Name" : "7 mm hex" }
    HEX_7MM
}

export enum AdapterLength
{
    annotation { "Name" : "1/2 in" }
    IN_1_2,
    annotation { "Name" : "20 mm" }
    MM_20,
    annotation { "Name" : "1 in" }
    IN_1
}

export enum PrintInsertBore
{
    annotation { "Name" : "1/2 in hex" }
    HEX_1_2,
    annotation { "Name" : "3/8 in hex" }
    HEX_3_8,
    annotation { "Name" : "7 mm hex" }
    HEX_7MM,
    annotation { "Name" : "SplineXS" }
    SPLINE_XS,
    annotation { "Name" : "8 mm keyed" }
    KEY_8MM
}

export enum CollarBore
{
    annotation { "Name" : "1/2 in hex" }
    HEX_1_2,
    annotation { "Name" : "3/8 in hex" }
    HEX_3_8,
    annotation { "Name" : "1/2 in round" }
    ROUND_1_2,
    annotation { "Name" : "3/8 in round" }
    ROUND_3_8,
    annotation { "Name" : "8 mm round" }
    ROUND_8MM,
    annotation { "Name" : "SplineXS" }
    SPLINE_XS,
    annotation { "Name" : "MAXSpline" }
    MAX_SPLINE,
    annotation { "Name" : "HXL" }
    HXL
}

export enum CollarOutside
{
    annotation { "Name" : "0.52 in" }
    OD_0_52,
    annotation { "Name" : "0.55 in" }
    OD_0_55,
    annotation { "Name" : "0.709 in" }
    OD_0_709,
    annotation { "Name" : "0.84 in" }
    OD_0_84,
    annotation { "Name" : "0.87 in" }
    OD_0_87,
    annotation { "Name" : "22 mm" }
    OD_22MM,
    annotation { "Name" : "7/8 in" }
    OD_7_8,
    annotation { "Name" : "1 in" }
    OD_1,
    annotation { "Name" : "1.1 in" }
    OD_1_1,
    annotation { "Name" : "1-1/8 in" }
    OD_1_1_8,
    annotation { "Name" : "1-1/4 in" }
    OD_1_1_4,
    annotation { "Name" : "1-3/8 in" }
    OD_1_3_8,
    annotation { "Name" : "1-7/8 in" }
    OD_1_7_8,
    annotation { "Name" : "2 in" }
    OD_2,
    annotation { "Name" : "2-1/2 in" }
    OD_2_1_2,
    annotation { "Name" : "2-5/8 in" }
    OD_2_5_8
}

export enum CollarType
{
    annotation { "Name" : "One piece" }
    ONE_PIECE,
    annotation { "Name" : "Split" }
    SPLIT,
    annotation { "Name" : "Balanced split" }
    BALANCED,
    annotation { "Name" : "Set screw" }
    SET_SCREW
}

export enum SpacerBore
{
    annotation { "Name" : "1/2 in hex" }
    HEX_1_2,
    annotation { "Name" : "3/8 in hex" }
    HEX_3_8,
    annotation { "Name" : "8 mm round" }
    ROUND_8MM,
    annotation { "Name" : "SplineXS" }
    SPLINE_XS,
    annotation { "Name" : "MAXSpline" }
    MAX_SPLINE,
    annotation { "Name" : "HXL" }
    HXL
}

export enum SpacerOutside
{
    annotation { "Name" : "0.56 in" }
    OD_0_56,
    annotation { "Name" : "15 mm" }
    OD_15MM,
    annotation { "Name" : "5/8 in" }
    OD_5_8,
    annotation { "Name" : "0.72 in" }
    OD_0_72,
    annotation { "Name" : "3/4 in" }
    OD_3_4,
    annotation { "Name" : "0.76 in" }
    OD_0_76,
    annotation { "Name" : "0.787 in" }
    OD_0_787,
    annotation { "Name" : "35 mm" }
    OD_35MM,
    annotation { "Name" : "1-1/2 in" }
    OD_1_1_2,
    annotation { "Name" : "2-1/2 in" }
    OD_2_1_2
}

export enum SpacerWidth
{
    annotation { "Name" : "1/32 in" }
    IN_1_32,
    annotation { "Name" : "1.5 mm" }
    MM_1_5,
    annotation { "Name" : "1/16 in" }
    IN_1_16,
    annotation { "Name" : "0.1 in" }
    IN_0_1,
    annotation { "Name" : "1/8 in" }
    IN_1_8,
    annotation { "Name" : "3/16 in" }
    IN_3_16,
    annotation { "Name" : "1/4 in" }
    IN_1_4,
    annotation { "Name" : "3/8 in" }
    IN_3_8,
    annotation { "Name" : "1/2 in" }
    IN_1_2,
    annotation { "Name" : "1 in" }
    IN_1,
    annotation { "Name" : "2 in" }
    IN_2
}

export enum ShaftBlockType
{
    annotation { "Name" : "Motion block" }
    MOTION_BLOCK,
    annotation { "Name" : "Box tube mount" }
    TUBE_MOUNT,
    annotation { "Name" : "1x1 bearing block" }
    BEARING_BLOCK_1X1,
    annotation { "Name" : "2x1 bearing block" }
    BEARING_BLOCK_2X1
}

export enum ShaftBlockBore
{
    annotation { "Name" : "HXL" }
    HXL,
    annotation { "Name" : "MAXSpline" }
    MAX_SPLINE
}

export enum CouplerBore
{
    annotation { "Name" : "1/2 in hex" }
    HEX_1_2,
    annotation { "Name" : "3/8 in hex" }
    HEX_3_8,
    annotation { "Name" : "1/4 in round" }
    ROUND_1_4
}

/** The hubs each vendor sells, by the hub feature's parameters in order. */
export const SHAFT_HUBS = {
    ShaftHardwareVendor.ANDYMARK : {
        HubType.BOLT_CIRCLE : {
            HubMaterial.ALUMINUM : {
                HubBore.HEX_1_2 : {
                    HubOutside.ROUND_7_8 : {
                        HubHoles.CLEARANCE : { "bore" : 0.501 * inch, "flangeWidth" : 0.1875 * inch, "flangeDiameter" : 2 * inch, "lobeDiameter" : 0.43 * inch, "lobeFillet" : 0.0625 * inch, "length" : 0.6875 * inch, "top" : 0.3125 * inch, "holes" : [{ "circle" : 1.875 * inch, "angles" : [30, 90, 150, 210, 270, 330], "tapped" : false }], "steps" : [[1.124 * inch, -0.0625 * inch, 0.25 * inch], [0.875 * inch, -0.625 * inch, 0.1 * inch], [0.75 * inch, -0.6875 * inch, 0.3125 * inch]], "silver" : true, "material" : "ALUMINUM_7075", "url" : "https://andymark.com/products/andymark-hubs", "name" : "1/2\" Hex Hub (1.875\" Bolt Circle)", "vendor" : "AndyMark", "partNumber" : "am-4124" }
                    }
                },
                HubBore.HEX_3_8 : {
                    HubOutside.ROUND_7_8 : {
                        HubHoles.CLEARANCE : { "bore" : 0.376 * inch, "flangeWidth" : 0.1875 * inch, "flangeDiameter" : 2 * inch, "lobeDiameter" : 0.43 * inch, "lobeFillet" : 0.0625 * inch, "length" : 0.6875 * inch, "top" : 0.3125 * inch, "holes" : [{ "circle" : 1.875 * inch, "angles" : [30, 90, 150, 210, 270, 330], "tapped" : false }], "steps" : [[1.124 * inch, -0.0625 * inch, 0.25 * inch], [0.875 * inch, -0.625 * inch, 0.1 * inch], [0.5625 * inch, -0.6875 * inch, 0.3125 * inch]], "silver" : true, "material" : "ALUMINUM_7075", "url" : "https://andymark.com/products/andymark-hubs", "name" : "3/8\" Hex Hub (1.875\" Bolt Circle)", "vendor" : "AndyMark", "partNumber" : "am-4123" }
                    }
                },
                HubBore.KEY_8MM : {
                    HubOutside.ROUND_7_8 : {
                        HubHoles.CLEARANCE : { "bore" : 0.315 * inch, "keyWidth" : 0.08 * inch, "keyHeight" : 0.1925 * inch, "flangeWidth" : 0.1875 * inch, "flangeDiameter" : 2 * inch, "lobeDiameter" : 0.43 * inch, "lobeFillet" : 0.0625 * inch, "length" : 0.6875 * inch, "top" : 0.3125 * inch, "holes" : [{ "circle" : 1.875 * inch, "angles" : [30, 90, 150, 210, 270, 330], "tapped" : false }], "steps" : [[1.124 * inch, -0.0625 * inch, 0.25 * inch], [0.875 * inch, -0.625 * inch, 0.1 * inch], [0.5 * inch, -0.6875 * inch, 0.3125 * inch]], "silver" : true, "material" : "ALUMINUM_7075", "url" : "https://andymark.com/products/andymark-hubs", "name" : "8mm Keyed Hub (1.875\" Bolt Circle)", "vendor" : "AndyMark", "partNumber" : "am-4119" }
                    }
                },
                HubBore.NONE : {
                    HubOutside.ROUND_7_8 : {
                        HubHoles.CLEARANCE : { "flangeWidth" : 0.1875 * inch, "flangeDiameter" : 2 * inch, "lobeDiameter" : 0.43 * inch, "lobeFillet" : 0.0625 * inch, "length" : 0.6875 * inch, "top" : 0.3125 * inch, "holes" : [{ "circle" : 1.875 * inch, "angles" : [30, 90, 150, 210, 270, 330], "tapped" : false }], "steps" : [[1.124 * inch, -0.0625 * inch, 0.25 * inch], [0.875 * inch, -0.625 * inch, 0.1 * inch], [0.75 * inch, -0.6875 * inch, 0.3125 * inch]], "silver" : true, "material" : "ALUMINUM_7075", "url" : "https://andymark.com/products/andymark-hubs", "name" : "Blank Hub (1.875\" Bolt Circle)", "vendor" : "AndyMark", "partNumber" : "am-4118" }
                    }
                },
                HubBore.ROUND_1_1_8 : {
                    HubOutside.ROUND_1_3_8 : {
                        HubHoles.CLEARANCE : { "bore" : 0.86 * inch, "flangeWidth" : 0.1875 * inch, "flangeDiameter" : 2 * inch, "lobeDiameter" : 0.43 * inch, "lobeFillet" : 0.0625 * inch, "length" : 0.8125 * inch, "top" : 0.1875 * inch, "holes" : [{ "circle" : 1.875 * inch, "angles" : [30, 90, 150, 210, 270, 330], "tapped" : false }], "steps" : [[1.375 * inch, -0.8125 * inch, 0.1 * inch]], "seats" : [[1.125 * inch, -0.9 * inch, -0.4375 * inch], [1.25 * inch, -0.9 * inch, -0.7525 * inch], [1.125 * inch, -0.1875 * inch, 0.3 * inch], [1.25 * inch, 0.1275 * inch, 0.3 * inch]], "silver" : true, "material" : "ALUMINUM_7075", "url" : "https://andymark.com/products/andymark-hubs", "name" : "1.125\" Bearing Hub (1.875\" Bolt Circle)", "vendor" : "AndyMark", "partNumber" : "am-4117" }
                    }
                }
            }
        }
    },
    ShaftHardwareVendor.THRIFTYBOT : {
        HubType.BOLT_CIRCLE : {
            HubMaterial.ALUMINUM : {
                HubBore.HEX_1_2 : {
                    HubOutside.ROUND_1_1_8 : {
                        HubHoles.CLEARANCE : { "bore" : 0.502 * inch, "flangeDiameter" : 2.375 * inch, "flangeWidth" : 0.25 * inch, "length" : 0.5 * inch, "holes" : [{ "circle" : 1.875 * inch, "angles" : [0, 60, 120, 180, 240, 300], "tapped" : false }, { "circle" : 2 * inch, "angles" : [30, 90, 150, 210, 270, 330], "tapped" : false }], "steps" : [[1.124 * inch, -0.5 * inch, 0.125 * inch]], "silver" : true, "material" : "ALUMINUM", "url" : "https://www.thethriftybot.com/products/no-10-hole-pattern-hex-hubs", "name" : "1/2\" Hex Bore Thick Hub (#10 Hole Pattern)", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0273" },
                        HubHoles.CLEARANCE_8 : { "bore" : 0.502 * inch, "flangeDiameter" : 2.25 * inch, "flangeWidth" : 0.25 * inch, "length" : 0.5 * inch, "holes" : [{ "circle" : 1.875 * inch, "angles" : [30, 90, 150, 210, 270, 330], "tapped" : false, "size" : "#8" }], "steps" : [[1.124 * inch, -0.5 * inch, 0.125 * inch]], "silver" : true, "material" : "ALUMINUM", "url" : "https://www.thethriftybot.com/products/qty-4-the-thrifty-hub-half-inch-hex", "name" : "The Thrifty Hub (1/2\" Hex)", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0005" }
                    }
                }
            }
        },
        HubType.THIN_BOLT_CIRCLE : {
            HubMaterial.ALUMINUM : {
                HubBore.HEX_1_2 : {
                    HubOutside.ROUND_1_1_8 : {
                        HubHoles.CLEARANCE : { "bore" : 0.502 * inch, "flangeDiameter" : 2.375 * inch, "flangeWidth" : 0.125 * inch, "length" : 0.25 * inch, "holes" : [{ "circle" : 1.875 * inch, "angles" : [0, 60, 120, 180, 240, 300], "tapped" : false }, { "circle" : 2 * inch, "angles" : [30, 90, 150, 210, 270, 330], "tapped" : false }], "steps" : [[1.124 * inch, -0.25 * inch, 0.0625 * inch]], "silver" : true, "material" : "ALUMINUM", "url" : "https://www.thethriftybot.com/products/no-10-hole-pattern-hex-hubs", "name" : "1/2\" Hex Bore Thin Hub (#10 Hole Pattern)", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0272" }
                    }
                },
                HubBore.HEX_3_8 : {
                    HubOutside.ROUND_1_1_8 : {
                        HubHoles.CLEARANCE : { "bore" : 0.377 * inch, "flangeDiameter" : 2.375 * inch, "flangeWidth" : 0.125 * inch, "length" : 0.25 * inch, "holes" : [{ "circle" : 1.875 * inch, "angles" : [0, 60, 120, 180, 240, 300], "tapped" : false }, { "circle" : 2 * inch, "angles" : [30, 90, 150, 210, 270, 330], "tapped" : false }], "steps" : [[1.124 * inch, -0.25 * inch, 0.0625 * inch]], "silver" : true, "material" : "ALUMINUM", "url" : "https://www.thethriftybot.com/products/no-10-hole-pattern-hex-hubs", "name" : "3/8\" Hex Bore Thin Hub (#10 Hole Pattern)", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0271" }
                    }
                }
            }
        }
    },
    ShaftHardwareVendor.REV : {
        HubType.MAX_HUB : {
            HubMaterial.ALUMINUM : {
                HubBore.HEX_1_2 : {
                    HubOutside.MAX_SPLINE : {
                        HubHoles.CLEARANCE : { "bore" : 0.5 * inch, "flangeWidth" : 0.0625 * inch, "flangeDiameter" : 1.375 * inch, "counterboreDiameter" : 0.3284 * inch, "counterboreDepth" : 0.189 * inch, "splineBottom" : -0.25 * inch, "splineTop" : 0.03 * inch, "length" : 0.25 * inch, "top" : 0.09375 * inch, "holes" : [{ "circle" : 1 * inch, "angles" : [0, 60, 120, 240, 300], "tapped" : false }, { "circle" : 1 * inch, "angles" : [180], "tapped" : true }], "steps" : [[0.72 * inch, 0 * inch, 0.09375 * inch]], "material" : "ALUMINUM", "url" : "https://www.revrobotics.com/MAXHubs/", "name" : "MAXHub (1/2\" Hex, Aluminum)", "vendor" : "REV Robotics", "partNumber" : "REV-21-2037" }
                    }
                }
            },
            HubMaterial.PLASTIC : {
                HubBore.HEX_1_2 : {
                    HubOutside.MAX_SPLINE : {
                        HubHoles.CLEARANCE : { "bore" : 0.5 * inch, "flangeWidth" : 0.0625 * inch, "flangeDiameter" : 1.375 * inch, "counterboreDiameter" : 0.3284 * inch, "counterboreDepth" : 0.189 * inch, "splineBottom" : -0.25 * inch, "splineTop" : 0.03 * inch, "length" : 0.25 * inch, "top" : 0.09375 * inch, "holes" : [{ "circle" : 1 * inch, "angles" : [0, 60, 120, 240, 300], "tapped" : false }, { "circle" : 1 * inch, "angles" : [180], "tapped" : true }], "steps" : [[0.72 * inch, 0 * inch, 0.09375 * inch]], "material" : "NYLON", "url" : "https://www.revrobotics.com/MAXHubs/", "name" : "MAXHub (1/2\" Hex, Plastic)", "vendor" : "REV Robotics", "partNumber" : "REV-21-2036" }
                    }
                }
            }
        },
        HubType.STRUCTURAL_MAX_HUB : {
            HubMaterial.ALUMINUM : {
                HubBore.NONE : {
                    HubOutside.MAX_SPLINE : {
                        HubHoles.CLEARANCE : { "flangeWidth" : 0.0625 * inch, "flangeDiameter" : 1.375 * inch, "splineBottom" : -0.125 * inch, "splineTop" : 0.03 * inch, "length" : 0.125 * inch, "holes" : [{ "circle" : 1 * inch, "angles" : [0, 60, 120, 240, 300], "tapped" : false }, { "circle" : 1 * inch, "angles" : [180], "tapped" : true }, { "circle" : 0 * inch, "angles" : [0], "tapped" : false }], "material" : "ALUMINUM", "url" : "https://www.revrobotics.com/MAXHubs/", "name" : "Structural MAXHub", "vendor" : "REV Robotics", "partNumber" : "REV-21-2376" }
                    }
                }
            }
        },
        HubType.DOUBLE_MAX_HUB : {
            HubMaterial.PLASTIC : {
                HubBore.ROUND_1 : {
                    HubOutside.MAX_SPLINE : {
                        HubHoles.NONE : { "bore" : 1 * inch, "flangeWidth" : 0.0625 * inch, "flangeDiameter" : 1.375 * inch, "splineBottom" : -0.25 * inch, "splineTop" : 0.3125 * inch, "length" : 0.25 * inch, "top" : 0.3125 * inch, "holes" : [], "material" : "NYLON", "url" : "https://www.revrobotics.com/MAXHubs/", "name" : "Double-Sided MAXHub", "vendor" : "REV Robotics", "partNumber" : "REV-21-2384" }
                    }
                }
            }
        },
        HubType.END_CAP : {
            HubMaterial.ALUMINUM : {
                HubBore.HEX_1_2 : {
                    HubOutside.MAX_SPLINE : {
                        HubHoles.NONE : { "bore" : 0.5 * inch, "flangeWidth" : 0.0625 * inch, "flangeDiameter" : 1.375 * inch, "splineBottom" : -0.5 * inch, "splineTop" : 0.03 * inch, "length" : 0.5 * inch, "top" : 0.09375 * inch, "profile" : MAX_SPLINE[ProfileSide.INSIDE], "holes" : [], "steps" : [[0.72 * inch, 0 * inch, 0.09375 * inch]], "material" : "ALUMINUM", "url" : "https://www.revrobotics.com/maxspline-shaft-endcaps/", "name" : "MAXSpline Shaft Endcap - 1/2in Hex - Aluminum", "vendor" : "REV Robotics", "partNumber" : "REV-21-2589" }
                    }
                }
            },
            HubMaterial.PLASTIC : {
                HubBore.HEX_1_2 : {
                    HubOutside.MAX_SPLINE : {
                        HubHoles.NONE : { "bore" : 0.5 * inch, "flangeWidth" : 0.0625 * inch, "flangeDiameter" : 1.375 * inch, "splineBottom" : -0.5 * inch, "splineTop" : 0.03 * inch, "length" : 0.5 * inch, "top" : 0.09375 * inch, "profile" : MAX_SPLINE[ProfileSide.INSIDE], "holes" : [], "steps" : [[0.75 * inch, 0 * inch, 0.09375 * inch]], "material" : "NYLON", "url" : "https://www.revrobotics.com/maxspline-shaft-endcaps/", "name" : "MAXSpline Shaft Endcap - 1/2in Hex - Plastic", "vendor" : "REV Robotics", "partNumber" : "REV-21-2393" }
                    }
                }
            }
        }
    },
    ShaftHardwareVendor.WCP : {
        HubType.RATCHET_PLATE : {
            HubMaterial.ALUMINUM : {
                HubBore.HEX_1_2 : {
                    HubOutside.NONE : {
                        HubHoles.CLEARANCE : { "bore" : 0.51 * inch, "flangeWidth" : 0.3937007874015748 * inch, "flangeDiameter" : 1.0826771653543308 * inch, "wingSpan" : 2 * inch, "wingDiameter" : 0.4902 * inch, "length" : 0 * inch, "holes" : [{ "circle" : 1.5 * inch, "angles" : [0, 180], "tapped" : false }, { "circle" : 2 * inch, "angles" : [0, 180], "tapped" : false }], "material" : "ALUMINUM", "url" : "https://wcproducts.com/products/wcp-0585", "name" : "Ratchet Plate (1/2\" Hex)", "vendor" : "West Coast Products", "partNumber" : "WCP-0585" }
                    }
                }
            }
        },
        HubType.MOTIONX : {
            HubMaterial.ALUMINUM : {
                HubBore.ROUND_0_159 : {
                    HubOutside.HXL : {
                        HubHoles.CLEARANCE : { "bore" : 0.159 * inch, "flangeDiameter" : 2.5 * inch, "flangeWidth" : 0.125 * inch, "length" : 0.5 * inch, "slotWidth" : 0.214 * inch, "holes" : [{ "circle" : 2 * inch, "angles" : [0, 60, 90, 120, 240, 270, 300, 180], "tapped" : false }], "material" : "ALUMINUM_7075", "url" : "https://wcproducts.com/products/wcp-2011", "name" : ".159\" ID x HXL OD MotionX Hub (Aluminum, #10-32 Clearance)", "vendor" : "West Coast Products", "partNumber" : "WCP-2011" }
                    },
                    HubOutside.SPLINE_XL : {
                        HubHoles.CLEARANCE : { "flangeDiameter" : 2.5 * inch, "flangeWidth" : 0.125 * inch, "length" : 0.375 * inch, "slotWidth" : 0.196 * inch, "slotCircle" : 1.875 * inch, "slotEnd" : 0.17 * inch, "bore" : 0.159 * inch, "holes" : [{ "circle" : 2 * inch, "angles" : [0, 60, 90, 120, 240, 270, 300, 180], "tapped" : false }], "material" : "ALUMINUM_7075", "url" : "https://wcproducts.com/products/wcp-1122", "name" : ".159\" ID x SplineXL OD MotionX Hub (Aluminum, #10-32 Clearance)", "vendor" : "West Coast Products", "partNumber" : "WCP-1122" }
                    }
                },
                HubBore.HEX_1_2 : {
                    HubOutside.HXL : {
                        HubHoles.CLEARANCE : { "bore" : 0.5 * inch, "flangeDiameter" : 2.5 * inch, "flangeWidth" : 0.125 * inch, "length" : 0.5 * inch, "slotWidth" : 0.214 * inch, "holes" : [{ "circle" : 2 * inch, "angles" : [0, 60, 90, 120, 240, 270, 300, 180], "tapped" : false }], "material" : "ALUMINUM_7075", "url" : "https://wcproducts.com/products/wcp-2012", "name" : "1/2\" Hex ID x HXL OD MotionX Hub (Aluminum, #10-32 Clearance)", "vendor" : "West Coast Products", "partNumber" : "WCP-2012" },
                        HubHoles.TAPPED : { "bore" : 0.5 * inch, "flangeDiameter" : 2.5 * inch, "flangeWidth" : 0.25 * inch, "length" : 0.5 * inch, "slotWidth" : 0.214 * inch, "holes" : [{ "circle" : 2 * inch, "angles" : [0, 60, 90, 120, 240, 270, 300, 180], "tapped" : true }], "material" : "ALUMINUM_7075", "url" : "https://wcproducts.com/products/wcp-2013", "name" : "1/2\" Hex ID x HXL OD MotionX Hub (Aluminum, #10-32 Tapped)", "vendor" : "West Coast Products", "partNumber" : "WCP-2013" }
                    },
                    HubOutside.HEX_1 : {
                        HubHoles.TAPPED : { "bore" : 0.5 * inch, "flangeDiameter" : 2.5 * inch, "flangeWidth" : 0.25 * inch, "length" : 0.5 * inch, "slotWidth" : 0.214 * inch, "holes" : [{ "circle" : 2 * inch, "angles" : [0, 60, 90, 120, 240, 270, 300, 180], "tapped" : true }], "material" : "ALUMINUM_7075", "url" : "https://wcproducts.com/products/wcp-2014", "name" : "1/2\" Hex ID x 1\" Hex OD MotionX Hub (Aluminum, #10-32 Tapped)", "vendor" : "West Coast Products", "partNumber" : "WCP-2014" }
                    },
                    HubOutside.SPLINE_XL : {
                        HubHoles.TAPPED : { "flangeDiameter" : 2.5 * inch, "flangeWidth" : 0.25 * inch, "length" : 0.375 * inch, "slotWidth" : 0.196 * inch, "bore" : 0.502 * inch, "holes" : [{ "circle" : 2 * inch, "angles" : [0, 60, 90, 120, 240, 270, 300, 180], "tapped" : true }], "material" : "ALUMINUM_7075", "url" : "https://wcproducts.com/products/wcp-1124", "name" : "1/2\" Hex ID x SplineXL OD MotionX Hub (Aluminum, #10-32 Tapped)", "vendor" : "West Coast Products", "partNumber" : "WCP-1124" }
                    },
                    HubOutside.ROUND_1_1_8 : {
                        HubHoles.CLEARANCE : { "flangeDiameter" : 2.5 * inch, "flangeWidth" : 0.125 * inch, "length" : 0.375 * inch, "slotWidth" : 0.196 * inch, "slotCircle" : 1.875 * inch, "slotEnd" : 0.17 * inch, "bore" : 0.502 * inch, "bossDiameter" : 1.124 * inch, "holes" : [{ "circle" : 2 * inch, "angles" : [0, 60, 90, 120, 240, 270, 300, 180], "tapped" : false }], "material" : "ALUMINUM_7075", "url" : "https://wcproducts.com/products/wcp-1388", "name" : "1/2\" Hex ID x 1-1/8\" OD MotionX Hub (Aluminum, #10-32 Clearance)", "vendor" : "West Coast Products", "partNumber" : "WCP-1388" }
                    }
                },
                HubBore.HXL : {
                    HubOutside.ROUND_1_1_2 : {
                        HubHoles.TAPPED : { "flangeDiameter" : 2.5 * inch, "flangeWidth" : 0.25 * inch, "length" : 0.5 * inch, "slotWidth" : 0.214 * inch, "holes" : [{ "circle" : 2 * inch, "angles" : [0, 60, 90, 120, 240, 270, 300, 180], "tapped" : true }], "material" : "ALUMINUM_7075", "url" : "https://wcproducts.com/products/wcp-2015", "name" : "HXL Bore x 1-1/2\" OD MotionX Hub (Aluminum, #10-32 Tapped)", "vendor" : "West Coast Products", "partNumber" : "WCP-2015" }
                    }
                }
            }
        }
    }
};

/** The roller hubs each vendor sells, by the roller hub feature's parameters in order. */
export const ROLLER_HUBS = {
    ShaftHardwareVendor.WCP : {
        RollerHubType.ROLLER : {
            HubMaterial.ALUMINUM : {
                HubBore.HEX_1_2 : {
                    HubOutside.HXL : {
                        HubEnd.FLANGE : {
                            HubHoles.TAPPED : { "flangeDiameter" : 1.377 * inch, "bore" : 0.502 * inch, "flangeWidth" : 0.062 * inch, "length" : 0.438 * inch, "ringInside" : 0.63 * inch, "ringOutside" : 0.75 * inch, "ringHeight" : 0.063 * inch, "counterboreDiameter" : 0.316 * inch, "counterboreDepth" : 0.19 * inch, "holes" : [{ "circle" : 0.875 * inch, "angles" : [0, 180], "tapped" : true }, { "circle" : 0.875 * inch, "angles" : [60, 120, 240, 300], "tapped" : false }], "material" : "ALUMINUM", "url" : "https://wcproducts.com/products/wcp-2095", "name" : "1/2\" Hex ID x HXL OD Aluminum Roller Hub", "vendor" : "West Coast Products", "partNumber" : "WCP-2095" }
                        }
                    },
                    HubOutside.HEX_1 : {
                        HubEnd.FLANGE : {
                            HubHoles.NONE : { "flangeDiameter" : 1.249 * inch, "bore" : 0.502 * inch, "flangeWidth" : 0.062 * inch, "length" : 0.438 * inch, "ringInside" : 0.63 * inch, "ringOutside" : 0.75 * inch, "ringHeight" : 0.063 * inch, "holes" : [], "material" : "ALUMINUM", "url" : "https://wcproducts.com/products/wcp-2097", "name" : "1/2\" Hex ID x 1\" Hex OD Aluminum Roller Hub", "vendor" : "West Coast Products", "partNumber" : "WCP-2097" }
                        }
                    }
                }
            }
        },
        RollerHubType.STUB_ROLLER : {
            HubMaterial.ALUMINUM : {
                HubBore.ROUND_1_2 : {
                    HubOutside.HEX_1 : {
                        HubEnd.FLANGE : {
                            HubHoles.TAPPED : { "flangeDiameter" : 1.375 * inch, "length" : 1 * inch, "bore" : 0.5 * inch, "bearingDiameter" : 0.875 * inch, "bearingWidth" : 0.281 * inch, "lowerPocketDepth" : 0.38 * inch, "upperPocketDepth" : 0.3213 * inch, "spaceDiameter" : 0.75 * inch, "grooveDiameter" : 0.931 * inch, "grooveWidth" : 0.046 * inch, "sideHoleDepth" : 0.5 * inch, "flangeWidth" : 0.375 * inch, "top" : 0.375 * inch, "holes" : [], "material" : "ALUMINUM", "mass" : 53 * gram, "url" : "https://wcproducts.com/products/wcp-2030", "name" : "1\" Hex OD Aluminum Stub Roller Hub", "vendor" : "West Coast Products", "partNumber" : "WCP-2030" }
                        },
                        HubEnd.PULLEY_20T : {
                            HubHoles.TAPPED : { "flangeDiameter" : 1.3976 * inch, "length" : 1 * inch, "bore" : 0.5 * inch, "bearingDiameter" : 0.875 * inch, "bearingWidth" : 0.281 * inch, "lowerPocketDepth" : 0.38 * inch, "upperPocketDepth" : 0.3213 * inch, "spaceDiameter" : 0.75 * inch, "grooveDiameter" : 0.931 * inch, "grooveWidth" : 0.046 * inch, "sideHoleDepth" : 0.5 * inch, "flangeWidth" : 0.0625 * inch, "top" : 0.875 * inch, "teeth" : 20, "rootDiameter" : 1.05 * inch, "teethTop" : 0.7963 * inch, "outerFlangeTop" : 0.8505 * inch, "outerFlangeFlat" : 0.8356 * inch, "outerFlangeFlatDiameter" : 1.2204 * inch, "capDiameter" : 1.0433 * inch, "holes" : [], "material" : "ALUMINUM", "mass" : 58 * gram, "url" : "https://wcproducts.com/products/wcp-2031", "name" : "20t Pulley to 1\" Hex OD Aluminum Stub Roller Hub (5mm HTD)", "vendor" : "West Coast Products", "partNumber" : "WCP-2031" }
                        },
                        HubEnd.HXL : {
                            HubHoles.TAPPED : { "flangeDiameter" : 1.375 * inch, "length" : 1 * inch, "bore" : 0.5 * inch, "bearingDiameter" : 0.875 * inch, "bearingWidth" : 0.281 * inch, "lowerPocketDepth" : 0.38 * inch, "upperPocketDepth" : 0.3213 * inch, "spaceDiameter" : 0.75 * inch, "grooveDiameter" : 0.931 * inch, "grooveWidth" : 0.046 * inch, "sideHoleDepth" : 0.5 * inch, "flangeWidth" : 0.125 * inch, "top" : 1.375 * inch, "hxlLength" : 1.125 * inch, "capDiameter" : 1.1235 * inch, "ringGrooveDiameter" : 1.059 * inch, "ringGrooveWidth" : 0.06 * inch, "ringDiameter" : 1.2376 * inch, "ringWidth" : 0.05 * inch, "holes" : [], "material" : "ALUMINUM", "mass" : 76 * gram, "url" : "https://wcproducts.com/products/wcp-2033", "name" : "HXL OD to 1\" Hex OD Aluminum Stub Roller Hub", "vendor" : "West Coast Products", "partNumber" : "WCP-2033" }
                        }
                    },
                    HubOutside.ROUND_1_1_8 : {
                        HubEnd.HXL : {
                            HubHoles.TAPPED : { "flangeDiameter" : 1.375 * inch, "length" : 1 * inch, "bore" : 0.5 * inch, "bearingDiameter" : 0.875 * inch, "bearingWidth" : 0.281 * inch, "lowerPocketDepth" : 0.38 * inch, "upperPocketDepth" : 0.3213 * inch, "spaceDiameter" : 0.75 * inch, "grooveDiameter" : 0.931 * inch, "grooveWidth" : 0.046 * inch, "sideHoleDepth" : 0.5 * inch, "flangeWidth" : 0.125 * inch, "top" : 1.375 * inch, "hxlLength" : 1.125 * inch, "capDiameter" : 1.1235 * inch, "ringGrooveDiameter" : 1.059 * inch, "ringGrooveWidth" : 0.06 * inch, "ringDiameter" : 1.2376 * inch, "ringWidth" : 0.05 * inch, "roundDiameter" : 1.124 * inch, "holes" : [], "material" : "ALUMINUM", "mass" : 81 * gram, "url" : "https://wcproducts.com/products/wcp-2034", "name" : "HXL OD to 1-1/8\" OD Aluminum Stub Roller Hub", "vendor" : "West Coast Products", "partNumber" : "WCP-2034" }
                        }
                    }
                }
            }
        },
        RollerHubType.ROLLER_SLEEVE : {
            HubMaterial.SLS : {
                HubBore.ROUND_7_8 : {
                    HubOutside.HEX_1 : {
                        HubEnd.FLANGE : {
                            HubHoles.NONE : { "flangeDiameter" : 1.249 * inch, "flangeWidth" : 0.125 * inch, "length" : 0.25 * inch, "hexWidth" : 0.9946 * inch, "cornerRadius" : 0.128 * inch, "recessDiameter" : 1 * inch, "recessDepth" : 0.0625 * inch, "seatDiameter" : 0.875 * inch, "holes" : [], "material" : "SLS_PLASTIC", "url" : "https://wcproducts.com/products/wcp-2773", "name" : "7/8\" ID x 1\" Hex OD SLS Roller Sleeve", "vendor" : "West Coast Products", "partNumber" : "WCP-2773" }
                        }
                    }
                },
                HubBore.ROUND_1 : {
                    HubOutside.HEX_1_1_16 : {
                        HubEnd.FLANGE : {
                            HubHoles.NONE : { "flangeDiameter" : 1.249 * inch, "flangeWidth" : 0.125 * inch, "length" : 0.25 * inch, "hexWidth" : 1.057 * inch, "cornerRadius" : 0.158 * inch, "recessDiameter" : 1.125 * inch, "recessDepth" : 0.0625 * inch, "seatDiameter" : 1 * inch, "holes" : [], "material" : "SLS_PLASTIC", "url" : "https://wcproducts.com/products/wcp-2599", "name" : "1\" ID x 1-1/16\" Hex OD SLS Roller Sleeve", "vendor" : "West Coast Products", "partNumber" : "WCP-2599" }
                        }
                    }
                }
            },
            HubMaterial.ALUMINUM : {
                HubBore.ROUND_7_8 : {
                    HubOutside.HEX_1 : {
                        HubEnd.FLANGE : {
                            HubHoles.TAPPED : { "flangeDiameter" : 1.377 * inch, "flangeWidth" : 0.25 * inch, "length" : 0.438 * inch, "recessDiameter" : 1.01 * inch, "recessDepth" : 0.063 * inch, "seatDiameter" : 0.875 * inch, "seatDepth" : 0.219 * inch, "bore" : 0.635 * inch, "sideHoleDepth" : 0.25 * inch, "holes" : [], "material" : "ALUMINUM", "url" : "https://wcproducts.com/products/wcp-2099", "name" : "7/8\" ID x 1\" Hex OD Aluminum Roller Sleeve", "vendor" : "West Coast Products", "partNumber" : "WCP-2099" }
                        }
                    }
                },
                HubBore.ROUND_1_1_8 : {
                    HubOutside.HEX_1 : {
                        HubEnd.FLANGE : {
                            HubHoles.TAPPED : { "flangeDiameter" : 1.377 * inch, "flangeWidth" : 0.375 * inch, "length" : 0.438 * inch, "recessDiameter" : 1.25 * inch, "recessDepth" : 0.063 * inch, "seatDiameter" : 1.125 * inch, "seatDepth" : 0.25 * inch, "bore" : 0.635 * inch, "sideHoleDepth" : 0.25 * inch, "holes" : [], "material" : "ALUMINUM", "url" : "https://wcproducts.com/products/wcp-2100", "name" : "1-1/8\" ID x 1\" Hex OD Aluminum Roller Sleeve", "vendor" : "West Coast Products", "partNumber" : "WCP-2100" }
                        }
                    }
                }
            }
        }
    },
    ShaftHardwareVendor.THRIFTYBOT : {
        RollerHubType.ROLLER : {
            HubMaterial.ALUMINUM : {
                HubBore.HEX_1_2 : {
                    HubOutside.ROUND_1_1_8 : {
                        HubEnd.FLANGE : {
                            HubHoles.TAPPED : { "bore" : 0.504 * inch, "flangeWidth" : 0.0825 * inch, "flangeDiameter" : 1.25 * inch, "length" : 0.625 * inch, "top" : 0.1138 * inch, "sideHoleDepth" : 0.375 * inch, "sideHoleFrom" : 1.123 * inch, "holes" : [], "steps" : [[1.123 * inch, -0.625 * inch, 0.04 * inch], [0.75 * inch, 0.04 * inch, 0.1138 * inch]], "material" : "ALUMINUM", "url" : "https://www.thethriftybot.com/products/thrifty-live-axle-tube-roller-kit", "name" : "Thrifty Live Axle Tube Roller Hub (1/2\" Hex)", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0097" }
                        }
                    }
                },
                HubBore.ROUND_1_1_8 : {
                    HubOutside.ROUND_1_1_8 : {
                        HubEnd.PULLEY_24T : {
                            HubHoles.TAPPED : { "flangeWidth" : 0.0825 * inch, "flangeDiameter" : 1.6163 * inch, "length" : 0.875 * inch, "top" : 0.8933 * inch, "sideHoleDepth" : 0.375 * inch, "sideHoleFrom" : 1.1225 * inch, "sideHoleTo" : 0.76 * inch, "teeth" : 24, "rootDiameter" : 1.3008 * inch, "teethTop" : 0.8108 * inch, "holes" : [], "steps" : [[1.1225 * inch, -0.875 * inch, 0.04 * inch], [1.2811 * inch, 0.04 * inch, 0.85 * inch], [1.6163 * inch, 0.8108 * inch, 0.8933 * inch]], "seats" : [[0.76 * inch, -1 * inch, 1 * inch], [0.876 * inch, -1 * inch, -0.594 * inch], [1.01 * inch, 0.1413 * inch, 1 * inch], [1.126 * inch, 0.5173 * inch, 1 * inch], [1.228 * inch, 0.8183 * inch, 1 * inch]], "material" : "ALUMINUM", "url" : "https://www.thethriftybot.com/products/thrifty-dead-axle-tube-roller-kit", "name" : "Thrifty Metahub (1-1/8\" OD, 24t HTD 5mm Pulley)", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0098" }
                        }
                    }
                }
            }
        }
    }
};

/** The stub shafts each vendor sells, by the stub shaft feature's parameters in order. */
export const STUB_SHAFTS = {
    ShaftHardwareVendor.WCP : {
        StubShaftDiameter.IN_1_2 : {
            StubShaftLength.IN_1_3_4 : { "diameter" : 0.499 * inch, "shoulderDiameter" : 0.6299 * inch, "shoulderWidth" : 0 * inch, "grooveDiameter" : 0.468 * inch, "grooveWidth" : 0.04 * inch, "ringDiameter" : 0.5645 * inch, "ringWidth" : 0.035 * inch, "flats" : 0.4375 * inch, "headDiameter" : 0.6299 * inch, "headWidth" : 0.3438 * inch, "span" : 1.2462000000000002 * inch, "top" : 1.4062000000000001 * inch, "nutWidth" : 0.377 * inch, "nutDepth" : 0.25 * inch, "holes" : [], "material" : "ALUMINUM", "url" : "https://wcproducts.com/products/wcp-1741", "name" : "1-3/4\" L x 1/2\" OD Stub Shaft (Aluminum, #10-32 Clearance)", "vendor" : "West Coast Products", "partNumber" : "WCP-1741" },
            StubShaftLength.IN_2_1_4 : { "diameter" : 0.499 * inch, "shoulderDiameter" : 0.6299 * inch, "shoulderWidth" : 0 * inch, "grooveDiameter" : 0.468 * inch, "grooveWidth" : 0.04 * inch, "ringDiameter" : 0.5645 * inch, "ringWidth" : 0.035 * inch, "flats" : 0.4375 * inch, "headDiameter" : 0.6299 * inch, "headWidth" : 0.3438 * inch, "span" : 1.7462000000000002 * inch, "top" : 1.9062000000000001 * inch, "nutWidth" : 0.377 * inch, "nutDepth" : 0.25 * inch, "holes" : [], "material" : "ALUMINUM", "url" : "https://wcproducts.com/products/wcp-1742", "name" : "2-1/4\" L x 1/2\" OD Stub Shaft (Aluminum, #10-32 Clearance)", "vendor" : "West Coast Products", "partNumber" : "WCP-1742" },
            StubShaftLength.IN_2_3_4 : { "diameter" : 0.499 * inch, "shoulderDiameter" : 0.6299 * inch, "shoulderWidth" : 0 * inch, "grooveDiameter" : 0.468 * inch, "grooveWidth" : 0.04 * inch, "ringDiameter" : 0.5645 * inch, "ringWidth" : 0.035 * inch, "flats" : 0.4375 * inch, "headDiameter" : 0.6299 * inch, "headWidth" : 0.3438 * inch, "span" : 2.2462 * inch, "top" : 2.4062 * inch, "nutWidth" : 0.377 * inch, "nutDepth" : 0.25 * inch, "holes" : [], "material" : "ALUMINUM", "url" : "https://wcproducts.com/products/wcp-1743", "name" : "2-3/4\" L x 1/2\" OD Stub Shaft (Aluminum, #10-32 Clearance)", "vendor" : "West Coast Products", "partNumber" : "WCP-1743" }
        },
        StubShaftDiameter.IN_3_8 : {
            StubShaftLength.IN_1_3_4 : { "diameter" : 0.374 * inch, "shoulderDiameter" : 0.4528 * inch, "shoulderWidth" : 0.0313 * inch, "grooveDiameter" : 0.352 * inch, "grooveWidth" : 0.03 * inch, "ringDiameter" : 0.4172 * inch, "ringWidth" : 0.025 * inch, "flats" : 0.3125 * inch, "headDiameter" : 0.6299 * inch, "headWidth" : 0.3438 * inch, "span" : 1.2462000000000002 * inch, "top" : 1.4062000000000001 * inch, "nutWidth" : 0.377 * inch, "nutDepth" : 0.25 * inch, "holes" : [], "material" : "ALUMINUM", "url" : "https://wcproducts.com/products/wcp-2502", "name" : "1-3/4\" L x 3/8\" OD Stub Shaft (Aluminum, #10-32 Clearance)", "vendor" : "West Coast Products", "partNumber" : "WCP-2502" },
            StubShaftLength.IN_2_1_4 : { "diameter" : 0.374 * inch, "shoulderDiameter" : 0.4528 * inch, "shoulderWidth" : 0.0313 * inch, "grooveDiameter" : 0.352 * inch, "grooveWidth" : 0.03 * inch, "ringDiameter" : 0.4172 * inch, "ringWidth" : 0.025 * inch, "flats" : 0.3125 * inch, "headDiameter" : 0.6299 * inch, "headWidth" : 0.3438 * inch, "span" : 1.7462000000000002 * inch, "top" : 1.9062000000000001 * inch, "nutWidth" : 0.377 * inch, "nutDepth" : 0.25 * inch, "holes" : [], "material" : "ALUMINUM", "url" : "https://wcproducts.com/products/wcp-2503", "name" : "2-1/4\" L x 3/8\" OD Stub Shaft (Aluminum, #10-32 Clearance)", "vendor" : "West Coast Products", "partNumber" : "WCP-2503" },
            StubShaftLength.IN_2_3_4 : { "diameter" : 0.374 * inch, "shoulderDiameter" : 0.4528 * inch, "shoulderWidth" : 0.0313 * inch, "grooveDiameter" : 0.352 * inch, "grooveWidth" : 0.03 * inch, "ringDiameter" : 0.4172 * inch, "ringWidth" : 0.025 * inch, "flats" : 0.3125 * inch, "headDiameter" : 0.6299 * inch, "headWidth" : 0.3438 * inch, "span" : 2.2462 * inch, "top" : 2.4062 * inch, "nutWidth" : 0.377 * inch, "nutDepth" : 0.25 * inch, "holes" : [], "material" : "ALUMINUM", "url" : "https://wcproducts.com/products/wcp-2504", "name" : "2-3/4\" L x 3/8\" OD Stub Shaft (Aluminum, #10-32 Clearance)", "vendor" : "West Coast Products", "partNumber" : "WCP-2504" }
        }
    }
};

/** The shaft adapters each vendor sells, by the adapter feature's parameters in order. */
export const SHAFT_ADAPTERS = {
    ShaftHardwareVendor.WCP : {
        AdapterBore.SPLINE_XS : {
            AdapterLength.IN_1 : { "outside" : 0.499 * inch, "roundedDiameter" : 13.75 * millimeter, "length" : 1 * inch, "holes" : [], "material" : "STEEL", "url" : "https://wcproducts.com/products/wcp-1118", "name" : "8mm SplineXS to 1/2\" Hex Adapter (1\" WD)", "vendor" : "West Coast Products", "partNumber" : "WCP-1118" }
        },
        AdapterBore.KEY_8MM : {
            AdapterLength.IN_1 : { "bore" : 8.04 * millimeter, "keyWidth" : 2 * millimeter, "keyHeight" : 5.02 * millimeter, "outside" : 0.501 * inch, "cornerRadius" : 0.02 * inch, "length" : 1 * inch, "holes" : [], "material" : "STEEL", "url" : "https://wcproducts.com/products/wcp-0794", "name" : "8mm Keyed to 1/2\" Hex Adapter (1\" WD)", "vendor" : "West Coast Products", "partNumber" : "WCP-0794" }
        },
        AdapterBore.HEX_3_8 : {
            AdapterLength.IN_1_2 : { "bore" : 0.376 * inch, "outside" : 0.501 * inch, "cornerRadius" : 0.02 * inch, "length" : 0.5 * inch, "holes" : [], "material" : "STEEL", "url" : "https://wcproducts.com/products/wcp-0063", "name" : "3/8\" Hex to 1/2\" Hex Adapter (1/2\" WD)", "vendor" : "West Coast Products", "partNumber" : "WCP-0063" }
        }
    },
    ShaftHardwareVendor.ANDYMARK : {
        AdapterBore.SPLINE_XS : {
            AdapterLength.IN_1_2 : { "outside" : 0.499 * inch, "roundedDiameter" : 13.75 * millimeter, "length" : 0.5 * inch, "holes" : [], "material" : "STEEL", "url" : "https://andymark.com/products/kraken-spline-1-2-in-hex-shaft-adapter", "name" : "8mm SplineXS to 1/2\" Hex Adapter (1/2\" WD)", "vendor" : "AndyMark", "partNumber" : "am-5687_short" },
            AdapterLength.IN_1 : { "outside" : 0.499 * inch, "roundedDiameter" : 13.75 * millimeter, "length" : 1 * inch, "holes" : [], "material" : "STEEL", "url" : "https://andymark.com/products/kraken-spline-1-2-in-hex-shaft-adapter", "name" : "8mm SplineXS to 1/2\" Hex Adapter (1\" WD)", "vendor" : "AndyMark", "partNumber" : "am-5687_long" }
        },
        AdapterBore.KEY_8MM : {
            AdapterLength.IN_1_2 : { "bore" : 8.04 * millimeter, "keyWidth" : 2 * millimeter, "keyHeight" : 5.02 * millimeter, "outside" : 0.499 * inch, "roundedDiameter" : 13.75 * millimeter, "length" : 0.5 * inch, "holes" : [], "material" : "STEEL", "url" : "https://andymark.com/products/8-mm-to-1-2-in-hex-shaft-adapter", "name" : "8mm Keyed to 1/2\" Hex Adapter (1/2\" WD)", "vendor" : "AndyMark", "partNumber" : "am-0588_short" },
            AdapterLength.IN_1 : { "bore" : 8.04 * millimeter, "keyWidth" : 2 * millimeter, "keyHeight" : 5.02 * millimeter, "outside" : 0.499 * inch, "roundedDiameter" : 13.75 * millimeter, "length" : 1 * inch, "holes" : [], "material" : "STEEL", "url" : "https://andymark.com/products/8-mm-to-1-2-in-hex-shaft-adapter", "name" : "8mm Keyed to 1/2\" Hex Adapter (1\" WD)", "vendor" : "AndyMark", "partNumber" : "am-0588_long" }
        },
        AdapterBore.FALCON : {
            AdapterLength.IN_1_2 : { "outside" : 0.499 * inch, "roundedDiameter" : 13.75 * millimeter, "length" : 0.5 * inch, "holes" : [], "material" : "STEEL", "url" : "https://andymark.com/products/falcon-500-spline-to-1-2-in-hex-shaft-adapter", "name" : "Falcon Spline to 1/2\" Hex Adapter (1/2\" WD)", "vendor" : "AndyMark", "partNumber" : "am-4187_short" },
            AdapterLength.IN_1 : { "outside" : 0.499 * inch, "roundedDiameter" : 13.75 * millimeter, "length" : 1 * inch, "holes" : [], "material" : "STEEL", "url" : "https://andymark.com/products/falcon-500-spline-to-1-2-in-hex-shaft-adapter", "name" : "Falcon Spline to 1/2\" Hex Adapter (1\" WD)", "vendor" : "AndyMark", "partNumber" : "am-4187" }
        },
        AdapterBore.HEX_3_8 : {
            AdapterLength.IN_1_2 : { "bore" : 0.376 * inch, "outside" : 0.499 * inch, "roundedDiameter" : 13.75 * millimeter, "length" : 0.5 * inch, "holes" : [], "material" : "STEEL", "url" : "https://andymark.com/products/0-500-in-hex-to-0-375-in-hex-adapter", "name" : "3/8\" Hex to 1/2\" Hex Adapter (1/2\" WD)", "vendor" : "AndyMark", "partNumber" : "am-3832_short" },
            AdapterLength.IN_1 : { "bore" : 0.376 * inch, "outside" : 0.499 * inch, "roundedDiameter" : 13.75 * millimeter, "length" : 1 * inch, "holes" : [], "material" : "STEEL", "url" : "https://andymark.com/products/0-500-in-hex-to-0-375-in-hex-adapter", "name" : "3/8\" Hex to 1/2\" Hex Adapter (1\" WD)", "vendor" : "AndyMark", "partNumber" : "am-3832_long" }
        }
    },
    ShaftHardwareVendor.REV : {
        AdapterBore.SPLINE_XS : {
            AdapterLength.MM_20 : { "outside" : 0.499 * inch, "roundedDiameter" : 13.75 * millimeter, "length" : 20 * millimeter, "holes" : [], "material" : "ALUMINUM", "url" : "https://www.revrobotics.com/rev-21-4484/", "name" : "8mm SplineXS to 1/2\" Hex Adapter (20mm WD)", "vendor" : "REV Robotics", "partNumber" : "REV-21-4484" }
        },
        AdapterBore.KEY_8MM : {
            AdapterLength.MM_20 : { "bore" : 8.04 * millimeter, "keyWidth" : 2 * millimeter, "keyHeight" : 5.02 * millimeter, "outside" : 0.499 * inch, "roundedDiameter" : 13.75 * millimeter, "length" : 20 * millimeter, "holes" : [], "material" : "ALUMINUM", "url" : "https://www.revrobotics.com/rev-21-1879/", "name" : "8mm Keyed to 1/2\" Hex Adapter (20mm WD)", "vendor" : "REV Robotics", "partNumber" : "REV-21-1879" }
        }
    },
    ShaftHardwareVendor.THRIFTYBOT : {
        AdapterBore.SPLINE_XS : {
            AdapterLength.IN_1 : { "outside" : 0.499 * inch, "roundedDiameter" : 13.75 * millimeter, "length" : 1 * inch, "holes" : [], "material" : "STAINLESS_STEEL", "url" : "https://www.thethriftybot.com/products/qty-4-kraken-spline-to-1-2-hex-adapter", "name" : "8mm SplineXS to 1/2\" Hex Adapter (1\" WD)", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0130" }
        },
        AdapterBore.KEY_8MM : {
            AdapterLength.IN_1 : { "bore" : 8.04 * millimeter, "keyWidth" : 2 * millimeter, "keyHeight" : 5.02 * millimeter, "outside" : 0.499 * inch, "roundedDiameter" : 13.75 * millimeter, "length" : 1 * inch, "holes" : [], "material" : "STAINLESS_STEEL", "url" : "https://www.thethriftybot.com/products/qty-4-8mm-to-1-2-hex-adapter", "name" : "8mm Keyed to 1/2\" Hex Adapter (1\" WD)", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0044" }
        },
        AdapterBore.FALCON : {
            AdapterLength.IN_1 : { "outside" : 0.499 * inch, "roundedDiameter" : 13.75 * millimeter, "length" : 1 * inch, "holes" : [], "material" : "STAINLESS_STEEL", "url" : "https://www.thethriftybot.com/products/qty-4-spline-to-1-2-hex-adapter", "name" : "Falcon Spline to 1/2\" Hex Adapter (1\" WD)", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0043" }
        },
        AdapterBore.HEX_7MM : {
            AdapterLength.IN_1 : { "bore" : 0.28 * inch, "outside" : 0.499 * inch, "roundedDiameter" : 13.75 * millimeter, "length" : 1 * inch, "holes" : [], "material" : "ALUMINUM", "url" : "https://www.thethriftybot.com/products/7mm-to-1-2-hex-aluminum-adapter", "name" : "7mm Hex to 1/2\" Hex Adapter (1\" WD)", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0439" }
        }
    },
    ShaftHardwareVendor.SWYFT : {
        AdapterBore.SPLINE_XS : {
            AdapterLength.IN_1 : { "outside" : 0.499 * inch, "roundedDiameter" : 13.75 * millimeter, "length" : 1 * inch, "holes" : [], "material" : "ALUMINUM", "url" : "https://swyftrobotics.com/motion/frc-axle-adapters", "name" : "8mm SplineXS to 1/2\" Hex Adapter (1\" WD)", "vendor" : "SWYFT Robotics", "partNumber" : "SR-AXLE-HEXtoSPLINE-0.5in-1in-AL6061" }
        }
    }
};

/** The 3D print inserts each vendor sells, by the insert feature's parameters in order. */
export const PRINT_INSERTS = {
    ShaftHardwareVendor.WCP : {
        PrintInsertBore.HEX_1_2 : { "bore" : 0.5035 * inch, "width" : 0.25 * inch, "profile" : WCP_HEX_ADAPTER_PROFILE, "holes" : [], "material" : "ALUMINUM", "url" : "https://wcproducts.com/products/wcp-1121", "name" : "1/2\" Hex 3D-Print Insert", "vendor" : "West Coast Products", "partNumber" : "WCP-1121" },
        PrintInsertBore.SPLINE_XS : { "width" : 0.25 * inch, "profile" : WCP_SPLINE_ADAPTER_PROFILE, "holes" : [], "material" : "ALUMINUM", "url" : "https://wcproducts.com/products/wcp-1021", "name" : "8mm SplineXS 3D-Print Insert", "vendor" : "West Coast Products", "partNumber" : "WCP-1021" }
    },
    ShaftHardwareVendor.ANDYMARK : {
        PrintInsertBore.HEX_1_2 : { "bore" : 0.5035 * inch, "bossDiameter" : 0.7 * inch, "width" : 0.25 * inch, "bossHeight" : 0.03 * inch, "profile" : ANDYMARK_HEX_INSERT_PROFILE, "holes" : [], "material" : "ALUMINUM", "url" : "https://andymark.com/products/bore-inserts-for-3d-printed-parts", "name" : "1/2\" Hex 3D-Print Insert", "vendor" : "AndyMark", "partNumber" : "am-5654" },
        PrintInsertBore.HEX_3_8 : { "bore" : 0.3785 * inch, "bossDiameter" : 0.53 * inch, "width" : 0.25 * inch, "bossHeight" : 0.03 * inch, "profile" : ANDYMARK_SMALL_INSERT_PROFILE, "holes" : [], "material" : "ALUMINUM", "url" : "https://andymark.com/products/bore-inserts-for-3d-printed-parts", "name" : "3/8\" Hex 3D-Print Insert", "vendor" : "AndyMark", "partNumber" : "am-5655" },
        PrintInsertBore.SPLINE_XS : { "bossDiameter" : 0.45 * inch, "width" : 0.25 * inch, "bossHeight" : 0.03 * inch, "profile" : ANDYMARK_SMALL_INSERT_PROFILE, "holes" : [], "material" : "ALUMINUM", "url" : "https://andymark.com/products/bore-inserts-for-3d-printed-parts", "name" : "8mm SplineXS 3D-Print Insert", "vendor" : "AndyMark", "partNumber" : "am-5657" },
        PrintInsertBore.KEY_8MM : { "bore" : 0.31751968503937006 * inch, "keyWidth" : 0.08188976377952757 * inch, "keyHeight" : 0.19163385826771656 * inch, "bossDiameter" : 0.51 * inch, "width" : 0.25 * inch, "bossHeight" : 0.03 * inch, "profile" : ANDYMARK_SMALL_INSERT_PROFILE, "holes" : [], "material" : "ALUMINUM", "url" : "https://andymark.com/products/bore-inserts-for-3d-printed-parts", "name" : "8mm Keyed 3D-Print Insert", "vendor" : "AndyMark", "partNumber" : "am-5656" }
    },
    ShaftHardwareVendor.THRIFTYBOT : {
        PrintInsertBore.HEX_1_2 : { "bore" : 0.5035 * inch, "width" : 0.25 * inch, "profile" : TTB_HEX_INSERT_PROFILE, "holes" : [], "material" : "ALUMINUM", "url" : "https://www.thethriftybot.com/products/qty-5-aluminum-insert-for-3d-printed-parts", "name" : "1/2\" Hex 3D-Print Insert", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0034" },
        PrintInsertBore.HEX_3_8 : { "bore" : 0.3785 * inch, "width" : 0.25 * inch, "profile" : TTB_HEX_3_8_INSERT_PROFILE, "holes" : [], "material" : "ALUMINUM", "url" : "https://www.thethriftybot.com/products/3-8-hex-3d-print-insert", "name" : "3/8\" Hex 3D-Print Insert", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0438" },
        PrintInsertBore.HEX_7MM : { "bore" : 0.28 * inch, "width" : 0.25 * inch, "profile" : TTB_HEX_7MM_INSERT_PROFILE, "holes" : [], "material" : "ALUMINUM", "url" : "https://www.thethriftybot.com/products/7mm-hex-3d-print-insert", "name" : "7mm Hex 3D-Print Insert", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0437" },
        PrintInsertBore.SPLINE_XS : { "width" : 0.25 * inch, "profile" : WCP_SPLINE_ADAPTER_PROFILE, "holes" : [], "material" : "ALUMINUM", "url" : "https://www.thethriftybot.com/products/spline-xs-3d-print-insert", "name" : "8mm SplineXS 3D-Print Insert", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0356" }
    },
    ShaftHardwareVendor.SWYFT : {
        PrintInsertBore.HEX_1_2 : { "bore" : 0.5035 * inch, "width" : 0.25 * inch, "profile" : SWYFT_HEX_ADAPTER_PROFILE, "holes" : [], "material" : "ALUMINUM", "url" : "https://swyftrobotics.com/motion/frc-axle-adapters", "name" : "1/2\" Hex 3D-Print Insert", "vendor" : "SWYFT Robotics", "partNumber" : "SR-HEXto3DPRINT-01" }
    },
    ShaftHardwareVendor.LAI : {
        PrintInsertBore.HEX_1_2 : { "bore" : 0.5035 * inch, "width" : 0.25 * inch, "profile" : LAST_ANVIL_HEX_INSERT_PROFILE, "holes" : [], "material" : "ALUMINUM", "url" : "https://lastanvil.com/products/3dp-hex-inserts", "name" : "1/2\" Hex 3D-Print Insert", "vendor" : "Last Anvil Innovations", "partNumber" : "260161" },
        PrintInsertBore.HEX_3_8 : { "bore" : 0.3785 * inch, "width" : 0.25 * inch, "profile" : LAST_ANVIL_HEX_3_8_INSERT_PROFILE, "holes" : [], "material" : "ALUMINUM", "url" : "https://lastanvil.com/products/3dp-hex-inserts", "name" : "3/8\" Hex 3D-Print Insert", "vendor" : "Last Anvil Innovations", "partNumber" : "260160" }
    }
};

/** The shaft collars each vendor sells, by the collar feature's parameters in order. */
export const SHAFT_COLLARS = {
    ShaftHardwareVendor.WCP : {
        CollarBore.HEX_1_2 : {
            CollarOutside.OD_1 : {
                CollarType.ONE_PIECE : { "outside" : 1 * inch, "width" : 0.25 * inch, "gap" : 0.0394 * inch, "gapEnd" : 0.375 * inch, "bore" : 0.51 * inch, "chamfer" : 0.02 * inch, "screwSpacing" : 0.754 * inch, "screwDiameter" : 0.112 * inch, "screwHeadDiameter" : 0.1875 * inch, "screwHeadEnd" : 0.212 * inch, "screwKey" : 0.09375 * inch, "screwEnd" : 0.275 * inch, "screwHoleDiameter" : 0.089 * inch, "holes" : [], "material" : "ALUMINUM", "mass" : 6.2 * gram, "url" : "https://wcproducts.com/products/wcp-0799", "name" : "1/2\" Hex Clamping Shaft Collar", "vendor" : "West Coast Products", "partNumber" : "WCP-0799" },
                CollarType.SPLIT : { "outside" : 1 * inch, "width" : 0.25 * inch, "gap" : 0.0394 * inch, "bore" : 0.51 * inch, "chamfer" : 0.02 * inch, "screwSpacing" : 0.754 * inch, "screwDiameter" : 0.112 * inch, "screwHeadDiameter" : 0.1875 * inch, "screwHeadEnd" : 0.212 * inch, "screwKey" : 0.09375 * inch, "screwEnd" : 0.275 * inch, "screwHoleDiameter" : 0.089 * inch, "holes" : [], "material" : "ALUMINUM", "mass" : 6.8 * gram, "url" : "https://wcproducts.com/products/wcp-0071", "name" : "1/2\" Hex Clamping Shaft Collar (Split)", "vendor" : "West Coast Products", "partNumber" : "WCP-0071" }
            },
            CollarOutside.OD_1_1_8 : {
                CollarType.SPLIT : { "outside" : 1.125 * inch, "width" : 0.375 * inch, "gap" : 0.0394 * inch, "bore" : 0.51 * inch, "bossDiameter" : 0.7874 * inch, "bossHeight" : 0.0075 * inch, "chamfer" : 0.02 * inch, "screwSpacing" : 0.816 * inch, "screwDiameter" : 0.164 * inch, "screwHeadDiameter" : 0.275 * inch, "screwHeadEnd" : 0.262 * inch, "screwKey" : 0.140625 * inch, "screwEnd" : 0.277 * inch, "screwHoleDiameter" : 0.136 * inch, "holes" : [], "material" : "ALUMINUM", "mass" : 13.6 * gram, "url" : "https://wcproducts.com/products/wcp-0800", "name" : "1/2\" Hex Clamping Shaft Collar (High Strength, Split)", "vendor" : "West Coast Products", "partNumber" : "WCP-0800" },
                CollarType.BALANCED : { "outside" : 1.125 * inch, "width" : 0.375 * inch, "gap" : 0.0394 * inch, "bore" : 0.51 * inch, "bossDiameter" : 0.7874 * inch, "bossHeight" : 0.0075 * inch, "chamfer" : 0.02 * inch, "screwSpacing" : 0.816 * inch, "screwDiameter" : 0.164 * inch, "screwHeadDiameter" : 0.275 * inch, "screwHeadEnd" : 0.262 * inch, "screwKey" : 0.140625 * inch, "screwEnd" : 0.277 * inch, "screwHoleDiameter" : 0.136 * inch, "holes" : [], "material" : "ALUMINUM", "mass" : 13.6 * gram, "url" : "https://wcproducts.com/products/wcp-0324", "name" : "1/2\" Hex Clamping Shaft Collar (High Strength, Split, Balanced)", "vendor" : "West Coast Products", "partNumber" : "WCP-0324" }
            }
        },
        CollarBore.HEX_3_8 : {
            CollarOutside.OD_7_8 : {
                CollarType.ONE_PIECE : { "outside" : 0.875 * inch, "width" : 0.25 * inch, "gap" : 0.0394 * inch, "gapEnd" : 0.3125 * inch, "bore" : 0.385 * inch, "chamfer" : 0.02 * inch, "screwSpacing" : 0.628 * inch, "screwDiameter" : 0.112 * inch, "screwHeadDiameter" : 0.1875 * inch, "screwHeadEnd" : 0.212 * inch, "screwKey" : 0.09375 * inch, "screwEnd" : 0.275 * inch, "screwHoleDiameter" : 0.089 * inch, "holes" : [], "material" : "ALUMINUM", "mass" : 5.3 * gram, "url" : "https://wcproducts.com/products/wcp-0797", "name" : "3/8\" Hex Clamping Shaft Collar", "vendor" : "West Coast Products", "partNumber" : "WCP-0797" }
            }
        },
        CollarBore.ROUND_1_2 : {
            CollarOutside.OD_1 : {
                CollarType.ONE_PIECE : { "outside" : 1 * inch, "width" : 0.25 * inch, "gap" : 0.0394 * inch, "gapEnd" : 0.375 * inch, "bore" : 0.51 * inch, "chamfer" : 0.02 * inch, "screwSpacing" : 0.754 * inch, "screwDiameter" : 0.112 * inch, "screwHeadDiameter" : 0.1875 * inch, "screwHeadEnd" : 0.212 * inch, "screwKey" : 0.09375 * inch, "screwEnd" : 0.275 * inch, "screwHoleDiameter" : 0.089 * inch, "holes" : [], "material" : "ALUMINUM", "mass" : 6.4 * gram, "url" : "https://wcproducts.com/products/wcp-0798", "name" : "1/2\" Round Clamping Shaft Collar", "vendor" : "West Coast Products", "partNumber" : "WCP-0798" }
            }
        },
        CollarBore.ROUND_3_8 : {
            CollarOutside.OD_7_8 : {
                CollarType.ONE_PIECE : { "outside" : 0.875 * inch, "width" : 0.25 * inch, "gap" : 0.0394 * inch, "gapEnd" : 0.3125 * inch, "bore" : 0.385 * inch, "chamfer" : 0.02 * inch, "screwSpacing" : 0.628 * inch, "screwDiameter" : 0.112 * inch, "screwHeadDiameter" : 0.1875 * inch, "screwHeadEnd" : 0.212 * inch, "screwKey" : 0.09375 * inch, "screwEnd" : 0.275 * inch, "screwHoleDiameter" : 0.089 * inch, "holes" : [], "material" : "ALUMINUM", "mass" : 5.4 * gram, "url" : "https://wcproducts.com/products/wcp-0796", "name" : "3/8\" Round Clamping Shaft Collar", "vendor" : "West Coast Products", "partNumber" : "WCP-0796" }
            }
        },
        CollarBore.ROUND_8MM : {
            CollarOutside.OD_0_709 : {
                CollarType.ONE_PIECE : { "outside" : 0.7087 * inch, "width" : 0.25 * inch, "gap" : 0.0394 * inch, "gapEnd" : 0.2687 * inch, "bore" : 0.3248 * inch, "chamfer" : 0.02 * inch, "screwSpacing" : 0.46 * inch, "screwDiameter" : 0.112 * inch, "screwHeadDiameter" : 0.1875 * inch, "screwHeadEnd" : 0.192 * inch, "screwKey" : 0.09375 * inch, "screwEnd" : 0.17 * inch, "screwHoleDiameter" : 0.089 * inch, "holes" : [], "material" : "ALUMINUM", "mass" : 3.6 * gram, "url" : "https://wcproducts.com/products/wcp-0795", "name" : "8mm Round Clamping Shaft Collar", "vendor" : "West Coast Products", "partNumber" : "WCP-0795" }
            }
        },
        CollarBore.SPLINE_XS : {
            CollarOutside.OD_0_709 : {
                CollarType.SPLIT : { "outside" : 0.7087 * inch, "width" : 0.25 * inch, "gap" : 0.06 * inch, "bossDiameter" : 0.4342 * inch, "bossHeight" : 0.0075 * inch, "chamfer" : 0.02 * inch, "screwSpacing" : 0.456 * inch, "screwDiameter" : 0.112 * inch, "screwHeadDiameter" : 0.1875 * inch, "screwHeadEnd" : 0.192 * inch, "screwKey" : 0.09375 * inch, "screwEnd" : 0.17 * inch, "screwHoleDiameter" : 0.089 * inch, "holes" : [], "material" : "ALUMINUM", "mass" : 3.7 * gram, "url" : "https://wcproducts.com/products/wcp-1125", "name" : "8mm SplineXS Clamping Shaft Collar (Split)", "vendor" : "West Coast Products", "partNumber" : "WCP-1125" }
            }
        },
        CollarBore.HXL : {
            CollarOutside.OD_2 : {
                CollarType.SPLIT : { "outside" : 2 * inch, "width" : 0.5 * inch, "gap" : 0.063 * inch, "screwSpacing" : 1.5 * inch, "screwDiameter" : 0.19 * inch, "screwHeadDiameter" : 0.33 * inch, "screwHeadEnd" : 0.44 * inch, "screwKey" : 0.15625 * inch, "screwEnd" : 0.35 * inch, "screwHoleDiameter" : 0.159 * inch, "counterboreDiameter" : 0.196 * inch, "counterboreDepth" : 0.063 * inch, "holes" : [{ "circle" : 1.5 * inch, "angles" : [90, 270], "tapped" : true }], "material" : "ALUMINUM", "url" : "https://wcproducts.com/products/wcp-2207", "name" : "HXL Bore x 2\" OD Clamping Shaft Collar (Split)", "vendor" : "West Coast Products", "partNumber" : "WCP-2207" }
            },
            CollarOutside.OD_2_1_2 : {
                CollarType.SPLIT : { "outside" : 2.5 * inch, "width" : 0.5 * inch, "gap" : 0.063 * inch, "screwSpacing" : 2 * inch, "screwDiameter" : 0.19 * inch, "screwHeadDiameter" : 0.33 * inch, "screwHeadEnd" : 0.44 * inch, "screwKey" : 0.15625 * inch, "screwEnd" : 0.35 * inch, "screwHoleDiameter" : 0.159 * inch, "counterboreDiameter" : 0.196 * inch, "counterboreDepth" : 0.063 * inch, "holes" : [{ "circle" : 2 * inch, "angles" : [60, 90, 120, 240, 270, 300], "tapped" : true }], "material" : "ALUMINUM", "url" : "https://wcproducts.com/products/wcp-2208", "name" : "HXL Bore x 2-1/2\" OD Clamping Shaft Collar (Split)", "vendor" : "West Coast Products", "partNumber" : "WCP-2208" }
            }
        }
    },
    ShaftHardwareVendor.ANDYMARK : {
        CollarBore.HEX_1_2 : {
            CollarOutside.OD_1_1_4 : {
                CollarType.ONE_PIECE : { "outside" : 1.25 * inch, "width" : 0.5 * inch, "gap" : 0.067 * inch, "gapEnd" : 0.4375 * inch, "bore" : 0.51 * inch, "bossDiameter" : 0.75 * inch, "bossHeight" : 0.03 * inch, "chamfer" : 0.03 * inch, "screwSpacing" : 0.875 * inch, "screwDiameter" : 0.19 * inch, "screwHeadDiameter" : 0.33 * inch, "screwHeadEnd" : 0.349 * inch, "screwKey" : 0.15625 * inch, "screwEnd" : 0.341 * inch, "screwHoleDiameter" : 0.159 * inch, "holes" : [], "silver" : true, "material" : "ALUMINUM", "mass" : 21.1 * gram, "url" : "https://andymark.com/products/1-2-in-hex-collar-clamps", "name" : "1/2\" Hex Clamping Shaft Collar (Heavy Duty)", "vendor" : "AndyMark", "partNumber" : "am-1526" },
                CollarType.SPLIT : { "outside" : 1.25 * inch, "width" : 0.5 * inch, "gap" : 0.08 * inch, "bore" : 0.51 * inch, "bossDiameter" : 0.75 * inch, "bossHeight" : 0.03 * inch, "chamfer" : 0.03 * inch, "screwSpacing" : 0.875 * inch, "screwDiameter" : 0.19 * inch, "screwHeadDiameter" : 0.33 * inch, "screwHeadEnd" : 0.349 * inch, "screwKey" : 0.15625 * inch, "screwEnd" : 0.341 * inch, "screwHoleDiameter" : 0.159 * inch, "holes" : [], "silver" : true, "material" : "ALUMINUM", "mass" : 22.5 * gram, "url" : "https://andymark.com/products/1-2-in-hex-collar-clamps", "name" : "1/2\" Hex Clamping Shaft Collar (Heavy Duty, Split)", "vendor" : "AndyMark", "partNumber" : "am-1634" }
            },
            CollarOutside.OD_1 : {
                CollarType.ONE_PIECE : { "outside" : 1 * inch, "width" : 0.25 * inch, "gap" : 0.08 * inch, "gapEnd" : 0.31 * inch, "bore" : 0.51 * inch, "bossDiameter" : 0.75 * inch, "bossHeight" : 0.015 * inch, "chamfer" : 0.015 * inch, "screwSpacing" : 0.77 * inch, "screwDiameter" : 0.112 * inch, "screwHeadDiameter" : 0.19 * inch, "screwHeadEnd" : 0.227 * inch, "screwKey" : 0.09375 * inch, "screwEnd" : 0.26 * inch, "screwHoleDiameter" : 0.089 * inch, "holes" : [], "silver" : true, "material" : "ALUMINUM", "mass" : 5.7 * gram, "url" : "https://andymark.com/products/1-2-in-hex-collar-clamps", "name" : "1/2\" Hex Clamping Shaft Collar (Thin)", "vendor" : "AndyMark", "partNumber" : "am-1635" },
                CollarType.SPLIT : { "outside" : 1 * inch, "width" : 0.25 * inch, "gap" : 0.08 * inch, "bore" : 0.51 * inch, "bossDiameter" : 0.75 * inch, "bossHeight" : 0.015 * inch, "chamfer" : 0.015 * inch, "screwSpacing" : 0.77 * inch, "screwDiameter" : 0.112 * inch, "screwHeadDiameter" : 0.19 * inch, "screwHeadEnd" : 0.227 * inch, "screwKey" : 0.09375 * inch, "screwEnd" : 0.26 * inch, "screwHoleDiameter" : 0.089 * inch, "holes" : [], "silver" : true, "material" : "ALUMINUM", "mass" : 5.9 * gram, "url" : "https://andymark.com/products/1-2-in-hex-collar-clamps", "name" : "1/2\" Hex Clamping Shaft Collar (Thin, Split)", "vendor" : "AndyMark", "partNumber" : "am-1636" }
            }
        },
        CollarBore.HEX_3_8 : {
            CollarOutside.OD_1 : {
                CollarType.ONE_PIECE : { "outside" : 1 * inch, "width" : 0.5 * inch, "gap" : 0.08 * inch, "gapEnd" : 0.33 * inch, "bore" : 0.385 * inch, "bossDiameter" : 0.525 * inch, "bossHeight" : 0.03 * inch, "chamfer" : 0.03 * inch, "screwSpacing" : 0.698 * inch, "screwDiameter" : 0.19 * inch, "screwHeadDiameter" : 0.33 * inch, "screwHeadEnd" : 0.354 * inch, "screwKey" : 0.15625 * inch, "screwEnd" : 0.336 * inch, "screwHoleDiameter" : 0.159 * inch, "holes" : [], "silver" : true, "material" : "ALUMINUM", "mass" : 14.6 * gram, "url" : "https://andymark.com/products/3-8-in-hex-collar-clamps", "name" : "3/8\" Hex Clamping Shaft Collar (Heavy Duty)", "vendor" : "AndyMark", "partNumber" : "am-1637" },
                CollarType.SPLIT : { "outside" : 1 * inch, "width" : 0.5 * inch, "gap" : 0.08 * inch, "bore" : 0.385 * inch, "bossDiameter" : 0.525 * inch, "bossHeight" : 0.03 * inch, "chamfer" : 0.03 * inch, "screwSpacing" : 0.698 * inch, "screwDiameter" : 0.19 * inch, "screwHeadDiameter" : 0.33 * inch, "screwHeadEnd" : 0.354 * inch, "screwKey" : 0.15625 * inch, "screwEnd" : 0.336 * inch, "screwHoleDiameter" : 0.159 * inch, "holes" : [], "silver" : true, "material" : "ALUMINUM", "mass" : 16.6 * gram, "url" : "https://andymark.com/products/3-8-in-hex-collar-clamps", "name" : "3/8\" Hex Clamping Shaft Collar (Heavy Duty, Split)", "vendor" : "AndyMark", "partNumber" : "am-1638" }
            },
            CollarOutside.OD_22MM : {
                CollarType.ONE_PIECE : { "outside" : 22 * millimeter, "width" : 0.25 * inch, "gap" : 0.08 * inch, "gapEnd" : 0.243 * inch, "bore" : 0.385 * inch, "bossDiameter" : 0.525 * inch, "bossHeight" : 0.015 * inch, "chamfer" : 0.015 * inch, "screwSpacing" : 0.63 * inch, "screwDiameter" : 0.112 * inch, "screwHeadDiameter" : 0.19 * inch, "screwHeadEnd" : 0.226 * inch, "screwKey" : 0.09375 * inch, "screwEnd" : 0.261 * inch, "screwHoleDiameter" : 0.089 * inch, "holes" : [], "silver" : true, "material" : "ALUMINUM", "mass" : 4.7 * gram, "url" : "https://andymark.com/products/3-8-in-hex-collar-clamps", "name" : "3/8\" Hex Clamping Shaft Collar (Thin)", "vendor" : "AndyMark", "partNumber" : "am-1639" },
                CollarType.SPLIT : { "outside" : 22 * millimeter, "width" : 0.25 * inch, "gap" : 0.08 * inch, "bore" : 0.385 * inch, "bossDiameter" : 0.525 * inch, "bossHeight" : 0.015 * inch, "chamfer" : 0.015 * inch, "screwSpacing" : 0.63 * inch, "screwDiameter" : 0.112 * inch, "screwHeadDiameter" : 0.19 * inch, "screwHeadEnd" : 0.226 * inch, "screwKey" : 0.09375 * inch, "screwEnd" : 0.261 * inch, "screwHoleDiameter" : 0.089 * inch, "holes" : [], "silver" : true, "material" : "ALUMINUM", "mass" : 4.9 * gram, "url" : "https://andymark.com/products/3-8-in-hex-collar-clamps", "name" : "3/8\" Hex Clamping Shaft Collar (Thin, Split)", "vendor" : "AndyMark", "partNumber" : "am-1640" }
            }
        },
        CollarBore.ROUND_1_2 : {
            CollarOutside.OD_1_1_4 : {
                CollarType.ONE_PIECE : { "outside" : 1.25 * inch, "width" : 0.5 * inch, "gap" : 0.08 * inch, "gapEnd" : 0.4375 * inch, "bore" : 0.51 * inch, "bossDiameter" : 0.75 * inch, "bossHeight" : 0.03 * inch, "chamfer" : 0.03 * inch, "screwSpacing" : 0.875 * inch, "screwDiameter" : 0.19 * inch, "screwHeadDiameter" : 0.33 * inch, "screwHeadEnd" : 0.355 * inch, "screwKey" : 0.15625 * inch, "screwEnd" : 0.335 * inch, "screwHoleDiameter" : 0.159 * inch, "holes" : [], "silver" : true, "material" : "ALUMINUM", "mass" : 21.4 * gram, "url" : "https://andymark.com/products/1-2-in-round-collar-clamps", "name" : "1/2\" Round Clamping Shaft Collar (Heavy Duty)", "vendor" : "AndyMark", "partNumber" : "am-1641" },
                CollarType.SPLIT : { "outside" : 1.25 * inch, "width" : 0.5 * inch, "gap" : 0.08 * inch, "bore" : 0.51 * inch, "bossDiameter" : 0.75 * inch, "bossHeight" : 0.03 * inch, "chamfer" : 0.03 * inch, "screwSpacing" : 0.875 * inch, "screwDiameter" : 0.19 * inch, "screwHeadDiameter" : 0.33 * inch, "screwHeadEnd" : 0.355 * inch, "screwKey" : 0.15625 * inch, "screwEnd" : 0.335 * inch, "screwHoleDiameter" : 0.159 * inch, "holes" : [], "silver" : true, "material" : "ALUMINUM", "mass" : 22.9 * gram, "url" : "https://andymark.com/products/1-2-in-round-collar-clamps", "name" : "1/2\" Round Clamping Shaft Collar (Heavy Duty, Split)", "vendor" : "AndyMark", "partNumber" : "am-1642" }
            },
            CollarOutside.OD_1 : {
                CollarType.ONE_PIECE : { "outside" : 1 * inch, "width" : 0.25 * inch, "gap" : 0.08 * inch, "gapEnd" : 0.3125 * inch, "bore" : 0.51 * inch, "bossDiameter" : 0.75 * inch, "bossHeight" : 0.015 * inch, "chamfer" : 0.015 * inch, "screwSpacing" : 0.75 * inch, "screwDiameter" : 0.112 * inch, "screwHeadDiameter" : 0.19 * inch, "screwHeadEnd" : 0.277 * inch, "screwKey" : 0.09375 * inch, "screwEnd" : 0.21 * inch, "screwHoleDiameter" : 0.089 * inch, "holes" : [], "silver" : true, "material" : "ALUMINUM", "mass" : 6 * gram, "url" : "https://andymark.com/products/1-2-in-round-collar-clamps", "name" : "1/2\" Round Clamping Shaft Collar (Thin)", "vendor" : "AndyMark", "partNumber" : "am-1643" },
                CollarType.SPLIT : { "outside" : 1 * inch, "width" : 0.25 * inch, "gap" : 0.08 * inch, "bore" : 0.51 * inch, "bossDiameter" : 0.75 * inch, "bossHeight" : 0.015 * inch, "chamfer" : 0.015 * inch, "screwSpacing" : 0.75 * inch, "screwDiameter" : 0.112 * inch, "screwHeadDiameter" : 0.19 * inch, "screwHeadEnd" : 0.277 * inch, "screwKey" : 0.09375 * inch, "screwEnd" : 0.21 * inch, "screwHoleDiameter" : 0.089 * inch, "holes" : [], "silver" : true, "material" : "ALUMINUM", "mass" : 6.2 * gram, "url" : "https://andymark.com/products/1-2-in-round-collar-clamps", "name" : "1/2\" Round Clamping Shaft Collar (Thin, Split)", "vendor" : "AndyMark", "partNumber" : "am-1644" }
            }
        }
    },
    ShaftHardwareVendor.REV : {
        CollarBore.HEX_1_2 : {
            CollarOutside.OD_1_3_8 : {
                CollarType.ONE_PIECE : { "outside" : 1.375 * inch, "width" : 0.5 * inch, "gap" : 0.08 * inch, "gapEnd" : 0.53 * inch, "bore" : 0.5 * inch, "screwSpacing" : 0.9 * inch, "screwDiameter" : 0.19 * inch, "screwHeadDiameter" : 0.3126 * inch, "screwHeadEnd" : 0.315 * inch, "screwKey" : 0.15625 * inch, "screwEnd" : 0.375 * inch, "screwHoleDiameter" : 0.159 * inch, "webWidth" : 0.078 * inch, "hubDiameter" : 0.72 * inch, "screwBossDiameter" : 0.4376 * inch, "screwBossTop" : 0.315 * inch, "screwBossBottom" : 0.331 * inch, "blockEnd" : 0.68 * inch, "blockHeight" : 0.264 * inch, "blockWidth" : 0.438 * inch, "holes" : [], "material" : "NYLON", "mass" : 8.6 * gram, "url" : "https://www.revrobotics.com/Shaft-Collars-0.5in-Hex-Bore/", "name" : "1/2\" Hex Clamping Shaft Collar", "vendor" : "REV Robotics", "partNumber" : "REV-21-1911" },
                CollarType.SPLIT : { "outside" : 1.375 * inch, "width" : 0.5 * inch, "gap" : 0.08 * inch, "bore" : 0.5 * inch, "screwSpacing" : 0.9 * inch, "screwDiameter" : 0.19 * inch, "screwHeadDiameter" : 0.3126 * inch, "screwHeadEnd" : 0.315 * inch, "screwKey" : 0.15625 * inch, "screwEnd" : 0.375 * inch, "screwHoleDiameter" : 0.159 * inch, "webWidth" : 0.078 * inch, "hubDiameter" : 0.72 * inch, "screwBossDiameter" : 0.4376 * inch, "screwBossTop" : 0.315 * inch, "screwBossBottom" : 0.331 * inch, "holes" : [], "material" : "NYLON", "mass" : 11.8 * gram, "url" : "https://www.revrobotics.com/Shaft-Collars-0.5in-Hex-Bore/", "name" : "1/2\" Hex Clamping Shaft Collar (Split)", "vendor" : "REV Robotics", "partNumber" : "REV-21-1912" }
            },
            CollarOutside.OD_1_1 : {
                CollarType.ONE_PIECE : { "outside" : 1.1 * inch, "width" : 0.25 * inch, "gap" : 0.0625 * inch, "gapEnd" : 0.37 * inch, "bore" : 0.5 * inch, "bossDiameter" : 0.75 * inch, "bossHeight" : 0.025 * inch, "screwSpacing" : 0.72 * inch, "screwDiameter" : 0.11811023622047245 * inch, "screwHeadDiameter" : 0.236 * inch, "screwHeadEnd" : 0.2791 * inch, "screwKey" : 0.0984251968503937 * inch, "screwEnd" : 0.3114 * inch, "screwHoleDiameter" : 0.0984251968503937 * inch, "holes" : [], "material" : "ALUMINUM", "mass" : 7 * gram, "url" : "https://www.revrobotics.com/Shaft-Collars-0.5in-Hex-Bore/", "name" : "1/2\" Hex Clamping Shaft Collar (Narrow)", "vendor" : "REV Robotics", "partNumber" : "REV-21-2900" }
            }
        },
        CollarBore.MAX_SPLINE : {
            CollarOutside.OD_2_5_8 : {
                CollarType.SPLIT : { "outside" : 2.625 * inch, "width" : 0.5 * inch, "gap" : 0.125 * inch, "chamfer" : 0.06 * inch, "screwSpacing" : 1.875 * inch, "screwDiameter" : 0.19 * inch, "screwHeadDiameter" : 0.332 * inch, "screwHeadEnd" : 0.3775 * inch, "screwKey" : 0.15625 * inch, "screwEnd" : 0.4375 * inch, "screwHoleDiameter" : 0.159 * inch, "holes" : [{ "circle" : 2 * inch, "angles" : [90, 270], "tapped" : false }, { "circle" : 2.23606797749979 * inch, "angles" : [63.435, 116.565, 243.435, 296.565], "tapped" : false }], "material" : "ALUMINUM", "mass" : 82.2 * gram, "url" : "https://www.revrobotics.com/ION-MAXSpline-Shaft-Collars", "name" : "MAXSpline Clamping Shaft Collar (Split)", "vendor" : "REV Robotics", "partNumber" : "REV-21-2581" }
            },
            CollarOutside.OD_1_7_8 : {
                CollarType.SPLIT : { "outside" : 1.875 * inch, "width" : 0.25 * inch, "gap" : 0.0625 * inch, "bossDiameter" : 1.51 * inch, "bossHeight" : 0.031 * inch, "screwSpacing" : 1.556 * inch, "screwDiameter" : 0.11811023622047245 * inch, "screwHeadDiameter" : 0.226 * inch, "screwHeadEnd" : 0.3071 * inch, "screwKey" : 0.0984251968503937 * inch, "screwEnd" : 0.2047 * inch, "screwHoleDiameter" : 0.0984251968503937 * inch, "holes" : [], "material" : "ALUMINUM", "mass" : 14.7 * gram, "url" : "https://www.revrobotics.com/ION-MAXSpline-Shaft-Collars", "name" : "MAXSpline Clamping Shaft Collar (Narrow, Split)", "vendor" : "REV Robotics", "partNumber" : "REV-21-3476" }
            }
        }
    },
    ShaftHardwareVendor.THRIFTYBOT : {
        CollarBore.HEX_1_2 : {
            CollarOutside.OD_1_1_8 : {
                CollarType.SPLIT : { "outside" : 1.125 * inch, "width" : 0.406 * inch, "gap" : 0.0625 * inch, "bore" : 0.5 * inch, "chamfer" : 0.02 * inch, "screwSpacing" : 0.812 * inch, "screwDiameter" : 0.164 * inch, "screwHeadDiameter" : 0.2812 * inch, "screwHeadEnd" : 0.33 * inch, "screwKey" : 0.140625 * inch, "screwEnd" : 0.334 * inch, "screwHoleDiameter" : 0.136 * inch, "holes" : [], "boreTurned" : true, "material" : "ALUMINUM", "mass" : 14.9 * gram, "url" : "https://www.thethriftybot.com/products/qty-5-aluminum-1-2-inch-hex-bore-split-clamping-collar", "name" : "1/2\" Hex Clamping Shaft Collar (Split)", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0002" },
                CollarType.BALANCED : { "outside" : 1.125 * inch, "width" : 0.406 * inch, "gap" : 0.0625 * inch, "bore" : 0.5 * inch, "chamfer" : 0.02 * inch, "screwSpacing" : 0.812 * inch, "screwDiameter" : 0.164 * inch, "screwHeadDiameter" : 0.2812 * inch, "screwHeadEnd" : 0.33 * inch, "screwKey" : 0.140625 * inch, "screwEnd" : 0.334 * inch, "screwHoleDiameter" : 0.136 * inch, "holes" : [], "boreTurned" : true, "material" : "ALUMINUM", "mass" : 14.9 * gram, "url" : "https://www.thethriftybot.com/products/qty-5-balanced-1-2-inch-hex-bore-split-clamping-collar", "name" : "1/2\" Hex Clamping Shaft Collar (Split, Balanced)", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0013" }
            }
        }
    },
    ShaftHardwareVendor.SWYFT : {
        CollarBore.HEX_1_2 : {
            CollarOutside.OD_1_3_8 : {
                CollarType.BALANCED : { "outside" : 1.378 * inch, "width" : 0.4 * inch, "gap" : 0.04 * inch, "bore" : 0.51 * inch, "screwSpacing" : 0.938 * inch, "screwDiameter" : 0.19 * inch, "screwHeadDiameter" : 0.34 * inch, "screwHeadEnd" : 0.3 * inch, "screwKey" : 0.15625 * inch, "screwEnd" : 0.39 * inch, "screwHoleDiameter" : 0.159 * inch, "holes" : [{ "circle" : 1 * inch, "angles" : [90, 270], "tapped" : true }, { "circle" : 1.118033988749895 * inch, "angles" : [63.435, 116.565, 243.435, 296.565], "tapped" : true }], "boreTurned" : true, "material" : "ALUMINUM", "mass" : 22.4 * gram, "url" : "https://swyftrobotics.com/structure/shaft-collars", "name" : "1/2\" Hex Clamping Shaft Collar (High Strength, Split, Balanced)", "vendor" : "SWYFT Robotics", "partNumber" : "SR-HUB-01" }
            },
            CollarOutside.OD_0_84 : {
                CollarType.ONE_PIECE : { "outside" : 0.8412 * inch, "width" : 0.2362204724409449 * inch, "gap" : 0.04 * inch, "gapEnd" : 0.3025 * inch, "bore" : 0.505 * inch, "screwSpacing" : 0.755 * inch, "screwDiameter" : 0.11811023622047245 * inch, "screwHeadDiameter" : 0.22637795275590553 * inch, "screwHeadEnd" : 0.335 * inch, "screwKey" : 0.0984251968503937 * inch, "screwEnd" : 0.0981 * inch, "screwHoleDiameter" : 0.0984251968503937 * inch, "screwHeadOutside" : 0.21653543307086615 * inch, "earStart" : 0.307 * inch, "earHeight" : 0.592 * inch, "earEnd" : 0.4907 * inch, "earEndHeight" : 0.42 * inch, "holes" : [], "boreTurned" : true, "material" : "ALUMINUM", "mass" : 4.7 * gram, "url" : "https://swyftrobotics.com/structure/shaft-collars", "name" : "1/2\" Hex Clamping Shaft Collar (Ultra Light)", "vendor" : "SWYFT Robotics", "partNumber" : "SR-HUB-03" }
            }
        },
        CollarBore.HEX_3_8 : {
            CollarOutside.OD_0_87 : {
                CollarType.ONE_PIECE : { "outside" : 0.87 * inch, "width" : 0.34 * inch, "gap" : 0.09 * inch, "gapEnd" : 0.295 * inch, "bore" : 0.375 * inch, "chamfer" : 0.009 * inch, "screwSpacing" : 0.62 * inch, "screwDiameter" : 0.138 * inch, "screwHeadDiameter" : 0.28 * inch, "screwHeadEnd" : 0.323 * inch, "screwKey" : 0.109375 * inch, "screwEnd" : 0.19 * inch, "screwHoleDiameter" : 0.107 * inch, "holes" : [], "boreTurned" : true, "material" : "ALUMINUM", "mass" : 7.2 * gram, "url" : "https://swyftrobotics.com/structure/shaft-collars", "name" : "3/8\" Hex Clamping Shaft Collar", "vendor" : "SWYFT Robotics", "partNumber" : "SHC-0005" }
            }
        },
        CollarBore.ROUND_1_2 : {
            CollarOutside.OD_1_1_8 : {
                CollarType.ONE_PIECE : { "outside" : 1.125 * inch, "width" : 0.4 * inch, "gap" : 0.09 * inch, "gapEnd" : 0.385 * inch, "bore" : 0.5 * inch, "chamfer" : 0.009 * inch, "screwSpacing" : 0.806 * inch, "screwDiameter" : 0.164 * inch, "screwHeadDiameter" : 0.33 * inch, "screwHeadEnd" : 0.399 * inch, "screwKey" : 0.140625 * inch, "screwEnd" : 0.265 * inch, "screwHoleDiameter" : 0.136 * inch, "holes" : [], "material" : "ALUMINUM", "mass" : 14.2 * gram, "url" : "https://swyftrobotics.com/structure/shaft-collars", "name" : "1/2\" Round Clamping Shaft Collar", "vendor" : "SWYFT Robotics", "partNumber" : "SHC-0003" }
            }
        },
        CollarBore.ROUND_3_8 : {
            CollarOutside.OD_0_87 : {
                CollarType.ONE_PIECE : { "outside" : 0.87 * inch, "width" : 0.34 * inch, "gap" : 0.09 * inch, "gapEnd" : 0.295 * inch, "bore" : 0.375 * inch, "chamfer" : 0.009 * inch, "screwSpacing" : 0.614 * inch, "screwDiameter" : 0.138 * inch, "screwHeadDiameter" : 0.28 * inch, "screwHeadEnd" : 0.323 * inch, "screwKey" : 0.109375 * inch, "screwEnd" : 0.19 * inch, "screwHoleDiameter" : 0.107 * inch, "holes" : [], "material" : "ALUMINUM", "mass" : 7.4 * gram, "url" : "https://swyftrobotics.com/structure/shaft-collars", "name" : "3/8\" Round Clamping Shaft Collar", "vendor" : "SWYFT Robotics", "partNumber" : "SHC-0004" }
            }
        },
        CollarBore.SPLINE_XS : {
            CollarOutside.OD_0_52 : {
                CollarType.ONE_PIECE : { "outside" : 0.5217 * inch, "width" : 0.2559055118110236 * inch, "gap" : 0.04 * inch, "gapEnd" : 0.19 * inch, "screwSpacing" : 0.5296 * inch, "screwDiameter" : 0.11811023622047245 * inch, "screwHeadDiameter" : 0.22637795275590553 * inch, "screwHeadEnd" : 0.2168 * inch, "screwKey" : 0.0984251968503937 * inch, "screwEnd" : 0.2163 * inch, "screwHoleDiameter" : 0.0984251968503937 * inch, "screwHeadOutside" : 0.21653543307086615 * inch, "earStart" : 0.312 * inch, "earHeight" : 0.438 * inch, "earEnd" : 0.3905 * inch, "earEndHeight" : 0.18 * inch, "row" : 0.00984251968503937 * inch, "lipDiameter" : 0.3937007874015748 * inch, "lipHeight" : 0.01968503937007874 * inch, "holes" : [], "material" : "ALUMINUM", "mass" : 2.8 * gram, "url" : "https://swyftrobotics.com/structure/shaft-collars", "name" : "8mm SplineXS Clamping Shaft Collar", "vendor" : "SWYFT Robotics", "partNumber" : "SR-COLLAR-HEXSPLINE-CLAMP-01" }
            }
        },
        CollarBore.ROUND_8MM : {
            CollarOutside.OD_0_55 : {
                CollarType.SET_SCREW : { "outside" : 0.5472 * inch, "width" : 0.315 * inch, "bore" : 0.315 * inch, "chamfer" : 0.02 * inch, "setScrewDiameter" : 0.15748031496062992 * inch, "setScrewStart" : 0.159 * inch, "setScrewLength" : 0.15748031496062992 * inch, "setScrewKey" : 2 * millimeter, "holes" : [], "material" : "ALUMINUM", "mass" : 2.5 * gram, "url" : "https://swyftrobotics.com/structure/shaft-collars", "name" : "8mm Round Set Screw Shaft Collar", "vendor" : "SWYFT Robotics", "partNumber" : "SR-COLLAR-8mm-SETSCREW" }
            }
        }
    }
};

/** The shaft spacers each vendor sells, by the spacer feature's parameters in order. */
export const SHAFT_SPACERS = {
    ShaftHardwareVendor.WCP : {
        SpacerBore.HEX_1_2 : {
            SpacerOutside.OD_3_4 : {
                SpacerWidth.IN_1_32 : { "bore" : 0.51 * inch, "outside" : 0.75 * inch, "width" : 0.03125 * inch, "holes" : [], "material" : "ACETAL", "url" : "https://wcproducts.com/products/wcp-0786", "name" : "1/32\" WD x 1/2\" Hex ID x 3/4\" OD Spacer", "vendor" : "West Coast Products", "partNumber" : "WCP-0786" },
                SpacerWidth.IN_1_16 : { "bore" : 0.51 * inch, "outside" : 0.75 * inch, "width" : 0.0625 * inch, "holes" : [], "material" : "ACETAL", "url" : "https://wcproducts.com/products/wcp-0787", "name" : "1/16\" WD x 1/2\" Hex ID x 3/4\" OD Spacer", "vendor" : "West Coast Products", "partNumber" : "WCP-0787" },
                SpacerWidth.IN_1_8 : { "bore" : 0.51 * inch, "outside" : 0.75 * inch, "width" : 0.125 * inch, "holes" : [], "material" : "ACETAL", "url" : "https://wcproducts.com/products/wcp-0788", "name" : "1/8\" WD x 1/2\" Hex ID x 3/4\" OD Spacer", "vendor" : "West Coast Products", "partNumber" : "WCP-0788" },
                SpacerWidth.IN_1_4 : { "bore" : 0.51 * inch, "outside" : 0.75 * inch, "width" : 0.25 * inch, "holes" : [], "material" : "ACETAL", "url" : "https://wcproducts.com/products/wcp-0789", "name" : "1/4\" WD x 1/2\" Hex ID x 3/4\" OD Spacer", "vendor" : "West Coast Products", "partNumber" : "WCP-0789" },
                SpacerWidth.IN_1_2 : { "bore" : 0.51 * inch, "outside" : 0.75 * inch, "width" : 0.5 * inch, "holes" : [], "material" : "ACETAL", "url" : "https://wcproducts.com/products/wcp-0790", "name" : "1/2\" WD x 1/2\" Hex ID x 3/4\" OD Spacer", "vendor" : "West Coast Products", "partNumber" : "WCP-0790" },
                SpacerWidth.IN_1 : { "bore" : 0.51 * inch, "outside" : 0.75 * inch, "width" : 1 * inch, "holes" : [], "material" : "ACETAL", "url" : "https://wcproducts.com/products/wcp-0791", "name" : "1\" WD x 1/2\" Hex ID x 3/4\" OD Spacer", "vendor" : "West Coast Products", "partNumber" : "WCP-0791" },
                SpacerWidth.IN_2 : { "bore" : 0.51 * inch, "outside" : 0.75 * inch, "width" : 2 * inch, "holes" : [], "material" : "ACETAL", "url" : "https://wcproducts.com/products/wcp-0792", "name" : "2\" WD x 1/2\" Hex ID x 3/4\" OD Spacer", "vendor" : "West Coast Products", "partNumber" : "WCP-0792" }
            }
        },
        SpacerBore.HEX_3_8 : {
            SpacerOutside.OD_5_8 : {
                SpacerWidth.IN_1_32 : { "bore" : 0.385 * inch, "outside" : 0.625 * inch, "width" : 0.03125 * inch, "holes" : [], "material" : "ACETAL", "url" : "https://wcproducts.com/products/wcp-0955", "name" : "1/32\" WD x 3/8\" Hex ID x 5/8\" OD Spacer", "vendor" : "West Coast Products", "partNumber" : "WCP-0955" },
                SpacerWidth.IN_1_16 : { "bore" : 0.385 * inch, "outside" : 0.625 * inch, "width" : 0.0625 * inch, "holes" : [], "material" : "ACETAL", "url" : "https://wcproducts.com/products/wcp-0956", "name" : "1/16\" WD x 3/8\" Hex ID x 5/8\" OD Spacer", "vendor" : "West Coast Products", "partNumber" : "WCP-0956" },
                SpacerWidth.IN_1_8 : { "bore" : 0.385 * inch, "outside" : 0.625 * inch, "width" : 0.125 * inch, "holes" : [], "material" : "ACETAL", "url" : "https://wcproducts.com/products/wcp-0957", "name" : "1/8\" WD x 3/8\" Hex ID x 5/8\" OD Spacer", "vendor" : "West Coast Products", "partNumber" : "WCP-0957" },
                SpacerWidth.IN_1_4 : { "bore" : 0.385 * inch, "outside" : 0.625 * inch, "width" : 0.25 * inch, "holes" : [], "material" : "ACETAL", "url" : "https://wcproducts.com/products/wcp-0958", "name" : "1/4\" WD x 3/8\" Hex ID x 5/8\" OD Spacer", "vendor" : "West Coast Products", "partNumber" : "WCP-0958" },
                SpacerWidth.IN_1_2 : { "bore" : 0.385 * inch, "outside" : 0.625 * inch, "width" : 0.5 * inch, "holes" : [], "material" : "ACETAL", "url" : "https://wcproducts.com/products/wcp-0959", "name" : "1/2\" WD x 3/8\" Hex ID x 5/8\" OD Spacer", "vendor" : "West Coast Products", "partNumber" : "WCP-0959" },
                SpacerWidth.IN_1 : { "bore" : 0.385 * inch, "outside" : 0.625 * inch, "width" : 1 * inch, "holes" : [], "material" : "ACETAL", "url" : "https://wcproducts.com/products/wcp-0960", "name" : "1\" WD x 3/8\" Hex ID x 5/8\" OD Spacer", "vendor" : "West Coast Products", "partNumber" : "WCP-0960" },
                SpacerWidth.IN_2 : { "bore" : 0.385 * inch, "outside" : 0.625 * inch, "width" : 2 * inch, "holes" : [], "material" : "ACETAL", "url" : "https://wcproducts.com/products/wcp-0961", "name" : "2\" WD x 3/8\" Hex ID x 5/8\" OD Spacer", "vendor" : "West Coast Products", "partNumber" : "WCP-0961" }
            }
        },
        SpacerBore.SPLINE_XS : {
            SpacerOutside.OD_5_8 : {
                SpacerWidth.IN_1_16 : { "outside" : 0.625 * inch, "width" : 0.0625 * inch, "holes" : [], "material" : "ACETAL", "url" : "https://wcproducts.com/products/wcp-1403", "name" : "1/16\" WD x 8mm SplineXS ID x 5/8\" OD Spacer", "vendor" : "West Coast Products", "partNumber" : "WCP-1403" },
                SpacerWidth.IN_1_8 : { "outside" : 0.625 * inch, "width" : 0.125 * inch, "holes" : [], "material" : "ACETAL", "url" : "https://wcproducts.com/products/wcp-1404", "name" : "1/8\" WD x 8mm SplineXS ID x 5/8\" OD Spacer", "vendor" : "West Coast Products", "partNumber" : "WCP-1404" },
                SpacerWidth.IN_1_4 : { "outside" : 0.625 * inch, "width" : 0.25 * inch, "holes" : [], "material" : "ACETAL", "url" : "https://wcproducts.com/products/wcp-1405", "name" : "1/4\" WD x 8mm SplineXS ID x 5/8\" OD Spacer", "vendor" : "West Coast Products", "partNumber" : "WCP-1405" }
            }
        },
        SpacerBore.HXL : {
            SpacerOutside.OD_35MM : {
                SpacerWidth.IN_1_32 : { "outside" : 35 * millimeter, "width" : 0.03125 * inch, "holes" : [], "material" : "SLS_PLASTIC", "url" : "https://wcproducts.com/products/wcp-2186", "name" : "1/32\" WD x HXL Bore x 35mm OD Spacer", "vendor" : "West Coast Products", "partNumber" : "WCP-2186" },
                SpacerWidth.IN_1_16 : { "outside" : 35 * millimeter, "width" : 0.0625 * inch, "holes" : [], "material" : "SLS_PLASTIC", "url" : "https://wcproducts.com/products/wcp-2187", "name" : "1/16\" WD x HXL Bore x 35mm OD Spacer", "vendor" : "West Coast Products", "partNumber" : "WCP-2187" },
                SpacerWidth.IN_1_8 : { "outside" : 35 * millimeter, "width" : 0.125 * inch, "holes" : [], "material" : "SLS_PLASTIC", "url" : "https://wcproducts.com/products/wcp-2188", "name" : "1/8\" WD x HXL Bore x 35mm OD Spacer", "vendor" : "West Coast Products", "partNumber" : "WCP-2188" },
                SpacerWidth.IN_1_4 : { "outside" : 35 * millimeter, "width" : 0.25 * inch, "holes" : [], "material" : "SLS_PLASTIC", "url" : "https://wcproducts.com/products/wcp-2189", "name" : "1/4\" WD x HXL Bore x 35mm OD Spacer", "vendor" : "West Coast Products", "partNumber" : "WCP-2189" },
                SpacerWidth.IN_1_2 : { "outside" : 35 * millimeter, "width" : 0.5 * inch, "holes" : [], "material" : "SLS_PLASTIC", "url" : "https://wcproducts.com/products/wcp-2190", "name" : "1/2\" WD x HXL Bore x 35mm OD Spacer", "vendor" : "West Coast Products", "partNumber" : "WCP-2190" }
            },
            SpacerOutside.OD_2_1_2 : {
                SpacerWidth.IN_1_32 : { "outside" : 2.5 * inch, "slotWidth" : 0.196 * inch, "width" : 0.03125 * inch, "holes" : [{ "circle" : 2 * inch, "angles" : [0, 60, 90, 120, 240, 270, 300, 180], "tapped" : false }], "material" : "SLS_PLASTIC", "url" : "https://wcproducts.com/products/wcp-2191", "name" : "1/32\" WD x HXL Bore x 2-1/2\" OD MotionX Spacer", "vendor" : "West Coast Products", "partNumber" : "WCP-2191" },
                SpacerWidth.IN_1_16 : { "outside" : 2.5 * inch, "slotWidth" : 0.196 * inch, "width" : 0.0625 * inch, "holes" : [{ "circle" : 2 * inch, "angles" : [0, 60, 90, 120, 240, 270, 300, 180], "tapped" : false }], "material" : "SLS_PLASTIC", "url" : "https://wcproducts.com/products/wcp-2192", "name" : "1/16\" WD x HXL Bore x 2-1/2\" OD MotionX Spacer", "vendor" : "West Coast Products", "partNumber" : "WCP-2192" },
                SpacerWidth.IN_1_8 : { "outside" : 2.5 * inch, "slotWidth" : 0.196 * inch, "width" : 0.125 * inch, "holes" : [{ "circle" : 2 * inch, "angles" : [0, 60, 90, 120, 240, 270, 300, 180], "tapped" : false }], "material" : "SLS_PLASTIC", "mass" : 5.4 * gram, "url" : "https://wcproducts.com/products/wcp-2193", "name" : "1/8\" WD x HXL Bore x 2-1/2\" OD MotionX Spacer", "vendor" : "West Coast Products", "partNumber" : "WCP-2193" },
                SpacerWidth.IN_1_4 : { "outside" : 2.5 * inch, "slotWidth" : 0.196 * inch, "nutWidth" : 0.375 * inch, "nutFloor" : 0.0787 * inch, "width" : 0.25 * inch, "holes" : [{ "circle" : 2 * inch, "angles" : [0, 60, 90, 120, 240, 270, 300, 180], "tapped" : false }], "material" : "SLS_PLASTIC", "mass" : 8.9 * gram, "url" : "https://wcproducts.com/products/wcp-2194", "name" : "1/4\" WD x HXL Bore x 2-1/2\" OD MotionX Spacer", "vendor" : "West Coast Products", "partNumber" : "WCP-2194" },
                SpacerWidth.IN_1_2 : { "outside" : 2.5 * inch, "slotWidth" : 0.196 * inch, "nutWidth" : 0.375 * inch, "nutFloor" : 0.0787 * inch, "width" : 0.5 * inch, "holes" : [{ "circle" : 2 * inch, "angles" : [0, 60, 90, 120, 240, 270, 300, 180], "tapped" : false }], "material" : "SLS_PLASTIC", "mass" : 15.6 * gram, "url" : "https://wcproducts.com/products/wcp-2195", "name" : "1/2\" WD x HXL Bore x 2-1/2\" OD MotionX Spacer", "vendor" : "West Coast Products", "partNumber" : "WCP-2195" }
            }
        }
    },
    ShaftHardwareVendor.ANDYMARK : {
        SpacerBore.HEX_1_2 : {
            SpacerOutside.OD_0_787 : {
                SpacerWidth.IN_1_16 : { "bore" : 0.51 * inch, "outside" : 0.787 * inch, "width" : 0.0625 * inch, "holes" : [], "material" : "POLYCARBONATE", "url" : "https://andymark.com/products/hex-spacers", "name" : "1/16\" WD x 1/2\" Hex ID x 0.787\" OD Spacer", "vendor" : "AndyMark", "partNumber" : "am-3948-063" },
                SpacerWidth.IN_0_1 : { "bore" : 0.51 * inch, "outside" : 0.787 * inch, "width" : 0.1 * inch, "holes" : [], "material" : "POLYCARBONATE", "url" : "https://andymark.com/products/hex-spacers", "name" : "0.1\" WD x 1/2\" Hex ID x 0.787\" OD Spacer", "vendor" : "AndyMark", "partNumber" : "am-3948-100" },
                SpacerWidth.IN_1_8 : { "bore" : 0.51 * inch, "outside" : 0.787 * inch, "width" : 0.125 * inch, "holes" : [], "material" : "POLYCARBONATE", "url" : "https://andymark.com/products/hex-spacers", "name" : "1/8\" WD x 1/2\" Hex ID x 0.787\" OD Spacer", "vendor" : "AndyMark", "partNumber" : "am-3948-125" },
                SpacerWidth.IN_3_16 : { "bore" : 0.51 * inch, "outside" : 0.787 * inch, "width" : 0.1875 * inch, "holes" : [], "material" : "POLYCARBONATE", "url" : "https://andymark.com/products/hex-spacers", "name" : "3/16\" WD x 1/2\" Hex ID x 0.787\" OD Spacer", "vendor" : "AndyMark", "partNumber" : "am-3948-188" },
                SpacerWidth.IN_1_4 : { "bore" : 0.51 * inch, "outside" : 0.787 * inch, "width" : 0.25 * inch, "holes" : [], "material" : "POLYCARBONATE", "url" : "https://andymark.com/products/hex-spacers", "name" : "1/4\" WD x 1/2\" Hex ID x 0.787\" OD Spacer", "vendor" : "AndyMark", "partNumber" : "am-3948-250" },
                SpacerWidth.IN_3_8 : { "bore" : 0.51 * inch, "outside" : 0.787 * inch, "width" : 0.375 * inch, "holes" : [], "material" : "POLYCARBONATE", "url" : "https://andymark.com/products/hex-spacers", "name" : "3/8\" WD x 1/2\" Hex ID x 0.787\" OD Spacer", "vendor" : "AndyMark", "partNumber" : "am-3948-375" },
                SpacerWidth.IN_1_2 : { "bore" : 0.51 * inch, "outside" : 0.787 * inch, "width" : 0.5 * inch, "holes" : [], "material" : "POLYCARBONATE", "url" : "https://andymark.com/products/hex-spacers", "name" : "1/2\" WD x 1/2\" Hex ID x 0.787\" OD Spacer", "vendor" : "AndyMark", "partNumber" : "am-3948-500" },
                SpacerWidth.IN_1 : { "bore" : 0.51 * inch, "outside" : 0.787 * inch, "width" : 1 * inch, "holes" : [], "material" : "POLYCARBONATE", "url" : "https://andymark.com/products/hex-spacers", "name" : "1\" WD x 1/2\" Hex ID x 0.787\" OD Spacer", "vendor" : "AndyMark", "partNumber" : "am-3948-1000" }
            }
        },
        SpacerBore.HEX_3_8 : {
            SpacerOutside.OD_5_8 : {
                SpacerWidth.IN_1_16 : { "bore" : 0.385 * inch, "outside" : 0.625 * inch, "width" : 0.0625 * inch, "holes" : [], "material" : "POLYCARBONATE", "url" : "https://andymark.com/products/hex-spacers", "name" : "1/16\" WD x 3/8\" Hex ID x 5/8\" OD Spacer", "vendor" : "AndyMark", "partNumber" : "am-3947a-063" },
                SpacerWidth.IN_0_1 : { "bore" : 0.385 * inch, "outside" : 0.625 * inch, "width" : 0.1 * inch, "holes" : [], "material" : "POLYCARBONATE", "url" : "https://andymark.com/products/hex-spacers", "name" : "0.1\" WD x 3/8\" Hex ID x 5/8\" OD Spacer", "vendor" : "AndyMark", "partNumber" : "am-3947a-100" },
                SpacerWidth.IN_1_8 : { "bore" : 0.385 * inch, "outside" : 0.625 * inch, "width" : 0.125 * inch, "holes" : [], "material" : "POLYCARBONATE", "url" : "https://andymark.com/products/hex-spacers", "name" : "1/8\" WD x 3/8\" Hex ID x 5/8\" OD Spacer", "vendor" : "AndyMark", "partNumber" : "am-3947a-125" },
                SpacerWidth.IN_3_16 : { "bore" : 0.385 * inch, "outside" : 0.625 * inch, "width" : 0.1875 * inch, "holes" : [], "material" : "POLYCARBONATE", "url" : "https://andymark.com/products/hex-spacers", "name" : "3/16\" WD x 3/8\" Hex ID x 5/8\" OD Spacer", "vendor" : "AndyMark", "partNumber" : "am-3947a-188" },
                SpacerWidth.IN_1_4 : { "bore" : 0.385 * inch, "outside" : 0.625 * inch, "width" : 0.25 * inch, "holes" : [], "material" : "POLYCARBONATE", "url" : "https://andymark.com/products/hex-spacers", "name" : "1/4\" WD x 3/8\" Hex ID x 5/8\" OD Spacer", "vendor" : "AndyMark", "partNumber" : "am-3947a-250" },
                SpacerWidth.IN_3_8 : { "bore" : 0.385 * inch, "outside" : 0.625 * inch, "width" : 0.375 * inch, "holes" : [], "material" : "POLYCARBONATE", "url" : "https://andymark.com/products/hex-spacers", "name" : "3/8\" WD x 3/8\" Hex ID x 5/8\" OD Spacer", "vendor" : "AndyMark", "partNumber" : "am-3947a-375" },
                SpacerWidth.IN_1_2 : { "bore" : 0.385 * inch, "outside" : 0.625 * inch, "width" : 0.5 * inch, "holes" : [], "material" : "POLYCARBONATE", "url" : "https://andymark.com/products/hex-spacers", "name" : "1/2\" WD x 3/8\" Hex ID x 5/8\" OD Spacer", "vendor" : "AndyMark", "partNumber" : "am-3947a-500" },
                SpacerWidth.IN_1 : { "bore" : 0.385 * inch, "outside" : 0.625 * inch, "width" : 1 * inch, "holes" : [], "material" : "POLYCARBONATE", "url" : "https://andymark.com/products/hex-spacers", "name" : "1\" WD x 3/8\" Hex ID x 5/8\" OD Spacer", "vendor" : "AndyMark", "partNumber" : "am-3947a-1000" }
            },
            SpacerOutside.OD_0_787 : {
                SpacerWidth.IN_1_16 : { "bore" : 0.385 * inch, "outside" : 0.787 * inch, "width" : 0.0625 * inch, "holes" : [], "material" : "POLYCARBONATE", "url" : "https://andymark.com/products/hex-spacers", "name" : "1/16\" WD x 3/8\" Hex ID x 0.787\" OD Spacer", "vendor" : "AndyMark", "partNumber" : "am-3947-063" },
                SpacerWidth.IN_0_1 : { "bore" : 0.385 * inch, "outside" : 0.787 * inch, "width" : 0.1 * inch, "holes" : [], "material" : "POLYCARBONATE", "url" : "https://andymark.com/products/hex-spacers", "name" : "0.1\" WD x 3/8\" Hex ID x 0.787\" OD Spacer", "vendor" : "AndyMark", "partNumber" : "am-3947-100" },
                SpacerWidth.IN_1_8 : { "bore" : 0.385 * inch, "outside" : 0.787 * inch, "width" : 0.125 * inch, "holes" : [], "material" : "POLYCARBONATE", "url" : "https://andymark.com/products/hex-spacers", "name" : "1/8\" WD x 3/8\" Hex ID x 0.787\" OD Spacer", "vendor" : "AndyMark", "partNumber" : "am-3947-125" },
                SpacerWidth.IN_3_16 : { "bore" : 0.385 * inch, "outside" : 0.787 * inch, "width" : 0.1875 * inch, "holes" : [], "material" : "POLYCARBONATE", "url" : "https://andymark.com/products/hex-spacers", "name" : "3/16\" WD x 3/8\" Hex ID x 0.787\" OD Spacer", "vendor" : "AndyMark", "partNumber" : "am-3947-188" },
                SpacerWidth.IN_1_4 : { "bore" : 0.385 * inch, "outside" : 0.787 * inch, "width" : 0.25 * inch, "holes" : [], "material" : "POLYCARBONATE", "url" : "https://andymark.com/products/hex-spacers", "name" : "1/4\" WD x 3/8\" Hex ID x 0.787\" OD Spacer", "vendor" : "AndyMark", "partNumber" : "am-3947-250" },
                SpacerWidth.IN_3_8 : { "bore" : 0.385 * inch, "outside" : 0.787 * inch, "width" : 0.375 * inch, "holes" : [], "material" : "POLYCARBONATE", "url" : "https://andymark.com/products/hex-spacers", "name" : "3/8\" WD x 3/8\" Hex ID x 0.787\" OD Spacer", "vendor" : "AndyMark", "partNumber" : "am-3947-375" },
                SpacerWidth.IN_1_2 : { "bore" : 0.385 * inch, "outside" : 0.787 * inch, "width" : 0.5 * inch, "holes" : [], "material" : "POLYCARBONATE", "url" : "https://andymark.com/products/hex-spacers", "name" : "1/2\" WD x 3/8\" Hex ID x 0.787\" OD Spacer", "vendor" : "AndyMark", "partNumber" : "am-3947-500" },
                SpacerWidth.IN_1 : { "bore" : 0.385 * inch, "outside" : 0.787 * inch, "width" : 1 * inch, "holes" : [], "material" : "POLYCARBONATE", "url" : "https://andymark.com/products/hex-spacers", "name" : "1\" WD x 3/8\" Hex ID x 0.787\" OD Spacer", "vendor" : "AndyMark", "partNumber" : "am-3947-1000" }
            }
        }
    },
    ShaftHardwareVendor.REV : {
        SpacerBore.HEX_1_2 : {
            SpacerOutside.OD_0_72 : {
                SpacerWidth.IN_1_16 : { "bore" : 0.51 * inch, "outside" : 0.72 * inch, "width" : 0.0625 * inch, "holes" : [], "material" : "ACETAL", "url" : "https://www.revrobotics.com/.5in-Hex-Shaft-Spacers/", "name" : "1/16\" WD x 1/2\" Hex ID x 0.72\" OD Spacer", "vendor" : "REV Robotics", "partNumber" : "REV-21-2003" },
                SpacerWidth.IN_1_8 : { "bore" : 0.51 * inch, "outside" : 0.72 * inch, "width" : 0.125 * inch, "holes" : [], "material" : "ACETAL", "url" : "https://www.revrobotics.com/.5in-Hex-Shaft-Spacers/", "name" : "1/8\" WD x 1/2\" Hex ID x 0.72\" OD Spacer", "vendor" : "REV Robotics", "partNumber" : "REV-21-2004" },
                SpacerWidth.IN_1_4 : { "bore" : 0.51 * inch, "outside" : 0.72 * inch, "width" : 0.25 * inch, "holes" : [], "material" : "ACETAL", "url" : "https://www.revrobotics.com/.5in-Hex-Shaft-Spacers/", "name" : "1/4\" WD x 1/2\" Hex ID x 0.72\" OD Spacer", "vendor" : "REV Robotics", "partNumber" : "REV-21-2005" },
                SpacerWidth.IN_1_2 : { "bore" : 0.51 * inch, "outside" : 0.72 * inch, "width" : 0.5 * inch, "holes" : [], "material" : "ACETAL", "url" : "https://www.revrobotics.com/.5in-Hex-Shaft-Spacers/", "name" : "1/2\" WD x 1/2\" Hex ID x 0.72\" OD Spacer", "vendor" : "REV Robotics", "partNumber" : "REV-21-2006" }
            }
        },
        SpacerBore.MAX_SPLINE : {
            SpacerOutside.OD_1_1_2 : {
                SpacerWidth.IN_1_16 : { "outside" : 1.5 * inch, "width" : 0.0625 * inch, "holes" : [], "material" : "ACETAL", "url" : "https://www.revrobotics.com/MAXSpline-Spacers/", "name" : "1/16\" WD x MAXSpline ID x 1-1/2\" OD Spacer", "vendor" : "REV Robotics", "partNumber" : "REV-21-2540" },
                SpacerWidth.IN_1_8 : { "outside" : 1.5 * inch, "width" : 0.125 * inch, "holes" : [], "material" : "ACETAL", "url" : "https://www.revrobotics.com/MAXSpline-Spacers/", "name" : "1/8\" WD x MAXSpline ID x 1-1/2\" OD Spacer", "vendor" : "REV Robotics", "partNumber" : "REV-21-2541" },
                SpacerWidth.IN_1_4 : { "outside" : 1.5 * inch, "width" : 0.25 * inch, "holes" : [], "material" : "ACETAL", "url" : "https://www.revrobotics.com/MAXSpline-Spacers/", "name" : "1/4\" WD x MAXSpline ID x 1-1/2\" OD Spacer", "vendor" : "REV Robotics", "partNumber" : "REV-21-2542" },
                SpacerWidth.IN_1_2 : { "outside" : 1.5 * inch, "width" : 0.5 * inch, "holes" : [], "material" : "ACETAL", "url" : "https://www.revrobotics.com/MAXSpline-Spacers/", "name" : "1/2\" WD x MAXSpline ID x 1-1/2\" OD Spacer", "vendor" : "REV Robotics", "partNumber" : "REV-21-2543" }
            }
        },
        SpacerBore.ROUND_8MM : {
            SpacerOutside.OD_15MM : {
                SpacerWidth.MM_1_5 : { "bore" : 8.4 * millimeter, "outside" : 15 * millimeter, "width" : 1.5 * millimeter, "holes" : [], "material" : "STAINLESS_STEEL", "url" : "https://www.revrobotics.com/rev-21-4483-pk50/", "name" : "1.5mm WD x 8mm ID x 15mm OD Spacer", "vendor" : "REV Robotics", "partNumber" : "REV-21-4483" }
            },
            SpacerOutside.OD_0_56 : {
                SpacerWidth.IN_1_8 : { "bore" : 8.4 * millimeter, "outside" : 0.56 * inch, "width" : 0.125 * inch, "holes" : [], "material" : "ACETAL", "url" : "https://www.revrobotics.com/rev-21-2078/", "name" : "1/8\" WD x 8mm ID x 0.56\" OD Spacer", "vendor" : "REV Robotics", "partNumber" : "REV-21-2078" }
            }
        }
    },
    ShaftHardwareVendor.THRIFTYBOT : {
        SpacerBore.HEX_1_2 : {
            SpacerOutside.OD_0_76 : {
                SpacerWidth.IN_1_16 : { "bore" : 0.51 * inch, "outside" : 0.76 * inch, "width" : 0.0625 * inch, "holes" : [], "material" : "ACETAL", "url" : "https://www.thethriftybot.com/products/qty-50-thrifty-1-2-hex-spacers", "name" : "1/16\" WD x 1/2\" Hex ID x 0.76\" OD Spacer", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0017-1/16" },
                SpacerWidth.IN_1_8 : { "bore" : 0.51 * inch, "outside" : 0.76 * inch, "width" : 0.125 * inch, "holes" : [], "material" : "ACETAL", "url" : "https://www.thethriftybot.com/products/qty-50-thrifty-1-2-hex-spacers", "name" : "1/8\" WD x 1/2\" Hex ID x 0.76\" OD Spacer", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0017-1/8" },
                SpacerWidth.IN_1_4 : { "bore" : 0.51 * inch, "outside" : 0.76 * inch, "width" : 0.25 * inch, "holes" : [], "material" : "ACETAL", "url" : "https://www.thethriftybot.com/products/qty-50-thrifty-1-2-hex-spacers", "name" : "1/4\" WD x 1/2\" Hex ID x 0.76\" OD Spacer", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0017-1/4" },
                SpacerWidth.IN_1_2 : { "bore" : 0.51 * inch, "outside" : 0.76 * inch, "width" : 0.5 * inch, "holes" : [], "material" : "ACETAL", "url" : "https://www.thethriftybot.com/products/qty-50-thrifty-1-2-hex-spacers", "name" : "1/2\" WD x 1/2\" Hex ID x 0.76\" OD Spacer", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0017-1/2" }
            }
        }
    }
};

/** The shaft blocks each vendor sells, by the block feature's parameters in order. */
export const SHAFT_BLOCKS = {
    ShaftHardwareVendor.WCP : {
        ShaftBlockType.MOTION_BLOCK : {
            ShaftBlockBore.HXL : { "width" : 2 * inch, "height" : 2.75 * inch, "thickness" : 0.25 * inch, "padHeight" : 0.125 * inch, "tubeHeight" : 2.005 * inch, "padGap" : 1.005 * inch, "recessDiameter" : 1.38 * inch, "recessDepth" : 0.0625 * inch, "holes" : [{ "circle" : 2 * inch, "angles" : [60, 90, 120, 240, 270, 300], "tapped" : true }], "material" : "ALUMINUM", "mass" : 34.2 * gram, "url" : "https://wcproducts.com/products/wcp-2023", "name" : "2\" HXL Bore Motion Block (Centered)", "vendor" : "West Coast Products", "partNumber" : "WCP-2023" }
        },
        ShaftBlockType.TUBE_MOUNT : {
            ShaftBlockBore.HXL : { "width" : 2 * inch, "thickness" : 1 * inch, "boreHeight" : 1 * inch, "plugWidth" : 1.74 * inch, "plugThickness" : 0.74 * inch, "plugLength" : 1.25 * inch, "hollowWidth" : 1.38 * inch, "hollowThickness" : 0.38 * inch, "holes" : [{ "circle" : 1.5 * inch, "angles" : [30, 90, 150, 210, 270, 330], "tapped" : true }], "material" : "ALUMINUM", "url" : "https://wcproducts.com/products/wcp-2392", "name" : "HXL Bore to 2\" x 1\" x 0.125\" Box Tube (#10-32 Tapped)", "vendor" : "West Coast Products", "partNumber" : "WCP-2392" }
        }
    },
    ShaftHardwareVendor.REV : {
        ShaftBlockType.BEARING_BLOCK_1X1 : {
            ShaftBlockBore.MAX_SPLINE : { "thickness" : 1.5 * inch, "plateWidth" : 0.25 * inch, "lip" : 0.125 * inch, "cornerRadius" : 0.1875 * inch, "filletRadius" : 0.375 * inch, "cornerY" : 0.6875 * inch, "tubeY" : 0.5 * inch, "edgeX" : 0.75 * inch, "edgeY" : 0.75 * inch, "cornerX" : 0.6875 * inch, "tubeX" : 0.5 * inch, "offset" : 0 * inch, "screws" : 2, "holes" : [], "material" : "ALUMINUM", "mass" : 41.5 * gram, "url" : "https://www.revrobotics.com/MAXSpline-Bearing-Blocks/", "name" : "MAXSpline 1x1 Bearing Block", "vendor" : "REV Robotics", "partNumber" : "REV-21-2551" }
        },
        ShaftBlockType.BEARING_BLOCK_2X1 : {
            ShaftBlockBore.MAX_SPLINE : { "thickness" : 1.5 * inch, "plateWidth" : 0.25 * inch, "lip" : 0.125 * inch, "cornerRadius" : 0.1875 * inch, "filletRadius" : 0.375 * inch, "cornerY" : 0.6875 * inch, "tubeY" : 0.5 * inch, "edgeX" : 1.25 * inch, "edgeY" : 0.8125 * inch, "cornerX" : 1.1875 * inch, "tubeX" : 1 * inch, "offset" : 0.0625 * inch, "screws" : 4, "tubeHole" : 1 * inch, "holes" : [], "material" : "ALUMINUM", "mass" : 84 * gram, "url" : "https://www.revrobotics.com/MAXSpline-Bearing-Blocks/", "name" : "MAXSpline 2x1 Bearing Block", "vendor" : "REV Robotics", "partNumber" : "REV-21-2550" }
        }
    }
};

/** The shaft couplers each vendor sells, by the coupler feature's parameters in order. */
export const SHAFT_COUPLERS = {
    ShaftHardwareVendor.WCP : {
        CouplerBore.HEX_1_2 : { "outside" : 1 * inch, "flats" : 0.8788 * inch, "width" : 1.5 * inch, "gap" : 0.0394 * inch, "bore" : 0.505 * inch, "screwSpacing" : 0.772 * inch, "screwDiameter" : 0.112 * inch, "screwHeadDiameter" : 0.1875 * inch, "screwHeadEnd" : 0.2104 * inch, "screwKey" : 0.0938 * inch, "screwEnd" : 0.2766 * inch, "screwHoleDiameter" : 0.089 * inch, "crossHole" : 0.165 * inch, "crossHoleAt" : 0.375 * inch, "holes" : [], "screwRows" : [-0.5625 * inch, -0.1875 * inch, 0.1875 * inch, 0.5625 * inch], "screwsFace" : "BY_END", "material" : "ALUMINUM", "mass" : 33.6 * gram, "url" : "https://wcproducts.com/products/wcp-0801", "name" : "1/2\" Hex Shaft Coupler", "vendor" : "West Coast Products", "partNumber" : "WCP-0801" },
        CouplerBore.ROUND_1_4 : { "outside" : 1 * inch, "width" : 1 * inch, "gap" : 0.04 * inch, "gapEnd" : 0.255 * inch, "bore" : 0.25 * inch, "screwSpacing" : 0.66 * inch, "screwDiameter" : 0.112 * inch, "screwHeadDiameter" : 0.1908 * inch, "screwHeadEnd" : 0.247 * inch, "screwKey" : 0.0938 * inch, "screwEnd" : 0.236 * inch, "screwHoleDiameter" : 0.12 * inch, "beamSlot" : 0.015 * inch, "beamWall" : 0.1 * inch, "holes" : [], "screwRows" : [-0.3775 * inch, 0.3775 * inch], "screwsFace" : "ONE_SIDE", "material" : "ALUMINUM", "mass" : 30.4 * gram, "url" : "https://wcproducts.com/products/wcp-0043", "name" : "1/4\" ID to 1/4\" ID Helical Beam Coupler", "vendor" : "West Coast Products", "partNumber" : "WCP-0043" }
    },
    ShaftHardwareVendor.ANDYMARK : {
        CouplerBore.HEX_1_2 : { "outside" : 1.25 * inch, "width" : 1.5 * inch, "gap" : 0.08 * inch, "bossHeight" : 0.03 * inch, "bossDiameter" : 0.75 * inch, "bore" : 0.515 * inch, "keyWidth" : 0.129 * inch, "keyReach" : 0.632 * inch, "screwSpacing" : 0.876 * inch, "screwDiameter" : 0.19 * inch, "screwHeadDiameter" : 0.33 * inch, "screwHeadEnd" : 0.355 * inch, "screwKey" : 0.1563 * inch, "screwEnd" : 0.335 * inch, "screwHoleDiameter" : 0.159 * inch, "holes" : [], "screwRows" : [-0.375 * inch, 0.375 * inch], "screwsFace" : "BY_SIDE", "silver" : true, "material" : "ALUMINUM", "mass" : 63 * gram, "url" : "https://andymark.com/products/0-5-in-hex-and-keyed-shaft-coupling", "name" : "0.5 in. Hex and Keyed Shaft Coupling", "vendor" : "AndyMark", "partNumber" : "am-1560" },
        CouplerBore.HEX_3_8 : { "outside" : 1 * inch, "width" : 1 * inch, "gap" : 0.08 * inch, "bossHeight" : 0.03 * inch, "bossDiameter" : 0.53 * inch, "bore" : 0.385 * inch, "screwSpacing" : 0.7 * inch, "screwDiameter" : 0.19 * inch, "screwHeadDiameter" : 0.33 * inch, "screwHeadEnd" : 0.36 * inch, "screwKey" : 0.1563 * inch, "screwEnd" : 0.33 * inch, "screwHoleDiameter" : 0.159 * inch, "holes" : [], "screwRows" : [-0.25 * inch, 0.25 * inch], "screwsFace" : "BY_SIDE", "silver" : true, "material" : "ALUMINUM", "mass" : 33 * gram, "url" : "https://andymark.com/products/0-375-in-hex-shaft-coupling", "name" : "0.375 in. Hex Shaft Coupling", "vendor" : "AndyMark", "partNumber" : "am-1716" }
    }
};
