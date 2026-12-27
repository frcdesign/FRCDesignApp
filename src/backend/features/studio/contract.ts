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
/** All one version's files. */
export const MAX_STUDIO_BYTES = 150_000_000;
/** All a robot's versions', which share the files that are the same. */
export const MAX_STORED_BYTES = 2_000_000_000;
export const MAX_STUDIO_VERSIONS = 1000;
export const MAX_VERSION_NAME_LENGTH = 80;
export const MAX_VERSION_NOTE_LENGTH = 1000;
export const MAX_SOURCE_FILES = 500;

export const MAX_STUDIO_PROPOSALS = 100;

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
    /** How many of those are still blocks to design. Absent for one published before these were counted. */
    mockups?: number;
    massGrams: number;
    /** Whether some parts have no mass. */
    isMassPartial: boolean;
    units: "in" | "mm";
}

/** The files a robot is designed in, which only its team can read. */
export interface StudioSource {
    /** The top assembly's path. */
    top: string;
    /** Each file's hash, as gzipped, by its path in the folder that holds them all. See {@link isSourcePath}. */
    files: Record<string, string>;
}

/** Whether a path stays inside the folder it's put in, on every computer. */
export function isSourcePath(path: string): boolean {
    return (
        path.length <= 300 &&
        // eslint-disable-next-line no-control-regex
        !/[\\:\u0000-\u001f]/.test(path) &&
        path
            .split("/")
            .every((each) => each !== "" && each !== "." && each !== "..")
    );
}

/** What a publish is made from. The server refuses one made from an older version than the robot's. */
interface PublishBase {
    /** The version whose files were changed, or 0 for none. Absent to publish over whatever is there. */
    base?: number;
}

/** `POST /api/studio-upload/publish`, which makes a version. */
export interface PublishIn extends StudioManifest, PublishBase {
    source: StudioSource;
    /** The version's. */
    name?: string;
    /** What changed since the last version, and why. */
    note?: string;
    /** The robot's version whose changes a proposal now has, for one that had fallen behind. */
    onto?: number;
    /** What a proposal is for, now that it's changed. */
    about?: string;
}

/** One of a robot's versions. */
export interface StudioVersion {
    number: number;
    /** Absent for one nobody named. */
    name?: string;
    /** When it was made, in ISO 8601. */
    at: string;
    /** What changed in it and why, in the words of whoever published it. */
    note?: string;
}

/** `GET /api/studios/:studioId/versions`, and what each change to them answers. */
export interface StudioVersionsOut {
    /** The newest first, which is the one shown. */
    versions: StudioVersion[];
}

/** `GET /api/studios/:studioId/versions/:number`. */
export interface StudioVersionOut extends StudioVersion {
    documents: StudioDocument[];
    /** Absent for one published before these were kept. */
    source?: StudioSource;
}

/** `GET /api/studios/:studioId/compare?from=1&to=2`. Without `from`, a proposal is compared with the robot it was made from. */
export interface ComparedVersionsOut {
    from: ComparedVersion;
    to: ComparedVersion;
}

export interface ComparedVersion extends StudioVersion {
    /** The top assembly, which has every part. */
    document: StudioDocument;
}

/** `POST /api/studios/:studioId/versions`: a new version, the same as an earlier one. */
export interface NewVersionIn {
    /** Which one, whose name it keeps unless it's given another. The newest without. */
    from?: number;
    name?: string;
}

/** `PUT /api/studios/:studioId/versions/:number`. */
export interface VersionNameIn {
    name: string;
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
    /** Whether the caller is on its team, or an admin if it's an example, who alone read its comments and write them. */
    canComment: boolean;
    /** The number of the one that's shown, for its team alone. */
    version?: number;
    /** What it proposes, if it's a proposal and not a robot. */
    proposal?: OpenedProposal;
    /** What its managers can change; absent for everybody else. */
    manage?: {
        /** What opens it for whoever has the link; absent while there's none. */
        linkToken?: string;
    };
}

export const PROPOSAL_STATUSES = ["open", "merged", "closed"] as const;
export type ProposalStatus = (typeof PROPOSAL_STATUSES)[number];

/** A copy of a robot that an idea is modeled in, apart from it until it's merged. It's a studio of its own, by the same id. */
export interface StudioProposal {
    id: string;
    name: string;
    /** What it's for, and what it gains and costs. It's the note of the version it becomes. */
    description: string;
    status: ProposalStatus;
    /** When it was made, in ISO 8601. */
    at: string;
    /** Whether anything has been published to it yet. */
    isModeled: boolean;
    /** Whether it adds blocks that aren't designed yet. */
    isBlocks: boolean;
    /** The robot's comment that asked for it. */
    commentId?: string;
    /** The version of the robot it became. */
    mergedVersion?: number;
}

/** A proposal on its own page. */
export interface OpenedProposal extends StudioProposal {
    robot: { id: string; name: string };
    /** The robot's version it's made from. */
    base: number;
    /** Whether the robot has changed since, so that merging would undo that. */
    isBehind: boolean;
    /** Whether the caller can merge it, as whoever can change the robot can. */
    canMerge: boolean;
}

/** `GET /api/studios/:studioId/proposals`. */
export interface StudioProposalsOut {
    /** The newest first. */
    proposals: StudioProposal[];
}

/** `POST /api/agent/robots/:studioId/proposals`. */
export interface NewProposalIn {
    name: string;
    description: string;
    commentId?: string;
}

export interface NewProposalOut {
    id: string;
    /** Where it's shown. */
    url: string;
}

/** `POST /api/studios/:studioId/proposal/status`. */
export interface ProposalStatusIn {
    status: Exclude<ProposalStatus, "merged">;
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
export interface MissingFilesIn extends PublishBase {
    files: string[];
}

export interface MissingFilesOut {
    missing: string[];
}

export interface PublishOut {
    /** Where it's shown. */
    url: string;
    version: number;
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

/** `GET /api/agent/robots`: the teams' of whoever the agent acts for, and the examples if they're an admin. */
export interface AgentRobotsOut {
    robots: AgentRobot[];
}

export interface AgentRobot extends AgentProposal {
    /** Absent for an example. */
    team?: FirstTeam;
    isPublished: boolean;
    /** The open ones. */
    proposals: AgentProposal[];
}

export interface AgentProposal {
    id: string;
    name: string;
    openComments: number;
    /** When the team last wrote something no AI has answered, in ISO 8601. */
    askedAt?: string;
    url: string;
}
