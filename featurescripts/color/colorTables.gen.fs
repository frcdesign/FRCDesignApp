FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "color/colors.fs", version : "");

/* Generated from colorTables.ts by `fs gen` -- DO NOT EDIT */

/**
 * FRCDesign's standard colors: FRCDesignLib's color standards, in their order, then FRCDesign's own and plain colors.
 */
export enum StandardColor
{
    annotation { "Name" : "General white (#FFFFFF)" }
    GENERAL_WHITE,
    annotation { "Name" : "Light grey (#E6E6E6)" }
    LIGHT_GREY,
    annotation { "Name" : "Medium grey (#C6C6C6)" }
    MEDIUM_GREY,
    annotation { "Name" : "Steel & neodymium grey (#B3B3B3)" }
    STEEL_GREY,
    annotation { "Name" : "Lighter black (#404040)" }
    LIGHTER_BLACK,
    annotation { "Name" : "General black (#373737)" }
    GENERAL_BLACK,
    annotation { "Name" : "Dark black (#191919)" }
    DARK_BLACK,
    annotation { "Name" : "Clear polycarbonate (#E6E6E6, 80% opaque)" }
    CLEAR_POLYCARBONATE,
    annotation { "Name" : "Smoked polycarbonate grey (#404040, 80% opaque)" }
    SMOKED_POLYCARBONATE,
    annotation { "Name" : "Machined brass yellow (#FDE086)" }
    MACHINED_BRASS_YELLOW,
    annotation { "Name" : "Brass yellow (#F6D681)" }
    BRASS_YELLOW,
    annotation { "Name" : "Brass/gold (#FFC10E)" }
    BRASS_GOLD,
    annotation { "Name" : "Dark yellow (#D7A01E)" }
    DARK_YELLOW,
    annotation { "Name" : "REV orange (#FE8B00)" }
    REV_ORANGE,
    annotation { "Name" : "Red (#C90202)" }
    RED,
    annotation { "Name" : "Dark red (#B11919)" }
    DARK_RED,
    annotation { "Name" : "PCB green (#008000)" }
    PCB_GREEN,
    annotation { "Name" : "Copper (#FCBC84)" }
    COPPER,
    annotation { "Name" : "Bearing recess (#CAC1A4)" }
    BEARING_RECESS,
    annotation { "Name" : "CAN high (#FFD80E)" }
    CAN_HIGH,
    annotation { "Name" : "CAN low (#59B031)" }
    CAN_LOW,
    annotation { "Name" : "Blue nitrile (#2D5DC5)" }
    BLUE_NITRILE,
    annotation { "Name" : "Limelight camera lens (#48473D)" }
    LIMELIGHT_LENS,
    annotation { "Name" : "Robot status light (#F88701)" }
    STATUS_LIGHT,
    annotation { "Name" : "Slightly yellowed plastic (#FDFBE0)" }
    YELLOWED_PLASTIC,
    annotation { "Name" : "WCP aluminum gears (#DFD4B6)" }
    WCP_ALUMINUM_GEARS,
    annotation { "Name" : "RedLine body (#CFDBE5)" }
    REDLINE_BODY,
    annotation { "Name" : "AndyMark aluminum gears (#A69E96)" }
    ANDYMARK_ALUMINUM_GEARS,
    annotation { "Name" : "Zinc-coated steel (nuts) (#E1E7EC)" }
    ZINC_COATED_STEEL,
    annotation { "Name" : "Dark grey (#787880)" }
    DARK_GREY,
    annotation { "Name" : "Aluminum gears (#DED3B5)" }
    ALUMINUM_GEARS,
    annotation { "Name" : "Wedgetop tread (#EDC57F)" }
    WEDGETOP_TREAD,
    annotation { "Name" : "Bronze bushings (#EBCDA6)" }
    BRONZE_BUSHINGS,
    annotation { "Name" : "Brass pneumatics (#CFA650)" }
    BRASS_PNEUMATICS,
    annotation { "Name" : "3D printed green (#4DD188)" }
    PRINTED_GREEN,
    annotation { "Name" : "Uncoated steel (#B8C0D4)" }
    UNCOATED_STEEL,
    annotation { "Name" : "Construction blue (#6B9EDB, 50% opaque)" }
    CONSTRUCTION_BLUE,
    annotation { "Name" : "Light blue (#56A0F5)" }
    LIGHT_BLUE,
    annotation { "Name" : "Purple (#8344C4)" }
    PURPLE,
    annotation { "Name" : "Pink (#F07AB4)" }
    PINK
}

