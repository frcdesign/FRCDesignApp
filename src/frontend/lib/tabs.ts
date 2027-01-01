/** Where each tab goes, and how it is spelled. */
import { useNavigate } from "@tanstack/react-router";
import {
    BooksIcon,
    GitBranchIcon,
    type Icon,
    PuzzlePieceIcon,
    ScalesIcon,
    ScrewdriverIcon
} from "@phosphor-icons/react";
import {
    DEFAULT_LIBRARY,
    LibraryId
} from "@backend/features/library/library-id";
import { type AppTab, getTabPath, isLibraryTab, UtilityTab } from "./app-tab";
import { getLibraryName } from "./library";
import { AppColor } from "../theme";
import { FrcShaperLogo } from "../features/frcshaper/components/frcshaper-logo";
import { ConfigLibLogo } from "../features/library/components/config-lib-logo";
import { AsterIcon } from "../features/aster/components/aster-icon";
import { m } from "../paraglide/messages";
import { getUiState, updateUiState } from "./ui-state";

export function useNavigateToTab(): (tabId: AppTab) => void {
    const navigate = useNavigate();

    return (tabId) => {
        if (isLibraryTab(tabId)) {
            void navigate({
                to: "/app/library/$libraryId",
                params: { libraryId: tabId }
            });
            return;
        }
        void navigate({ href: getTabPath(tabId) });
    };
}

/** Where the next launch resumes. Never Aster's page, which is read once, so it keeps the tab before it. */
export function rememberTab(tabId: AppTab): void {
    updateUiState({
        tabId:
            tabId === UtilityTab.ASTER
                ? (getUiState().tabId ?? DEFAULT_LIBRARY)
                : tabId
    });
}

export function getTabName(tabId: AppTab): string {
    return isLibraryTab(tabId) ? getLibraryName(tabId) : getUtilityName(tabId);
}

export function getUtilityName(tabId: UtilityTab): string {
    switch (tabId) {
        case UtilityTab.VERSION_MANAGER:
            return "Version Manager";
        case UtilityTab.AUTO_ASSEMBLY:
            return "Auto Assembly";
        case UtilityTab.FEATURESCRIPTS:
            return m.featureScriptsTabName();
        case UtilityTab.MASS_ANALYSIS:
            return m.massAnalysisTabName();
        case UtilityTab.FRCSHAPER:
            return m.frcShaperTabName();
        case UtilityTab.ASTER:
            return m.asterTitle();
    }
}

/** A library's own logo, or a book where it has none. */
export function getLibraryIcon(libraryId: LibraryId): Icon {
    switch (libraryId) {
        case LibraryId.CONFIG_LIB:
            return ConfigLibLogo;
        case LibraryId.FRC_DESIGN_LIB:
        case LibraryId.MKCAD:
            return BooksIcon;
    }
}

export function getUtilityIcon(tabId: UtilityTab): Icon {
    switch (tabId) {
        case UtilityTab.VERSION_MANAGER:
            return GitBranchIcon;
        case UtilityTab.AUTO_ASSEMBLY:
            return ScrewdriverIcon;
        case UtilityTab.FEATURESCRIPTS:
            return PuzzlePieceIcon;
        case UtilityTab.MASS_ANALYSIS:
            return ScalesIcon;
        case UtilityTab.FRCSHAPER:
            return FrcShaperLogo;
        case UtilityTab.ASTER:
            return AsterIcon;
    }
}

/** The color the page themes the app in. */
export function getUtilityColor(tabId: UtilityTab): string {
    switch (tabId) {
        case UtilityTab.VERSION_MANAGER:
            return AppColor.VERSION_MANAGER;
        case UtilityTab.AUTO_ASSEMBLY:
            return AppColor.AUTO_ASSEMBLY;
        case UtilityTab.FEATURESCRIPTS:
            return AppColor.FEATURESCRIPTS;
        case UtilityTab.MASS_ANALYSIS:
            return AppColor.MASS_ANALYSIS;
        case UtilityTab.FRCSHAPER:
            return AppColor.FRCSHAPER;
        case UtilityTab.ASTER:
            return AppColor.ASTER;
    }
}
