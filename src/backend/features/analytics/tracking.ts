import { eq, sql } from "drizzle-orm";
import type { BatchItem } from "drizzle-orm/batch";
import { runInBackground } from "../../lib/background";
import { type AppBindings, type AppContext } from "../../lib/context";
import { getDb, type Db } from "../../db/client";
import { type LoggedEvent } from "./schema";
import { logEvents } from "./event-log";
import {
    NO_ELEMENT,
    NOT_A_USE,
    NOT_A_FEATURE_ADD,
    NOT_A_REPORT,
    NOT_A_VERSION_RUN,
    NOT_AN_ASSEMBLY_RUN,
    SIGNED_OUT_USER_ID,
    type ElementColumns,
    type EventCore
} from "./logged-event";
import { namesPerson, rollupWrites } from "./rollups";
import { libraries, users } from "../../db/schema";
import { EVENT_SCHEMA_VERSION, EventType, UseSource } from "./usage";
import {
    failedTaskCount,
    jobOutcome,
    VersionJobOutcome,
    type PullScopeKind,
    type VersionJobKind,
    type PushScopeKind,
    type VersionJobStatus
} from "../version-manager/contract";
import { DEFAULT_LIBRARY, type LibraryId } from "../library/library-id";
import { type ElementPath } from "../../lib/onshape/path";
import { ElementType } from "../../lib/onshape/element-type";
import {
    type ConfigurationParameter,
    type Selection
} from "../configurations/contract";
import { canonicalValues } from "../configurations/selection";
import { toDayKey } from "./day";
import type {
    AssemblyCheckSummary,
    AssemblyRunSummary
} from "../auto-assembly/run-summary";
import type {
    FeedbackCategory,
    FeedbackSource,
    FeedbackTopic
} from "../feedback/contract";

/** What every use records, an insert or a download. The caller is the user. */
export interface UseEvent {
    libraryId: LibraryId;
    /** The rollups key on the element id; the rest records the version. */
    path: ElementPath;
    insertableId: string;
    /** The whole selection the use applied; undefined when it has none. */
    selection: Selection | undefined;
    /** Passed in, since the route already loaded them. */
    parameters: ConfigurationParameter[];
    /** Whether the part was favorited, not where the use came from. */
    isFavorite: boolean;
    source: UseSource;
}

export interface InsertEvent extends UseEvent {
    /** The type of tab the user inserted into. */
    targetElementType: ElementType;
    isQuickInsert: boolean;
    fasten: boolean;
    /** Whether the part offered insert and fasten. */
    fastenable: boolean;
    /** Fastened to circular edges or faces picked in Onshape beforehand. */
    preselected: boolean;
    /** Placed at the assembly's insert location marker. */
    atInsertLocation: boolean;
}

/**
 * After the response, and never failing it: tracking is not what was asked
 * for. Each of the `instances` the insert placed is a use of its own.
 */
export function trackInsert(
    c: AppContext,
    event: InsertEvent,
    instances = 1
): Promise<void> {
    return runInBackground(c, "record an insert", async () =>
        recordInserts(
            c.env,
            await c.var.getUserId(),
            Array.from({ length: instances }, () => event)
        )
    );
}

/** One event per insert, all in one batch; for a caller with no request to track from. */
export async function recordInserts(
    env: TrackingBindings,
    userId: string,
    inserts: InsertEvent[]
): Promise<void> {
    await recordBatch(
        env,
        inserts.map((event) => ({
            event: {
                ...columnsOfUse(EventType.INSERT, event, userId),
                targetElementType: event.targetElementType,
                isQuickInsert: event.isQuickInsert,
                fasten: event.fasten,
                fastenable: event.fastenable,
                preselected: event.preselected,
                atInsertLocation: event.atInsertLocation
            },
            parameters: event.parameters
        }))
    );
}

/** As `trackInsert`, for a STEP export Onshape has accepted. */
export function trackDownload(c: AppContext, event: UseEvent): Promise<void> {
    return runInBackground(c, "record a download", async () =>
        record(
            c.env,
            {
                ...columnsOfUse(
                    EventType.DOWNLOAD,
                    event,
                    await c.var.getUserId()
                ),
                targetElementType: null,
                isQuickInsert: null,
                fasten: null,
                fastenable: null,
                preselected: null,
                atInsertLocation: null
            },
            event.parameters
        )
    );
}

