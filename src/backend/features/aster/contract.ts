/** What the frontend and the command share with hosted robots: a leaf, so it lands in either bundle alone. */
import type {
    Author,
    NewComment,
    PlacedComment
} from "../../../../skill/src/assembly/comment.ts";
import type { Rename } from "../../../../skill/src/assembly/relink.ts";
import type { AsterTool } from "../analytics/usage";
import type { FirstTeam } from "../teams/contract";
import type { DesignRecord } from "./records-contract";

export const MAX_DESIGN_NAME_LENGTH = 80;
export const MAX_TEAM_DESIGNS = 50;
export const MAX_DESIGN_DOCUMENTS = 200;
export const MAX_DESIGN_PACKS = 1000;
/** One file as it's sent, which is compressed. */
export const MAX_FILE_BYTES = 60_000_000;
/** All one version's files. */
export const MAX_DESIGN_BYTES = 150_000_000;
/** All a robot's versions', which share the files that are the same. */
export const MAX_STORED_BYTES = 2_000_000_000;
export const MAX_DESIGN_VERSIONS = 1000;
export const MAX_VERSION_NAME_LENGTH = 80;
export const MAX_VERSION_NOTE_LENGTH = 1000;
export const MAX_SOURCE_FILES = 500;

export const MAX_DESIGN_PROPOSALS = 100;

export const MAX_DESIGN_COMMENTS = 1000;
export const MAX_COMMENT_MESSAGES = 200;
/** How many comments one version can be made for. */
export const MAX_VERSION_COMMENTS = 50;
/** A comment as it's sent, with its picture in base 64. */
export const MAX_COMMENT_BYTES = 15_000_000;

/** A stored file: the SHA-256 of its bytes. */
export const FILE_HASH = /^[0-9a-f]{64}$/;

/** One assembly of a robot, and where its files are. */
export interface DesignDocument {
    /** Its path beside the top assembly's, which others name it by. */
    file: string;
    name: string;
    /** Its `AssemblyScene`, as gzipped JSON. */
    scene: string;
    /** Its checks' `Report`, as gzipped JSON. */
    report: string;
}

/** What the command publishes, built and checked on the computer it ran on. */
export interface DesignManifest {
    /** The top assembly first. */
    documents: DesignDocument[];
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
    /** Whether it's as another CAD program had it, still to be cleaned up. */
    isImported?: boolean;
}

