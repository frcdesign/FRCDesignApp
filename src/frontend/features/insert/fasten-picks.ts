/** What an insert and fasten mates to: circular edges, or faces less edges to exclude, picked in the Onshape window. */
import { useEffect } from "react";
import { create } from "zustand";
import {
    CIRCULAR_EDGES,
    PLANAR_FACES,
    type SelectionFilter
} from "../../lib/messages";
import { SelectionMode } from "@backend/features/auto-assembly/contract";
import {
    isEdge,
    isFace,
    type OnshapeSelection,
    useOnshapeSelection
} from "../../lib/selection";
import { updateUiState, useUiState } from "../../lib/ui-state";

export const FASTEN_TARGETS_LIST = "insert-fasten-targets";
export const FASTEN_EXCLUDED_LIST = "insert-fasten-excluded";

interface FastenPicksState {
    targets: OnshapeSelection[];
    /** Edges of holes in the faces to leave out; faces only. */
    excluded: OnshapeSelection[];
    /** Edges or Faces was chosen in the insert menu, which then waits for a pick. */
    isPicking: boolean;
}

/** Held for the tab: picks belong to the assembly open now, and carry from the navbar into the insert menu. */
export const useFastenPicks = create<FastenPicksState>(() => ({
    targets: [],
    excluded: [],
    isPicking: false
}));

export function setFastenTargets(targets: OnshapeSelection[]): void {
    useFastenPicks.setState({ targets });
}

export function setFastenExcluded(excluded: OnshapeSelection[]): void {
    useFastenPicks.setState({ excluded });
}

/** Once fastened to, so the next insert doesn't land on the same edges. */
export function clearFastenPicks(): void {
    useFastenPicks.setState({ targets: [], excluded: [] });
}

/** How an insert from the menu fastens its part. */
export enum FastenMode {
    OFF = "off",
    /** Leaves the mate for the person to finish in Onshape. */
    AFTER_INSERT = "after-insert",
    EDGES = "edges",
    FACES = "faces"
}

export function useFastenMode(): FastenMode {
    const fasten = useUiState((state) => state.fasten);
    const selectionMode = useUiState((state) => state.fastenSelectionMode);
    const hasTargets = useFastenPicks((state) => state.targets.length > 0);
    const isPicking = useFastenPicks((state) => state.isPicking);
    if (!fasten) {
        return FastenMode.OFF;
    }
    if (!hasTargets && !isPicking) {
        return FastenMode.AFTER_INSERT;
    }
    return selectionMode === SelectionMode.FACES
        ? FastenMode.FACES
        : FastenMode.EDGES;
}

/** Off keeps the picks, for turning it back on. */
export function chooseFastenMode(mode: FastenMode): void {
    const { activate, focus } = useOnshapeSelection.getState();
    switch (mode) {
        case FastenMode.OFF:
            updateUiState({ fasten: false });
            return;
        case FastenMode.AFTER_INSERT:
            clearFastenPicks();
            stopPicking();
            updateUiState({ fasten: true });
            // Still taking picks, but no longer limiting what Onshape selects
            focus(FASTEN_TARGETS_LIST);
            return;
        case FastenMode.EDGES:
        case FastenMode.FACES: {
            const selectionMode =
                mode === FastenMode.FACES
                    ? SelectionMode.FACES
                    : SelectionMode.LOCATIONS;
            clearOtherPicks(selectionMode);
            useFastenPicks.setState({ isPicking: true });
            updateUiState({
                fasten: true,
                fastenSelectionMode: selectionMode
            });
            // Clicked, as its list would be: Onshape limits picks to what it takes
            activate(FASTEN_TARGETS_LIST);
        }
    }
}

export function stopPicking(): void {
    useFastenPicks.setState({ isPicking: false });
}

export function targetFilter(mode: SelectionMode): SelectionFilter {
    return mode === SelectionMode.FACES ? PLANAR_FACES : CIRCULAR_EDGES;
}

export function acceptsTarget(
    mode: SelectionMode
): (selection: OnshapeSelection) => boolean {
    return mode === SelectionMode.FACES ? isFace : isEdge;
}

/** A change of mode starts over, since picks of one kind mean nothing as the other. */
function clearOtherPicks(mode: SelectionMode): void {
    if (!useFastenPicks.getState().targets.every(acceptsTarget(mode))) {
        clearFastenPicks();
    }
}

export function useFastenPicksForMode(mode: SelectionMode): void {
    useEffect(() => clearOtherPicks(mode), [mode]);
}

export function isFastenList(listId: string | undefined): boolean {
    return listId === FASTEN_TARGETS_LIST || listId === FASTEN_EXCLUDED_LIST;
}