/** The columns every use fills in; its kind adds the rest. */
function columnsOfUse(
    type: EventType.INSERT | EventType.DOWNLOAD,
    event: UseEvent,
    userId: string
) {
    return {
        ...eventCore(type, event.libraryId, userId),
        ...NOT_A_VERSION_RUN,
        ...NOT_A_REPORT,
        ...NOT_A_FEATURE_ADD,
        ...NOT_AN_ASSEMBLY_RUN,
        ...event.path,
        insertableId: event.insertableId,
        selection: appliedSelection(event.selection, event.parameters),
        isFavorite: event.isFavorite,
        source: event.source
    };
}

/** As `trackInsert`, for a launch from Onshape. */
export function trackAppOpen(c: AppContext): Promise<void> {
    return runInBackground(c, "record an app open", async () =>
        record(
            c.env,
            {
                ...eventCore(EventType.APP_OPEN, null, await c.var.getUserId()),
                ...NO_ELEMENT,
                ...NOT_A_USE,
                ...NOT_A_VERSION_RUN,
                ...NOT_A_REPORT,
                ...NOT_A_FEATURE_ADD,
                ...NOT_AN_ASSEMBLY_RUN
            },
            []
        )
    );
}

/** Canonical, so "5 in" and "(2 + 3) in" count as one. Null when there's nothing to configure. */
function appliedSelection(
    selection: Selection | undefined,
    parameters: ConfigurationParameter[]
): Selection | null {
    if (!selection || parameters.length === 0) return null;
    return canonicalValues(selection, parameters);
}

/** What every logged event carries; its kind fills in the rest. */
function eventCore(
    type: EventType,
    libraryId: LibraryId | null,
    userId: string,
    id: string = crypto.randomUUID()
): EventCore {
    const now = Date.now();
    return {
        id,
        type,
        createdAt: new Date(now),
        day: toDayKey(now),
        libraryId,
        userId,
        schemaVersion: EVENT_SCHEMA_VERSION
    };
}

/** A finished push or pull; see `features/version-manager`. */
export interface VersionRunEvent {
    userId: string;
    kind: VersionJobKind;
    scope: PushScopeKind | PullScopeKind;
    /** How it ended. */
    status: VersionJobStatus;
}

/** Recorded by the workflow once the run has ended, however it ended. */
export async function trackVersionRun(
    env: AppBindings,
    event: VersionRunEvent
): Promise<void> {
    const { status } = event;
    await record(
        env,
        {
            ...eventCore(EventType.VERSION_RUN, null, event.userId),
            ...NO_ELEMENT,
            ...NOT_A_USE,
            ...NOT_A_REPORT,
            ...NOT_A_FEATURE_ADD,
            ...NOT_AN_ASSEMBLY_RUN,
            versionKind: event.kind,
            versionScope: event.scope,
            versionUpdateOnly: status.updateOnly ?? false,
            versionOutcome: jobOutcome(status) ?? VersionJobOutcome.FAILED,
            failedSteps: failedTaskCount(status),
            createdVersions: status.result?.createdVersions ?? 0,
            updatedElements: status.result?.updatedElements ?? 0
        },
        []
    );
}

/** Recorded by Auto Assembly's workflow once the run has ended, however it ended. */
export async function trackAssemblyRun(
    env: TrackingBindings,
    userId: string,
    summary: AssemblyRunSummary
): Promise<void> {
    await record(
        env,
        {
            ...eventCore(EventType.ASSEMBLY_RUN, null, userId),
            ...NO_ELEMENT,
            ...NOT_A_USE,
            ...NOT_A_VERSION_RUN,
            ...NOT_A_REPORT,
            ...NOT_A_FEATURE_ADD,
            assemblyRun: summary,
            assemblyCheck: null
        },
        []
    );
}