/** The files a robot is designed in, which only its team can read. */
export interface DesignSource {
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

/** `POST /api/aster-upload/publish`, which makes a version. */
export interface PublishIn extends DesignManifest, PublishBase {
    source: DesignSource;
    /** The version's. */
    name?: string;
    /** What changed since the last version, and why. */
    note?: string;
    /** The robot's version whose changes a proposal now has, for one that had fallen behind. */
    onto?: number;
    /** What a proposal is for, now that it's changed. */
    about?: string;
    /** The robot's comments it's an answer to, by id. */
    comments?: string[];
    /** What's called something else since the last version, so that comments on it still point at it. */
    renames?: Rename[];
}

/** `POST /api/agent/robots/:designId/comment-links`, for what a publish couldn't tell. */
export type CommentLinksIn = Omit<Rename, "isSameShape">;

/** One of a robot's versions. */
export interface DesignVersion {
    number: number;
    /** Absent for one nobody named. */
    name?: string;
    /** When it was made, in ISO 8601. */
    at: string;
    /** What changed in it and why, in the words of whoever published it. */
    note?: string;
    /** `ai` for one an agent published by itself. */
    by?: Author;
    /** Whoever made it, or whose agent did, by name. Only people are told. */
    author?: string;
    /** The comments it's an answer to, by id. */
    comments?: string[];
}

/** `GET /api/designs/:designId/versions`, and what each change to them answers. */
export interface DesignVersionsOut {
    /** The newest first, which is the one shown. */
    versions: DesignVersion[];
}

/** `GET /api/designs/:designId/versions/:number`. */
export interface DesignVersionOut extends DesignVersion {
    documents: DesignDocument[];
    /** Absent for one published before these were kept. */
    source?: DesignSource;
}

/** `GET /api/designs/:designId/compare?from=1&to=2`. Without `from`, a proposal is compared with the robot it was made from. */
export interface ComparedVersionsOut {
    from: ComparedVersion;
    to: ComparedVersion;
}

export interface ComparedVersion extends DesignVersion {
    /** The top assembly, which has every part. */
    document: DesignDocument;
}

/** `POST /api/designs/:designId/versions`: a new version, the same as an earlier one. */
export interface NewVersionIn {
    /** Which one, whose name it keeps unless it's given another. The newest without. */
    from?: number;
    name?: string;
}

/** `PUT /api/designs/:designId/versions/:number`. */
export interface VersionNameIn {
    name: string;
}

/** An example or library robot, which the build makes from the repository's own assembly. */
export interface DesignExample {
    /** Names it in its page's url, so it never changes. */
    id: string;
    name: string;
    /** A library robot's: one a team built and played with. */
    record?: DesignRecord;
    /** Drawn for an article, and in no list. */
    isLesson?: true;
    manifest: DesignManifest;
}

/** What comments on Aster's own articles are kept under, in place of a robot's id. */
export const ARTICLES_ID = "articles";

/** Lists every {@link DesignExample}, among the app's static files. */
export const EXAMPLES_PATH = "/aster-examples.json";

/** The generated parts' `PartLibrary`, among the app's static files, for a browser to build an imported robot with. */
export const LIBRARY_PATH = "/aster-library.json";

/** Lists the library's slow parts that the build made, `PrebuiltParts`, among the app's static files. */
export const PARTS_PATH = "/aster-parts.json";

/** What a browser downloads rather than builds. */
export interface PrebuiltParts {
    /** What made them. Code that makes parts any other way can't use them. */
    made: string;
    /** Each part's files (`partFilePath`), by its key: what a check needs of it, and that with how it looks. */
    parts: Record<string, { measured: string; drawn: string }>;
}

/** Apart from the examples', as a deploy keeps none of the last one's. */
export function partFilePath(hash: string): string {
    return `/assets/aster-parts/${hash}.bin`;
}

export function exampleFilePath(hash: string): string {
    return `/assets/aster/${hash}.bin`;
}

/** Articles' thumbnails, each a PNG's hash by its example's `pictureKey`. */
export type ArticlePictures = Record<string, string>;

/** Holds {@link ArticlePictures}, among the app's static files. */
export const ARTICLE_PICTURES_PATH = "/aster-article-pictures.json";

/** Holds the picture's hash of each component that articles name, by its id. */
export const COMPONENT_PICTURES_PATH = "/aster-component-pictures.json";

export function articlePicturePath(hash: string): string {
    return `/assets/aster-articles/${hash}.png`;
}

export function designPicturePath(designId: string, hash: string): string {
    return `/api/designs/${encodeURIComponent(designId)}/picture/${hash}`;
}

/** A robot in a list. */
export interface DesignSummary {
    id: string;
    name: string;
    /** Absent for an example, and for the robot of someone on their own. */
    team?: FirstTeam;
    isExample?: true;
    isPublic: boolean;
    /** Absent for one that hasn't played. */
    record?: DesignRecord;
    /** Absent for a robot itself. */
    workspace?: ListedWorkspace;
    /** Absent until it's first published. */
    published?: Omit<DesignManifest, "documents">;
}

/** What a list says of a workspace, so that nobody takes it for its robot. */
export interface ListedWorkspace {
    robot: { id: string; name: string };
    /** Whether the robot has changed since. */
    isBehind: boolean;
    /** Whoever made it, or whose agent did, by name. */
    author?: string;
}

/** `GET /api/designs`. */
export interface DesignsOut {
    /** The caller's teams', the last changed first. A robot's open workspaces come after it. */
    mine: DesignSummary[];
    /** Robots to learn from, which come with the app. */
    examples: DesignSummary[];
    /** Robots teams played with, which come with the app too. */
    library: DesignSummary[];
    /** Every other team's public ones. */
    shared: DesignSummary[];
}

/** `GET /api/designs/:designId`. */
export interface DesignOut extends DesignSummary {
    documents: DesignDocument[];
    /** Whether the caller is on its team, or an admin if it's an example, who alone read its comments and write them. */
    canComment: boolean;
    /** The number of the one that's shown, for its team alone. */
    version?: number;
    /** Whether it changes only when a person merges a workspace, for its team alone. */
    isProtected?: true;
    /** What it's for, if it's a workspace and not a robot. */
    proposal?: OpenedProposal;
    /** What its managers can change; absent for everybody else. */
    manage?: {
        /** What opens it for whoever has the link; absent while there's none. */
        linkToken?: string;
    };
}

export const PROPOSAL_STATUSES = ["open", "merged", "closed"] as const;
export type ProposalStatus = (typeof PROPOSAL_STATUSES)[number];

/** A workspace: a copy of a robot to work in, apart from it until it's merged. It's a design of its own, by the same id. */
export interface DesignProposal {
    id: string;
    name: string;
    /** What it's for, and what it gains and costs: the note of the version it becomes. Empty where nobody said. */
    description: string;
    status: ProposalStatus;
    /** When it was made, in ISO 8601. */
    at: string;
    /** Whoever made it, or whose agent did, by name. Only people are told. */
    author?: string;
    /** Whether the caller can delete it, as they can their own. */
    canDelete: boolean;
    /** Whether anything has changed in it yet. */
    isModeled: boolean;
    /** Whether it adds blocks that aren't designed yet. */
    isBlocks: boolean;
    /** The robot's comment that asked for it. */
    commentId?: string;
    /** The version of the robot it became. */
    mergedVersion?: number;
}

/** A workspace on its own page. */
export interface OpenedProposal extends DesignProposal {
    robot: { id: string; name: string };
    /** The robot's version it's made from. */
    base: number;
    /** Whether the robot has changed since, so that merging would undo that. */
    isBehind: boolean;
    /** Whether the caller can merge it, as whoever can change the robot can. */
    canMerge: boolean;
}

/** `GET /api/designs/:designId/proposals`. */
export interface DesignProposalsOut {
    /** The newest first. */
    proposals: DesignProposal[];
}

/** `POST /api/agent/robots/:designId/proposals`, and `POST /api/designs/:designId/proposals` for a person. */
export interface NewProposalIn {
    name: string;
    /** An agent always says. */
    description?: string;
    commentId?: string;
}

export interface NewProposalOut {
    id: string;
    /** Where it's shown. */
    url: string;
}

/** `POST /api/designs/:designId/proposal/status`. */
export interface ProposalStatusIn {
    status: Exclude<ProposalStatus, "merged">;
}

export interface CreateDesignIn {
    /** Absent for someone on their own. */
    teamId?: string;
    name: string;
    /** For a past robot. */
    record?: DesignRecord;
}

/** `POST /api/aster-import`: the Onshape assembly to make a STEP file of. */
export interface OnshapeImportIn {
    documentId: string;
    instanceType: "w" | "v";
    instanceId: string;
    elementId: string;
}

export interface ImportStarted {
    /** What `GET /api/aster-import/:translationId`, and `/file` under it once it's done, take. */
    translationId: string;
}

export interface UploadKeyOut {
    id: string;
    /** Shown once: only its hash is kept. */
    uploadKey: string;
}

export interface DesignSettingsIn {
    name?: string;
    isPublic?: boolean;
    /** `new` replaces the link, so the last one stops working. */
    link?: "new" | "none";
}

/** `POST /api/aster-upload/missing`: which files the robot doesn't have yet. */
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

/** `POST /api/designs/:designId/comments`. */
export interface NewDesignComment extends NewComment {
    /** The assembly it's on. */
    file: string;
    /** A PNG, in base 64. */
    picture?: string;
}

export interface HostedComment extends PlacedComment {
    /** Until when an AI that's on it counts as working, in Unix ms, for people. Agents get `isWorking` instead. */
    workingUntil?: number;
}

/** Every comment on a robot, the oldest first; parts are named as in each one's own file. */
export interface DesignCommentsOut {
    comments: HostedComment[];
    /** Whether the robot changes only when a person merges a workspace. Only agents are told. */
    isProtected?: true;
}

/** The longest one request waits for a comment, which is less than what sits between would cut it off at. */
export const MAX_WAIT_SECONDS = 50;

/** `GET /api/agent/robots/:designId/asked?after=&seconds=`, once the team has asked something later, or the seconds are over. */
export interface AskedOut {
    isAsked: boolean;
}

/** `POST /api/agent/robots/:designId/comments/:commentId/working`. */
export interface WorkOnIn {
    /** It's on it already, and takes longer. */
    isAgain?: boolean;
}

/** `GET /api/agent/robots`: the teams' of whoever the agent acts for, and the examples if they're an admin. */
export interface AgentRobotsOut {
    robots: AgentRobot[];
    /** Aster's own articles, for admins' agents: their comments are read and answered as a robot's are. */
    articles?: AgentProposal;
    /** Each article of their teams' own, whose comments are read and answered the same way. */
    teamArticles: AgentProposal[];
}

export interface AgentRobot extends AgentProposal {
    /** Absent for an example, and for the robot of someone on their own. */
    team?: FirstTeam;
    isPublished: boolean;
    /** Whether it changes only when a person merges a workspace. */
    isProtected?: true;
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

/** `POST /api/designs/:designId/used`. */
export interface UsedToolIn {
    tool: AsterTool;
}
