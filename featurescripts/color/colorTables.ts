/**
 * FRCDesign's standard colors, which every part's appearance comes from. Run `npm run fs -- gen` after editing.
 *
 * - colorTables.gen.fs: `StandardColor` and `STANDARD_COLORS`, which Robot color offers and core/robotProperties.fs
 *   names by what they're for.
 * - colorPresets.gen.json: the presets FRCDesignApp's color picker offers as swatches.
 */

import { Code, Import } from "../../fs/src/cli/gen.ts";
import { string } from "../../fs/src/cli/tables.ts";

export interface StandardColorEntry {
    /** Its `StandardColor` value. */
    value: string;
    name: string;
    /** Red, green, and blue, as six upper case hex digits. */
    hex: string;
    /** Its opacity, from 0 to 1, when it's see-through. */
    alpha?: number;
}

function entry(value: string, name: string, hex: string, alpha?: number): StandardColorEntry {
    return alpha === undefined ? { value, name, hex } : { value, name, hex, alpha };
}

/** FRCDesignLib's color standards, in their order, as they stood on 2026-10-23. */
const FRCDESIGNLIB_STANDARDS = [
    entry("GENERAL_WHITE", "General white", "FFFFFF"),
    entry("LIGHT_GREY", "Light grey", "E6E6E6"),
    entry("MEDIUM_GREY", "Medium grey", "C6C6C6"),
    entry("STEEL_GREY", "Steel & neodymium grey", "B3B3B3"),
    entry("LIGHTER_BLACK", "Lighter black", "404040"),
    entry("GENERAL_BLACK", "General black", "373737"),
    entry("DARK_BLACK", "Dark black", "191919"),
    entry("CLEAR_POLYCARBONATE", "Clear polycarbonate", "E6E6E6", 0.8),
    entry("SMOKED_POLYCARBONATE", "Smoked polycarbonate grey", "404040", 0.8),
    entry("MACHINED_BRASS_YELLOW", "Machined brass yellow", "FDE086"),
    entry("BRASS_YELLOW", "Brass yellow", "F6D681"),
    entry("BRASS_GOLD", "Brass/gold", "FFC10E"),
    entry("DARK_YELLOW", "Dark yellow", "D7A01E"),
    entry("REV_ORANGE", "REV orange", "FE8B00"),
    entry("RED", "Red", "C90202"),
    entry("DARK_RED", "Dark red", "B11919"),
    entry("PCB_GREEN", "PCB green", "008000"),
    entry("COPPER", "Copper", "FCBC84"),
    entry("BEARING_RECESS", "Bearing recess", "CAC1A4"),
    entry("CAN_HIGH", "CAN high", "FFD80E"),
    entry("CAN_LOW", "CAN low", "59B031"),
    entry("BLUE_NITRILE", "Blue nitrile", "2D5DC5"),
    entry("LIMELIGHT_LENS", "Limelight camera lens", "48473D"),
    entry("STATUS_LIGHT", "Robot status light", "F88701"),
    entry("YELLOWED_PLASTIC", "Slightly yellowed plastic", "FDFBE0"),
    entry("WCP_ALUMINUM_GEARS", "WCP aluminum gears", "DFD4B6"),
    entry("REDLINE_BODY", "RedLine body", "CFDBE5"),
    entry("ANDYMARK_ALUMINUM_GEARS", "AndyMark aluminum gears", "A69E96"),
    entry("ZINC_COATED_STEEL", "Zinc-coated steel (nuts)", "E1E7EC"),
    entry("DARK_GREY", "Dark grey", "787880"),
    entry("ALUMINUM_GEARS", "Aluminum gears", "DED3B5"),
    entry("WEDGETOP_TREAD", "Wedgetop tread", "EDC57F"),
    entry("BRONZE_BUSHINGS", "Bronze bushings", "EBCDA6"),
    entry("BRASS_PNEUMATICS", "Brass pneumatics", "CFA650")
];

/** What the standards leave out: FRCDesign's own, and plain colors for printed and painted parts. */
const FRCDESIGN_COLORS = [
    entry("PRINTED_GREEN", "3D printed green", "4DD188"),
    entry("UNCOATED_STEEL", "Uncoated steel", "B8C0D4"),
    entry("CONSTRUCTION_BLUE", "Construction blue", "6B9EDB", 0.5),
    entry("LIGHT_BLUE", "Light blue", "56A0F5"),
    entry("PURPLE", "Purple", "8344C4"),
    entry("PINK", "Pink", "F07AB4")
];

export const STANDARD_COLORS: StandardColorEntry[] = [...FRCDESIGNLIB_STANDARDS, ...FRCDESIGN_COLORS];

export function standardColor(value: string): StandardColorEntry {
    const found = STANDARD_COLORS.find((color) => color.value === value);
    if (found === undefined) throw new Error(`No standard color ${value}`);
    return found;
}

/** How a configuration's Color text spells a color: its hex code, then its opacity's two digits if it has one. */
export function colorText(color: StandardColorEntry): string {
    if (color.alpha === undefined) return color.hex;
    return color.hex + Math.round(color.alpha * 255).toString(16).padStart(2, "0").toUpperCase();
}

/** The colors most parts are, then plain ones: a picker's swatches, opaque first. */
const PRESETS = [
    "GENERAL_WHITE",
    "LIGHT_GREY",
    "STEEL_GREY",
    "GENERAL_BLACK",
    "RED",
    "REV_ORANGE",
    "CAN_HIGH",
    "MACHINED_BRASS_YELLOW",
    "PCB_GREEN",
    "PRINTED_GREEN",
    "BLUE_NITRILE",
    "LIGHT_BLUE",
    "PURPLE",
    "PINK",
    "CLEAR_POLYCARBONATE",
    "SMOKED_POLYCARBONATE"
].map(standardColor);

function label(color: StandardColorEntry): string {
    const opacity = color.alpha === undefined ? "" : `, ${Math.round(color.alpha * 100)}% opaque`;
    return `${color.name} (#${color.hex}${opacity})`;
}

function expression(color: StandardColorEntry): string {
    const hex = `hexColor(${string("#" + color.hex)})`;
    return color.alpha === undefined ? hex : `translucent(${hex}, ${color.alpha})`;
}

const ENUM = [
    "/**",
    " * FRCDesign's standard colors: FRCDesignLib's color standards, in their order, then FRCDesign's own and plain colors.",
    " */",
    "export enum StandardColor",
    "{",
    STANDARD_COLORS.map(
        (color) => `    annotation { ${string("Name")} : ${string(label(color))} }\n    ${color.value}`
    ).join(",\n"),
    "}"
].join("\n");

const MAP = [
    "export const STANDARD_COLORS = {",
    STANDARD_COLORS.map((color) => `        StandardColor.${color.value} : ${expression(color)}`).join(",\n"),
    "    };"
].join("\n");

export const CONTENTS = [new Import("color/colors.fs"), new Code(ENUM), new Code(MAP)];

export const EXPORTS = {
    "colorPresets.gen.json":
        JSON.stringify(
            PRESETS.map((color) => ({ color: color.value, text: colorText(color) })),
            null,
            4
        ) + "\n"
};