/** As `trackInsert`, once a check of Auto Assembly's picks answered problems. Not a use. */
export function trackAssemblyCheck(
    c: AppContext,
    summary: AssemblyCheckSummary
): Promise<void> {
    return runInBackground(c, "record an Auto Assembly check", async () =>
        record(
            c.env,
            {
                ...eventCore(
                    EventType.ASSEMBLY_CHECK,
                    null,
                    await c.var.getUserId()
                ),
                ...NO_ELEMENT,
                ...NOT_A_USE,
                ...NOT_A_VERSION_RUN,
                ...NOT_A_REPORT,
                ...NOT_A_FEATURE_ADD,
                assemblyRun: null,
                assemblyCheck: summary
            },
            []
        )
    );
}

/** A report already posted to Discord; see `features/feedback`. */
export interface ReportEvent {
    /** The id the Discord post quotes, so the two can be matched. */
    id: string;
    /** Undefined for a reporter who isn't signed in. */
    userId: string | undefined;
    /** The topic's library, when it has one. */
    libraryId: LibraryId | undefined;
    topic: FeedbackTopic;
    category: FeedbackCategory;
    source: FeedbackSource;
    /** The reporter's FRC or FTC team, when they gave it. */
    teamNumber?: number;
    /** Set for a report from a part's menu. */
    part?: { path: ElementPath; insertableId: string };
    /** The constant of the FeatureScript a report names. */
    featureType?: string;
}

/** As `trackInsert`: the report has been sent, whatever happens to its record. */
export function trackReport(c: AppContext, event: ReportEvent): Promise<void> {
    const element: ElementColumns = event.part
        ? { ...event.part.path, insertableId: event.part.insertableId }
        : NO_ELEMENT;
    return runInBackground(c, "record a report", () =>
        record(
            c.env,
            {
                ...eventCore(
                    EventType.REPORT,
                    event.libraryId ?? null,
                    event.userId ?? SIGNED_OUT_USER_ID,
                    event.id
                ),
                ...element,
                ...NOT_A_USE,
                ...NOT_A_VERSION_RUN,
                ...NOT_AN_ASSEMBLY_RUN,
                featureType: event.featureType ?? null,
                reportTopic: event.topic,
                reportCategory: event.category,
                reportSource: event.source,
                reportTeamNumber: event.teamNumber ?? null
            },
            []
        )
    );
}

/** A FeatureScript added to a Part Studio; `path` is its Feature Studio in the loaded version. */
export interface FeatureAddEvent {
    featureType: string;
    path: ElementPath;
}

/** As `trackInsert`, once Onshape accepted the feature. Not a use: it belongs to no library. */
export function trackFeatureAdd(
    c: AppContext,
    event: FeatureAddEvent
): Promise<void> {
    return runInBackground(c, "record a FeatureScript add", async () =>
        record(
            c.env,
            {
                ...eventCore(
                    EventType.FEATURE_ADD,
                    null,
                    await c.var.getUserId()
                ),
                ...event.path,
                insertableId: null,
                ...NOT_A_USE,
                ...NOT_A_VERSION_RUN,
                ...NOT_A_REPORT,
                ...NOT_AN_ASSEMBLY_RUN,
                featureType: event.featureType
            },
            []
        )
    );
}

/** A favorite's default configuration, saved; `path` is its part in the loaded version. */
export interface DefaultSelectionEvent {
    libraryId: LibraryId;
    path: ElementPath;
    insertableId: string;
}

/** As `trackInsert`, once the default is saved. Not a use: nothing was placed. */
export function trackDefaultSelection(
    c: AppContext,
    event: DefaultSelectionEvent
): Promise<void> {
    return runInBackground(c, "record a default configuration", async () =>
        record(
            c.env,
            {
                ...eventCore(
                    EventType.DEFAULT_SELECTION,
                    event.libraryId,
                    await c.var.getUserId()
                ),
                ...event.path,
                insertableId: event.insertableId,
                ...NOT_A_USE,
                ...NOT_A_VERSION_RUN,
                ...NOT_A_REPORT,
                ...NOT_A_FEATURE_ADD,
                ...NOT_AN_ASSEMBLY_RUN
            },
            []
        )
    );
}

