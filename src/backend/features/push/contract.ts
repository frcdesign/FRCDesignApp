/** Nothing private: a push says what changed and its new cache version, and the client refetches under its own access. */
import type { LibraryId } from "../library/library-id";
import type { JobStatus } from "../load/contract";
import type { ConfigurationKey } from "../configurations/contract";

export enum PushType {
    JOBS = "jobs",
    LIBRARY = "library",
    THUMBNAIL = "thumbnail",
    VERSION_JOB = "version-job",
    ASSEMBLY_JOB = "assembly-job",
    FEATURESCRIPTS = "featurescripts",
    DESIGN = "design",
    DESIGN_JOB = "design-job",
    DESIGN_LISTENING = "design-listening"
}

/** A library's load jobs started or finished. */
export interface JobsPush {
    type: PushType.JOBS;
    libraryId: LibraryId;
    status: JobStatus;
}

/** A library's contents or admin team changed. */
export interface LibraryPush {
    type: PushType.LIBRARY;
    libraryId: LibraryId;
    version: number;
}

/** A configuration's thumbnail finished rendering. */
export interface ThumbnailPush {
    type: PushType.THUMBNAIL;
    elementId: string;
    microversionId: string;
    configurationKey: ConfigurationKey;
}

/** A push or pull started from a workspace has moved on. */
export interface VersionJobPush {
    type: PushType.VERSION_JOB;
    workspaceKey: string;
}

/** An Auto Assembly run in an assembly has moved on; sent to everyone in its workspace. */
export interface AssemblyJobPush {
    type: PushType.ASSEMBLY_JOB;
    workspaceKey: string;
    /** The assembly, as `assemblyKey` spells it. */
    assemblyKey: string;
}

/** A record of a FeatureScript was stored, so their cache version moved. */
export interface FeatureScriptsPush {
    type: PushType.FEATURESCRIPTS;
    version: number;
}

/** A robot hosted in Aster changed: it has a new version, or its checks finished. */
export interface DesignPush {
    type: PushType.DESIGN;
    designId: string;
}

/** Someone's agent asked something of a hosted robot's tabs; each asks whether it's theirs to do. */
export interface DesignJobPush {
    type: PushType.DESIGN_JOB;
    designId: string;
}

/** An agent started or stopped listening for a robot's comments, or checked them. */
export interface DesignListeningPush {
    type: PushType.DESIGN_LISTENING;
    designId: string;
}

export type PushMessage =
    | DesignPush
    | DesignJobPush
    | DesignListeningPush
    | FeatureScriptsPush
    | JobsPush
    | LibraryPush
    | ThumbnailPush
    | VersionJobPush
    | AssemblyJobPush;

/** Under `/api`. A client connects here naming what it is showing. */
export const PUSH_ROUTE = "/push";
export const PUSH_LIBRARY_PARAM = "library";
/** The workspace the client was launched in, as `workspaceKey` spells it. */
export const PUSH_WORKSPACE_PARAM = "workspace";
/** The hosted robot, or proposal for one, that the client is showing. */
export const PUSH_DESIGN_PARAM = "design";
/** A robot whose comments an agent waits for. Set by the server alone. */
export const PUSH_LISTENING_PARAM = "listening";
/** How many robots one socket can listen to, as it holds 10 tags. */
export const MAX_LISTENING = 10;

/** What a robot's agents are doing about its comments. */
export interface AgentPresence {
    /** Whether one is told of a new comment at once. */
    isListening: boolean;
    /** When one last read them or stopped listening, in Unix ms. */
    checkedAt?: number;
}
