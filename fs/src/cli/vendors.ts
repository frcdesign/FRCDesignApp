// Every part set's vendors: the table in docs/featurescripts/featurescript-style.md ("Vendor ids and names"), which a
// test checks against this.
import { Enum } from "./tables.ts";

export interface Vendor {
    /** The option id in every part set's vendor enum. */
    id: string;
    /** The option's name, and the part's Vendor property. */
    name: string;
    /** Who the vendor is, spelled out. */
    company: string;
}

export const VENDORS = {
    WCP: { id: "WCP", name: "WCP", company: "West Coast Products" },
    AM: { id: "AM", name: "AndyMark", company: "AndyMark" },
    REV: { id: "REV", name: "REV", company: "REV Robotics" },
    TTB: { id: "TTB", name: "ThriftyBot", company: "The Thrifty Bot" },
    SWYFT: { id: "SWYFT", name: "Swyft", company: "Swyft Robotics" },
    SDS: { id: "SDS", name: "SDS", company: "Swerve Drive Specialties" },
    LAI: { id: "LAI", name: "LAI", company: "Last Anvil Innovations" },
    CTRE: { id: "CTRE", name: "CTRE", company: "CTR Electronics" },
    VEX: { id: "VEX", name: "VEX", company: "VEX Robotics" },
    GOBILDA: { id: "GOBILDA", name: "goBILDA", company: "goBILDA" },
    MCMASTER: { id: "MCMASTER", name: "McMaster-Carr", company: "McMaster-Carr" }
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
