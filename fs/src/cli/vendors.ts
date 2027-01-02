// The vendors part sets share, spelled as the released sets (bearings, bushings, bearing hats) spell them.
import { Enum } from "./tables.ts";

export interface Vendor {
    /** The option id in every part set's vendor enum. */
    id: string;
    /** The option's name. */
    name: string;
    /** Who the vendor is, spelled out: the part's Vendor property. */
    company: string;
}

export const VENDORS = {
    WCP: { id: "WCP", name: "WCP", company: "West Coast Products" },
    ANDYMARK: { id: "ANDYMARK", name: "AndyMark", company: "AndyMark" },
    REV: { id: "REV", name: "REV", company: "REV Robotics" },
    THRIFTYBOT: { id: "THRIFTYBOT", name: "ThriftyBot", company: "The Thrifty Bot" },
    SWYFT: { id: "SWYFT", name: "Swyft", company: "SWYFT Robotics" },
    SDS: { id: "SDS", name: "SDS", company: "Swerve Drive Specialties" },
    LAI: { id: "LAI", name: "LAI", company: "Last Anvil Innovations" },
    CTRE: { id: "CTRE", name: "CTRE", company: "CTR Electronics" },
    VEX: { id: "VEX", name: "VEX", company: "VEX Robotics" },
    GOBILDA: { id: "GOBILDA", name: "goBILDA", company: "goBILDA" },
    MCMASTER: { id: "MCMASTER", name: "McMaster-Carr", company: "McMaster-Carr" },
    EIGHTY_TWENTY: { id: "EIGHTY_TWENTY", name: "80/20", company: "80/20" },
    MK: { id: "MK", name: "MK Battery", company: "MK Battery" },
    ADAFRUIT: { id: "ADAFRUIT", name: "Adafruit", company: "Adafruit Industries" },
    GRAPPLE: { id: "GRAPPLE", name: "Grapple Robotics", company: "Grapple Robotics" },
    PWF: { id: "PWF", name: "Playing With Fusion", company: "Playing With Fusion" },
    FERRULES_DIRECT: { id: "FERRULES_DIRECT", name: "Ferrules Direct", company: "Ferrules Direct" },
    CZH_LABS: { id: "CZH_LABS", name: "CZH-LABS", company: "CZH-LABS" },
    REDUX: { id: "REDUX", name: "Redux", company: "Redux Robotics" },
    LIMELIGHT: { id: "LIMELIGHT", name: "Limelight", company: "Limelight Vision" },
    ARDUCAM: { id: "ARDUCAM", name: "Arducam", company: "Arducam" },
    ORANGE_PI: { id: "ORANGE_PI", name: "Orange Pi", company: "Orange Pi" },
    BRAINBOXES: { id: "BRAINBOXES", name: "Brainboxes", company: "Brainboxes" },
    ANDERSON: { id: "ANDERSON", name: "Anderson Power", company: "Anderson Power" },
    TP_LINK: { id: "TP_LINK", name: "TP-Link", company: "TP-Link" }
} as const satisfies Record<string, Vendor>;

export type VendorId = keyof typeof VENDORS;

/** A part set's vendor enum, `enumName`, offering `ids` in that order. */
export function vendorEnum(enumName: string, ids: readonly VendorId[]): Enum {
    return new Enum(
        enumName,
        [...ids],
        Object.fromEntries(ids.map((id) => [id, VENDORS[id].name]))
    );
}
