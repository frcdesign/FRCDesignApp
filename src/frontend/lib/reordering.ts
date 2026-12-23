import { create } from "zustand";

/** A list that can be dragged into order, one at a time. */
export enum SortableListId {
    SAVED_PARTS = "saved-parts",
    GROUPS = "groups"
}

interface Reordering {
    /** The list being dragged into order. */
    list?: SortableListId;
}

/** Not kept across loads. */
export const useReordering = create<Reordering>(() => ({}));

export function startReordering(list: SortableListId): void {
    useReordering.setState({ list });
}

export function useIsReordering(list: SortableListId): boolean {
    return useReordering((state) => state.list === list);
}

export function stopReordering(): void {
    useReordering.setState({ list: undefined });
}