export const STANDARD_COLORS = {
        StandardColor.GENERAL_WHITE : hexColor("#FFFFFF"),
        StandardColor.LIGHT_GREY : hexColor("#E6E6E6"),
        StandardColor.MEDIUM_GREY : hexColor("#C6C6C6"),
        StandardColor.STEEL_GREY : hexColor("#B3B3B3"),
        StandardColor.LIGHTER_BLACK : hexColor("#404040"),
        StandardColor.GENERAL_BLACK : hexColor("#373737"),
        StandardColor.DARK_BLACK : hexColor("#191919"),
        StandardColor.CLEAR_POLYCARBONATE : translucent(hexColor("#E6E6E6"), 0.8),
        StandardColor.SMOKED_POLYCARBONATE : translucent(hexColor("#404040"), 0.8),
        StandardColor.MACHINED_BRASS_YELLOW : hexColor("#FDE086"),
        StandardColor.BRASS_YELLOW : hexColor("#F6D681"),
        StandardColor.BRASS_GOLD : hexColor("#FFC10E"),
        StandardColor.DARK_YELLOW : hexColor("#D7A01E"),
        StandardColor.REV_ORANGE : hexColor("#FE8B00"),
        StandardColor.RED : hexColor("#C90202"),
        StandardColor.DARK_RED : hexColor("#B11919"),
        StandardColor.PCB_GREEN : hexColor("#008000"),
        StandardColor.COPPER : hexColor("#FCBC84"),
        StandardColor.BEARING_RECESS : hexColor("#CAC1A4"),
        StandardColor.CAN_HIGH : hexColor("#FFD80E"),
        StandardColor.CAN_LOW : hexColor("#59B031"),
        StandardColor.BLUE_NITRILE : hexColor("#2D5DC5"),
        StandardColor.LIMELIGHT_LENS : hexColor("#48473D"),
        StandardColor.STATUS_LIGHT : hexColor("#F88701"),
        StandardColor.YELLOWED_PLASTIC : hexColor("#FDFBE0"),
        StandardColor.WCP_ALUMINUM_GEARS : hexColor("#DFD4B6"),
        StandardColor.REDLINE_BODY : hexColor("#CFDBE5"),
        StandardColor.ANDYMARK_ALUMINUM_GEARS : hexColor("#A69E96"),
        StandardColor.ZINC_COATED_STEEL : hexColor("#E1E7EC"),
        StandardColor.DARK_GREY : hexColor("#787880"),
        StandardColor.ALUMINUM_GEARS : hexColor("#DED3B5"),
        StandardColor.WEDGETOP_TREAD : hexColor("#EDC57F"),
        StandardColor.BRONZE_BUSHINGS : hexColor("#EBCDA6"),
        StandardColor.BRASS_PNEUMATICS : hexColor("#CFA650"),
        StandardColor.PRINTED_GREEN : hexColor("#4DD188"),
        StandardColor.UNCOATED_STEEL : hexColor("#B8C0D4"),
        StandardColor.CONSTRUCTION_BLUE : translucent(hexColor("#6B9EDB"), 0.5),
        StandardColor.LIGHT_BLUE : hexColor("#56A0F5"),
        StandardColor.PURPLE : hexColor("#8344C4"),
        StandardColor.PINK : hexColor("#F07AB4")
    };
