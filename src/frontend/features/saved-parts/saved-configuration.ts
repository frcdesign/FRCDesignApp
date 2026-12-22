import type { SavedPart } from "@backend/features/saved-parts/contract";
import { sameSelection } from "@backend/features/configurations/selection";
import type { SelectionReport } from "../insert/components/configurations";

/** Whether the configuration on screen is the one the menu opened on: the saved part's, else the element's own. */
export function isOpeningConfiguration(
    savedPart: SavedPart | undefined,
    report: SelectionReport
): boolean {
    const saved = savedPart?.selection;
    // Exact: saving would store this selection, so any difference is a change.
    return saved
        ? sameSelection(report.stored, saved)
        : Object.keys(report.overrides).length === 0;
}
