/**
 * The kinds of gear built by `buildTurnedGear` (turnedGear.fs), each from its parts' turned shapes (turned.ts), measured
 * off the layers `measureSectioned` cut their vendors' models into. A kind names the parts it builds, what they have,
 * and how near a built part's volume is to its vendor's model's. Every sectioned gear is in one.
 */

import type { Turned } from "./turned.ts";

export interface GearKind {
    id: string;
    /** The part numbers it builds. */
    parts: readonly string[];
    /** Whether a part's turned shape is this kind's: throws where it isn't. */
    check(turned: Turned, partNumber: string): void;
    /** How far a built gear's volume may stray from its vendor's model's, as a fraction. */
    tolerance: number;
    /** A part's pockets' floors' fillets, in mm, if they have them: a section across the axis doesn't show them. */
    pocketFillet?(partNumber: string): number | undefined;
}

const range = (prefix: string, from: number, to: number, digits = 4): string[] =>
    Array.from({ length: to - from + 1 }, (_, i) => `${prefix}${String(from + i).padStart(digits, "0")}`);

function expect(partNumber: string, condition: boolean, message: string): void {
    if (!condition) throw new Error(`${partNumber}: ${message}`);
}

/**
 * Hubbed hex plate gears: a hub each side, round the hex, the teeth's tips chamfered, and AndyMark's pocketed both
 * sides about a web in the middle. AndyMark's 20 and 32 DP hex gears, and WCP's 10 and 32 DP.
 */
export const PLATE: GearKind = {
    id: "plate",
    parts: [
        ...["am-3484", "am-4389", "am-4665", "am-4390", "am-3534", "am-3645", "am-3820", "am-3646", "am-3485", "am-3647", "am-4720"],
        ...["am-4391", "am-4392", "am-5134", "am-3536", "am-5136", "am-3537", "am-4186", "am-5138", "am-3538", "am-3976", "am-5139"],
        ...["am-5140", "am-5141", "am-5142", "am-4367", "am-4733", "am-5143", "am-5146", "am-5149", "am-5152", "am-5154", "am-5156"],
        ...["am-4212", "am-5131", "am-4213", "am-5132", "am-4214", "am-3535", "am-5133", "am-5135", "am-4709", "am-4710", "am-4711"],
        ...["am-4712", "am-4713", "am-4714", "am-4715", "am-4215", "am-3815", "am-5137", "am-3486", "am-3816", "am-3718", "am-3487"],
        ...["am-4393", "am-4394", "am-3819", "am-4395", "am-3488", "am-3821", "am-3822", "am-5147", "am-5148", "am-5151", "am-5153"],
        ...["am-5155", "am-5157", "am-4324", "am-4325", "am-4326", "am-4327", "am-4328", "am-3694", "am-3533", "am-4330", "am-4331"],
        ...["am-4332", "am-4333", "am-4334", "am-4335"],
        ...["WCP-0552", "WCP-0750", "WCP-0741", "WCP-0746", "WCP-0747", "WCP-0748", "WCP-0749"]
    ],
    check(turned, partNumber) {
        expect(partNumber, turned.bore.shape === "hex", "its bore isn't a hex");
        expect(partNumber, turned.hubs.bottom !== undefined && turned.hubs.top !== undefined, "it hasn't a hub each side");
        expect(partNumber, turned.holes.length === 0, "it has holes");
        expect(partNumber, (turned.pockets.bottom === undefined) === (turned.pockets.top === undefined), "it's pocketed one side");
    },
    tolerance: 0.02,
    // WCP's 32 DP gears' are 0.1 in., as its HXL gears' are: fitted to their models' volumes, 2.59 mm to 2.62 mm
    pocketFillet: (partNumber) => (["WCP-0747", "WCP-0748", "WCP-0749"].includes(partNumber) ? 2.54 : undefined)
};

/**
 * WCP's SplineXL gears: plates notched at the bore, the steel ones from 46T pocketed one side (two of WCP's models are
 * the other way up), and from 52T holed.
 */
