/** What's found wrong with an assembly, and what it adds up to. A leaf: the viewer reads it too. */

import type { Guide, GuideId } from "./guides.ts";
import type { TopicId } from "./topics.ts";

/** Every check of ours. Files and scripts name them, so one is only ever retired, in `skill/checks/retired.json`. */
export const CHECK_IDS = [
    "accept",
    "arm-drive",
    "arm-encoder",
    "balance",
    "battery-access",
    "battery",
    "bearing-fit",
    "bearing-retention",
    "bumper-gap",
    "bushing-speed",
    "chain-run",
    "check-script",
    "crush-block",
    "custom-tube",
    "defaults",
    "discontinued",
    "electronics",
    "energy-chain",
    "game-piece",
    "gear-spacing",
    "gear-strength",
    "ground-clearance",
    "hard-stop",
    "hole-edge",
    "hole-size",
    "imported",
    "imu",
    "long-shaft",
    "lookalike",
    "loose-nut",
    "loose-part",
    "loose-plug",
    "mass",
    "motor-bore",
    "motor-controller",
    "motor-load",
    "motor-spacer",
    "no-mechanism",
    "nut-side",
    "on-the-way",
    "origin",
    "outside-frame",
    "overlap",
    "pan-snag",
    "paired-collars",
    "piece-gap",
    "piece-path",
    "piece-sensor",
    "piece-squeeze",
    "plate-dips",
    "plate-flimsy",
    "plate-joins",
    "plate-motor",
    "plate-pockets",
    "plate-rib",
    "plate-round",
    "plate-size",
    "plate-tube",
    "print-bore",
    "print-flange",
    "print-gearbox",
    "print-teeth",
    "reach",
    "rope-length",
    "run-fit",
    "run-wrap",
    "screw-alone",
    "screw-hold",
    "screw-length",
    "sold-length",
    "screw-overhang",
    "shaft-overhang",
    "shaft-slide",
    "shaft-strength",
    "shaft-support",
    "sharp-corner",
    "shop",
    "single-screw",
    "size",
    "slide-overlap",
    "small-pocket",
    "stage",
    "starting-configuration",
    "strip-thread",
    "tapped-plate",
    "tensioner-place",
    "thin-jackshaft",
    "thread",
    "through-screw",
    "tool-access",
    "tube-length",
    "tube-plug",
    "uneven-edge",
    "uneven-pair",
    "uneven-shaft",
    "uneven-sides",
    "unused-travel",
    "upright-electronics",
    "signal-light",
    "wire-room",
    "wire-route",
    "wiring",
    "wrong-way"
] as const;
export type CheckId = (typeof CHECK_IDS)[number];
/** One of ours, or a team's own by its file's name. */
export type CheckName = CheckId | `team/${string}`;

/** A section of an article, as `topic#section`. */
export type ArticlePart = `${TopicId}#${string}`;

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
    check: CheckName;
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
    guide?: GuideId | CheckName;
    /** The part of an article that talks through what to do. */
    article?: ArticlePart;
    /** What to change in the file, by its fields' names: for an agent, and never shown to a person. */
    inFile?: string;
    /** What settles it, where there's one clear answer. */
    changes?: Change[];
    /** Where, in millimeters. */
    atMm?: [number, number, number];
    /** How far its parts go into each other, in millimeters, where they overlap. */
    byMm?: number;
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
    /** Checks the team turned off, with its reason. Absent in reports from before they could be. */
    off?: { check: CheckId; why: string }[];
    /** Where there's block CAD, whose detailed checks wait: all of it, or none, but for the `others`. */
    blockCad?: { isWhole: boolean; others: string[] };
    /** The guides of a team's own checks that found something, by check. */
    guides?: Record<string, Guide>;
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

/** What people call a check: `team/long-chain` is "Long chain". */
export function titleOf(check: string): string {
    const words = check.split("/").at(-1)!.replaceAll("-", " ");
    return words.charAt(0).toUpperCase() + words.slice(1);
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

/** What tells a finding from others, before and after a change. */
export function nameOf({ check, parts, pose, inFile }: Finding): string {
    // Those have no parts to tell them apart by
    const own = check === "accept" ? inFile : undefined;
    // Fixing some of an entry's copies leaves the rest named apart
    const entries = parts.map((id) => id.replace(/#\d+$/, ""));
    return JSON.stringify([check, entries, pose, own]);
}
