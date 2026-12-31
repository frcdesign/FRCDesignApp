/** Reads what other CAD programs call parts: whose they are, what they'd be called here, and where they're bought. */
import type { Bought } from "./file.ts";

/** How each vendor's numbers look. */
const VENDORS: [vendor: string, number: RegExp][] = [
    ["West Coast Products", /\bWCP[- ]?\d{4}(-\d{3})?\b/i],
    ["REV Robotics", /\bREV-\d\d-\d{4}\b/i],
    ["AndyMark", /\bam-\d{4}[a-z]?\b/i],
    ["The Thrifty Bot", /\bTTB-\d{4}\b/i],
    ["VEXpro", /\b(217|276)-\d{4}(-\d{3})?\b/],
    ["McMaster-Carr", /(?<![A-Z0-9])\d{4,5}[A-Z]\d{1,4}(?![A-Z0-9])/]
];

/** What parts that are bought are called, and those a team makes seldom are. */
const BOUGHT =
    /\b(bearings?|bushings?|(cap|set|machine|shoulder)? ?screws?|bolts?|(lock|tee)? ?nuts?|locknuts?|washers?|shims?|rivets?|gears?|sprockets?|belts?|chain|flex wheels?|compliant wheels?|omni wheels?|wheels?|tread|grommets?|(gas|extension|compression|torsion|constant force) springs?|magnets?|motors?|cam followers?|(dowel|quick-release) pins?|retaining rings?|e-clips?|rod ends?|breakers?|limelight|cancoder|canrange|candle|pigeon|canivore|cylinder|solenoid|nut ?strip|tube plugs?|collars?|versahub|bhcs|shcs|fhcs|bhts|pdp|vrm|fuses?)\b/i;
const MADE =
    /\b(mount(s|ing)?|plates?|spacers?|cover|guards?|shields?|brackets?|holder|clearance|reference|mockup|duplicate|clearence|pulleys?|blocks?|axles?|foam|string|cables?|housings?|pc[ab]s?|case|lid)\b/i;

/** Parts of a swerve module that come with it. */
const SWERVE = /\bMK[345][a-z]?\b/;

/** A thread's size starts like a number a team would give a part. */
const THREAD = /^#?\d{1,2}-(18|20|24|28|32|36|40|56)\b(?!-)/;
/** How many parts have to be numbered alike for it to be how a team numbers them. */
const LEAST_NUMBERED = 8;

/** Which of a robot's parts its team numbered, and so makes, by how most of the numbers in its names look. */
export class Numbering {
    private readonly own = new Set<string>();

    constructor(names: Iterable<string>) {
        const alike = new Map<string, number>();
        for (const name of new Set(names)) {
            const look = lookOf(name);
            if (look) alike.set(look, (alike.get(look) ?? 0) + 1);
        }
        for (const [look, count] of alike) {
            if (count >= LEAST_NUMBERED) this.own.add(look);
        }
    }

    isOwn(name: string): boolean {
        const look = lookOf(name);
        return look !== undefined && this.own.has(look);
    }
}

