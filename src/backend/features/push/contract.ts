/** Nothing private: a push says what changed and its new cache version, and the client refetches under its own access. */
import type { CacheScope } from "../cache-versions/contract";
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
    DESIGN_AGENTS = "design-agents",
    CACHE_VERSION = "cache-version"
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

/** What an agent is doing on a robot changed: whether it's listening, when it checks the comments, or whether it's at work. */
export interface DesignAgentsPush {
    type: PushType.DESIGN_AGENTS;
    designId: string;
}

/** What someone reads in Aster changed. Only whoever reads it is told. */
export interface CacheVersionPush {
    type: PushType.CACHE_VERSION;
    scope: CacheScope;
    version: number;
}

export type PushMessage =
    | CacheVersionPush
    | DesignPush
    | DesignJobPush
    | DesignAgentsPush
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
/** Asks for the {@link CacheVersionPush}es of whoever is signed in. */
export const PUSH_READER_PARAM = "reader";
/** Who that is. Set by the server alone. */
export const PUSH_USER_PARAM = "user";
/** What a client sends to learn whether its socket still works, and what it's answered. */
export const PUSH_PING = "ping";
export const PUSH_PONG = "pong";
/** A robot whose comments an agent waits for. Set by the server alone. */
export const PUSH_LISTENING_PARAM = "listening";
/** The furthest off an agent can say that its next look is. */
export const MAX_NEXT_CHECK_MINUTES = 24 * 60;
/** How many robots one socket can listen to, as it holds 10 tags. */
export const MAX_LISTENING = 10;

/** What a robot's agents are doing about its comments. */
export interface AgentPresence {
    /** Whether one is told of a new comment at once. */
    isListening: boolean;
    /** When one last read them or stopped listening, in Unix ms. */
    checkedAt?: number;
    /** When one that looks on a schedule said it will next, in Unix ms. */
    nextCheckAt?: number;
    /** Until when one that's changing the design counts as at work, in Unix ms. */
    workingUntil?: number;
}
