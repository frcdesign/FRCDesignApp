import type { MouseEvent } from "react";
import { openAppModal } from "../../components/open-app-modal";

import type { InsertableOut } from "@backend/features/library/contract";
import {
    type ConfigurationKey,
    type PartialSelection
} from "@backend/features/configurations/contract";
import { updateUiState } from "../../lib/ui-state";

import {
    type NotificationAction,
    renderNotification,
    showInfoToast
} from "../../lib/notifications";
import { InsertMenuContent } from "./components/insert-menu";
import { insertMenuSize } from "./insert-menu-size";
import { MenuTitle } from "../../components/app-title";
import { UseSource } from "@backend/features/analytics/usage";
import { InsertMenuMode } from "./insert-menu-mode";
import type { QuickInsert } from "./quick-insert";
import { catchSecondClick } from "../../lib/second-click";

interface OpenInsertMenuProps {
    insertable: InsertableOut;
    /** Partial for a search hit or a link, which name only some parameters. */
    initialSelection?: PartialSelection;
    /** So the preview needn't wait for the parameters. */
    configurationKey?: ConfigurationKey;
    /** The saved part this was opened from, so a relaunch can reopen it as one. */
    savedPartId?: string;
    source: UseSource;
    /** @default InsertMenuMode.INSERT */
    mode?: InsertMenuMode;
}

interface OpenFromRowProps extends OpenInsertMenuProps {
    /** The click on the row. */
    event: MouseEvent;
    quickInsert: QuickInsert | undefined;
}

/** Opens the menu for a row's click, or inserts the part when that click is a double-click's first. */
export function openInsertMenuFromRow(props: OpenFromRowProps): void {
    const { event, quickInsert, ...menuProps } = props;
    const dismiss = openInsertMenu(menuProps);
    if (quickInsert && quickInsert.disabledReason === undefined) {
        catchSecondClick(event, () => {
            dismiss();
            quickInsert.insert();
        });
    }
}

/** Nothing is open, which is what closing the menu leaves behind. */
const NO_OPEN_MENU = {
    openInsertableId: undefined,
    openSelection: undefined,
    openSavedPartId: undefined
};

/** Returns what closes it without offering it back. */
export function openInsertMenu(props: OpenInsertMenuProps): () => void {
    const {
        insertable,
        initialSelection,
        configurationKey,
        savedPartId,
        source,
        mode
    } = props;
    // Plain variables, not state: they belong to this one opening, which is outside React.
    let isDone = false;
    // For the restore toast to reopen.
    let lastSelection = initialSelection;
    // Recorded so the url mirrors it and a relaunch reopens it.
    updateUiState({
        openInsertableId: insertable.id,
        openSelection: initialSelection,
        openSavedPartId: savedPartId
    });
    const close = openAppModal({
        title: <MenuTitle name={insertable.name} />,
        size: insertMenuSize(insertable),
        onClose: () => {
            updateUiState(NO_OPEN_MENU);
            if (!isDone) {
                showRestoreToast(insertable, source, lastSelection);
            }
        },
        children: (
            <InsertMenuContent
                insertable={insertable}
                initialSelection={initialSelection}
                initialConfigurationKey={configurationKey}
                onSelectionChange={(selection) => {
                    lastSelection = selection;
                }}
                source={source}
                savedPartId={savedPartId}
                mode={mode}
                onDone={() => {
                    isDone = true;
                }}
            />
        )
    });
    return () => {
        isDone = true;
        close();
    };
}

/** Offers the menu back, configured the way it was closed. */
function showRestoreToast(
    insertable: InsertableOut,
    source: UseSource,
    selection?: PartialSelection
) {
    const restoreButton: NotificationAction = {
        text: "Restore",
        onClick: () =>
            openInsertMenu({
                insertable,
                initialSelection: selection,
                source
            })
    };

    // Keyed on the insertable, so repeats refresh one toast.
    showInfoToast(
        renderNotification(`Cancelled ${insertable.name}.`, restoreButton),
        { id: "restore-" + insertable.id, autoClose: 3000 }
    );
}
