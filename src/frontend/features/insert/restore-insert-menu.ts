import { useEffect } from "react";
import { useShallow } from "zustand/react/shallow";
import { UseSource } from "@backend/features/analytics/usage";
import { updateUiState, useUiState } from "../../lib/ui-state";
import { useIsSignedIn } from "../auth/access-level";
import { useLibraryQuery } from "../library/queries";
import { useSavedPartsQuery } from "../saved-parts/queries";
import { openInsertMenu } from "./open-insert-menu";

/** Once per load: a caller who closes the restored menu has closed it. */
let restored = false;

/** Reopens the menu after an Onshape tab switch, a relaunch, or a shared link. */
export function useRestoreInsertMenu(): void {
    const { openInsertableId, openSelection, openSavedPartId } = useUiState(
        useShallow((state) => ({
            openInsertableId: state.openInsertableId,
            openSelection: state.openSelection,
            openSavedPartId: state.openSavedPartId
        }))
    );
    const libraryQuery = useLibraryQuery();
    const savedPartsQuery = useSavedPartsQuery();
    const isSignedIn = useIsSignedIn();

    useEffect(() => {
        if (restored) {
            return;
        }
        // Staying armed would reopen the first menu the caller opens, on top of itself.
        if (!openInsertableId) {
            restored = true;
            return;
        }
        if (!libraryQuery.isSuccess) {
            return;
        }
        // Signed out, the saved parts query stays pending forever.
        if (openSavedPartId && isSignedIn && savedPartsQuery.isPending) {
            return;
        }
        restored = true;

        const insertable = libraryQuery.data.insertables[openInsertableId];
        if (!insertable) {
            // Hidden, removed, or from another library.
            updateUiState({
                openInsertableId: undefined,
                openSelection: undefined,
                openSavedPartId: undefined
            });
            return;
        }

        // Someone else's saved part resolves to nothing, leaving the plain menu.
        const savedPart = openSavedPartId
            ? savedPartsQuery.data?.savedParts[openSavedPartId]
            : undefined;

        // A replaced part's save opens its replacement, which its selection isn't of.
        const opening =
            savedPart?.insertableId === insertable.id ? savedPart : undefined;

        // The url wins: it's what was on screen.
        openInsertMenu({
            insertable,
            ...(openSelection
                ? { initialSelection: openSelection }
                : {
                      initialSelection: opening?.selection,
                      configurationKey: opening?.configurationKey
                  }),
            savedPartId: savedPart?.id,
            source: savedPart ? UseSource.SAVED : UseSource.BROWSE
        });
    }, [
        openInsertableId,
        openSelection,
        openSavedPartId,
        libraryQuery.isSuccess,
        libraryQuery.data,
        savedPartsQuery.isPending,
        savedPartsQuery.data,
        isSignedIn
    ]);
}
