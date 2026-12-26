/** What's found wrong with an assembly, and what it adds up to. A leaf: the viewer reads it too. */

export type CheckId =
    | "accept"
    | "arm-drive"
    | "arm-encoder"
    | "bearing-fit"
    | "chain-run"
    | "defaults"
    | "discontinued"
    | "electronics"
    | "gear-spacing"
    | "hole-edge"
    | "hole-size"
    | "loose-nut"
    | "loose-part"
    | "mass"
    | "motor-controller"
    | "overlap"
    | "reach"
    | "screw-hold"
    | "screw-length"
    | "single-screw"
    | "shaft-slide"
    | "sharp-corner"
    | "shop"
    | "size"
    | "thread"
    | "tool-access"
    | "tube-crush"
    | "uneven-edge"
    | "wiring";

export interface Finding {
    check: CheckId;
    /**
     * An error won't go together, or breaks a limit. A warning is probably wrong. A consideration is often a mistake, but
     * someone has to decide.
     */
    severity: "error" | "warning" | "consideration";
    parts: string[];
    message: string;
    /** Where, in millimeters. */
    atMm?: [number, number, number];
    /** What its parts are now. `accept` repeats it, so that changing them asks again. */
    state?: string;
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
