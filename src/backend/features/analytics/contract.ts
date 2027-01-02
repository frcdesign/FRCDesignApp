import { LibraryId } from "../library/library-id";
import { type Histogram } from "./histogram";
import type { ElementPath } from "../../lib/onshape/path";
import type { ArticleId } from "../../../../skill/src/assembly/articles.ts";
import { AppFeature, type AsterAction, UseSource, UseTarget } from "./usage";
import type {
    FeedbackCategory,
    FeedbackSource,
    FeedbackTopic
} from "../feedback/contract";
import type {
    AssemblySizing,
    FlipKind,
    HoleResult,
    PickMethod,
    StackVendors
} from "../auto-assembly/run-summary";
import type { FastenerType, ProblemKind } from "../auto-assembly/contract";
import type { FastenerKind } from "../auto-assembly/studios";

/** Every target is listed, so an unused one reads as zero. They sum to the uses. */
export type UseTargets = Record<UseTarget, number>;

export function emptyTargets(): UseTargets {
    return Object.fromEntries(
        Object.values(UseTarget).map((target) => [target, 0])
    ) as UseTargets;
}

/** The uses that were inserts: into a Part Studio or an assembly. */
export function insertsOf(targets: UseTargets): number {
    return targets[UseTarget.PART_STUDIO] + targets[UseTarget.ASSEMBLY];
}

/** Lifetime counts, either overall or scoped to one library. */
export interface AnalyticsTotals {
    /** Inserts and downloads; `targets` splits them. */
    uses: number;
    /** App-wide only; zero for a library. */
    appOpens: number;
    uniqueUsers: number;
    /** A subset of `uses`. */
    savedUses: number;
    /** A subset of the inserts, from a row's own Insert or Derive button. */
    quickInserts: number;
    /** Into an assembly, of a part offering insert and fasten when it was inserted; the base of the next two. */
    fastenableInserts: number;
    /** Fastened to edges or faces picked in Onshape beforehand. */
    preselectedInserts: number;
    /** Placed by Auto Assembly; also its entry of the sources. */
    autoAssemblyInserts: number;
    targets: UseTargets;
    /** Current, not over the range: a saved part is state, not an event. */
    savedParts: number;
}

/** One day of the range chart; `counts` is keyed by library id. */
export interface DailyUsePoint {
    day: string;
    counts: Partial<Record<LibraryId, number>>;
}

/** One series backs every trend, so a tile and its chart can't disagree. */
export interface DailyMetricPoint {
    day: string;
    uses: number;
    /** App-wide, as `AnalyticsTotals.appOpens`. */
    appOpens: number;
    /** Distinct users active that day; not summable across days. */
    activeUsers: number;
    savedUses: number;
    targets: UseTargets;
}

/** A source the dashboard lists: a FeatureScript parts run counts as Auto Assembly. */
export type ListedUseSource = Exclude<UseSource, UseSource.FEATURESCRIPT_PARTS>;

/** Lifetime uses started from one part of the app. */
export interface UseSourceUsage {
    source: ListedUseSource;
    count: number;
    /** How many of those were quick inserts, from a row's own Insert or Derive button. */
    quickInsertCount: number;
}

/** Severity counts are of issues; `healthyItems` counts items. */
export interface LibraryHealthCounts {
    groupCount: number;
    insertableCount: number;
    /** The two split `insertableCount` by the kind of tab. */
    partStudioCount: number;
    assemblyCount: number;
    errorCount: number;
    warningCount: number;
    healthyItems: number;
}

/** An empty baseline reads as new rather than infinite. */
export enum ChangeUnavailable {
    NO_PRIOR_DATA = "no-prior-data",
    PARTIAL_PRIOR_DATA = "partial-prior-data",
    NO_ACTIVITY = "no-activity",
    ZERO_BASELINE = "zero-baseline"
}

