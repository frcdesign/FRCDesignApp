import type { InsertableOut } from "@backend/features/library/contract";
import { ConfigurationView, getUiState } from "../../lib/ui-state";

const FORM_SIZE = 500;
/** Room for the list's filters beside its columns. */
const LIST_SIZE = 860;

/** A generated part's configurations are records its release lists, so they can be shown as rows. */
export function offersList(insertable: InsertableOut): boolean {
    return insertable.isGenerated && insertable.isConfigurable;
}

/** The menu's width for a view, by default the one last chosen, so it opens at the size it keeps. */
export function insertMenuSize(
    insertable: InsertableOut,
    view: ConfigurationView = getUiState().configurationView
): number {
    return offersList(insertable) && view === ConfigurationView.LIST
        ? LIST_SIZE
        : FORM_SIZE;
}
