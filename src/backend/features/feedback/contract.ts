/** What a report carries and how it is labelled. A leaf, so the frontend can import it. */
import * as z from "zod";
import { LibraryId } from "../library/library-id";

/** What a report is about; a library topic is spelled as its `LibraryId`. */
export enum FeedbackTopic {
    APP = "app",
    VERSION_MANAGER = "version-manager",
    AUTO_ASSEMBLY = "auto-assembly",
    MASS_ANALYSIS = "mass-analysis",
    NESTING = "nesting",
    FRC_DESIGN_LIB = "frc-design-lib",
    MKCAD = "mkcad",
    CONFIG_LIB = "config-lib",
    FEATURESCRIPTS = "featurescripts"
}

export enum FeedbackCategory {
    BUG = "bug",
    FEATURE_REQUEST = "feature-request",
    PART_REQUEST = "part-request",
    ORGANIZATION = "organization",
    METADATA = "metadata",
    INCORRECT_GEOMETRY = "incorrect-geometry",
    BROKEN_CONFIGURATION = "broken-configuration",
    KUDOS = "kudos",
    OTHER = "other"
}

/** Where the report was started, which decides what it carries. */
export enum FeedbackSource {
    /** The form in settings, or any other that names no part or error. */
    GENERAL = "general",
    /** A part's menu: the report names the part. */
    PART = "part",
    /** An error's Report button: the report carries the error. */
    ERROR = "error",
    /** A FeatureScript's menu: the report names the feature. */
    FEATURESCRIPT = "featurescript"
}

/** Whether the app was in Onshape's panel, read from its launch params. */
export enum LaunchContext {
    PANEL = "panel",
    STANDALONE = "standalone"
}

export const FEEDBACK_TOPIC_LABELS: Record<FeedbackTopic, string> = {
    [FeedbackTopic.APP]: "FRCDesignApp",
    [FeedbackTopic.VERSION_MANAGER]: "Version Manager",
    [FeedbackTopic.AUTO_ASSEMBLY]: "Auto Assembly",
    [FeedbackTopic.MASS_ANALYSIS]: "Mass Analysis",
    [FeedbackTopic.NESTING]: "Nesting",
    [FeedbackTopic.FRC_DESIGN_LIB]: "FRCDesignLib",
    [FeedbackTopic.MKCAD]: "MKCad",
    [FeedbackTopic.CONFIG_LIB]: "ConfigLib",
    [FeedbackTopic.FEATURESCRIPTS]: "FeatureScripts"
};

export const FEEDBACK_CATEGORY_LABELS: Record<FeedbackCategory, string> = {
    [FeedbackCategory.BUG]: "Bug",
    [FeedbackCategory.FEATURE_REQUEST]: "Feature request",
    [FeedbackCategory.PART_REQUEST]: "New part request",
    [FeedbackCategory.ORGANIZATION]: "Search or organization",
    [FeedbackCategory.METADATA]: "Missing or incorrect metadata",
    [FeedbackCategory.INCORRECT_GEOMETRY]: "Incorrect geometry",
    [FeedbackCategory.BROKEN_CONFIGURATION]: "Broken configuration",
    [FeedbackCategory.KUDOS]: "Kudos",
    [FeedbackCategory.OTHER]: "Other"
};

export const FEEDBACK_SOURCE_LABELS: Record<FeedbackSource, string> = {
    [FeedbackSource.GENERAL]: "Feedback form",
    [FeedbackSource.PART]: "Part menu",
    [FeedbackSource.ERROR]: "Error report",
    [FeedbackSource.FEATURESCRIPT]: "FeatureScript menu"
};

export const LAUNCH_CONTEXT_LABELS: Record<LaunchContext, string> = {
    [LaunchContext.PANEL]: "Onshape panel",
    [LaunchContext.STANDALONE]: "Standalone"
};

/** In the order the form lists them. */
export const FEEDBACK_TOPICS = Object.values(FeedbackTopic);

const APP_CATEGORIES = [
    FeedbackCategory.BUG,
    FeedbackCategory.FEATURE_REQUEST,
    FeedbackCategory.KUDOS,
    FeedbackCategory.OTHER
];

/** A library's forum tags, so a report lands under one its team triages. */
const LIBRARY_CATEGORIES = [
    FeedbackCategory.PART_REQUEST,
    FeedbackCategory.ORGANIZATION,
    FeedbackCategory.BUG,
    FeedbackCategory.KUDOS,
    FeedbackCategory.OTHER
];

