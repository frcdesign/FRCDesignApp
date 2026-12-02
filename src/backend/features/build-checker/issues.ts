import type { PartialSelection } from "../configurations/contract";

export enum BuildIssueSeverity {
    /** A potential issue that is usually fine, e.g. no vendors parsed. */
    INFO = "info",
    /** A non-critical issue that should be fixed, e.g. no thumbnail tab set. */
    WARNING = "warning",
    /** A major issue, e.g. a thumbnail failing to generate. */
    ERROR = "error"
}

/** Discriminates the {@link BuildIssue} union. */
export enum BuildIssueType {
    THUMBNAIL_FAILED = "thumbnail-failed",
    NO_THUMBNAIL_TAB = "no-thumbnail-tab",
    NO_VENDORS = "no-vendors",
    NO_PARTS = "no-parts",
    NO_UNHIDDEN_INSERTABLES = "no-unhidden-insertables",
    CONFIGURATION_LIMIT_EXCEEDED = "configuration-limit-exceeded",
    MANUAL_INDEXING_REQUIRED = "manual-indexing-required",
    MULTIPLE_PARTS = "multiple-parts",
    CONFIGURATION_MULTIPLE_PARTS = "configuration-multiple-parts",
    UNSTABLE_COMPOSITE = "unstable-composite",
    /** The mate connector inserts use can change or break between configurations. */
    UNSTABLE_MATE_CONNECTOR = "unstable-mate-connector",
    INSERTABLES_FAILED = "insertables-failed",
    /** Only people the document is shared with can insert or download from it. */
    NOT_PUBLIC = "not-public",
    LOAD_FAILED = "load-failed",
    /** A document added but not yet loaded, until its first load saves it. */
    NOT_LOADED = "not-loaded",
    /** A Vendor parameter's options that don't spell a vendor as the library does. */
    VENDOR_OPTIONS = "vendor-options"
}

/** One misnamed option of a Vendor parameter. */
export interface VendorOptionProblem {
    /** As the parameter spells it. */
    option: string;
    /** The vendor's name as the library spells it; undefined for an unknown vendor. */
    expected?: string;
}

interface VendorOptionsBuildIssue extends BuildIssueOf<BuildIssueType.VENDOR_OPTIONS> {
    problems: VendorOptionProblem[];
}

interface BuildIssueOf<T extends BuildIssueType> {
    type: T;
}

/** Raised by some configurations but not the defaults. */
interface ConfigurationBuildIssueOf<
    T extends ConfigurationIssueType
> extends BuildIssueOf<T> {
    /** The first offender's values, which the build card links out to. */
    values: PartialSelection;
    /** How many configurations raise it, that first one included. */
    configurationCount: number;
}

type ConfigurationIssueType =
    | BuildIssueType.CONFIGURATION_MULTIPLE_PARTS
    | BuildIssueType.UNSTABLE_COMPOSITE;

export type BuildIssue =
    | BuildIssueOf<BuildIssueType.THUMBNAIL_FAILED>
    | BuildIssueOf<BuildIssueType.NO_THUMBNAIL_TAB>
    | BuildIssueOf<BuildIssueType.NO_VENDORS>
    | BuildIssueOf<BuildIssueType.NO_PARTS>
    | BuildIssueOf<BuildIssueType.NO_UNHIDDEN_INSERTABLES>
    | BuildIssueOf<BuildIssueType.CONFIGURATION_LIMIT_EXCEEDED>
    | BuildIssueOf<BuildIssueType.MANUAL_INDEXING_REQUIRED>
    | BuildIssueOf<BuildIssueType.MULTIPLE_PARTS>
    | ConfigurationBuildIssueOf<BuildIssueType.CONFIGURATION_MULTIPLE_PARTS>
    | ConfigurationBuildIssueOf<BuildIssueType.UNSTABLE_COMPOSITE>
    | BuildIssueOf<BuildIssueType.UNSTABLE_MATE_CONNECTOR>
    | BuildIssueOf<BuildIssueType.INSERTABLES_FAILED>
    | BuildIssueOf<BuildIssueType.NOT_PUBLIC>
    | LoadFailedIssue
    | BuildIssueOf<BuildIssueType.NOT_LOADED>
    | VendorOptionsBuildIssue;

