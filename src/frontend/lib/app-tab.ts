/** "App" tab, since Onshape calls its elements tabs too. */
import { LibraryId } from "@backend/features/library/library-id";

/** A tab that is not a library, having a page of the app's own instead. */
export enum UtilityTab {
    VERSION_MANAGER = "version-manager",
    AUTO_ASSEMBLY = "auto-assembly",
    FEATURESCRIPTS = "featurescripts",
    MASS_ANALYSIS = "mass-analysis",
    FRCSHAPER = "frcshaper",
    /** What Aster is, for somebody in the panel; Aster itself is `/aster`. */
    ASTER = "aster"
}

export type AppTab = LibraryId | UtilityTab;

export function isLibraryTab(tab: AppTab): tab is LibraryId {
    return Object.values(LibraryId).includes(tab as LibraryId);
}

/** A page for a partner's Onshape extension, filed apart from the app's own tools. */
export function isPartnerTab(tab: UtilityTab): boolean {
    return tab === UtilityTab.FRCSHAPER;
}

export function getTabPath(tabId: AppTab): string {
    return isLibraryTab(tabId) ? `/app/library/${tabId}` : `/app/${tabId}`;
}
