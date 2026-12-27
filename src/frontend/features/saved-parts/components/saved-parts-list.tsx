import { HeartBreakIcon } from "@phosphor-icons/react";
import { IconSize, StatusColor } from "../../../lib/style-constants";
import { ReactNode, useEffect } from "react";
import type { SavedPart } from "@backend/features/saved-parts/contract";
import type {
    InsertableOut,
    LibraryOut
} from "@backend/features/library/contract";
import { Vendor } from "@backend/features/library/vendors";
import { searchList } from "../../search/list-search";
import { type FilterResult, type SearchHit } from "../../search/search";
import { useUiState } from "../../../lib/ui-state";
import { SectionLoading, SectionError } from "../../../components/app-notice";
import {
    NoSearchResultError,
    SearchCallout
} from "../../search/components/search-errors";
import { ItemTable } from "../../../components/item-row";
import { SortableList } from "../../../components/sortable-list";
import {
    SortableListId,
    startReordering,
    useIsReordering,
    useReordering
} from "../../../lib/reordering";
import { AppIcon } from "../../../components/app-icon";
import { openCannotReorderAlert } from "../../../components/alerts";
import { m } from "../../../paraglide/messages";
import { useLibraryQuery } from "../../library/queries";
import { useVendorFilters } from "../../settings/vendor-filters";
import { useSavedPartsQuery, useSetSavedPartOrderMutation } from "../queries";
import { useSavedPartsEditing } from "../editing";
import { TeamFavoriteCards } from "../../teams/components/team-favorites";
import { useTeamFavoriteInsertableIds } from "../../teams/queries";
import { SavedPartCard, SavedPartTitle } from "./saved-part-card";

/** One saved part and the element it saves, with what a query matched in it. */
interface SavedRow {
    savedPart: SavedPart;
    insertable: InsertableOut;
    /** What the element was replaced with, which the row opens. */
    replacement?: InsertableOut;
    hit?: SearchHit;
}

interface ShownRows {
    rows: SavedRow[];
    filtered: FilterResult;
}

/** Only shown signed in. Searched within itself, each row by its own name and configuration. */
export function SavedPartsList(): ReactNode {
    const searchQuery = useUiState((state) => state.searchQuery);
    const vendorFilters = useVendorFilters();
    const isReordering = useIsReordering(SortableListId.SAVED_PARTS);

    const savedPartsQuery = useSavedPartsQuery();
    const libraryQuery = useLibraryQuery();
    const setOrderMutation = useSetSavedPartOrderMutation();
    const hasTeamFavorites = useTeamFavoriteInsertableIds().size > 0;

    // A search or a filter shows part of the list, which can't be put in order.
    const canReorder = !searchQuery && vendorFilters === undefined;
    useEffect(() => {
        if (
            !canReorder &&
            useReordering.getState().list === SortableListId.SAVED_PARTS
        ) {
            useReordering.setState({ list: undefined });
        }
    }, [canReorder]);

    if (libraryQuery.isPending || savedPartsQuery.isPending) {
        return <SectionLoading title={m.savedPartsLoading()} />;
    } else if (libraryQuery.isError || savedPartsQuery.isError) {
        return (
            <SectionError
                title={m.savedPartsLoadFailed()}
                error={libraryQuery.error ?? savedPartsQuery.error}
                icon={
                    <AppIcon
                        icon={HeartBreakIcon}
                        size={IconSize.SECTION}
                        color={StatusColor.ERROR}
                    />
                }
            />
        );
    }

    const library = libraryQuery.data;
    const { savedParts, order } = savedPartsQuery.data;
    const rows: SavedRow[] = order.flatMap((id) => {
        const savedPart = savedParts[id];
        const insertable =
            savedPart && library.insertables[savedPart.insertableId];
        if (!insertable) return [];
        if (insertable.isVisible) return [{ savedPart, insertable }];
        const replacement = insertable.replacedById
            ? library.insertables[insertable.replacedById]
            : undefined;
        return replacement?.isVisible
            ? [{ savedPart, insertable, replacement }]
            : [];
    });

    if (isReordering && canReorder) {
        return (
            <SortableList
                ids={rows.map((row) => row.savedPart.id)}
                renderRow={(id) => {
                    const row = rows.find((row) => row.savedPart.id === id);
                    return (
                        row && (
                            <SavedPartTitle
                                insertable={row.insertable}
                                savedPart={row.savedPart}
                            />
                        )
                    );
                }}
                onSave={(order) => setOrderMutation.mutate(order)}
            />
        );
    }

    const shown = searchQuery
        ? searchRows(rows, searchQuery, library, vendorFilters)
        : filterRows(rows, vendorFilters);

    const teamCards = (
        <TeamFavoriteCards library={library} query={searchQuery} />
    );
    if (shown.rows.length === 0) {
        // The team's show, so an empty list of the user's own says nothing
        if (hasTeamFavorites) return teamCards;
        return (
            <NoSearchResultError
                objectLabel="saved part"
                filtered={shown.filtered}
            />
        );
    }

    const onReorder = () => {
        if (!canReorder) {
            openCannotReorderAlert();
            return;
        }
        useSavedPartsEditing.setState({ renamingId: undefined });
        startReordering(SortableListId.SAVED_PARTS);
    };

    return (
        <>
            {teamCards}
            <SearchCallout objectLabel="saved part" filtered={shown.filtered} />
            <ItemTable>
                {shown.rows.map((row) => (
                    <SavedPartRow
                        key={row.savedPart.id}
                        row={row}
                        order={order}
                        canReorder={canReorder}
                        onReorder={onReorder}
                    />
                ))}
            </ItemTable>
        </>
    );
}

interface SavedPartRowProps {
    row: SavedRow;
    order: string[];
    canReorder: boolean;
    onReorder: () => void;
}

function SavedPartRow(props: SavedPartRowProps): ReactNode {
    const { row, order, canReorder, onReorder } = props;
    const setOrderMutation = useSetSavedPartOrderMutation();
    return (
        <SavedPartCard
            insertable={row.insertable}
            replacement={row.replacement}
            savedPart={row.savedPart}
            searchHit={row.hit}
            order={order}
            onOrderChange={(newOrder) => {
                if (!canReorder) {
                    openCannotReorderAlert();
                    return;
                }
                setOrderMutation.mutate(newOrder);
            }}
            onReorder={onReorder}
        />
    );
}

function filterRows(
    rows: SavedRow[],
    vendors: Vendor[] | undefined
): ShownRows {
    if (!vendors || vendors.length === 0) {
        return { rows, filtered: { byGroup: 0, byVendor: 0 } };
    }
    const vendorSet = new Set(vendors);
    const kept = rows.filter((row) =>
        row.insertable.vendors.some((vendor) => vendorSet.has(vendor))
    );
    return {
        rows: kept,
        filtered: { byGroup: 0, byVendor: rows.length - kept.length }
    };
}

/** The rows the query matches, ranked, each by its own name and configuration's part number. */
function searchRows(
    rows: SavedRow[],
    query: string,
    library: LibraryOut,
    vendors: Vendor[] | undefined
): ShownRows {
    const found = searchList(
        rows.map((row) => ({
            id: row.savedPart.id,
            title: row.savedPart.name,
            insertable: row.insertable,
            groupName: library.groups[row.insertable.groupId]?.name ?? "",
            record: row.savedPart.record,
            savedRow: row
        })),
        query
    );
    return filterRows(
        found.map(({ row, hit }) => ({ ...row.savedRow, hit })),
        vendors
    );
}
