/** What's found wrong with an assembly, and what it adds up to. A leaf: the viewer reads it too. */

import type { GuideId } from "./guides.ts";

export type CheckId =
    | "accept"
    | "arm-drive"
    | "arm-encoder"
    | "balance"
    | "battery"
    | "bearing-fit"
    | "bearing-retention"
    | "bumper-gap"
    | "chain-run"
    | "crush-block"
    | "custom-tube"
    | "defaults"
    | "discontinued"
    | "electronics"
    | "energy-chain"
    | "game-piece"
    | "gear-spacing"
    | "hole-edge"
    | "hole-size"
    | "imu"
    | "loose-nut"
    | "loose-part"
    | "loose-plug"
    | "no-mechanism"
    | "mass"
    | "motor-controller"
    | "nut-side"
    | "origin"
    | "outside-frame"
    | "overlap"
    | "paired-collars"
    | "piece-sensor"
    | "plate-dips"
    | "plate-flimsy"
    | "plate-motor"
    | "plate-pockets"
    | "plate-joins"
    | "plate-round"
    | "plate-rib"
    | "plate-size"
    | "motor-bore"
    | "motor-spacer"
    | "print-bore"
    | "print-flange"
    | "print-gearbox"
    | "print-teeth"
    | "reach"
    | "run-fit"
    | "screw-hold"
    | "screw-length"
    | "single-screw"
    | "shaft-slide"
    | "sharp-corner"
    | "shop"
    | "size"
    | "long-shaft"
    | "tapped-plate"
    | "tensioner-place"
    | "thin-jackshaft"
    | "thread"
    | "through-screw"
    | "tool-access"
    | "tube-plug"
    | "uneven-edge"
    | "upright-electronics"
    | "wire-room"
    | "wiring";

/** What `assembly fix` changes in a file to settle a finding. */
export interface Change {
    /** The assembly inside this one whose file it's in, as `Intake/`, or `""` for this one's own. */
    folder: string;
    /** From the top of the file, as `["parts", "Arm", "corner"]`. */
    at: (string | number)[];
    /** What to put there, or nothing to take it out. */
    to?: unknown;
    /** For a screw's length, how much more it needs, in place of `to`. */
    longerMm?: number;
}

export interface Finding {
    check: CheckId;
    /**
     * An error won't go together, or breaks a limit. A warning is probably wrong. A consideration is often a mistake, but
     * someone has to decide.
     */
    severity: "error" | "warning" | "consideration";
    parts: string[];
    /** What's wrong, in a sentence anyone can read. */
    message: string;
    /** What to do about it, where the message doesn't make that plain. */
    fix?: string;
    /** Where there's more about it. */
    guide?: GuideId;
    /** What to change in the file, by its fields' names: for an agent, and never shown to a person. */
    inFile?: string;
    /** What settles it, where there's one clear answer. */
    changes?: Change[];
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
    /** Errors, then warnings. */
    findings: Finding[];
    /** Considerations, by subject. */
    guidance: Finding[];
    /** Findings the file accepts, with its reason. */
    accepted: (Finding & { why: string })[];
    joints: Joint[];
    parts: number;
    massGrams: number;
    /** Parts whose mass isn't known, so isn't in the total. */
    massUnknown: string[];
    /** Entries still to be designed. */
    mockups: string[];
    /** The most it spans along X, Y and Z, by pose. */
    sizeMm: Record<string, [number, number, number]>;
}

/** What people call a part: its own name, and which copy, as `Pan Screws <2>`. */
export function labelOf(id: string): string {
    return id
        .split("/")
        .at(-1)!
        .replace(/#(\d+)$/, " <$1>");
}

/** A few parts in words, and how many more there are. */
export function listed(ids: readonly string[], most = 3): string {
    const names = [...new Set(ids.map(labelOf))];
    if (names.length > most) {
        const rest = names.length - most;
        return `${names.slice(0, most).join(", ")} and ${rest} more`;
    }
    const last = names.at(-1) ?? "";
    return names.length > 1
        ? `${names.slice(0, -1).join(", ")} and ${last}`
        : last;
}
