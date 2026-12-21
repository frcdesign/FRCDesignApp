/**
 * The colors a part's Color parameter offers: FRCDesignLib's standard colors,
 * as `featurescripts/color/robotColor.fs` lists them, after printed green. Its
 * translucent ones are left out, since a hex code has no alpha.
 */
export enum StandardColor {
    PRINTED_GREEN = "PRINTED_GREEN",
    GENERAL_WHITE = "GENERAL_WHITE",
    LIGHT_GREY = "LIGHT_GREY",
    MEDIUM_GREY = "MEDIUM_GREY",
    STEEL_GREY = "STEEL_GREY",
    LIGHTER_BLACK = "LIGHTER_BLACK",
    GENERAL_BLACK = "GENERAL_BLACK",
    DARK_BLACK = "DARK_BLACK",
    MACHINED_BRASS_YELLOW = "MACHINED_BRASS_YELLOW",
    BRASS_YELLOW = "BRASS_YELLOW",
    BRASS_GOLD = "BRASS_GOLD",
    DARK_YELLOW = "DARK_YELLOW",
    REV_ORANGE = "REV_ORANGE",
    RED = "RED",
    DARK_RED = "DARK_RED",
    PCB_GREEN = "PCB_GREEN",
    COPPER = "COPPER",
    BEARING_RECESS = "BEARING_RECESS",
    CAN_HIGH = "CAN_HIGH",
    CAN_LOW = "CAN_LOW",
    BLUE_NITRILE = "BLUE_NITRILE",
    LIMELIGHT_LENS = "LIMELIGHT_LENS",
    STATUS_LIGHT = "STATUS_LIGHT",
    YELLOWED_PLASTIC = "YELLOWED_PLASTIC",
    WCP_ALUMINUM_GEARS = "WCP_ALUMINUM_GEARS",
    REDLINE_BODY = "REDLINE_BODY",
    ANDYMARK_ALUMINUM_GEARS = "ANDYMARK_ALUMINUM_GEARS",
    ZINC_COATED_STEEL = "ZINC_COATED_STEEL",
    DARK_GREY = "DARK_GREY",
    ALUMINUM_GEARS = "ALUMINUM_GEARS",
    WEDGETOP_TREAD = "WEDGETOP_TREAD",
    BRONZE_BUSHINGS = "BRONZE_BUSHINGS",
    BRASS_PNEUMATICS = "BRASS_PNEUMATICS"
}

/** Each standard color's hex code, as a Color parameter is sent it. */
export const STANDARD_COLORS: Record<StandardColor, string> = {
    [StandardColor.PRINTED_GREEN]: "4DD188",
    [StandardColor.GENERAL_WHITE]: "FFFFFF",
    [StandardColor.LIGHT_GREY]: "E6E6E6",
    [StandardColor.MEDIUM_GREY]: "C6C6C6",
    [StandardColor.STEEL_GREY]: "B3B3B3",
    [StandardColor.LIGHTER_BLACK]: "404040",
    [StandardColor.GENERAL_BLACK]: "373737",
    [StandardColor.DARK_BLACK]: "191919",
    [StandardColor.MACHINED_BRASS_YELLOW]: "FDE086",
    [StandardColor.BRASS_YELLOW]: "F6D681",
    [StandardColor.BRASS_GOLD]: "FFC10E",
    [StandardColor.DARK_YELLOW]: "D7A01E",
    [StandardColor.REV_ORANGE]: "FE8B00",
    [StandardColor.RED]: "C90202",
    [StandardColor.DARK_RED]: "B11919",
    [StandardColor.PCB_GREEN]: "008000",
    [StandardColor.COPPER]: "FCBC84",
    [StandardColor.BEARING_RECESS]: "CAC1A4",
    [StandardColor.CAN_HIGH]: "FFD80E",
    [StandardColor.CAN_LOW]: "59B031",
    [StandardColor.BLUE_NITRILE]: "2D5DC5",
    [StandardColor.LIMELIGHT_LENS]: "48473D",
    [StandardColor.STATUS_LIGHT]: "F88701",
    [StandardColor.YELLOWED_PLASTIC]: "FDFBE0",
    [StandardColor.WCP_ALUMINUM_GEARS]: "DFD4B6",
    [StandardColor.REDLINE_BODY]: "CFDBE5",
    [StandardColor.ANDYMARK_ALUMINUM_GEARS]: "A69E96",
    [StandardColor.ZINC_COATED_STEEL]: "E1E7EC",
    [StandardColor.DARK_GREY]: "787880",
    [StandardColor.ALUMINUM_GEARS]: "DED3B5",
    [StandardColor.WEDGETOP_TREAD]: "EDC57F",
    [StandardColor.BRONZE_BUSHINGS]: "EBCDA6",
    [StandardColor.BRASS_PNEUMATICS]: "CFA650"
};

const HEX = /^\s*#?([0-9a-f]{6}|[0-9a-f]{3})\s*$/i;
const CHANNEL = "\\s*(\\d{1,3})\\s*";
const RGB = new RegExp(
    `^\\s*(?:rgb\\s*\\()?${CHANNEL}[,\\s]${CHANNEL}[,\\s]${CHANNEL}\\)?\\s*$`,
    "i"
);

/**
 * The color `text` spells, as `parseColor` in robotColor.fs reads it: a hex
 * code (`4DD188`, `#4dd188`, `#4D8`) or red, green and blue from 0 to 255
 * (`77, 209, 136`). Spelled as six upper case digits; undefined for anything
 * else.
 */
export function parseColor(text: string): string | undefined {
    const hex = HEX.exec(text)?.[1];
    if (hex !== undefined) {
        const digits =
            hex.length === 3
                ? [...hex].map((digit) => digit + digit).join("")
                : hex;
        return digits.toUpperCase();
    }
    const rgb = RGB.exec(text);
    if (rgb === null) {
        return undefined;
    }
    const channels = rgb.slice(1, 4).map(Number);
    if (channels.some((channel) => channel > 255)) {
        return undefined;
    }
    return channels
        .map((channel) => channel.toString(16).padStart(2, "0"))
        .join("")
        .toUpperCase();
}

/** The standard color `text` spells, if it spells one. */
export function standardColorOf(text: string): StandardColor | undefined {
    const hex = parseColor(text);
    return Object.values(StandardColor).find(
        (color) => STANDARD_COLORS[color] === hex
    );
}
