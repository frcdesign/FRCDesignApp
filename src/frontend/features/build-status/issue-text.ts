import {
    type BuildIssue,
    BuildIssueType,
    type VendorOptionProblem
} from "@backend/features/build-checker/issues";
import {
    AUTO_INDEX_THRESHOLD,
    MAX_PART_NUMBER_CONFIGURATIONS
} from "@backend/features/configurations/combinations";
import { m } from "../../paraglide/messages";

/** What is wrong, in a line. */
export function getIssueTitle(issue: BuildIssue): string {
    switch (issue.type) {
        case BuildIssueType.THUMBNAIL_FAILED:
            return m.buildIssueThumbnailFailed();
        case BuildIssueType.NO_THUMBNAIL_TAB:
            return m.buildIssueNoThumbnailTab();
        case BuildIssueType.NO_VENDORS:
            return m.buildIssueNoVendors();
        case BuildIssueType.NO_PARTS:
            return m.buildIssueNoParts();
        case BuildIssueType.NO_UNHIDDEN_INSERTABLES:
            return m.buildIssueNoUnhiddenInsertables();
        case BuildIssueType.CONFIGURATION_LIMIT_EXCEEDED:
            return m.buildIssueConfigurationLimitExceeded();
        case BuildIssueType.MANUAL_INDEXING_REQUIRED:
            return m.buildIssueManualIndexingRequired();
        case BuildIssueType.MULTIPLE_PARTS:
            return m.buildIssueMultipleParts();
        case BuildIssueType.CONFIGURATION_MULTIPLE_PARTS:
            return m.buildIssueConfigurationMultipleParts({
                count: issue.configurationCount
            });
        case BuildIssueType.UNSTABLE_COMPOSITE:
            return m.buildIssueUnstableComposite({
                count: issue.configurationCount
            });
        case BuildIssueType.UNSTABLE_MATE_CONNECTOR:
            return m.buildIssueUnstableMateConnector();
        case BuildIssueType.INSERTABLES_FAILED:
            return m.buildIssueInsertablesFailed();
        case BuildIssueType.NOT_PUBLIC:
            return m.buildIssueNotPublic();
        case BuildIssueType.LOAD_FAILED:
            // Only an element's carries why.
            return issue.reason === undefined
                ? m.buildIssueLoadFailed()
                : m.buildIssueElementLoadFailed();
        case BuildIssueType.NOT_LOADED:
            return m.buildIssueNotLoaded();
        case BuildIssueType.VENDOR_OPTIONS:
            return m.buildIssueVendorOptions({ count: issue.problems.length });
    }
}

/** Each misnamed option's fix, a sentence apiece. */
function vendorOptionsHelp(problems: VendorOptionProblem[]): string {
    return problems
        .map(({ option, expected }) =>
            expected === undefined
                ? m.buildIssueVendorOptionUnknown({ option })
                : m.buildIssueVendorOptionRename({ option, expected })
        )
        .join(" ");
}

/** The fix or reason, only where knowing Onshape doesn't make it plain. */
export function getIssueDescription(issue: BuildIssue): string | undefined {
    switch (issue.type) {
        case BuildIssueType.THUMBNAIL_FAILED:
            return m.buildIssueThumbnailFailedHelp();
        case BuildIssueType.CONFIGURATION_LIMIT_EXCEEDED:
            return m.buildIssueConfigurationLimitExceededHelp({
                max: MAX_PART_NUMBER_CONFIGURATIONS
            });
        case BuildIssueType.MANUAL_INDEXING_REQUIRED:
            return m.buildIssueManualIndexingRequiredHelp({
                threshold: AUTO_INDEX_THRESHOLD
            });
        case BuildIssueType.UNSTABLE_COMPOSITE:
            return m.buildIssueUnstableCompositeHelp();
        case BuildIssueType.UNSTABLE_MATE_CONNECTOR:
            return m.buildIssueUnstableMateConnectorHelp();
        case BuildIssueType.NOT_PUBLIC:
            return m.buildIssueNotPublicHelp();
        case BuildIssueType.NOT_LOADED:
            return m.buildIssueNotLoadedHelp();
        // The load's own error, for the editor to act on.
        case BuildIssueType.LOAD_FAILED:
            return issue.reason;
        case BuildIssueType.VENDOR_OPTIONS:
            return vendorOptionsHelp(issue.problems);
        default:
            return undefined;
    }
}
