/** How a team builds, and the material it designs from: a leaf, as `contract.ts` is. */
import type { FirstTeam } from "../teams/contract";

/** What a team can make parts with, itself or through a sponsor. */
export enum TeamTool {
    HAND_TOOLS = "hand-tools",
    SAW = "saw",
    DRILL_PRESS = "drill-press",
    PRINTER = "3d-printer",
    ROUTER = "cnc-router",
    LASER = "laser-or-waterjet",
    MILL = "mill",
    CNC_MILL = "cnc-mill",
    LATHE = "lathe",
    WELDER = "welder"
}

/** What a team says of itself in its own words. */
export enum SetupField {
    MATERIALS = "materials",
    DRIVETRAIN = "drivetrain",
    MOTORS = "motors",
    ELECTRONICS = "electronics",
    HARDWARE = "hardware",
    ALWAYS = "always"
}

export const MAX_SETUP_FIELD_LENGTH = 1000;

/** What rarely changes from one robot to the next. Anything nobody has said is absent. */
export type TeamSetup = {
    tools?: TeamTool[];
} & Partial<Record<SetupField, string>>;

export const MAX_REFERENCES = 100;
export const MAX_REFERENCE_TITLE_LENGTH = 120;
export const MAX_REFERENCE_NOTE_LENGTH = 1000;
export const MAX_REFERENCE_NAME_LENGTH = 200;
/** Letters, whether it's what somebody wrote or what a PDF says. */
export const MAX_REFERENCE_TEXT_LENGTH = 2_000_000;
/** Under the most a request can be. */
export const MAX_REFERENCE_BYTES = 90_000_000;
/** A picture is sent to an agent whole. */
export const MAX_REFERENCE_PICTURE_BYTES = 4_000_000;
/** All of one team's files. */
export const MAX_REFERENCES_BYTES = 1_000_000_000;

/** What can be kept as a file. Text is kept as text. */
export const REFERENCE_FILE_TYPES = [
    "application/pdf",
    "image/jpeg",
    "image/png"
] as const;
export type ReferenceFileType = (typeof REFERENCE_FILE_TYPES)[number];

/** Between the pages of a PDF's text. */
export const PAGE_BREAK = "\f";

/** A document, picture, link or notes a team gives its AI agents to design from. */
export interface TeamReference {
    id: string;
    title: string;
    /** What it's good for. */
    note?: string;
    url?: string;
    file?: { name: string; type: ReferenceFileType; bytes: number };
    /** Whether an agent can read its words. */
    hasText: boolean;
    /** In ISO 8601. */
    addedAt: string;
    /** Whether the caller added it, or is one of the team's admins. */
    canDelete: boolean;
}

export interface TeamSetupOut {
    teamId: string;
    /** Absent for someone on their own. */
    team?: FirstTeam;
    setup: TeamSetup;
    /** The newest first. */
    references: TeamReference[];
}

/** `GET /api/team-setups`: every team the caller is on. Theirs alone is there once they've added something by themselves. */
export interface TeamSetupsOut {
    setups: TeamSetupOut[];
}

/** `PUT /api/team-setups`. What's left out stays, and an empty text or `null` clears. */
export interface TeamSetupIn {
    /** Absent for someone on their own. */
    teamId?: string;
    setup: { tools?: TeamTool[] | null } & Partial<Record<SetupField, string>>;
}

/** `POST /api/team-references`: a link, or words. */
export interface NewReferenceIn {
    teamId?: string;
    title: string;
    note?: string;
    url?: string;
    text?: string;
}

/** The query of `POST /api/team-references/file`, whose body is the file. */
export interface NewReferenceFileIn {
    teamId?: string;
    title: string;
    note?: string;
    name: string;
}

export interface NewReferenceOut {
    id: string;
}

/** What `frcdesign.json` beside a robot needs, for its checks to know what the team said. */
export interface SetupSettings {
    format: 1;
    allow: ("pocketed" | "billet" | "lathe")[];
    prefer?: "WCP" | "REV";
}

/** A team's setup as its agents are given it. */
export interface AgentTeamOut extends Omit<TeamSetupOut, "references"> {
    references: Omit<TeamReference, "canDelete">[];
    /** What nobody has said yet, to ask about. */
    notSaid: string[];
    settings: SetupSettings;
    /** Most preferred first. */
    vendors: string[];
    colors: { name: string; hex: string }[];
}

/** `GET /api/agent/team-setups`. */
export interface AgentTeamsOut {
    teams: AgentTeamOut[];
}
