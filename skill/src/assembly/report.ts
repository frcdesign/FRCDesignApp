/** What's found wrong with an assembly, and what it adds up to. A leaf: the viewer reads it too. */

export type CheckId =
    | "accept"
    | "bearing-fit"
    | "defaults"
    | "discontinued"
    | "gear-spacing"
    | "hole-edge"
    | "hole-size"
    | "loose-nut"
    | "loose-part"
    | "mass"
    | "overlap"
    | "reach"
    | "screw-hold"
    | "screw-length"
    | "single-screw"
    | "size"
    | "thread"
    | "uneven-edge";

export interface Finding {
    check: CheckId;
    /** An error won't go together, or breaks a limit. A warning might be meant. */
    severity: "error" | "warning";
    parts: string[];
    message: string;
    /** Where, in millimeters. */
    atMm?: [number, number, number];
    /** The pose it's in, where that's not `start`. */
    pose?: string;
}

/** Two parts held together, and how many screws and rivets go through both. */
export interface Joint {
    between: [string, string];
    fasteners: number;
}

export interface Report {
    findings: Finding[];
    /** Findings the file accepts, with its reason. */
    accepted: (Finding & { why: string })[];
    joints: Joint[];
    parts: number;
    massGrams: number;
    /** Parts whose mass isn't known, so isn't in the total. */
    massUnknown: string[];
    /** The most it spans along X, Y and Z, by pose. */
    sizeMm: Record<string, [number, number, number]>;
}