export const SPLINE_XL: GearKind = {
    id: "splineXl",
    parts: [...range("WCP-", 1082, 1107), ...range("WCP-", 1191, 1216)],
    check(turned, partNumber) {
        expect(partNumber, turned.bore.shape === "splineXl", "its bore isn't SplineXL");
        expect(partNumber, Object.keys(turned.hubs).length === 0, "it has a hub");
        expect(partNumber, turned.pockets.top === undefined || turned.pockets.bottom === undefined, "it's pocketed both sides");
    },
    tolerance: 0.02,
    // Web-Pocketed Gears.PDF: 0.125 in. The 46T's narrow pocket's are 0.1 in.: fitted to its model's volume, 2.48 mm
    pocketFillet: (partNumber) => (partNumber === "WCP-1088" ? 2.54 : 3.175)
};

/**
 * REV's 18T to 80T 1/2 in. hex gears and its SplineXS gears: a 45 degree hub each side, the bottom one notched, and
 * from 30T a pocket from below and a narrower bottom hub. Its 72T and 80T have holes.
 */
export const REV_HUBBED: GearKind = {
    id: "revHubbed",
    parts: [...range("REV-21-", 1920, 1945), "REV-21-1947", "REV-21-1951", "REV-21-4005", "REV-21-4006", "REV-21-4007", "REV-21-4008"],
    check(turned, partNumber) {
        expect(partNumber, ["hex", "splineXs"].includes(turned.bore.shape), "its bore isn't a hex or SplineXS");
        expect(partNumber, turned.hubs.bottom !== undefined && turned.hubs.top !== undefined, "it hasn't a hub each side");
        expect(partNumber, turned.notches.length === 1 && !turned.notches[0]!.top, "it isn't notched below");
    },
    tolerance: 0.025
};

/** REV's 14T to 16T rounded hex gears: no hub, the teeth chamfered deep, notched. */
export const REV_ROUNDED: GearKind = {
    id: "revRounded",
    parts: ["REV-21-3361", "REV-21-3362", "REV-21-2196"],
    check(turned, partNumber) {
        expect(partNumber, turned.bore.shape === "hex" && turned.bore.roundedDiameter !== undefined, "its bore isn't a rounded hex");
        expect(partNumber, Object.keys(turned.hubs).length === 0, "it has a hub");
    },
    tolerance: 0.015
};

/**
 * Solid motor pinions, hubbed on one side or neither: keyed, Falcon, round and SplineXS bores, from WCP, AndyMark and
 * REV.
 */
export const PINION: GearKind = {
    id: "pinion",
    parts: [
        ...["am-4146", "am-4147", "am-0741", "am-0034", "am-0259", "am-4075", "am-2357", "am-4880", "am-4148", "am-4323"],
        ...["am-3482", "am-4032", "am-4319", "am-4320", "am-3657", "am-4321", "am-4322"],
        ...["REV-21-1998", "REV-21-1999", "REV-21-2000", "REV-21-2001", "REV-21-2002", "REV-41-1660"],
        ...["WCP-1005", "WCP-0904", "WCP-0905", "WCP-0489", "WCP-0490", "WCP-0491", "WCP-0492", "WCP-0493", "WCP-0494", "WCP-0495"],
        ...["WCP-0899", "WCP-0900", "WCP-0901", "WCP-1136", "WCP-0902", "WCP-0903", "WCP-1234", "WCP-1235", "WCP-1236", "WCP-0898"],
        ...["WCP-1150", "WCP-1151", "WCP-0740", "WCP-0739", "WCP-1464"]
    ],
    check(turned, partNumber) {
        expect(partNumber, Object.keys(turned.pockets).length === 0, "it's pocketed");
        expect(partNumber, turned.holes.length === 0, "it has holes");
    },
    tolerance: 0.03
};

export const KINDS: readonly GearKind[] = [PLATE, SPLINE_XL, REV_HUBBED, REV_ROUNDED, PINION];

const BY_PART = new Map<string, GearKind>();
for (const kind of KINDS) {
    for (const part of kind.parts) {
        const other = BY_PART.get(part);
        if (other) throw new Error(`${part} is in both ${other.id} and ${kind.id}`);
        BY_PART.set(part, kind);
    }
}

/** The kind building a part, or none for one of WCP's measured gears. */
export const kindOf = (partNumber: string): GearKind | undefined => BY_PART.get(partNumber);
