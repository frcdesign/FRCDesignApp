FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "color/colorTables.gen.fs", version : "");

/**
 * How close a part has to be to a length it's sold in to be that length: lengths are shown to 3 decimal places of an
 * inch, so one that looks like it is.
 */
// fs check: ignore small-constant: a precision lengths are shown to, not a tolerance on geometry
export const SOLD_LENGTH_TOLERANCE = 0.001 * inch;

export const ALUMINUM = material("Aluminum - 6061", 0.098 * pound / inch ^ 3);
export const ALUMINUM_5052 = material("Aluminum - 5052", 0.097 * pound / inch ^ 3);
export const ALUMINUM_6063 = material("Aluminum - 6063", 0.097 * pound / inch ^ 3);
export const ALUMINUM_7075 = material("Aluminum - 7075", 0.102 * pound / inch ^ 3);
export const STEEL = material("Steel", 0.284 * pound / inch ^ 3);
export const STAINLESS_STEEL = material("Stainless Steel", 0.289 * pound / inch ^ 3);
export const PLASTIC = material("Onyx", 1.18 * gram / centimeter ^ 3);
/** Oil-impregnated sintered bronze, SAE 841: flanged bronze bushings. */
export const BRONZE = material("Bronze - SAE 841", 6.4 * gram / centimeter ^ 3);
/** Free-machining brass, C36000: threaded inserts and gears. */
export const BRASS = material("Brass", 0.307 * pound / inch ^ 3);
/** Nickel plated neodymium. */
export const NEODYMIUM = material("Neodymium magnet", 7.5 * gram / centimeter ^ 3);
export const NYLON = material("Nylon 6/6", 1.14 * gram / centimeter ^ 3);
/** Laser sintered (SLS) parts' nylon. */
export const NYLON_12 = material("Nylon 12", 1.01 * gram / centimeter ^ 3);
export const POLYCARBONATE = material("Polycarbonate", 1.2 * gram / centimeter ^ 3);
export const ABS = material("ABS", 1.05 * gram / centimeter ^ 3);
export const ACETAL = material("Acetal", 1.41 * gram / centimeter ^ 3);
/** Laser-sintered plastic, as WCP's printed bushings weigh. */
export const SLS_PLASTIC = material("Plastic - SLS", 1.01 * gram / centimeter ^ 3);
/** Oil-impregnated sintered iron-copper, SAE 863, as AndyMark's am-1725 weighs. */
export const IRON_COPPER = material("Iron-Copper - SAE 863", 6.1 * gram / centimeter ^ 3);
/** TPU 95A filament, as printed: printed belts. */
export const TPU = material("TPU 95A", 1.22 * gram / centimeter ^ 3);

// Appearances of parts, by what they're made of: standard colors (color/colorTables.ts), named by what they're for

/** General white: electronics housings, buttons, nylon. */
export const WHITE = STANDARD_COLORS[StandardColor.GENERAL_WHITE];
/** Light grey: uncoated aluminum, like REX standoffs and raw tube, and Colson wheels. */
export const LIGHT_GRAY = STANDARD_COLORS[StandardColor.LIGHT_GREY];
/** Medium grey: motor shafts, grey wires, metal contacts and terminals, zinc-coated steel. */
export const MEDIUM_GRAY = STANDARD_COLORS[StandardColor.MEDIUM_GREY];
/** Steel and neodymium grey: bearings, magnets, uncoated steel bolts and shafts, omni wheel rollers. */
export const STEEL_GRAY = STANDARD_COLORS[StandardColor.STEEL_GREY];
/** Uncoated steel: threaded plates. */
export const UNCOATED_STEEL_GRAY = STANDARD_COLORS[StandardColor.UNCOATED_STEEL];
/**
 * General black: anything black, like sprockets, steel gears, black anodized aluminum (like WCP's), black oxide bolts,
 * belts and tread, and motors.
 */
export const BLACK = STANDARD_COLORS[StandardColor.GENERAL_BLACK];
/** Machined brass yellow: brass gears and pins, and bronze bushings. */
export const BRASS_YELLOW = STANDARD_COLORS[StandardColor.MACHINED_BRASS_YELLOW];
/** WCP aluminum gears: WCP's aluminum gears. */
export const WCP_ALUMINUM_GEAR = STANDARD_COLORS[StandardColor.WCP_ALUMINUM_GEARS];
/** AndyMark aluminum gears: AndyMark's aluminum gears. */
export const ANDYMARK_ALUMINUM_GEAR = STANDARD_COLORS[StandardColor.ANDYMARK_ALUMINUM_GEARS];
/** Zinc-coated steel: nuts. */
export const ZINC_COATED_STEEL = STANDARD_COLORS[StandardColor.ZINC_COATED_STEEL];
/** REV orange: Wago levers. */
export const REV_ORANGE = STANDARD_COLORS[StandardColor.REV_ORANGE];
/** 3D printed green: printed parts. */
export const PRINTED_GREEN = STANDARD_COLORS[StandardColor.PRINTED_GREEN];
/** Construction blue, half transparent: bodies that aren't parts to make, like Auto Assembly's and Assembly mirror's. */
export const CONSTRUCTION_BLUE = STANDARD_COLORS[StandardColor.CONSTRUCTION_BLUE];
/** Copper: copper, like flywheels. */
export const COPPER = STANDARD_COLORS[StandardColor.COPPER];
/** Bearing recess: ball bearings' shields. */
export const BEARING_RECESS = STANDARD_COLORS[StandardColor.BEARING_RECESS];
/** Light blue: what a feature highlights on a part, like Linear stock's tied holes. */
export const HIGHLIGHT_BLUE = STANDARD_COLORS[StandardColor.LIGHT_BLUE];

/** Sets a library part's Description, as FRCDesignLib's have it: the page selling it (`url`), or else its `name`. */
export function setDescription(context is Context, body is Query, part is map)
{
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.DESCRIPTION, "value" : part.url ?? part.name });
}