/** As `trackInsert`, once the BOM is read. Not a use: it belongs to no library. */
export function trackMassReport(
    c: AppContext,
    assembly: ElementPath
): Promise<void> {
    return runInBackground(c, "record a mass report", async () =>
        record(
            c.env,
            {
                ...eventCore(
                    EventType.MASS_REPORT,
                    null,
                    await c.var.getUserId()
                ),
                documentId: assembly.documentId,
                instanceType: assembly.instanceType,
                instanceId: assembly.instanceId,
                elementId: assembly.elementId,
                insertableId: null,
                ...NOT_A_USE,
                ...NOT_A_VERSION_RUN,
                ...NOT_A_REPORT,
                ...NOT_A_FEATURE_ADD,
                ...NOT_AN_ASSEMBLY_RUN
            },
            []
        )
    );
}

/** As `trackInsert`, once Onshape took a layout. Not a use: it belongs to no library. */
export function trackSheetLayoutWrite(
    c: AppContext,
    partStudio: ElementPath
): Promise<void> {
    return runInBackground(c, "record a sheet layout write", async () =>
        record(
            c.env,
            {
                ...eventCore(
                    EventType.SHEET_LAYOUT_WRITE,
                    null,
                    await c.var.getUserId()
                ),
                documentId: partStudio.documentId,
                instanceType: partStudio.instanceType,
                instanceId: partStudio.instanceId,
                elementId: partStudio.elementId,
                insertableId: null,
                ...NOT_A_USE,
                ...NOT_A_VERSION_RUN,
                ...NOT_A_REPORT,
                ...NOT_A_FEATURE_ADD,
                ...NOT_AN_ASSEMBLY_RUN
            },
            []
        )
    );
}

/** As `trackInsert`, once a store button was clicked. Not a use: it belongs to no library. */
export function trackFrcShaperClick(c: AppContext): Promise<void> {
    return runInBackground(c, "record an FRCShaper click", async () =>
        record(
            c.env,
            {
                ...eventCore(
                    EventType.FRCSHAPER_CLICK,
                    null,
                    await c.var.getUserId()
                ),
                ...NO_ELEMENT,
                ...NOT_A_USE,
                ...NOT_A_VERSION_RUN,
                ...NOT_A_REPORT,
                ...NOT_A_FEATURE_ADD,
                ...NOT_AN_ASSEMBLY_RUN
            },
            []
        )
    );
}

/** Batched so neither half lands without the other. */
function record(
    env: TrackingBindings,
    event: LoggedEvent,
    parameters: ConfigurationParameter[]
): Promise<void> {
    return recordBatch(env, [{ event, parameters }]);
}

interface Recorded {
    event: LoggedEvent;
    parameters: ConfigurationParameter[];
}

/** What recording reaches: D1 for the rollups, and the event log's stream. */
type TrackingBindings = Pick<AppBindings, "DB" | "EVENT_LOG">;

/**
 * The rollups first, in one batch so none lands without the rest, then the
 * events to the log. A failed send is reported, not thrown: a workflow step
 * retried for it would count its rollups twice.
 */
async function recordBatch(
    env: TrackingBindings,
    recorded: Recorded[]
): Promise<void> {
    if (recorded.length === 0) return;
    const db = getDb(env.DB);
    const writes: BatchItem<"sqlite">[] = recorded.flatMap(
        ({ event, parameters }) => [
            ...rollupWrites(db, event, parameters),
            ...(namesPerson(event) ? [createUser(db, event)] : [])
        ]
    );
    if (writes.length > 0) {
        await db.batch(
            writes as [BatchItem<"sqlite">, ...BatchItem<"sqlite">[]]
        );
    }
    await logEvents(
        env,
        recorded.map(({ event }) => event)
    ).catch((error: unknown) => {
        console.error("Failed to send events to the event log", error);
    });
}

/**
 * The user's record, on the first event that names them. Through `libraries`,
 * since its dead `library_id` must name one: with none to name, it writes nothing.
 */
function createUser(db: Db, event: LoggedEvent) {
    return db
        .insert(users)
        .select(
            db
                .select({
                    id: sql<string>`${event.userId}`.as("id"),
                    libraryId: libraries.id,
                    createdAt: sql<number>`${event.createdAt.getTime()}`.as(
                        "created_at"
                    )
                })
                .from(libraries)
                .where(eq(libraries.id, event.libraryId ?? DEFAULT_LIBRARY))
        )
        .onConflictDoNothing();
}
