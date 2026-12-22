import type { InsertableOut } from "@backend/features/library/contract";
import { Vendor } from "@backend/features/library/vendors";
import { ConfigurationView, getUiState } from "../../lib/ui-state";

const FORM_SIZE = 500;
/** Room for the list's filters beside its columns. */
const LIST_SIZE = 860;

/** A generated part's records can be shown as rows, where they're parts to buy: one a team makes, like a printed belt, is sized instead. */
export function offersList(insertable: InsertableOut): boolean {
    return (
        insertable.isGenerated &&
        insertable.isConfigurable &&
        insertable.vendors.some((vendor) => vendor !== Vendor.CUSTOM)
    );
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
