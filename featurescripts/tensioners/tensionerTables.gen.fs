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
    TURNBUCKLE_35,
    annotation { "Name" : "Cam" }
    CAM
}

/** What each vendor sells, by vendor and type: each tensioner's dimensions and properties. */
export const TENSIONERS = {
    TensionerVendor.WCP : {
        TensionerType.SPARTAN_25 : { "kind" : "spartan", "length" : 33.592 * millimeter, "width" : 8 * millimeter, "cornerRadius" : 3 * millimeter, "base" : 5.5 * millimeter, "gap" : 9.525 * millimeter, "toothDepth" : 5.206 * millimeter, "toothWidth" : 6.35 * millimeter, "toothHeight" : 6.35 * millimeter, "slotWidth" : 0 * millimeter, "slotDepth" : 0 * millimeter, "tabStart" : 12.033 * millimeter, "tabHeight" : 3.175 * millimeter, "holeSpacing" : 15.208 * millimeter, "screwDiameter" : 4.166 * millimeter, "headDiameter" : 6.858 * millimeter, "headHeight" : 4.166 * millimeter, "nutFlats" : 8.731 * millimeter, "nutThickness" : 5.953 * millimeter, "material" : "ALUMINUM", "mass" : 18 * gram, "url" : "https://wcproducts.com/products/wcp-0051", "name" : "#25 Spartan Chain Tensioner", "vendor" : "West Coast Products", "partNumber" : "WCP-0051" },
        TensionerType.SPARTAN_35 : { "kind" : "spartan", "length" : 38.354 * millimeter, "width" : 11 * millimeter, "cornerRadius" : 3 * millimeter, "base" : 8.5 * millimeter, "gap" : 15.875 * millimeter, "toothDepth" : 7.5 * millimeter, "toothWidth" : 9.525 * millimeter, "toothHeight" : 9.525 * millimeter, "slotWidth" : 1.658 * millimeter, "slotDepth" : 6.35 * millimeter, "tabStart" : 14.414 * millimeter, "tabHeight" : 3.175 * millimeter, "holeSpacing" : 19.176 * millimeter, "screwDiameter" : 4.826 * millimeter, "headDiameter" : 7.925 * millimeter, "headHeight" : 4.826 * millimeter, "nutFlats" : 9.525 * millimeter, "nutThickness" : 5.953 * millimeter, "material" : "ALUMINUM", "mass" : 38 * gram, "url" : "https://wcproducts.com/products/wcp-0052", "name" : "#35 Spartan Chain Tensioner", "vendor" : "West Coast Products", "partNumber" : "WCP-0052" },
        TensionerType.TURNBUCKLE_25 : { "kind" : "turnbuckle", "bodyLength" : 30.163 * millimeter, "bodyFlats" : 9.525 * millimeter, "rodDiameter" : 4.826 * millimeter, "nuts" : 2, "nutColor" : "ZINC", "nutFlats" : 9.525 * millimeter, "nutThickness" : 3.175 * millimeter, "tabWidth" : 6.35 * millimeter, "tabThickness" : 5.207 * millimeter, "pinDiameter" : 2.388 * millimeter, "standoff" : 0.794 * millimeter, "tabLength" : 6.35 * millimeter, "material" : "ALUMINUM", "mass" : 15 * gram, "url" : "https://wcproducts.com/products/wcp-0247", "name" : "#25 Chain Turnbuckle", "vendor" : "West Coast Products", "partNumber" : "WCP-0247" },
        TensionerType.MINI_TURNBUCKLE_25 : { "kind" : "turnbuckle", "bodyLength" : 15.875 * millimeter, "bodyFlats" : 9.525 * millimeter, "rodDiameter" : 4.826 * millimeter, "nuts" : 2, "nutColor" : "ZINC", "nutFlats" : 9.525 * millimeter, "nutThickness" : 3.175 * millimeter, "tabWidth" : 6.35 * millimeter, "tabThickness" : 5.207 * millimeter, "pinDiameter" : 2.388 * millimeter, "standoff" : 4.604 * millimeter, "tabLength" : 5.557 * millimeter, "material" : "ALUMINUM", "mass" : 12 * gram, "url" : "https://wcproducts.com/products/wcp-2027", "name" : "#25 Chain Mini Turnbuckle", "vendor" : "West Coast Products", "partNumber" : "WCP-2027" },
        TensionerType.TURNBUCKLE_35 : { "kind" : "turnbuckle", "bodyLength" : 30.163 * millimeter, "bodyFlats" : 12.7 * millimeter, "rodDiameter" : 7.938 * millimeter, "nuts" : 2, "nutColor" : "ZINC", "nutFlats" : 12.7 * millimeter, "nutThickness" : 4.763 * millimeter, "standoff" : 0.794 * millimeter, "tabWidth" : 8.84 * millimeter, "tabThickness" : 7.29 * millimeter, "tabLength" : 9.182 * millimeter, "pinDiameter" : 3.69 * millimeter, "material" : "ALUMINUM", "mass" : 29 * gram, "url" : "https://wcproducts.com/products/wcp-0963", "name" : "#35 Chain Turnbuckle V2", "vendor" : "West Coast Products", "partNumber" : "WCP-0963" },
        TensionerType.CAM : { "kind" : "cam", "thickness" : 0.25, "height" : 0.4375, "hexFlats" : 0.375, "outline" : [[-0.27531, -0.06386], [-0.25825, 0.03929, -0.25106, -0.01489], [-0.25692, 0.06749, -0.26078, 0.0535], [-0.24517, 0.12068, -0.24679, 0.0932], [-0.23522, 0.14686, -0.24352, 0.13512], [-0.20651, 0.19503, -0.21737, 0.16883], [-0.18777, 0.2162, -0.19945, 0.20755], [-0.14442, 0.25375, -0.16315, 0.23158], [-0.12024, 0.26858, -0.13407, 0.26395], [-0.06648, 0.29216, -0.09161, 0.27627], [-0.03922, 0.29906, -0.05366, 0.29862], [0.01929, 0.30557, -0.00937, 0.29736], [0.04749, 0.30488, 0.0335, 0.30868], [0.10754, 0.29491, 0.07668, 0.29504], [0.13438, 0.28678, 0.12203, 0.29421], [0.18973, 0.26021, 0.15974, 0.26855], [0.21336, 0.24547, 0.20341, 0.25574], [0.26118, 0.20545, 0.23376, 0.22122], [0.28053, 0.18523, 0.27341, 0.19772], [0.31683, 0.1339, 0.29389, 0.15606], [0.33077, 0.10965, 0.32692, 0.12349], [0.35459, 0.05101, 0.33763, 0.07829], [0.36216, 0.02412, 0.36174, 0.03846], [0.37141, -0.03978, 0.36087, -0.00874], [0.37303, -0.06748, 0.37578, -0.05351], [0.36755, -0.13184, 0.36402, -0.09923], [0.36254, -0.15938, 0.3683, -0.1462], [0.34399, -0.22158, 0.34771, -0.18882], [0.33295, -0.24729, 0.34139, -0.23566], [0.30177, -0.30514, 0.31238, -0.27348], [0.28549, -0.32808, 0.29624, -0.31841], [0.24255, -0.37828, 0.25959, -0.34935], [0.22272, -0.39751, 0.23497, -0.39037], [0.17022, -0.43928, 0.19284, -0.41374], [0.14574, -0.45373, 0.15951, -0.44887], [0.0863, -0.48442, 0.11341, -0.46389], [0.06073, -0.49478, 0.07475, -0.49281], [-0.00456, -0.51328, 0.02623, -0.49766], [-0.03203, -0.51871, -0.01766, -0.51935], [-0.09971, -0.52494, -0.0665, -0.51533], [-0.1273, -0.5257, -0.1135, -0.5289], [-0.19542, -0.51985, -0.16082, -0.51622], [-0.223, -0.51485, -0.20974, -0.52046], [-0.28975, -0.49758, -0.25474, -0.49996], [-0.316, -0.48835, -0.30399, -0.49609], [-0.37975, -0.45997, -0.34516, -0.4681], [-0.40439, -0.44619, -0.39367, -0.45598], [-0.46125, -0.40711, -0.42899, -0.42099], [-0.48307, -0.38938, -0.47429, -0.40085], [-0.5069, -0.35699, -0.49319, -0.37185], [-0.50928, -0.31213, -0.51777, -0.33499]], "material" : "ALUMINUM", "mass" : 6 * gram, "url" : "https://wcproducts.com/products/wcp-0882", "name" : "WCP Cam", "vendor" : "West Coast Products", "partNumber" : "WCP-0882" }
    },
    TensionerVendor.REV : {
        TensionerType.TURNBUCKLE_25 : { "kind" : "turnbuckle", "bodyLength" : 31.75 * millimeter, "bodyFlats" : 9.525 * millimeter, "rodDiameter" : 4.826 * millimeter, "nuts" : 1, "nutColor" : "BLACK", "nutFlats" : 9.525 * millimeter, "nutThickness" : 3.175 * millimeter, "standoff" : 4.763 * millimeter, "tabWidth" : 5.892 * millimeter, "tabThickness" : 4.445 * millimeter, "tabLength" : 6.121 * millimeter, "pinDiameter" : 2.329 * millimeter, "material" : "ALUMINUM", "mass" : 14 * gram, "url" : "https://www.revrobotics.com/rev-21-2617/", "name" : "#25 Chain Turnbuckle", "vendor" : "REV Robotics", "partNumber" : "REV-21-2617" },
        TensionerType.TURNBUCKLE_35 : { "kind" : "turnbuckle", "bodyLength" : 38.1 * millimeter, "bodyFlats" : 9.525 * millimeter, "rodDiameter" : 6 * millimeter, "nuts" : 1, "nutColor" : "BLACK", "nutFlats" : 9.525 * millimeter, "nutThickness" : 3.175 * millimeter, "standoff" : 0.203 * millimeter, "tabWidth" : 7.81 * millimeter, "tabThickness" : 7.46 * millimeter, "tabLength" : 8.668 * millimeter, "pinDiameter" : 3.496 * millimeter, "material" : "STEEL", "mass" : 33 * gram, "url" : "https://www.revrobotics.com/rev-21-3705/", "name" : "#35 Chain Turnbuckle", "vendor" : "REV Robotics", "partNumber" : "REV-21-3705" }
    },
    TensionerVendor.THRIFTYBOT : {
        TensionerType.TURNBUCKLE_25 : { "kind" : "turnbuckle", "bodyLength" : 25.4 * millimeter, "bodyFlats" : 9.525 * millimeter, "rodDiameter" : 6.35 * millimeter, "nuts" : 2, "nutColor" : "ZINC", "nutFlats" : 9.525 * millimeter, "nutThickness" : 3.175 * millimeter, "standoff" : 0.794 * millimeter, "tabWidth" : 6.35 * millimeter, "tabThickness" : 5.207 * millimeter, "tabLength" : 6.35 * millimeter, "pinDiameter" : 2.388 * millimeter, "material" : "STEEL", "mass" : 45 * gram, "url" : "https://www.thethriftybot.com/products/qty-1-25-chain-tensioner", "name" : "#25 Chain Tensioner", "vendor" : "The Thrifty Bot", "partNumber" : "ELEV-DRIVE-007" }
    }
};
