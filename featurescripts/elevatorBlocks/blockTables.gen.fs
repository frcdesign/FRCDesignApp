FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

/* Generated from blockTables.ts by `fs gen` -- DO NOT EDIT */

export enum ElevatorBlockVendor
{
    annotation { "Name" : "WCP" }
    WCP,
    annotation { "Name" : "REV" }
    REV,
    annotation { "Name" : "SDS" }
    SDS,
    annotation { "Name" : "ThriftyBot" }
    THRIFTYBOT
}

export enum ElevatorBlockType
{
    annotation { "Name" : "Belt in tube" }
    BELT_IN_TUBE,
    annotation { "Name" : "Alignment pin" }
    ALIGNMENT_PIN,
    annotation { "Name" : "Plate" }
    PLATE,
    annotation { "Name" : "Inline" }
    INLINE,
    annotation { "Name" : "Inline clamping" }
    INLINE_CLAMPING,
    annotation { "Name" : "Clamping" }
    CLAMPING,
    annotation { "Name" : "Corner" }
    CORNER,
    annotation { "Name" : "Bearing block" }
    BEARING,
    annotation { "Name" : "MAXLift face mount" }
    MAXLIFT_FACE,
    annotation { "Name" : "MAXLift end mount" }
    MAXLIFT_END
}

export enum ElevatorBlockPulleyType
{
    annotation { "Name" : "Smooth" }
    SMOOTH,
    annotation { "Name" : "Toothed" }
    TOOTHED,
    annotation { "Name" : "None" }
    NONE_PULLEY,
    annotation { "Name" : "None" }
    NONE
}

export enum ElevatorBlockHardstop
{
    annotation { "Name" : "WCP" }
    WCP,
    annotation { "Name" : "Custom" }
    CUSTOM,
    annotation { "Name" : "None" }
    NO_HARDSTOP,
    annotation { "Name" : "None" }
    NONE
}

export enum ElevatorBlockBearingSize
{
    annotation { "Name" : "1/2 in" }
    IN_1_2,
    annotation { "Name" : "5/8 in" }
    IN_5_8,
    annotation { "Name" : "3/4 in" }
    IN_3_4,
    annotation { "Name" : "None" }
    NONE
}

export enum ElevatorBlockSpacerLength
{
    annotation { "Name" : "Long" }
    LONG,
    annotation { "Name" : "Short" }
    SHORT,
    annotation { "Name" : "None" }
    NONE
}

export enum ElevatorBlockTubePlug
{
    annotation { "Name" : "Yes" }
    YES,
    annotation { "Name" : "No" }
    NO,
    annotation { "Name" : "None" }
    NONE
}

export enum ElevatorBlockVersion
{
    annotation { "Name" : "V2" }
    V2,
    annotation { "Name" : "V1" }
    V1,
    annotation { "Name" : "None" }
    NONE
}

export enum ElevatorBlockMountingHardware
{
    annotation { "Name" : "No" }
    NO,
    annotation { "Name" : "Yes" }
    YES,
    annotation { "Name" : "None" }
    NONE
}