/** A part that fails to insert is a bug. */
const PART_CATEGORIES = [
    FeedbackCategory.METADATA,
    FeedbackCategory.INCORRECT_GEOMETRY,
    FeedbackCategory.BROKEN_CONFIGURATION,
    FeedbackCategory.BUG,
    FeedbackCategory.OTHER
];

/** The library a topic is about; undefined for the app's own topics. */
export function topicLibrary(topic: FeedbackTopic): LibraryId | undefined {
    switch (topic) {
        case FeedbackTopic.FRC_DESIGN_LIB:
            return LibraryId.FRC_DESIGN_LIB;
        case FeedbackTopic.MKCAD:
            return LibraryId.MKCAD;
        case FeedbackTopic.CONFIG_LIB:
            return LibraryId.CONFIG_LIB;
        case FeedbackTopic.APP:
        case FeedbackTopic.VERSION_MANAGER:
        case FeedbackTopic.AUTO_ASSEMBLY:
        case FeedbackTopic.MASS_ANALYSIS:
        case FeedbackTopic.NESTING:
        case FeedbackTopic.FEATURESCRIPTS:
            return undefined;
    }
}

export function libraryTopic(libraryId: LibraryId): FeedbackTopic {
    switch (libraryId) {
        case LibraryId.FRC_DESIGN_LIB:
            return FeedbackTopic.FRC_DESIGN_LIB;
        case LibraryId.MKCAD:
            return FeedbackTopic.MKCAD;
        case LibraryId.CONFIG_LIB:
            return FeedbackTopic.CONFIG_LIB;
    }
}

/**
 * The broad things a report can be about, which the form asks first: a part
 * library, the app, one of its utility tabs, or a FeatureScript. People
 * mistook the app for its libraries when the two were one list.
 */
export enum FeedbackArea {
    PART_LIBRARY = "part-library",
    APP = "app",
    VERSION_MANAGER = "version-manager",
    AUTO_ASSEMBLY = "auto-assembly",
    MASS_ANALYSIS = "mass-analysis",
    NESTING = "nesting",
    FEATURESCRIPTS = "featurescripts"
}

/**
 * The areas a report may be about, in the order the form lists them. An error
 * is the app's, adding a FeatureScript included, so it is never about the
 * FeatureScripts.
 */
export function feedbackAreas(source: FeedbackSource): FeedbackArea[] {
    const areas = Object.values(FeedbackArea);
    return source === FeedbackSource.ERROR
        ? areas.filter((area) => area !== FeedbackArea.FEATURESCRIPTS)
        : areas;
}

export function topicArea(topic: FeedbackTopic): FeedbackArea {
    switch (topic) {
        case FeedbackTopic.APP:
            return FeedbackArea.APP;
        case FeedbackTopic.VERSION_MANAGER:
            return FeedbackArea.VERSION_MANAGER;
        case FeedbackTopic.AUTO_ASSEMBLY:
            return FeedbackArea.AUTO_ASSEMBLY;
        case FeedbackTopic.MASS_ANALYSIS:
            return FeedbackArea.MASS_ANALYSIS;
        case FeedbackTopic.NESTING:
            return FeedbackArea.NESTING;
        case FeedbackTopic.FEATURESCRIPTS:
            return FeedbackArea.FEATURESCRIPTS;
        case FeedbackTopic.FRC_DESIGN_LIB:
        case FeedbackTopic.MKCAD:
        case FeedbackTopic.CONFIG_LIB:
            return FeedbackArea.PART_LIBRARY;
    }
}

/** The topics an area holds: each library for the part libraries, else its own one. */
export function areaTopics(area: FeedbackArea): FeedbackTopic[] {
    return FEEDBACK_TOPICS.filter((topic) => topicArea(topic) === area);
}

/** The categories a report may take, in the order the form lists them. */
export function feedbackCategories(
    topic: FeedbackTopic,
    source: FeedbackSource
): FeedbackCategory[] {
    if (source === FeedbackSource.PART) {
        return PART_CATEGORIES;
    }
    return topicLibrary(topic) ? LIBRARY_CATEGORIES : APP_CATEGORIES;
}