/** On an insertable, the error its load threw. */
interface LoadFailedIssue extends BuildIssueOf<BuildIssueType.LOAD_FAILED> {
    reason?: string;
}

/** The card links to the first; the rest are counted. */
export function toConfigurationIssue(
    type: ConfigurationIssueType,
    offenders: { values: PartialSelection }[]
): BuildIssue {
    return {
        type,
        values: offenders[0].values,
        configurationCount: offenders.length
    };
}

/** Undefined when the element itself is at fault. */
export function getIssueConfiguration(
    issue: BuildIssue
): PartialSelection | undefined {
    return "values" in issue ? issue.values : undefined;
}

const BUILD_ISSUE_TYPES = new Set<string>(Object.values(BuildIssueType));

/** Drops types a later deploy removed. */
export function knownBuildIssues(issues: BuildIssue[]): BuildIssue[] {
    return issues.filter((issue) => BUILD_ISSUE_TYPES.has(issue.type));
}

/** The severity for a given issue, derived from its type. */
export function getIssueSeverity(issue: BuildIssue): BuildIssueSeverity {
    switch (issue.type) {
        case BuildIssueType.THUMBNAIL_FAILED:
        case BuildIssueType.NO_UNHIDDEN_INSERTABLES:
        case BuildIssueType.MULTIPLE_PARTS:
        case BuildIssueType.CONFIGURATION_MULTIPLE_PARTS:
        case BuildIssueType.NO_PARTS:
        case BuildIssueType.UNSTABLE_COMPOSITE:
        case BuildIssueType.UNSTABLE_MATE_CONNECTOR:
        case BuildIssueType.INSERTABLES_FAILED:
        case BuildIssueType.NOT_PUBLIC:
        case BuildIssueType.LOAD_FAILED:
            return BuildIssueSeverity.ERROR;
        case BuildIssueType.NO_THUMBNAIL_TAB:
        case BuildIssueType.CONFIGURATION_LIMIT_EXCEEDED:
        case BuildIssueType.MANUAL_INDEXING_REQUIRED:
        case BuildIssueType.NOT_LOADED:
        case BuildIssueType.VENDOR_OPTIONS:
            return BuildIssueSeverity.WARNING;
        case BuildIssueType.NO_VENDORS:
            return BuildIssueSeverity.INFO;
    }
}

/** Skips types already present; returns the same array if nothing was added. */
export function addBuildIssue(
    issues: BuildIssue[],
    ...newIssues: BuildIssue[]
): BuildIssue[] {
    const result = [...issues];
    for (const issue of newIssues) {
        if (!result.some((existing) => existing.type === issue.type)) {
            result.push(issue);
        }
    }
    return result;
}

/** Whether `issues` holds one of `types`. */
export function hasBuildIssue(
    issues: BuildIssue[],
    ...types: BuildIssueType[]
): boolean {
    return issues.some((issue) => types.includes(issue.type));
}

export function clearBuildIssue(
    issues: BuildIssue[],
    ...types: BuildIssueType[]
): BuildIssue[] {
    return issues.filter((issue) => !types.includes(issue.type));
}

/** Clears `types` first, so an issue the new check no longer finds doesn't stick. */
export function replaceBuildIssues(
    issues: BuildIssue[],
    types: BuildIssueType[],
    newIssues: BuildIssue[]
): BuildIssue[] {
    return addBuildIssue(clearBuildIssue(issues, ...types), ...newIssues);
}

/** Worst-to-best ordering. Higher index = more severe. */
const SEVERITY_ORDER: BuildIssueSeverity[] = [
    BuildIssueSeverity.INFO,
    BuildIssueSeverity.WARNING,
    BuildIssueSeverity.ERROR
];

export function getMaxSeverity(
    issues: BuildIssue[]
): BuildIssueSeverity | undefined {
    let max: BuildIssueSeverity | undefined;
    for (const issue of issues) {
        const severity = getIssueSeverity(issue);
        if (
            max === undefined ||
            SEVERITY_ORDER.indexOf(severity) > SEVERITY_ORDER.indexOf(max)
        ) {
            max = severity;
        }
    }
    return max;
}