/** The feature's parameters: an enum per input of its configuration. */
export predicate elevatorBlockPredicate(definition is map)
{
    annotation { "Name" : "Vendor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
    definition.vendor is ElevatorBlockVendor;

    annotation { "Name" : "Type", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
    definition.blockType is ElevatorBlockType;

    annotation { "Name" : "Pulley type", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
    definition.pulleyType is ElevatorBlockPulleyType;

    annotation { "Name" : "Hardstop", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
    definition.hardstop is ElevatorBlockHardstop;

    annotation { "Name" : "Bearing size", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
    definition.bearingSize is ElevatorBlockBearingSize;

    annotation { "Name" : "Spacer length", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
    definition.spacerLength is ElevatorBlockSpacerLength;

    annotation { "Name" : "Tube plug", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
    definition.tubePlug is ElevatorBlockTubePlug;

    annotation { "Name" : "Version", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
    definition.version is ElevatorBlockVersion;

    annotation { "Name" : "Mounting hardware", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
    definition.mountingHardware is ElevatorBlockMountingHardware;
}

/** The feature's parameters, in the order `ELEVATOR_BLOCKS` is nested by. */
export const ELEVATOR_BLOCK_INPUTS = ["vendor", "blockType", "pulleyType", "hardstop", "bearingSize", "spacerLength", "tubePlug", "version", "mountingHardware"];

/** What each vendor makes, by vendor, type and each input after: what builds each block, its sizes in inches, and its properties. */
export const ELEVATOR_BLOCKS = {
    ElevatorBlockVendor.WCP : {
        ElevatorBlockType.BELT_IN_TUBE : {
            ElevatorBlockPulleyType.SMOOTH : {
                ElevatorBlockHardstop.WCP : {
                    ElevatorBlockBearingSize.NONE : {
                        ElevatorBlockSpacerLength.NONE : {
                            ElevatorBlockTubePlug.NONE : {
                                ElevatorBlockVersion.NONE : {
                                    ElevatorBlockMountingHardware.NONE : { "builder" : "buildWcpBeltInTube", "pulley" : "SMOOTH", "hardstops" : true, "fasteners" : true, "name" : "Elevator Belt-in-Tube Block (Smooth Pulley, WCP Hardstops)", "vendor" : "WCP", "partNumber" : "WCP-2113", "url" : "https://wcproducts.com/products/wcp-2113", "material" : "ALUMINUM", "color" : "LIGHT_GRAY", "mass" : 0.1322 * kilogram }
                                }
                            }
                        }
                    }
                },
                ElevatorBlockHardstop.CUSTOM : {
                    ElevatorBlockBearingSize.NONE : {
                        ElevatorBlockSpacerLength.NONE : {
                            ElevatorBlockTubePlug.NONE : {
                                ElevatorBlockVersion.NONE : {
                                    ElevatorBlockMountingHardware.NONE : { "builder" : "buildWcpBeltInTube", "pulley" : "SMOOTH", "hardstops" : false, "fasteners" : true, "name" : "Elevator Belt-in-Tube Block (Smooth Pulley, Custom Hardstops)", "vendor" : "WCP", "partNumber" : "WCP-2113", "url" : "https://wcproducts.com/products/wcp-2113", "material" : "ALUMINUM", "color" : "LIGHT_GRAY", "mass" : 0.1145 * kilogram }
                                }
                            }
                        }
                    }
                },
                ElevatorBlockHardstop.NO_HARDSTOP : {
                    ElevatorBlockBearingSize.NONE : {
                        ElevatorBlockSpacerLength.NONE : {
                            ElevatorBlockTubePlug.NONE : {
                                ElevatorBlockVersion.NONE : {
                                    ElevatorBlockMountingHardware.NONE : { "builder" : "buildWcpBeltInTube", "pulley" : "SMOOTH", "hardstops" : false, "fasteners" : false, "name" : "Elevator Belt-in-Tube Block (Smooth Pulley, No Hardstops or Fasteners)", "vendor" : "WCP", "partNumber" : "WCP-2113", "url" : "https://wcproducts.com/products/wcp-2113", "material" : "ALUMINUM", "color" : "LIGHT_GRAY", "mass" : 0.1014 * kilogram }
                                }
                            }
                        }
                    }
                }
            },
            ElevatorBlockPulleyType.TOOTHED : {
                ElevatorBlockHardstop.WCP : {
                    ElevatorBlockBearingSize.NONE : {
                        ElevatorBlockSpacerLength.NONE : {
                            ElevatorBlockTubePlug.NONE : {
                                ElevatorBlockVersion.NONE : {
                                    ElevatorBlockMountingHardware.NONE : { "builder" : "buildWcpBeltInTube", "pulley" : "TOOTHED", "hardstops" : true, "fasteners" : true, "name" : "Elevator Belt-in-Tube Block (Toothed Pulley, WCP Hardstops)", "vendor" : "WCP", "partNumber" : "WCP-2113", "url" : "https://wcproducts.com/products/wcp-2113", "material" : "ALUMINUM", "color" : "LIGHT_GRAY", "mass" : 0.134 * kilogram }
                                }
                            }
                        }
                    }
                },
                ElevatorBlockHardstop.CUSTOM : {
                    ElevatorBlockBearingSize.NONE : {
                        ElevatorBlockSpacerLength.NONE : {
                            ElevatorBlockTubePlug.NONE : {
                                ElevatorBlockVersion.NONE : {
                                    ElevatorBlockMountingHardware.NONE : { "builder" : "buildWcpBeltInTube", "pulley" : "TOOTHED", "hardstops" : false, "fasteners" : true, "name" : "Elevator Belt-in-Tube Block (Toothed Pulley, Custom Hardstops)", "vendor" : "WCP", "partNumber" : "WCP-2113", "url" : "https://wcproducts.com/products/wcp-2113", "material" : "ALUMINUM", "color" : "LIGHT_GRAY", "mass" : 0.1163 * kilogram }
                                }
                            }
                        }
                    }
                },
                ElevatorBlockHardstop.NO_HARDSTOP : {
                    ElevatorBlockBearingSize.NONE : {
                        ElevatorBlockSpacerLength.NONE : {
                            ElevatorBlockTubePlug.NONE : {
                                ElevatorBlockVersion.NONE : {
                                    ElevatorBlockMountingHardware.NONE : { "builder" : "buildWcpBeltInTube", "pulley" : "TOOTHED", "hardstops" : false, "fasteners" : false, "name" : "Elevator Belt-in-Tube Block (Toothed Pulley, No Hardstops or Fasteners)", "vendor" : "WCP", "partNumber" : "WCP-2113", "url" : "https://wcproducts.com/products/wcp-2113", "material" : "ALUMINUM", "color" : "LIGHT_GRAY", "mass" : 0.1032 * kilogram }
                                }
                            }
                        }
                    }
                }
            },
            ElevatorBlockPulleyType.NONE_PULLEY : {
                ElevatorBlockHardstop.WCP : {
                    ElevatorBlockBearingSize.NONE : {
                        ElevatorBlockSpacerLength.NONE : {
                            ElevatorBlockTubePlug.NONE : {
                                ElevatorBlockVersion.NONE : {
                                    ElevatorBlockMountingHardware.NONE : { "builder" : "buildWcpBeltInTube", "hardstops" : true, "fasteners" : true, "name" : "Elevator Belt-in-Tube Block (No Pulley, WCP Hardstops)", "vendor" : "WCP", "partNumber" : "WCP-2113", "url" : "https://wcproducts.com/products/wcp-2113", "material" : "ALUMINUM", "color" : "LIGHT_GRAY", "mass" : 0.104 * kilogram }
                                }
                            }
                        }
                    }
                },
                ElevatorBlockHardstop.CUSTOM : {
                    ElevatorBlockBearingSize.NONE : {
                        ElevatorBlockSpacerLength.NONE : {
                            ElevatorBlockTubePlug.NONE : {
                                ElevatorBlockVersion.NONE : {
                                    ElevatorBlockMountingHardware.NONE : { "builder" : "buildWcpBeltInTube", "hardstops" : false, "fasteners" : true, "name" : "Elevator Belt-in-Tube Block (No Pulley, Custom Hardstops)", "vendor" : "WCP", "partNumber" : "WCP-2113", "url" : "https://wcproducts.com/products/wcp-2113", "material" : "ALUMINUM", "color" : "LIGHT_GRAY", "mass" : 0.112491 * kilogram }
                                }
                            }
                        }
                    }
                },
                ElevatorBlockHardstop.NO_HARDSTOP : {
                    ElevatorBlockBearingSize.NONE : {
                        ElevatorBlockSpacerLength.NONE : {
                            ElevatorBlockTubePlug.NONE : {
                                ElevatorBlockVersion.NONE : {
                                    ElevatorBlockMountingHardware.NONE : { "builder" : "buildWcpBeltInTube", "hardstops" : false, "fasteners" : false, "name" : "Elevator Belt-in-Tube Block (No Pulley, No Hardstops or Fasteners)", "vendor" : "WCP", "partNumber" : "WCP-2113", "url" : "https://wcproducts.com/products/wcp-2113", "material" : "ALUMINUM", "color" : "LIGHT_GRAY", "mass" : 0.0732 * kilogram }
                                }
                            }
                        }
                    }
                }
            }
        },
        ElevatorBlockType.ALIGNMENT_PIN : {
            ElevatorBlockPulleyType.NONE : {
                ElevatorBlockHardstop.NONE : {
                    ElevatorBlockBearingSize.NONE : {
                        ElevatorBlockSpacerLength.NONE : {
                            ElevatorBlockTubePlug.NONE : {
                                ElevatorBlockVersion.NONE : {
                                    ElevatorBlockMountingHardware.NONE : { "builder" : "buildWcpAlignmentPin", "name" : "#10-32 x .156\" L Alignment Pin (Steel, Black Oxide)", "vendor" : "WCP", "partNumber" : "WCP-2115", "url" : "https://wcproducts.com/products/wcp-2115", "material" : "STEEL", "color" : "BLACK", "mass" : 0.000907185 * kilogram }
                                }
                            }
                        }
                    }
                }
            }
        },
        ElevatorBlockType.PLATE : {
            ElevatorBlockPulleyType.NONE : {
                ElevatorBlockHardstop.NONE : {
                    ElevatorBlockBearingSize.NONE : {
                        ElevatorBlockSpacerLength.NONE : {
                            ElevatorBlockTubePlug.NONE : {
                                ElevatorBlockVersion.NONE : {
                                    ElevatorBlockMountingHardware.NONE : { "builder" : "buildWcpPlate", "name" : "Plate Bearing Block", "vendor" : "WCP", "partNumber" : "WCP-1458", "url" : "https://wcproducts.com/products/wcp-1458", "material" : "ALUMINUM", "color" : "LIGHT_GRAY", "mass" : 0.0617 * kilogram }
                                }
                            }
                        }
                    }
                }
            }
        },
        ElevatorBlockType.INLINE : {
            ElevatorBlockPulleyType.NONE : {
                ElevatorBlockHardstop.NONE : {
                    ElevatorBlockBearingSize.IN_1_2 : {
                        ElevatorBlockSpacerLength.NONE : {
                            ElevatorBlockTubePlug.NONE : {
                                ElevatorBlockVersion.NONE : {
                                    ElevatorBlockMountingHardware.NONE : { "builder" : "buildWcpInline", "bearingDiameter" : 0.5, "bearingWidth" : 0.188, "spacerLength" : 0.125, "underSpacer" : 0, "innerWashers" : 5, "outerWashers" : 5, "name" : "Elevator Bearing Block - Inline (1/2 in Bearings)", "vendor" : "WCP", "partNumber" : "WCP-0199", "url" : "https://wcproducts.com/products/wcp-0199", "material" : "ALUMINUM", "color" : "BLACK", "mass" : 0.1342 * kilogram }
                                }
                            }
                        }
                    },
                    ElevatorBlockBearingSize.IN_5_8 : {
                        ElevatorBlockSpacerLength.NONE : {
                            ElevatorBlockTubePlug.NONE : {
                                ElevatorBlockVersion.NONE : {
                                    ElevatorBlockMountingHardware.NONE : { "builder" : "buildWcpInline", "bearingDiameter" : 0.625, "bearingWidth" : 0.196, "spacerLength" : 0.1875, "underSpacer" : 0.0625, "innerWashers" : 5, "outerWashers" : 4, "name" : "Elevator Bearing Block - Inline (5/8 in Bearings)", "vendor" : "WCP", "partNumber" : "WCP-0199", "url" : "https://wcproducts.com/products/wcp-0199", "material" : "ALUMINUM", "color" : "BLACK", "mass" : 0.1386 * kilogram }
                                }
                            }
                        }
                    },
                    ElevatorBlockBearingSize.IN_3_4 : {
                        ElevatorBlockSpacerLength.NONE : {
                            ElevatorBlockTubePlug.NONE : {
                                ElevatorBlockVersion.NONE : {
                                    ElevatorBlockMountingHardware.NONE : { "builder" : "buildWcpInline", "bearingDiameter" : 0.75, "bearingWidth" : 0.281, "spacerLength" : 0.25, "underSpacer" : 0.125, "innerWashers" : 1, "outerWashers" : 1, "name" : "Elevator Bearing Block - Inline (3/4 in Bearings)", "vendor" : "WCP", "partNumber" : "WCP-0199", "url" : "https://wcproducts.com/products/wcp-0199", "material" : "ALUMINUM", "color" : "BLACK", "mass" : 0.140614 * kilogram }
                                }
                            }
                        }
                    }
                }
            }
        },
        ElevatorBlockType.INLINE_CLAMPING : {
            ElevatorBlockPulleyType.NONE : {
                ElevatorBlockHardstop.NONE : {
                    ElevatorBlockBearingSize.NONE : {
                        ElevatorBlockSpacerLength.NONE : {
                            ElevatorBlockTubePlug.NONE : {
                                ElevatorBlockVersion.NONE : {
                                    ElevatorBlockMountingHardware.NONE : { "builder" : "buildWcpInlineClamping", "name" : "Elevator Bearing Block - Inline Clamping (WCP)", "vendor" : "WCP", "partNumber" : "WCP-0897", "url" : "https://wcproducts.com/products/wcp-0897", "material" : "ALUMINUM", "color" : "LIGHT_GRAY", "mass" : 0.088 * kilogram }
                                }
                            }
                        }
                    }
                }
            }
        },
        ElevatorBlockType.CLAMPING : {
            ElevatorBlockPulleyType.NONE : {
                ElevatorBlockHardstop.NONE : {
                    ElevatorBlockBearingSize.NONE : {
                        ElevatorBlockSpacerLength.NONE : {
                            ElevatorBlockTubePlug.NONE : {
                                ElevatorBlockVersion.NONE : {
                                    ElevatorBlockMountingHardware.NONE : { "builder" : "buildWcpClamping", "name" : "Elevator Bearing Block - Clamping (WCP)", "vendor" : "WCP", "partNumber" : "WCP-0323", "url" : "https://wcproducts.com/products/wcp-0323", "material" : "ALUMINUM", "color" : "BLACK", "mass" : 0.0417305 * kilogram }
                                }
                            }
                        }
                    }
                }
            }
        },
        ElevatorBlockType.CORNER : {
            ElevatorBlockPulleyType.NONE : {
                ElevatorBlockHardstop.NONE : {
                    ElevatorBlockBearingSize.NONE : {
                        ElevatorBlockSpacerLength.LONG : {
                            ElevatorBlockTubePlug.YES : {
                                ElevatorBlockVersion.NONE : {
                                    ElevatorBlockMountingHardware.NONE : { "builder" : "buildWcpCorner", "spacerLength" : 0.21875, "tubePlug" : true, "name" : "Elevator Corner Bearing Block (Built-in Tube Plug, Long Spacers)", "vendor" : "WCP", "partNumber" : "WCP-1810", "url" : "https://wcproducts.com/products/wcp-1810", "material" : "ALUMINUM", "color" : "LIGHT_GRAY", "mass" : 0.123831 * kilogram }
                                }
                            },
                            ElevatorBlockTubePlug.NO : {
                                ElevatorBlockVersion.NONE : {
                                    ElevatorBlockMountingHardware.NONE : { "builder" : "buildWcpCorner", "spacerLength" : 0.21875, "tubePlug" : false, "name" : "Elevator Corner Bearing Block (Long Spacers)", "vendor" : "WCP", "partNumber" : "WCP-2072", "url" : "https://wcproducts.com/products/wcp-2072", "material" : "ALUMINUM", "color" : "LIGHT_GRAY", "mass" : 0.107501 * kilogram }
                                }
                            }
                        },
                        ElevatorBlockSpacerLength.SHORT : {
                            ElevatorBlockTubePlug.YES : {
                                ElevatorBlockVersion.NONE : {
                                    ElevatorBlockMountingHardware.NONE : { "builder" : "buildWcpCorner", "spacerLength" : 0.0625, "tubePlug" : true, "name" : "Elevator Corner Bearing Block (Built-in Tube Plug, Short Spacers)", "vendor" : "WCP", "partNumber" : "WCP-1810", "url" : "https://wcproducts.com/products/wcp-1810", "material" : "ALUMINUM", "color" : "LIGHT_GRAY", "mass" : 0.123831 * kilogram }
                                }
                            },
                            ElevatorBlockTubePlug.NO : {
                                ElevatorBlockVersion.NONE : {
                                    ElevatorBlockMountingHardware.NONE : { "builder" : "buildWcpCorner", "spacerLength" : 0.0625, "tubePlug" : false, "name" : "Elevator Corner Bearing Block (Short Spacers)", "vendor" : "WCP", "partNumber" : "WCP-2072", "url" : "https://wcproducts.com/products/wcp-2072", "material" : "ALUMINUM", "color" : "LIGHT_GRAY", "mass" : 0.107501 * kilogram }
                                }
                            }
                        }
                    }
                }
            }
        }
    },
    ElevatorBlockVendor.SDS : {
        ElevatorBlockType.BEARING : {
            ElevatorBlockPulleyType.NONE : {
                ElevatorBlockHardstop.NONE : {
                    ElevatorBlockBearingSize.NONE : {
                        ElevatorBlockSpacerLength.LONG : {
                            ElevatorBlockTubePlug.NONE : {
                                ElevatorBlockVersion.NONE : {
                                    ElevatorBlockMountingHardware.NONE : { "builder" : "buildSdsBearingBlock", "spacerLength" : 0.21875, "name" : "Elevator Bearing Block (Long Spacers)", "vendor" : "SDS", "url" : "https://www.swervedrivespecialties.com/products/billet-elevator-bearing-block", "material" : "ALUMINUM", "color" : "LIGHT_GRAY", "mass" : 0.117934 * kilogram }
                                }
                            }
                        },
                        ElevatorBlockSpacerLength.SHORT : {
                            ElevatorBlockTubePlug.NONE : {
                                ElevatorBlockVersion.NONE : {
                                    ElevatorBlockMountingHardware.NONE : { "builder" : "buildSdsBearingBlock", "spacerLength" : 0.0625, "name" : "Elevator Bearing Block (Short Spacers)", "vendor" : "SDS", "url" : "https://www.swervedrivespecialties.com/products/billet-elevator-bearing-block", "material" : "ALUMINUM", "color" : "LIGHT_GRAY", "mass" : 0.113398 * kilogram }
                                }
                            }
                        }
                    }
                }
            }
        }
    },
    ElevatorBlockVendor.THRIFTYBOT : {
        ElevatorBlockType.BEARING : {
            ElevatorBlockPulleyType.NONE : {
                ElevatorBlockHardstop.NONE : {
                    ElevatorBlockBearingSize.NONE : {
                        ElevatorBlockSpacerLength.NONE : {
                            ElevatorBlockTubePlug.NONE : {
                                ElevatorBlockVersion.V2 : {
                                    ElevatorBlockMountingHardware.NONE : { "builder" : "buildTtbBearingBlock", "nuts" : true, "name" : "Sliding Elevator Bearing Block V2", "vendor" : "ThriftyBot", "partNumber" : "TTB-ELEV-SLIDE", "url" : "https://www.thethriftybot.com/products/sliding-elevator-bearing-block-kit", "material" : "ALUMINUM", "color" : "BLACK", "mass" : 0.0850486 * kilogram }
                                },
                                ElevatorBlockVersion.V1 : {
                                    ElevatorBlockMountingHardware.NONE : { "builder" : "buildTtbBearingBlock", "nuts" : false, "name" : "Sliding Elevator Bearing Block V1", "vendor" : "ThriftyBot", "partNumber" : "TTB-ELEV-SLIDE", "url" : "https://www.thethriftybot.com/products/sliding-elevator-bearing-block-kit", "material" : "ALUMINUM", "color" : "BLACK", "mass" : 0.0743 * kilogram }
                                }
                            }
                        }
                    }
                }
            }
        }
    },
    ElevatorBlockVendor.REV : {
        ElevatorBlockType.BEARING : {
            ElevatorBlockPulleyType.NONE : {
                ElevatorBlockHardstop.NONE : {
                    ElevatorBlockBearingSize.NONE : {
                        ElevatorBlockSpacerLength.NONE : {
                            ElevatorBlockTubePlug.NONE : {
                                ElevatorBlockVersion.NONE : {
                                    ElevatorBlockMountingHardware.NONE : { "builder" : "buildRevBearingBlock", "name" : "Elevator Bearing Block (REV)", "vendor" : "REV", "partNumber" : "REV-20-2051", "url" : "https://www.revrobotics.com/rev-20-2051-pk2/", "material" : "ALUMINUM", "color" : "BLACK", "mass" : 0.026 * kilogram }
                                }
                            }
                        }
                    }
                }
            }
        },
        ElevatorBlockType.CLAMPING : {
            ElevatorBlockPulleyType.NONE : {
                ElevatorBlockHardstop.NONE : {
                    ElevatorBlockBearingSize.NONE : {
                        ElevatorBlockSpacerLength.NONE : {
                            ElevatorBlockTubePlug.NONE : {
                                ElevatorBlockVersion.NONE : {
                                    ElevatorBlockMountingHardware.NONE : { "builder" : "buildRevClamping", "name" : "Elevator Bearing Block - Clamping (REV)", "vendor" : "REV", "partNumber" : "REV-21-2636", "url" : "https://www.revrobotics.com/Elevator-Bearing-Blocks/", "material" : "ALUMINUM", "color" : "BLACK", "mass" : 0.033 * kilogram }
                                }
                            }
                        }
                    }
                }
            }
        },
        ElevatorBlockType.MAXLIFT_FACE : {
            ElevatorBlockPulleyType.NONE : {
                ElevatorBlockHardstop.NONE : {
                    ElevatorBlockBearingSize.NONE : {
                        ElevatorBlockSpacerLength.NONE : {
                            ElevatorBlockTubePlug.NONE : {
                                ElevatorBlockVersion.NONE : {
                                    ElevatorBlockMountingHardware.NO : { "builder" : "buildRevMaxLiftFace", "mountingHardware" : false, "name" : "Elevator Bearing Block - MAXLift Face-Mount (REV)", "vendor" : "REV", "partNumber" : "REV-21-2634", "url" : "https://www.revrobotics.com/MAXLift-Bearing-Blocks/", "material" : "ALUMINUM", "color" : "BLACK", "mass" : 0.086 * kilogram },
                                    ElevatorBlockMountingHardware.YES : { "builder" : "buildRevMaxLiftFace", "mountingHardware" : true, "name" : "Elevator Bearing Block - MAXLift Face-Mount with Mounting Hardware (REV)", "vendor" : "REV", "partNumber" : "REV-21-2634", "url" : "https://www.revrobotics.com/MAXLift-Bearing-Blocks/", "material" : "ALUMINUM", "color" : "BLACK", "mass" : 0.0988 * kilogram }
                                }
                            }
                        }
                    }
                }
            }
        },
        ElevatorBlockType.MAXLIFT_END : {
            ElevatorBlockPulleyType.NONE : {
                ElevatorBlockHardstop.NONE : {
                    ElevatorBlockBearingSize.NONE : {
                        ElevatorBlockSpacerLength.NONE : {
                            ElevatorBlockTubePlug.NONE : {
                                ElevatorBlockVersion.NONE : {
                                    ElevatorBlockMountingHardware.NONE : { "builder" : "buildRevMaxLiftEnd", "name" : "Elevator Bearing Block - MAXLift End-Mount (REV)", "vendor" : "REV", "partNumber" : "REV-21-2618", "url" : "https://www.revrobotics.com/MAXLift-Bearing-Blocks/", "material" : "ALUMINUM", "color" : "BLACK", "mass" : 0.1 * kilogram }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
};