/** One measure over a window and the matching earlier window. */
export interface PeriodComparison {
    current: number;
    previous: number;
    /** Absent whenever stating a change would be dishonest; see `unavailable`. */
    changeRatio?: number;
    /** Why there is no change to state; absent whenever `changeRatio` is set. */
    unavailable?: ChangeUnavailable;
    currentFrom: string;
    currentTo: string;
    previousFrom: string;
    previousTo: string;
    /** "FRC 2027 so far" / "FRC 2026 at the same point", for the tooltip. */
    label: string;
    baselineLabel: string;
    /** "last season" / "28 days" — the chip on the card, where space is out. */
    baselineShort: string;
}

/** Season to date against the same stretch of the season before. */
export interface GrowthOut {
    uses: PeriodComparison;
    activeUsers: PeriodComparison;
    /** Absent for a library: an app open belongs to none. */
    appOpens?: PeriodComparison;
}

export interface LibrarySummaryOut {
    /** Over the requested range, for the headline cards. */
    totals: AnalyticsTotals;
    /** Also over the range, for the chart and the sparklines. */
    metricSeries: DailyMetricPoint[];
    growth: GrowthOut;
    /** Over the range, for the library's own topic. */
    reports: ReportSummary;
    /** The library's parts reported over the range, most reported first. */
    reportedParts: ReportedPartOut[];
    from: string;
    to: string;
}

/** What the Version Manager has done, and how much is linked to do it with. */
export interface VersionManagerTotals {
    /** Pushes and pulls together. */
    runs: number;
    /** Tabs whose references the app repointed. */
    updatedElements: number;
    createdVersions: number;
    /** Current, not over the range: a link is state, not an event. */
    links: number;
}

/** Screws Auto Assembly inserted with the same parts from the same vendors. */
export interface AssemblyStackUsage {
    vendors: StackVendors;
    count: number;
}

/** Runs set to one value of a setting. */
export interface AssemblySettingUsage {
    /** Inches. */
    value: number;
    runs: number;
}

/** Where a fastener studio's own part dashboard is, with its configurations' usage. */
export interface AssemblyStudioLink {
    kind: FastenerKind;
    libraryId: LibraryId;
    elementId: string;
}

/** Auto Assembly over the range. Each breakdown lists every key, so an unused one reads as zero. */
export interface AutoAssemblyUsageOut {
    /** Runs with something to fasten. */
    runs: number;
    /** Runs where every pick had an error, kept apart from `runs`. */
    unreadyRuns: number;
    /** Distinct people who inserted a part with it. */
    users: number;
    partialRuns: number;
    failedRuns: number;
    insertedParts: number;
    fastenedParts: number;
    replacedScrews: number;
    warnedHoles: number;
    /** Of `runs`. */
    pickMethods: Record<PickMethod, number>;
    /** Of `runs`. */
    sizings: Record<AssemblySizing, number>;
    /** Of `runs`. */
    flips: Record<FlipKind, number>;
    /** Runs by what they put in; none for those recorded before rivets. */
    fasteners: Record<FastenerType, number>;
    /** Automatic runs by their max thread depth, shallowest first. */
    maxThreadDepths: AssemblySettingUsage[];
    /** Runs under the Max length stop condition by their max length, shortest first. */
    maxLengths: AssemblySettingUsage[];
    /** Every hole a run planned, those it left out included. */
    holes: Record<HoleResult, number>;
    /** Parts put in holes someone picked. */
    pickedInserts: number;
    /** Parts FeatureScripts declared, which no run summary counts. */
    declaredInserts: number;
    /** Most inserted first. */
    stacks: AssemblyStackUsage[];
    /** The catalog's name for each vendor id in `stacks`; an id it no longer has stands for itself. */
    vendorNames: Record<string, string>;
    /** Picks checked with each problem, once per person and day. */
    checkProblems: Record<ProblemKind, number>;
    /** Picks checked with an error, once per person and day. */
    errorPicks: number;
    /** People whose picks were checked with an error. */
    errorUsers: number;
    studios: AssemblyStudioLink[];
}

