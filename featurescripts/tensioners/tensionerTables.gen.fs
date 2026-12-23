FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

/* Generated from tensionerTables.ts by `fs gen` -- DO NOT EDIT */

export enum TensionerVendor
{
    annotation { "Name" : "WCP" }
    WCP,
    annotation { "Name" : "REV" }
    REV,
    annotation { "Name" : "ThriftyBot" }
    THRIFTYBOT
}

export enum TensionerType
{
    annotation { "Name" : "#25 Spartan" }
    SPARTAN_25,
    annotation { "Name" : "#35 Spartan" }
    SPARTAN_35,
    annotation { "Name" : "#25 Turnbuckle" }
    TURNBUCKLE_25,
    annotation { "Name" : "#25 Mini Turnbuckle" }
    MINI_TURNBUCKLE_25,
    annotation { "Name" : "#35 Turnbuckle" }
    TURNBUCKLE_35
}

/** What each vendor sells, by vendor and type: each tensioner's dimensions and properties. */
export const TENSIONERS = {
    TensionerVendor.WCP : {
        TensionerType.SPARTAN_25 : { "kind" : "spartan", "length" : 33.592 * millimeter, "width" : 8 * millimeter, "cornerRadius" : 3 * millimeter, "base" : 5.5 * millimeter, "gap" : 9.525 * millimeter, "toothDepth" : 5.206 * millimeter, "toothWidth" : 6.35 * millimeter, "toothHeight" : 6.35 * millimeter, "slotWidth" : 0 * millimeter, "slotDepth" : 0 * millimeter, "tabStart" : 12.033 * millimeter, "tabHeight" : 3.175 * millimeter, "holeSpacing" : 15.208 * millimeter, "screwDiameter" : 4.166 * millimeter, "headDiameter" : 6.858 * millimeter, "headHeight" : 4.166 * millimeter, "nutFlats" : 8.731 * millimeter, "nutThickness" : 5.953 * millimeter, "material" : "ALUMINUM", "mass" : 18 * gram, "url" : "https://wcproducts.com/products/wcp-0051", "name" : "#25 Spartan Chain Tensioner", "vendor" : "West Coast Products", "partNumber" : "WCP-0051" },
        TensionerType.SPARTAN_35 : { "kind" : "spartan", "length" : 38.354 * millimeter, "width" : 11 * millimeter, "cornerRadius" : 3 * millimeter, "base" : 8.5 * millimeter, "gap" : 15.875 * millimeter, "toothDepth" : 7.5 * millimeter, "toothWidth" : 9.525 * millimeter, "toothHeight" : 9.525 * millimeter, "slotWidth" : 1.658 * millimeter, "slotDepth" : 6.35 * millimeter, "tabStart" : 14.414 * millimeter, "tabHeight" : 3.175 * millimeter, "holeSpacing" : 19.176 * millimeter, "screwDiameter" : 4.826 * millimeter, "headDiameter" : 7.925 * millimeter, "headHeight" : 4.826 * millimeter, "nutFlats" : 9.525 * millimeter, "nutThickness" : 5.953 * millimeter, "material" : "ALUMINUM", "mass" : 38 * gram, "url" : "https://wcproducts.com/products/wcp-0052", "name" : "#35 Spartan Chain Tensioner", "vendor" : "West Coast Products", "partNumber" : "WCP-0052" },
        TensionerType.TURNBUCKLE_25 : { "kind" : "turnbuckle", "bodyLength" : 30.163 * millimeter, "bodyFlats" : 9.525 * millimeter, "rodDiameter" : 4.826 * millimeter, "nuts" : 2, "nutColor" : "ZINC", "nutFlats" : 9.525 * millimeter, "nutThickness" : 3.175 * millimeter, "tabWidth" : 6.35 * millimeter, "tabThickness" : 5.207 * millimeter, "pinDiameter" : 2.388 * millimeter, "standoff" : 0.794 * millimeter, "tabLength" : 6.35 * millimeter, "material" : "ALUMINUM", "mass" : 15 * gram, "url" : "https://wcproducts.com/products/wcp-0247", "name" : "#25 Chain Turnbuckle", "vendor" : "West Coast Products", "partNumber" : "WCP-0247" },
        TensionerType.MINI_TURNBUCKLE_25 : { "kind" : "turnbuckle", "bodyLength" : 15.875 * millimeter, "bodyFlats" : 9.525 * millimeter, "rodDiameter" : 4.826 * millimeter, "nuts" : 2, "nutColor" : "ZINC", "nutFlats" : 9.525 * millimeter, "nutThickness" : 3.175 * millimeter, "tabWidth" : 6.35 * millimeter, "tabThickness" : 5.207 * millimeter, "pinDiameter" : 2.388 * millimeter, "standoff" : 4.604 * millimeter, "tabLength" : 5.557 * millimeter, "material" : "ALUMINUM", "mass" : 12 * gram, "url" : "https://wcproducts.com/products/wcp-2027", "name" : "#25 Chain Mini Turnbuckle", "vendor" : "West Coast Products", "partNumber" : "WCP-2027" },
        TensionerType.TURNBUCKLE_35 : { "kind" : "turnbuckle", "bodyLength" : 30.163 * millimeter, "bodyFlats" : 12.7 * millimeter, "rodDiameter" : 7.938 * millimeter, "nuts" : 2, "nutColor" : "ZINC", "nutFlats" : 12.7 * millimeter, "nutThickness" : 4.763 * millimeter, "standoff" : 0.794 * millimeter, "tabWidth" : 8.84 * millimeter, "tabThickness" : 7.29 * millimeter, "tabLength" : 9.182 * millimeter, "pinDiameter" : 3.69 * millimeter, "material" : "ALUMINUM", "mass" : 29 * gram, "url" : "https://wcproducts.com/products/wcp-0963", "name" : "#35 Chain Turnbuckle V2", "vendor" : "West Coast Products", "partNumber" : "WCP-0963" }
    },
    TensionerVendor.REV : {
        TensionerType.TURNBUCKLE_25 : { "kind" : "turnbuckle", "bodyLength" : 31.75 * millimeter, "bodyFlats" : 9.525 * millimeter, "rodDiameter" : 4.826 * millimeter, "nuts" : 1, "nutColor" : "BLACK", "nutFlats" : 9.525 * millimeter, "nutThickness" : 3.175 * millimeter, "standoff" : 4.763 * millimeter, "tabWidth" : 5.892 * millimeter, "tabThickness" : 4.445 * millimeter, "tabLength" : 6.121 * millimeter, "pinDiameter" : 2.329 * millimeter, "material" : "ALUMINUM", "mass" : 14 * gram, "url" : "https://www.revrobotics.com/rev-21-2617/", "name" : "#25 Chain Turnbuckle", "vendor" : "REV Robotics", "partNumber" : "REV-21-2617" },
        TensionerType.TURNBUCKLE_35 : { "kind" : "turnbuckle", "bodyLength" : 38.1 * millimeter, "bodyFlats" : 9.525 * millimeter, "rodDiameter" : 6 * millimeter, "nuts" : 1, "nutColor" : "BLACK", "nutFlats" : 9.525 * millimeter, "nutThickness" : 3.175 * millimeter, "standoff" : 0.203 * millimeter, "tabWidth" : 7.81 * millimeter, "tabThickness" : 7.46 * millimeter, "tabLength" : 8.668 * millimeter, "pinDiameter" : 3.496 * millimeter, "material" : "STEEL", "mass" : 33 * gram, "url" : "https://www.revrobotics.com/rev-21-3705/", "name" : "#35 Chain Turnbuckle", "vendor" : "REV Robotics", "partNumber" : "REV-21-3705" }
    },
    TensionerVendor.THRIFTYBOT : {
        TensionerType.TURNBUCKLE_25 : { "kind" : "turnbuckle", "bodyLength" : 25.4 * millimeter, "bodyFlats" : 9.525 * millimeter, "rodDiameter" : 6.35 * millimeter, "nuts" : 2, "nutColor" : "ZINC", "nutFlats" : 9.525 * millimeter, "nutThickness" : 3.175 * millimeter, "standoff" : 0.794 * millimeter, "tabWidth" : 6.35 * millimeter, "tabThickness" : 5.207 * millimeter, "tabLength" : 6.35 * millimeter, "pinDiameter" : 2.388 * millimeter, "material" : "STEEL", "mass" : 45 * gram, "url" : "https://www.thethriftybot.com/products/qty-1-25-chain-tensioner", "name" : "#25 Chain Tensioner", "vendor" : "The Thrifty Bot", "partNumber" : "ELEV-DRIVE-007" }
    }
};
