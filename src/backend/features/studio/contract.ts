/** What the frontend and the command share with hosted robots: a leaf, so it lands in either bundle alone. */
import type {
    NewComment,
    PlacedComment
} from "../../../../skill/src/assembly/comment.ts";
import type { FirstTeam } from "../teams/contract";

export const MAX_STUDIO_NAME_LENGTH = 80;
export const MAX_TEAM_STUDIOS = 50;
export const MAX_STUDIO_DOCUMENTS = 200;
export const MAX_STUDIO_PACKS = 1000;
/** One file as it's sent, which is compressed. */
export const MAX_FILE_BYTES = 60_000_000;
/** All a published robot's files. */
export const MAX_STUDIO_BYTES = 150_000_000;

export const MAX_STUDIO_COMMENTS = 1000;
export const MAX_COMMENT_MESSAGES = 200;
/** A comment as it's sent, with its picture in base 64. */
export const MAX_COMMENT_BYTES = 15_000_000;

/** A stored file: the SHA-256 of its bytes. */
export const FILE_HASH = /^[0-9a-f]{64}$/;

/** One assembly of a robot, and where its files are. */
export interface StudioDocument {
    /** Its path beside the top assembly's, which others name it by. */
    file: string;
    name: string;
    /** Its `AssemblyScene`, as gzipped JSON. */
    scene: string;
    /** Its checks' `Report`, as gzipped JSON. */
    report: string;
}

/** What the command publishes, built and checked on the computer it ran on. */
export interface StudioManifest {
    /** The top assembly first. */
    documents: StudioDocument[];
    /** Every file of meshes that the documents' scenes name; see `mesh-pack.ts`. Absent where they hold their own. */
    packs?: string[];
    /** A PNG. */
    picture: string;
    parts: number;
    massGrams: number;
    /** Whether some parts have no mass. */
    isMassPartial: boolean;
    units: "in" | "mm";
}

/** An example robot, which the build makes from the repository's own assembly. */
export interface StudioExample {
    /** Names it in its page's url, so it never changes. */
    id: string;
    name: string;
    manifest: StudioManifest;
}

/** Lists every {@link StudioExample}, among the app's static files. */
export const EXAMPLES_PATH = "/studio-examples.json";

/** Beside the build's own chunks, so an open page still finds the last release's. */
export function exampleFilePath(hash: string): string {
    return `/assets/studio/${hash}.bin`;
}

/** A robot in a list. */
export interface StudioSummary {
    id: string;
    name: string;
    /** Absent for an example, which is nobody's. */
    team?: FirstTeam;
    isPublic: boolean;
    /** Absent until it's first published. */
    published?: Omit<StudioManifest, "documents">;
}

/** `GET /api/studios`. */
export interface StudiosOut {
    /** The caller's teams', the last changed first. */
    mine: StudioSummary[];
    /** Robots to learn from, which come with the app. */
    examples: StudioSummary[];
    /** Every other team's public ones. */
    shared: StudioSummary[];
}

/** `GET /api/studios/:studioId`. */
export interface StudioOut extends StudioSummary {
    documents: StudioDocument[];
    /** Whether the caller is on its team, who alone read its comments and write them. */
    canComment: boolean;
    /** What its managers can change; absent for everybody else. */
    manage?: {
        /** What opens it for whoever has the link; absent while there's none. */
        linkToken?: string;
    };
}

export interface CreateStudioIn {
    teamId: string;
    name: string;
}

export interface UploadKeyOut {
    id: string;
    /** Shown once: only its hash is kept. */
    uploadKey: string;
}

export interface StudioSettingsIn {
    name?: string;
    isPublic?: boolean;
    /** `new` replaces the link, so the last one stops working. */
    link?: "new" | "none";
}

/** `POST /api/studio-upload/missing`: which files the robot doesn't have yet. */
export interface MissingFilesIn {
    files: string[];
}

export interface MissingFilesOut {
    missing: string[];
}

export interface PublishOut {
    /** Where it's shown. */
    url: string;
}

/** `POST /api/studios/:studioId/comments`. */
export interface NewStudioComment extends NewComment {
    /** The assembly it's on. */
    file: string;
    /** A PNG, in base 64. */
    picture?: string;
}

/** Every comment on a robot, the oldest first; parts are named as in each one's own file. */
export interface StudioCommentsOut {
    comments: PlacedComment[];
}

/** `GET /api/agent/robots`: the teams' of whoever the agent acts for. */
export interface AgentRobotsOut {
    robots: AgentRobot[];
}

export interface AgentRobot {
    id: string;
    name: string;
    team?: FirstTeam;
    isPublished: boolean;
    openComments: number;
    url: string;
}