/** How the number a name starts with looks, such as `0-0-A-0` for `1678-22-P-0319`. */
function lookOf(name: string): string | undefined {
    if (THREAD.test(name) || vendorIn(name)) return undefined;
    const [code = ""] =
        /^([a-z]{1,4}|[a-z]?\d+)([-_. ]([a-z]{1,2}|[a-z]?\d+[a-z]?)(?![a-z0-9."/]))+/i.exec(
            name.trim()
        ) ?? [];
    const groups = code.split(/[-_. ]/).filter((each) => /\d/.test(each));
    if (groups.length < 2 || code.replace(/\D/g, "").length < 5) {
        return undefined;
    }
    return code
        .replace(/\d+[a-z]?/gi, "0")
        .replace(/[a-z]/gi, "A")
        .replace(/[_. ]/g, "-");
}

function vendorIn(name: string) {
    for (const [vendor, number] of VENDORS) {
        const [partNumber] = number.exec(name) ?? [];
        if (partNumber) return { vendor, partNumber };
    }
    return undefined;
}

/** Whether a team cut or drilled it after buying it, so that the library's isn't the same shape. */
export function isModified(name: string): boolean {
    return /\b(modified|modded|shortened|cut down)\b/i.test(name);
}

/** What to buy, where the name says it's bought. */
export function boughtBy(name: string): Bought | undefined {
    const known = vendorIn(name);
    const plain = name
        .replace(/(_\d{1,2}|-\d)$/, "")
        .replace(/(?<![a-z])Rev ?\d+(?![a-z0-9])/gi, "")
        .replaceAll(known?.partNumber ?? "\0", "\0")
        // With what's left of a longer number, or a copy's
        .replace(/\0-\d{1,3}\b|\(\0\)(\s+\d+$)?|\0/g, " ")
        .replace(/\s+/g, " ")
        .replace(/[\s,_-]+$|^[\s,_-]+/g, "")
        .trim();
    const named = /[a-z]{3}/i.test(plain) ? plain : name;
    if (known) {
        const partNumber = known.partNumber.replace(/^wcp /i, "WCP-");
        return {
            name: named,
            vendor: known.vendor,
            partNumber,
            ...(known.vendor === "McMaster-Carr" && {
                url: `https://www.mcmaster.com/${partNumber}`
            })
        };
    }
    if (MADE.test(name) && !SWERVE.test(name)) return undefined;
    if (SWERVE.test(name) || /\bSDS\b/.test(name)) {
        return { name: named, vendor: "Swerve Drive Specialties" };
    }
    return BOUGHT.test(name) ? { name: named, vendor: "Any" } : undefined;
}

/** What names say in other words than the library's. */
const REWORDED: [RegExp, string][] = [
    // Onshape's own screws
    [/\bsocket button head cap\b/gi, "button head"],
    [/\bsocket countersunk head cap\b/gi, "flat head"],
    [/\bsocket head shoulder\b/gi, "shoulder"],
    [/\b0?\.2480?\b/g, "1/4"],
    [/\bnylon[- ]insert(ed)? (lock ?)?nut\b/gi, "nylock nut"],
    [/\bround spacer\b/gi, "spacer"],
    [/\bblind rivet\b/gi, "rivet"],
    [/\bthunder ?hex\b/gi, "rounded hex"],
    [/\bNutstrip\b/gi, "nut strip"],
    [/\bWD\b/g, "wide"]
];

/** The words of a name to look for in the library. */
export function wordsToFind(name: string): string[] {
    let text = name;
    for (const [from, to] of REWORDED) text = text.replace(from, to);
    return (
        text
            // A part number was looked for already
            .replace(/\([^()]*\b[a-z\d]+-\d{3}[^()]*\)/gi, " ")
            .replace(/\b\d{4,5}[A-Z]\d{2,4}(?![a-z0-9])/g, " ")
            .replace(/(\d)in\b/g, "$1")
            .replace(/(\d)(hex|round)\b/gi, "$1 $2")
            .replace(/\bx(?=[\d.])/gi, "x ")
            .replace(/[()_",#']/g, " ")
            .split(/\s+/)
            .filter(
                (word) =>
                    /[a-z0-9]/i.test(word) &&
                    !/^(x|in|a|for|part|mockup)$/i.test(word)
            )
    );
}

/** A bearing's number without what says how it's sealed, such as `R4A` in `R4A-2Z` and in `RA4ZZ`. */
export function bearingNumber(word: string): string | undefined {
    const [, flange = "", code] =
        /^(f?)(r\d{1,3}a?|ra4|\d{3,4})-?(2?zz?|2?rs|zzee)?$/i.exec(word) ?? [];
    return code && `${flange}${code.replace(/^ra4$/i, "r4a")}`.toLowerCase();
}
