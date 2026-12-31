import { createFileRoute, redirect } from "@tanstack/react-router";
import { DEFAULT_LIBRARY } from "@backend/features/library/library-id";
import { isLibraryTab, UtilityTab } from "../lib/app-tab";
import {
    OnshapeLaunchType,
    toTargetElement,
    toTargetWorkspace
} from "../lib/onshape-launch";
import { apiPost } from "../lib/api-client";
import { startLaunch } from "../lib/timing";
import { getUiState } from "../lib/ui-state";
import { getCadHost } from "../lib/cad-host";
import { RootAppError } from "../components/root-error";

// Entry, from Onshape's /init or opened directly: resumes the last tab and group.
export const Route = createFileRoute("/")({
    beforeLoad: ({ search }) => {
        const { tabId, groupId } = getUiState();
        // A utility page the launch gives nothing to act on is not resumed
        // into: it would open on a notice saying so.
        const resumable =
            tabId &&
            (isLibraryTab(tabId) ||
                // The utilities all act on Onshape.
                (!getCadHost() && canResume(tabId, search)));
        const tab = resumable ? tabId : DEFAULT_LIBRARY;
        // Only launches from Onshape count as opens.
        if ("documentId" in search) {
            // Signed out is refused, and there's no open to count.
            void apiPost("/app-open", {
                query: { documentId: String(search.documentId) }
            }).catch(() => undefined);
            if (isLibraryTab(tab)) startLaunch();
        }
        // Whatever Onshape launched with rides along; only the path is ours.
        // By `to`, since an `href` carries its own search and drops this one.
        if (!isLibraryTab(tab)) {
            throw redirect({ to: utilityRoute(tab), search });
        }
        if (groupId) {
            throw redirect({
                to: "/app/library/$libraryId/groups/$groupId",
                params: { libraryId: tab, groupId },
                search
            });
        }
        throw redirect({
            to: "/app/library/$libraryId",
            params: { libraryId: tab },
            search
        });
    },
    errorComponent: RootAppError
});

function utilityRoute(tab: UtilityTab) {
    switch (tab) {
        case UtilityTab.VERSION_MANAGER:
            return "/app/version-manager" as const;
        case UtilityTab.AUTO_ASSEMBLY:
            return "/app/auto-assembly" as const;
        case UtilityTab.FEATURESCRIPTS:
            return "/app/featurescripts" as const;
        case UtilityTab.MASS_ANALYSIS:
            return "/app/mass-analysis" as const;
        case UtilityTab.FRCSHAPER:
            return "/app/frcshaper" as const;
        case UtilityTab.ASTER:
            return "/app/aster" as const;
    }
}

/**
 * Whether a utility page has what it acts on. The Version Manager acts on the
 * workspace Onshape launched the app in, and Auto Assembly and Mass Analysis on
 * its tab; none has a page without one.
 */
function canResume(tab: UtilityTab, search: Record<string, unknown>): boolean {
    switch (tab) {
        case UtilityTab.VERSION_MANAGER:
            return (
                toTargetWorkspace(OnshapeLaunchType.parse(search)) !== undefined
            );
        case UtilityTab.AUTO_ASSEMBLY:
        case UtilityTab.MASS_ANALYSIS:
            return (
                toTargetElement(OnshapeLaunchType.parse(search)) !== undefined
            );
        // Browsing needs nothing; adding says why it can't.
        case UtilityTab.FEATURESCRIPTS:
        case UtilityTab.FRCSHAPER:
        case UtilityTab.ASTER:
            return true;
    }
}
