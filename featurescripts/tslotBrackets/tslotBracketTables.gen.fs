FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

/* Generated from tslotBracketTables.ts by `fs gen` -- DO NOT EDIT */

export enum TSlotBracketVendor
{
    annotation { "Name" : "80/20" }
    EIGHTY_TWENTY
}

export enum TSlotBracketType
{
    annotation { "Name" : "Gusset" }
    GUSSET,
    annotation { "Name" : "Inside corner" }
    INSIDE_CORNER
}

export enum TSlotBracketSize
{
    annotation { "Name" : "1 x 1 x 1 in" }
    SIZE_1X1X1,
    annotation { "Name" : "1 x 2 x 1 in" }
    SIZE_1X2X1,
    annotation { "Name" : "1 x 2 x 2 in" }
    SIZE_1X2X2,
    annotation { "Name" : "1 x 3 x 3 in" }
    SIZE_1X3X3,
    annotation { "Name" : "2 x 1 x 1 in" }
    SIZE_2X1X1,
    annotation { "Name" : "2 x 2 x 1 in" }
    SIZE_2X2X1,
    annotation { "Name" : "2 x 2 x 2 in" }
    SIZE_2X2X2,
    annotation { "Name" : "2 x 3 x 3 in" }
    SIZE_2X3X3,
    annotation { "Name" : "3 x 1 x 1 in" }
    SIZE_3X1X1,
    annotation { "Name" : "3 x 2 x 2 in" }
    SIZE_3X2X2,
    annotation { "Name" : "3 x 3 x 3 in" }
    SIZE_3X3X3
}

/** The T-slot brackets each vendor sells, by the feature's parameters in order. */
export const TSLOT_BRACKETS = {
    TSlotBracketVendor.EIGHTY_TWENTY : {
        TSlotBracketType.GUSSET : {
            TSlotBracketSize.SIZE_1X1X1 : { "width" : 1, "legs" : [1, 1], "mass" : 0.035 * pound, "name" : "10 Series 2 Hole Inside Corner Gusset (1 x 1 x 1 in)", "vendor" : "80/20", "partNumber" : "4132", "url" : "https://8020.net/4132.html" },
            TSlotBracketSize.SIZE_1X2X2 : { "width" : 1, "legs" : [2, 2], "mass" : 0.078 * pound, "name" : "10 Series 4 Hole Inside Corner Gusset (1 x 2 x 2 in)", "vendor" : "80/20", "partNumber" : "4136", "url" : "https://8020.net/4136.html" },
            TSlotBracketSize.SIZE_2X1X1 : { "width" : 2, "legs" : [1, 1], "mass" : 0.077 * pound, "name" : "10 Series 4 Hole Inside Corner Gusset (2 x 1 x 1 in)", "vendor" : "80/20", "partNumber" : "4134", "url" : "https://8020.net/4134.html" },
            TSlotBracketSize.SIZE_2X2X2 : { "width" : 2, "legs" : [2, 2], "mass" : 0.17 * pound, "name" : "10 Series 8 Hole Inside Corner Gusset (2 x 2 x 2 in)", "vendor" : "80/20", "partNumber" : "4138", "url" : "https://8020.net/4138.html" }
        },
        TSlotBracketType.INSIDE_CORNER : {
            TSlotBracketSize.SIZE_1X1X1 : { "width" : 1, "legs" : [1, 1], "mass" : 0.025 * pound, "name" : "10 Series 2 Hole Inside Corner Bracket (1 x 1 x 1 in)", "vendor" : "80/20", "partNumber" : "4119", "url" : "https://8020.net/4119.html" },
            TSlotBracketSize.SIZE_1X2X1 : { "width" : 1, "legs" : [2, 1], "mass" : 0.039 * pound, "name" : "10 Series 3 Hole Inside Corner Bracket (1 x 2 x 1 in)", "vendor" : "80/20", "partNumber" : "4176", "url" : "https://8020.net/4176.html" },
            TSlotBracketSize.SIZE_1X2X2 : { "width" : 1, "legs" : [2, 2], "name" : "10 Series 4 Hole Inside Corner Bracket (1 x 2 x 2 in)", "vendor" : "80/20", "partNumber" : "4115", "url" : "https://8020.net/4115.html" },
            TSlotBracketSize.SIZE_1X3X3 : { "width" : 1, "legs" : [3, 3], "mass" : 0.083 * pound, "name" : "10 Series 6 Hole Inside Corner Bracket (1 x 3 x 3 in)", "vendor" : "80/20", "partNumber" : "4013", "url" : "https://8020.net/4013.html" },
            TSlotBracketSize.SIZE_2X1X1 : { "width" : 2, "legs" : [1, 1], "name" : "10 Series 4 Hole Inside Corner Bracket (2 x 1 x 1 in)", "vendor" : "80/20", "partNumber" : "4113", "url" : "https://8020.net/4113.html" },
            TSlotBracketSize.SIZE_2X2X1 : { "width" : 2, "legs" : [2, 1], "mass" : 0.085 * pound, "name" : "10 Series 6 Hole Inside Corner Bracket (2 x 2 x 1 in)", "vendor" : "80/20", "partNumber" : "4175", "url" : "https://8020.net/4175.html" },
            TSlotBracketSize.SIZE_2X2X2 : { "width" : 2, "legs" : [2, 2], "name" : "10 Series 8 Hole Inside Corner Bracket (2 x 2 x 2 in)", "vendor" : "80/20", "partNumber" : "4114", "url" : "https://8020.net/4114.html" },
            TSlotBracketSize.SIZE_2X3X3 : { "width" : 2, "legs" : [3, 3], "mass" : 0.177 * pound, "name" : "10 Series 12 Hole Inside Corner Bracket (2 x 3 x 3 in)", "vendor" : "80/20", "partNumber" : "4014", "url" : "https://8020.net/4014.html" },
            TSlotBracketSize.SIZE_3X1X1 : { "width" : 3, "legs" : [1, 1], "mass" : 0.083 * pound, "name" : "10 Series 6 Hole Inside Corner Bracket (3 x 1 x 1 in)", "vendor" : "80/20", "partNumber" : "4015", "url" : "https://8020.net/4015.html" },
            TSlotBracketSize.SIZE_3X2X2 : { "width" : 3, "legs" : [2, 2], "mass" : 0.178 * pound, "name" : "10 Series 12 Hole Inside Corner Bracket (3 x 2 x 2 in)", "vendor" : "80/20", "partNumber" : "4016", "url" : "https://8020.net/4016.html" },
            TSlotBracketSize.SIZE_3X3X3 : { "width" : 3, "legs" : [3, 3], "mass" : 0.271 * pound, "name" : "10 Series 18 Hole Inside Corner Bracket (3 x 3 x 3 in)", "vendor" : "80/20", "partNumber" : "4017", "url" : "https://8020.net/4017.html" }
        }
    }
};