/** Reports of one kind about one topic, over the range. */
export interface ReportCount {
    topic: FeedbackTopic;
    category: FeedbackCategory;
    source: FeedbackSource;
    count: number;
}

/** A part reported over the range, most reported first. */
export interface ReportedPartOut {
    /** The version-pinned tab, as the parts table links it. */
    path: ElementPath;
    name: string;
    count: number;
}

export interface ReportSummary {
    /** Every report over the range; only the kinds that happened are listed. */
    counts: ReportCount[];
}

/** One FeatureScript's adds over the range. */
export interface FeatureScriptUsage {
    /** The feature's constant, which never changes once released. */
    featureType: string;
    /** Absent for a feature no longer in the frontend document. */
    name?: string;
    adds: number;
    users: number;
}

/** FeatureScripts added over the range, in total and per feature. */
export interface FeatureScriptUsageOut {
    adds: number;
    /** Distinct over the range, so not the sum of the features'. */
    users: number;
    /** Every feature in the document, at zero if unused, most added first. */
    features: FeatureScriptUsage[];
}

/** The overview's headline numbers, and the series its trends are drawn from. */
export interface OverviewUsageOut {
    /** Over the requested range, for the headline cards. */
    totals: AnalyticsTotals;
    /** From `trendFrom` when it was asked for, else the range: the sparklines and the change. */
    metricSeries: DailyMetricPoint[];
    growth: GrowthOut;
    from: string;
    to: string;
}

/** A row of the parts table. Only parts still in the library are listed. */
export interface PartUsageOut {
    libraryId: LibraryId;
    /** The version-pinned tab, which is both the analytics key and the link. */
    path: ElementPath;
    name: string;
    groupName: string;
    /** Hidden parts stay listed: they are in the library, just not insertable. */
    isVisible: boolean;
    /** Uses inside the reported window; 0 for a part unused in it. */
    useCount: number;
    /** The window's uses scaled to a month; see {@link usesPerMonth}. */
    usesPerMonth: number;
    /** Users who have it saved now, whatever the window. */
    savers: number;
    /** Daily uses over the last {@link MONTH_DAYS}, oldest first. */
    recent: number[];
}

/** One observed (or declared but unused) value of a configuration parameter. */
export interface ConfigurationValueUsage {
    value: string;
    /** The option's display name for enums; the raw value otherwise. */
    label: string;
    count: number;
    isDefault: boolean;
    /** The declared default isn't offered here; see `resolveSelectedOption`. */
    isImplicitDefault?: boolean;
}

/** One parameter under one set of controlling choices; see `instances.ts`. */
export interface ConfigurationParameterUsage {
    parameterId: string;
    name: string;
    type: string;
    defaultValue?: string;
    /** Outermost first, e.g. ["Generic"]; empty when unconditioned. */
    path: string[];
    /** Recorded values counted here, the base for percentages. */
    total: number;
    values: ConfigurationValueUsage[];
}

export interface InsertableReportOut {
    /** Only a part still in the library is reported on, so both are known. */
    name: string;
    path: ElementPath;
    useCount: number;
    /** Lifetime uses scaled to a month; see {@link usesPerMonth}. */
    usesPerMonth: number;
    uniqueUsers: number;
    /** How many users currently have this part saved. */
    savers: number;
    /** Uses by where the part went: derived, inserted or downloaded. */
    targets: UseTargets;
    /** A generated part's insert menu offers a list of its configurations. */
    isGenerated: boolean;
    /** Uses picked from that list. */
    listUses: number;
    parameters: ConfigurationParameterUsage[];
}

/** How recently a person must have been first seen to count as new: this week or the three before. */
export const NEW_USER_WEEKS = 4;

/** How long each point of feature reach covers. */
export enum ReachInterval {
    DAY = "day",
    WEEK = "week"
}

