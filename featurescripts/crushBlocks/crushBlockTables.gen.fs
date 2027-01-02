FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

/* Generated from crushBlockTables.ts by `fs gen` -- DO NOT EDIT */

export enum CrushBlockTube
{
    annotation { "Name" : "2 x 1 in" }
    TUBE_2X1,
    annotation { "Name" : "1 x 1 in" }
    TUBE_1X1,
    annotation { "Name" : "2 x 2 in" }
    TUBE_2X2,
    annotation { "Name" : "2 x 1 in MAXTube Classic" }
    MAXTUBE_2X1,
    annotation { "Name" : "2 x 1 in MAXTube Classic Light" }
    MAXTUBE_2X1_LIGHT,
    annotation { "Name" : "1 x 1 in MAXTube Classic" }
    MAXTUBE_1X1,
    annotation { "Name" : "2 x 2 in MAXTube" }
    MAXTUBE_2X2
}

export enum CrushBlockWall
{
    annotation { "Name" : "1/8 in" }
    WALL_1_8,
    annotation { "Name" : "1/16 in" }
    WALL_1_16,
    annotation { "Name" : "3/32 in" }
    WALL_3_32,
    annotation { "Name" : "3/16 in" }
    WALL_3_16,
    annotation { "Name" : "1 mm" }
    WALL_1_MM,
    annotation { "Name" : "Custom" }
    CUSTOM
}

export enum CrushBlockSlot
{
    annotation { "Name" : "None" }
    NONE,
    annotation { "Name" : "Through height" }
    HEIGHT,
    annotation { "Name" : "Through width" }
    WIDTH
}

export enum CrushBlockMaterial
{
    annotation { "Name" : "PLA" }
    PLA,
    annotation { "Name" : "PETG" }
    PETG,
    annotation { "Name" : "ABS" }
    ABS,
    annotation { "Name" : "Onyx" }
    ONYX,
    annotation { "Name" : "Acetal" }
    ACETAL,
    annotation { "Name" : "Aluminum" }
    ALUMINUM
}

/** Each tube's outside, and MAXTube's inside from its center, with half the width of the channels between its corners. */
export const CRUSH_BLOCK_TUBES = {
    CrushBlockTube.TUBE_2X1 : { "width" : 2 * inch, "height" : 1 * inch },
    CrushBlockTube.TUBE_1X1 : { "width" : 1 * inch, "height" : 1 * inch },
    CrushBlockTube.TUBE_2X2 : { "width" : 2 * inch, "height" : 2 * inch },
    CrushBlockTube.MAXTUBE_2X1 : { "width" : 2 * inch, "height" : 1 * inch, "inside" : vector(0.96, 0.375) * inch, "channel" : 0.1925 * inch },
    CrushBlockTube.MAXTUBE_2X1_LIGHT : { "width" : 2 * inch, "height" : 1 * inch, "inside" : vector(0.96, 0.46) * inch, "channel" : 0.1925 * inch },
    CrushBlockTube.MAXTUBE_1X1 : { "width" : 1 * inch, "height" : 1 * inch, "inside" : vector(0.46, 0.46) * inch, "channel" : 0.1925 * inch },
    CrushBlockTube.MAXTUBE_2X2 : { "width" : 2 * inch, "height" : 2 * inch, "inside" : vector(0.875, 0.875) * inch }
};

/** Each wall, but for the one typed in. */
export const CRUSH_BLOCK_WALLS = {
    CrushBlockWall.WALL_1_8 : 0.125 * inch,
    CrushBlockWall.WALL_1_16 : 0.0625 * inch,
    CrushBlockWall.WALL_3_32 : 0.09375 * inch,
    CrushBlockWall.WALL_3_16 : 0.1875 * inch,
    CrushBlockWall.WALL_1_MM : 0.03937007874015748 * inch
};

/** Each tube as a crush block's name says it. */
export const CRUSH_BLOCK_TUBE_NAMES = {
    CrushBlockTube.TUBE_2X1 : "2 x 1 in",
    CrushBlockTube.TUBE_1X1 : "1 x 1 in",
    CrushBlockTube.TUBE_2X2 : "2 x 2 in",
    CrushBlockTube.MAXTUBE_2X1 : "2 x 1 in MAXTube Classic",
    CrushBlockTube.MAXTUBE_2X1_LIGHT : "2 x 1 in MAXTube Classic Light",
    CrushBlockTube.MAXTUBE_1X1 : "1 x 1 in MAXTube Classic",
    CrushBlockTube.MAXTUBE_2X2 : "2 x 2 in MAXTube"
};

/** Each material as a crush block's name says it. */
export const CRUSH_BLOCK_MATERIAL_NAMES = {
    CrushBlockMaterial.PLA : "PLA",
    CrushBlockMaterial.PETG : "PETG",
    CrushBlockMaterial.ABS : "ABS",
    CrushBlockMaterial.ONYX : "Onyx",
    CrushBlockMaterial.ACETAL : "Acetal",
    CrushBlockMaterial.ALUMINUM : "Aluminum"
};

/** Every crush block's vendor. */
export const CRUSH_BLOCK_VENDOR = "Custom";