/** Discord's own cap on a message is 4096; this leaves room for the rest. */
export const MAX_FEEDBACK_MESSAGE = 2000;
/** The title names the report's forum thread, which Discord caps at 100. */
export const MAX_FEEDBACK_TITLE = 100;
const MAX_CONTACT = 200;
/** FRC and FTC team numbers both fit; neither program is near it. */
export const MAX_TEAM_NUMBER = 99999;
const MAX_FIELD = 1000;
const MAX_ID = 100;

/** Diagnostics are clipped rather than refused: a long error shouldn't lose the report. */
function clipped(max: number) {
    return z.string().transform((value) => value.slice(0, max));
}

const idField = clipped(MAX_ID).optional();

/** Gathered by the client, since only it knows the page and the launch. */
export const feedbackDiagnosticsSchema = z.object({
    /** The app's own path and params; Onshape's launch params are left out. */
    url: clipped(MAX_FIELD),
    build: idField,
    /** What kind of tab Onshape launched the app in, never which document. */
    launch: z
        .object({
            elementType: idField,
            instanceType: idField,
            enterprise: z.boolean().optional()
        })
        .optional(),
    /** Computed by the client, so a report from a page without a session has it. */
    launchContext: z.enum(LaunchContext).optional(),
    /** The level the app is viewed at, which can be below what is granted. */
    viewedAccessLevel: idField,
    viewport: idField,
    /** Set when the report was started from an error. */
    error: z
        .object({
            /** What the user was shown. */
            shown: clipped(MAX_FIELD),
            kind: idField,
            /** The error's own message, which the user may not have been shown. */
            detail: clipped(MAX_FIELD).optional(),
            /** The API call that failed: method, path and status. */
            request: clipped(MAX_FIELD).optional(),
            /** The server's id for the error it logged, which finds what it logged. */
            errorId: idField
        })
        .optional()
});

export type FeedbackDiagnostics = z.input<typeof feedbackDiagnosticsSchema>;

export const feedbackBody = z
    .object({
        topic: z.enum(FeedbackTopic),
        category: z.enum(FeedbackCategory),
        source: z.enum(FeedbackSource),
        title: z.string().trim().min(1).max(MAX_FEEDBACK_TITLE),
        /** May be empty only for an error, which says something on its own. */
        message: z.string().trim().max(MAX_FEEDBACK_MESSAGE),
        contact: z.string().trim().max(MAX_CONTACT).optional(),
        teamNumber: z.int().min(1).max(MAX_TEAM_NUMBER).optional(),
        /** From a FeatureScript's menu, or one picked in the form under FeatureScripts. */
        featureScript: z
            .object({ featureScriptId: z.string().min(1).max(MAX_ID) })
            .optional(),
        /** From a part's menu, or an error about one part, such as a failed insert. */
        part: z
            .object({
                insertableId: z.string().min(1).max(MAX_ID),
                /** Set when the reporter chose to include the configuration. */
                selection: z
                    .record(z.string().max(MAX_ID), z.string().max(MAX_FIELD))
                    .optional()
            })
            .optional(),
        diagnostics: feedbackDiagnosticsSchema
    })
    .refine(
        (body) =>
            feedbackCategories(body.topic, body.source).includes(body.category),
        "The category doesn't belong to the topic."
    )
    .refine(
        (body) =>
            body.source === FeedbackSource.PART
                ? !!body.part
                : !body.part || body.source === FeedbackSource.ERROR,
        "Only a part or error report names a part, and a part report must."
    )
    .refine(
        (body) =>
            body.source === FeedbackSource.FEATURESCRIPT
                ? !!body.featureScript
                : !body.featureScript ||
                  body.topic === FeedbackTopic.FEATURESCRIPTS,
        "Only a FeatureScripts report names a FeatureScript, and one from its menu must."
    )
    .refine(
        (body) =>
            body.source !== FeedbackSource.FEATURESCRIPT ||
            body.topic === FeedbackTopic.FEATURESCRIPTS,
        "A FeatureScript's report is about FeatureScripts."
    )
    .refine(
        (body) => feedbackAreas(body.source).includes(topicArea(body.topic)),
        "An error report is about the app or a library."
    )
    .refine(
        (body) =>
            body.message.length > 0 || body.source === FeedbackSource.ERROR,
        "A report needs a message."
    );

export type FeedbackIn = z.input<typeof feedbackBody>;

export interface FeedbackOut {
    /** Quoted in the Discord post, so a report can be found from the app; a repeated error's is the first's. */
    reportId: string;
}