/** The longest range feature reach shows a point a day for; a week a point past it. */
export const REACH_DAILY_DAYS = 90;

/** One day or week of feature reach: who was about, and who used each feature. */
export interface FeatureReachBucket {
    /** The day, or the Monday a week starts on, which may fall before the range does. */
    start: string;
    /** Everybody active then, every feature's users among them. */
    activeUsers: number;
    /** Distinct users of each feature then; a feature nobody used is absent. */
    users: Partial<Record<AppFeature, number>>;
    /**
     * How many times each feature was used then, over its counted days; a
     * report's counts signed-out reports too.
     */
    times: Partial<Record<AppFeature, number>>;
    /**
     * Of `activeUsers`, those first seen in the {@link NEW_USER_WEEKS} weeks up
     * to and including this one. Absent where that window reaches back to when
     * tracking began, where first seen isn't first used.
     */
    newActiveUsers?: number;
    /** Of `users`, the new ones; set whenever `newActiveUsers` is. */
    newUsers?: Partial<Record<AppFeature, number>>;
    /** Of `times`, the new users'; set whenever `newActiveUsers` is, and never for a report. */
    newTimes?: Partial<Record<AppFeature, number>>;
}

/** Each day or week of the range, oldest first, and where each feature's record starts. */
export interface FeatureReachOut {
    interval: ReachInterval;
    buckets: FeatureReachBucket[];
    /**
     * Each feature's first recorded use, all time; absent for one never used.
     * Before it, nothing tells a time nobody used it from one nothing recorded.
     * A report's is the first report, signed out or not.
     */
    firstUsed: Partial<Record<AppFeature, string>>;
    /**
     * The day a feature's times are counted from, where days before it hold
     * uses nobody counted; absent where every recorded use is counted.
     */
    timesSince: Partial<Record<AppFeature, string>>;
}

/** Reports are counted from `daily_report_metrics`, which names nobody. */
export function splitsNewUsers(feature: AppFeature): boolean {
    return feature !== AppFeature.REPORT;
}

/** `GET /api/analytics/overview/distributions`: all time, over everybody who used a part. */
export interface DistributionsOut {
    users: number;
    usesPerUser: Histogram;
    /** Including those who keep none. */
    savedPerUser: Histogram;
}

/** How often something was done in Aster, and by how many. */
export interface AsterActionUsage {
    times: number;
    /** Distinct, and only those signed in: nobody else is told apart. */
    people: number;
    /** Of `times`. */
    signedOutTimes: number;
}

export interface AsterDay {
    day: string;
    /** Signed in. Not summable across days. */
    people: number;
    /** Examples included. */
    robotOpens: number;
    articleOpens: number;
}

export interface AsterArticleUsage {
    opens: number;
    /** Of `opens`, those on screen for {@link ARTICLE_READ_SECONDS}. */
    reads: number;
    /** Distinct people signed in who opened it. */
    people: number;
    /** Times it was given to somebody's AI agent. */
    agentReads: number;
}

/** What's in Aster now, not over the range. */
export interface AsterNow {
    /** Published, without workspaces. */
    robots: number;
    publicRobots: number;
    teamArticles: number;
    /** People with an AI agent connected. */
    peopleWithAgents: number;
}

/** `GET /api/analytics/aster`. */
export interface AsterUsageOut {
    /** Distinct people signed in. */
    people: number;
    /** Distinct teams whose members used it. */
    teams: number;
    /** What nobody did is left out. */
    actions: Partial<Record<AsterAction, AsterActionUsage>>;
    series: AsterDay[];
    /** Aster's own, most opened first. */
    articles: (AsterArticleUsage & { topic: ArticleId; title: string })[];
    /** Every team's own together. */
    teamArticles: AsterArticleUsage;
    now: AsterNow;
}

/** How long an article is on screen before its opening counts as a read. */
export const ARTICLE_READ_SECONDS = 30;
