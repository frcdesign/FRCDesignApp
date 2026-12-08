/**
 * Made-up usage for the PR environments' seed, so every dashboard panel has
 * something to show without a real user's data. The seed rolls these up with
 * the same `rollupWrites` tracking uses; nothing logs them.
 */
import { ElementType } from "../../lib/onshape/element-type";
import {
    AssemblySizing,
    FlipKind,
    HoleResult,
    PickMethod,
    RunEnd
} from "../auto-assembly/run-summary";
import {
    ProblemKind,
    ProblemSeverity,
    RunPartRole
} from "../auto-assembly/contract";
import {
    FeedbackCategory,
    FeedbackSource,
    FeedbackTopic
} from "../feedback/contract";
import type { LibraryId } from "../library/library-id";
import {
    PushScopeKind,
    VersionJobKind,
    VersionJobOutcome
} from "../version-manager/contract";
import { addDays, toDayKey } from "../analytics/day";
import type { LoggedEvent } from "../analytics/schema";
import { EventType, UseSource } from "../analytics/usage";

/** A part the seed loaded, which uses are spread over. */
export interface SeedPart {
    libraryId: LibraryId;
    insertableId: string;
    documentId: string;
    elementId: string;
}

/** Made-up people: never an Onshape user id, which is 24 hex digits. */
export const SYNTHETIC_USERS = Array.from(
    { length: 24 },
    (_, index) => `synthetic-user-${index + 1}`
);

/** Days of usage, ending the day before `now`. */
export const SYNTHETIC_DAYS = 90;

/** The same events for the same parts and day, so a rebuilt seed is the same. */
export function syntheticEvents(
    parts: SeedPart[],
    now: number,
    featureTypes: string[] = []
): LoggedEvent[] {
    const random = seededRandom(parts.length);
    const pick = <T>(values: readonly T[]): T =>
        values[Math.floor(random() * values.length)];
    const lastDay = addDays(toDayKey(now), -1);
    const events: LoggedEvent[] = [];
    for (let offset = SYNTHETIC_DAYS - 1; offset >= 0; offset--) {
        const day = addDays(lastDay, -offset);
        const createdAt = new Date(`${day}T15:00:00Z`);
        const event = (
            type: EventType,
            fields: Partial<LoggedEvent>
        ): LoggedEvent => ({
            ...EMPTY_EVENT,
            id: `synthetic-${events.length}`,
            type,
            createdAt,
            day,
            userId: pick(SYNTHETIC_USERS),
            ...fields
        });
        // Busier toward the end, as a season builds.
        const uses =
            3 + Math.floor(random() * (8 + (SYNTHETIC_DAYS - offset) / 6));
        for (let i = 0; i < uses && parts.length > 0; i++) {
            const part = pick(parts);
            const download = random() < 0.15;
            events.push(
                event(download ? EventType.DOWNLOAD : EventType.INSERT, {
                    libraryId: part.libraryId,
                    insertableId: part.insertableId,
                    documentId: part.documentId,
                    elementId: part.elementId,
                    targetElementType: download
                        ? null
                        : pick(Object.values(ElementType)),
                    source: pick(Object.values(UseSource)),
                    isFavorite: random() < 0.2,
                    isQuickInsert: random() < 0.3,
                    fasten: random() < 0.4,
                    fastenable: true,
                    selection: {}
                })
            );
        }
        for (let i = 0; i < 2 + Math.floor(random() * 4); i++) {
            events.push(event(EventType.APP_OPEN, {}));
        }
        if (random() < 0.5) {
            events.push(
                event(EventType.VERSION_RUN, {
                    versionKind: pick(Object.values(VersionJobKind)),
                    versionScope: pick(Object.values(PushScopeKind)),
                    versionUpdateOnly: random() < 0.3,
                    versionOutcome: pick(Object.values(VersionJobOutcome)),
                    failedSteps: 0,
                    createdVersions: 1 + Math.floor(random() * 3),
                    updatedElements: Math.floor(random() * 6)
                })
            );
        }
        if (random() < 0.5) {
            events.push(
                event(EventType.ASSEMBLY_RUN, {
                    assemblyRun: {
                        pickMethod: pick(Object.values(PickMethod)),
                        sizing: pick(Object.values(AssemblySizing)),
                        flip: pick(Object.values(FlipKind)),
                        end: pick(Object.values(RunEnd)),
                        holes: { [pick(Object.values(HoleResult))]: 4 },
                        warnedHoles: Math.floor(random() * 2),
                        stacks: [
                            {
                                vendors: { [RunPartRole.SCREW]: "Synthetic" },
                                count: 4
                            }
                        ],
                        inserted: 4,
                        fastened: 4,
                        replaced: 0
                    }
                }),
                event(EventType.ASSEMBLY_CHECK, {
                    assemblyCheck: {
                        problems: [
                            {
                                pick: "synthetic-pick",
                                kind: pick(Object.values(ProblemKind)),
                                severity: pick(Object.values(ProblemSeverity))
                            }
                        ]
                    }
                })
            );
        }
        if (random() < 0.15) {
            events.push(
                event(EventType.REPORT, {
                    reportTopic: pick(Object.values(FeedbackTopic)),
                    reportCategory: pick(Object.values(FeedbackCategory)),
                    reportSource: pick(Object.values(FeedbackSource))
                })
            );
        }
        if (featureTypes.length > 0 && random() < 0.4) {
            events.push(
                event(EventType.FEATURE_ADD, {
                    featureType: pick(featureTypes)
                })
            );
        }
        if (random() < 0.2 && parts.length > 0) {
            const part = pick(parts);
            events.push(
                event(EventType.DEFAULT_SELECTION, {
                    libraryId: part.libraryId,
                    insertableId: part.insertableId,
                    selection: {}
                })
            );
        }
        if (random() < 0.3) {
            events.push(event(EventType.MASS_REPORT, {}));
        }
        if (random() < 0.05) {
            events.push(event(EventType.FRCSHAPER_CLICK, {}));
        }
        if (random() < 0.05) {
            events.push(event(EventType.SHEET_LAYOUT_WRITE, {}));
        }
    }
    return events;
}

const EMPTY_EVENT: Omit<
    LoggedEvent,
    "id" | "type" | "createdAt" | "day" | "userId"
> = {
    libraryId: null,
    schemaVersion: 1,
    elementId: null,
    documentId: null,
    instanceId: null,
    instanceType: null,
    insertableId: null,
    targetElementType: null,
    selection: null,
    isFavorite: null,
    isQuickInsert: null,
    source: null,
    fasten: null,
    fastenable: null,
    preselected: null,
    atInsertLocation: null,
    versionKind: null,
    versionScope: null,
    versionUpdateOnly: null,
    versionOutcome: null,
    failedSteps: null,
    createdVersions: null,
    updatedElements: null,
    reportTopic: null,
    reportCategory: null,
    reportSource: null,
    reportTeamNumber: null,
    featureType: null,
    assemblyRun: null,
    assemblyCheck: null
};

/** Mulberry32: small, and the same sequence for the same seed. */
function seededRandom(seed: number): () => number {
    let state = seed + 0x6d2b79f5;
    return () => {
        state = (state + 0x6d2b79f5) | 0;
        let t = Math.imul(state ^ (state >>> 15), 1 | state);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}
