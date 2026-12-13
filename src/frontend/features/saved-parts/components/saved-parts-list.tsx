import { HeartBreakIcon } from "@phosphor-icons/react";
import { useListState } from "@mantine/hooks";
import {
    closestCenter,
    DndContext,
    type DragEndEvent,
    PointerSensor,
    useSensor,
    useSensors
} from "@dnd-kit/core";
import {
    restrictToParentElement,
    restrictToVerticalAxis
} from "@dnd-kit/modifiers";
import {
    SortableContext,
    verticalListSortingStrategy
} from "@dnd-kit/sortable";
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
import { ReorderBar } from "../../../components/reorder-bar";
import { AppIcon } from "../../../components/app-icon";
import { openCannotReorderAlert } from "../../../components/alerts";
import { m } from "../../../paraglide/messages";
import { useLibraryQuery } from "../../library/queries";
import { useVendorFilters } from "../../settings/vendor-filters";
import { useSavedPartsQuery, useSetSavedPartOrderMutation } from "../queries";
import { useSavedPartsEditing } from "../editing";
import { SavedPartCard, SortableSavedPartRow } from "./saved-part-card";

/** One saved part and the element it saves, with what a query matched in it. */
interface SavedRow {
    savedPart: SavedPart;
    insertable: InsertableOut;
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
    const isReordering = useSavedPartsEditing((state) => state.isReordering);

    const savedPartsQuery = useSavedPartsQuery();
    const libraryQuery = useLibraryQuery();

    // A search or a filter shows part of the list, which can't be put in order.
    const canReorder = !searchQuery && vendorFilters === undefined;
    useEffect(() => {
        if (!canReorder) {
            useSavedPartsEditing.setState({ isReordering: false });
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
        return insertable?.isVisible ? [{ savedPart, insertable }] : [];
    });

    if (isReordering && canReorder) {
        return <ReorderingList rows={rows} />;
    }

    const shown = searchQuery
        ? searchRows(rows, searchQuery, library, vendorFilters)
        : filterRows(rows, vendorFilters);

    if (shown.rows.length === 0) {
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
        useSavedPartsEditing.setState({
            isReordering: true,
            renamingId: undefined
        });
    };

    return (
        <>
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

interface ReorderingListProps {
    rows: SavedRow[];
}

/** The list being dragged into a new order, kept here until it is saved. */
function ReorderingList(props: ReorderingListProps): ReactNode {
    const { rows } = props;
    const setOrderMutation = useSetSavedPartOrderMutation();
    const [draft, handlers] = useListState(rows);
    const sensors = useSensors(
        // A few pixels before a press becomes a drag.
        useSensor(PointerSensor, { activationConstraint: { distance: 4 } })
    );

    const stop = () => useSavedPartsEditing.setState({ isReordering: false });
    const isChanged = draft.some(
        (row, i) => row.savedPart.id !== rows[i]?.savedPart.id
    );

    const onDragEnd = (event: DragEndEvent) => {
        const { active, over } = event;
        if (!over || active.id === over.id) return;
        const from = draft.findIndex((row) => row.savedPart.id === active.id);
        const to = draft.findIndex((row) => row.savedPart.id === over.id);
        handlers.reorder({ from, to });
    };

    return (
        <>
            <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                modifiers={[restrictToVerticalAxis, restrictToParentElement]}
                onDragEnd={onDragEnd}
            >
                <SortableContext
                    items={draft.map((row) => row.savedPart.id)}
                    strategy={verticalListSortingStrategy}
                >
                    <ItemTable>
                        {draft.map((row) => (
                            <SortableSavedPartRow
                                key={row.savedPart.id}
                                insertable={row.insertable}
                                savedPart={row.savedPart}
                            />
                        ))}
                    </ItemTable>
                </SortableContext>
            </DndContext>
            <ReorderBar
                isChanged={isChanged}
                onCancel={stop}
                onSave={() => {
                    setOrderMutation.mutate(
                        draft.map((row) => row.savedPart.id)
                    );
                    stop();
                }}
            />
        </>
    );
}
