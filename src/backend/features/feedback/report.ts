/** A report as the server puts it together, and as admins read it back. A leaf, so the frontend can import it. */
import type { AccessLevel } from "../auth/access-level";
import type { LibraryId } from "../library/library-id";
import type {
    FeedbackCategory,
    FeedbackDiagnostics,
    FeedbackSource,
    FeedbackTopic
} from "./contract";

/** The part a report names, as the server found it. */
export interface ReportedPart {
    name: string;
    groupName: string;
    /** Opens the part in Onshape, in the reported configuration when there is one. */
    url: string;
    /** `Name: value` per shown parameter; absent when the configuration was left out. */
    configuration?: string[];
}

export interface ReportedFeatureScript {
    name: string;
    /** As `fs release` tagged it, e.g. "1.3.0". */
    releaseVersion?: string;
    /** Opens its Feature Studio in the loaded version. */
    url: string;
    /** The released file on GitHub. */
    sourceUrl?: string;
}

export interface Report {
    id: string;
    /** The reporter's; names the thread. */
    title: string;
    /** The forum's tags to file the thread under. */
    tagIds: string[];
    topic: FeedbackTopic;
    category: FeedbackCategory;
    source: FeedbackSource;
    message: string;
    contact?: string;
    teamNumber?: number;
    signedIn: boolean;
    /** The names of the cookies the report arrived with, never their values. */
    cookies?: string[];
    /** What the server grants the reporter, per library. */
    accessLevels?: Record<LibraryId, AccessLevel>;
    userAgent?: string;
    part?: ReportedPart;
    featureScript?: ReportedFeatureScript;
    diagnostics: FeedbackDiagnostics;
    createdAt: Date;
}

/** What a report says; its forum tags are Discord's alone. */
export type ReportContent = Omit<Report, "tagIds" | "createdAt">;

export interface KeptReport extends ReportContent {
    /** In Unix ms. */
    createdAt: number;
    /** How often it was sent, where the same error was sent again within a day. */
    times: number;
    lastSentAt: number;
}

/** `GET /api/reports`, newest first. */
export interface ReportsOut {
    reports: KeptReport[];
    /** What `before` takes for the next page; absent on the last. */
    next?: number;
}

export const REPORTS_PAGE = 50;
/** A report holds what someone typed, and maybe how to reach them, so it isn't kept for good. */
export const REPORT_KEPT_DAYS = 365;
