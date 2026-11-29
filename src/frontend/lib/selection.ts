/**
 * Picks in the Onshape window, from its SELECTION messages, and the one query
 * list taking them. Once the app sends `applicationInit`, Onshape sends the
 * whole selection each time it changes; a focused list takes what was added
 * and drops what was deselected.
 */
import { create } from "zustand";
import {
    type SelectedEntity,
    SelectedEntityType
} from "@backend/features/auto-assembly/contract";

/** An edge, face or other entity picked in an assembly. */
export interface OnshapeSelection {
    entityType: string;
    /** Its deterministic id in the Part Studio it's from. */
    selectionId: string;
    /** The part occurrence it's on, from the assembly down. */
    occurrencePath: string[];
}

export const isEdge = (selection: OnshapeSelection): boolean =>
    selection.entityType === SelectedEntityType.EDGE;

export const isFace = (selection: OnshapeSelection): boolean =>
    selection.entityType === SelectedEntityType.FACE;

export const isBody = (selection: OnshapeSelection): boolean =>
    selection.entityType === SelectedEntityType.BODY;

/** As a request carries picks. */
export function toSelectedEntities(
    selections: OnshapeSelection[]
): SelectedEntity[] {
    return selections.map((selection) => ({
        occurrencePath: selection.occurrencePath,
        entityId: selection.selectionId,
        entityType: selection.entityType as SelectedEntityType
    }));
}

export function selectionKey(selection: OnshapeSelection): string {
    return `${selection.occurrencePath.join("/")}|${selection.selectionId}`;
}

function isStringArray(value: unknown): value is string[] {
    return (
        Array.isArray(value) && value.every((each) => typeof each === "string")
    );
}

/**
 * The entities in a SELECTION message, which Onshape doesn't document: each
 * of its `selections` names a `selectionType`, and an entity also its
 * `entityType`, `selectionId` and `occurrencePath`. A part is a `BODY`
 * selection with no `entityType`, taken as a `BODY` entity. An `OCCURRENCE`
 * (a whole instance) and anything else is left out.
 */
export function parseSelections(data: unknown): OnshapeSelection[] {
    const selections = (data as { selections?: unknown }).selections;
    if (!Array.isArray(selections)) {
        return [];
    }
    return selections.flatMap((each: unknown) => {
        const entry = each as Record<string, unknown>;
        const entityType =
            entry.selectionType === "BODY"
                ? SelectedEntityType.BODY
                : entry.selectionType === "ENTITY"
                  ? entry.entityType
                  : undefined;
        if (
            typeof entityType !== "string" ||
            typeof entry.selectionId !== "string" ||
            !isStringArray(entry.occurrencePath) ||
            entry.occurrencePath.length === 0
        ) {
            return [];
        }
        return [
            {
                entityType,
                selectionId: entry.selectionId,
                occurrencePath: entry.occurrencePath
            }
        ];
    });
}

/** How the Onshape window's selection changed since its last SELECTION message. */
export interface SelectionChange {
    added: OnshapeSelection[];
    removed: OnshapeSelection[];
    /**
     * Onshape cleared a highlight the app made, as a click in its window does,
     * so nothing is removed and the list shows its picks again.
     */
    isHighlightCleared: boolean;
    /** Someone deselected part of a highlight the app made, which the list keeps: Onshape can't resume a selection that way. */
    isDeselectRefused: boolean;
}

type PickHandler = (change: SelectionChange) => void;

interface SelectionState {
    /** The query list taking picks; none takes them when absent. */
    focused?: string;
    /** What the Onshape window last said it has selected. */
    shown: OnshapeSelection[];
    /**
     * A selection the app asked Onshape to show, whose SELECTION messages
     * aren't picks. Onshape answers a highlight with an empty selection, then
     * the one highlighted, and may interleave an earlier highlight's; `until`
     * keeps a selection that never arrives from holding picks back.
     */
    awaited?: { keys: string; until: number };
    /** Whether the window shows a highlight the app asked for, since its last selection request. */
    isHighlighted: boolean;
    /** What the app has highlighted since its last selection request, by `selectionKey`. */
    highlightedKeys: string[];
    /** When the app last asked for a highlight, in epoch milliseconds. */
    highlightedAt: number;
    /** Counts query lists mounting and unmounting, so the focused one asks Onshape for picks again. */
    layout: number;
    /**
     * The selection request the person is selecting with, by its message id.
     * A hover's highlight pauses it in Onshape until the list is clicked again;
     * selecting lasts until stopped.
     */
    filtering?: string;
    /** The list a person clicked, which limits picks even when it's passive. */
    active?: string;
    /** The person finished selecting: no list but a passive one takes picks until one is clicked. */
    isFinished: boolean;
    /** Takes a SELECTION message's whole selection. */
    receive: (selection: OnshapeSelection[]) => void;
    focus: (listId: string | undefined) => void;
    /** Focuses a list a person clicked. */
    activate: (listId: string) => void;
    finishSelecting: () => void;
}

/** A list shown or hidden: the focused list asks for picks again. */
export function bumpLayout(): void {
    useOnshapeSelection.setState((state) => ({ layout: state.layout + 1 }));
}

/** Long enough for Onshape to answer, short of anyone picking in its window after clicking the panel. */
const AWAIT_MS = 1000;

function keysOf(selection: OnshapeSelection[]): string {
    return selection.map(selectionKey).sort().join(",");
}

/** Says the app made the Onshape window show `selection`, rather than someone picking it. */
export function expectSelection(selection: OnshapeSelection[]): void {
    useOnshapeSelection.setState((state) => ({
        awaited: { keys: keysOf(selection), until: Date.now() + AWAIT_MS },
        isHighlighted: selection.length > 0,
        highlightedAt: Date.now(),
        highlightedKeys: [
            ...state.highlightedKeys,
            ...selection.map(selectionKey)
        ]
    }));
}

/** A selection request clears the window's selection, which says so only if there was one. */
export function expectCleared(): void {
    if (useOnshapeSelection.getState().shown.length > 0) {
        expectSelection([]);
    }
    useOnshapeSelection.setState({ isHighlighted: false, highlightedKeys: [] });
}

/** `selections` less any in `removed`. */
export function without(
    selections: OnshapeSelection[],
    removed: OnshapeSelection[]
): OnshapeSelection[] {
    const keys = new Set(removed.map(selectionKey));
    return selections.filter((each) => !keys.has(selectionKey(each)));
}

/** Each mounted query list's handler, by its id; not state, since nothing renders from it. */
const handlers = new Map<string, PickHandler>();

export function onPick(listId: string, handler: PickHandler): () => void {
    handlers.set(listId, handler);
    return () => {
        handlers.delete(listId);
    };
}

/** Told what someone picked in the window while no list takes picks; not state, since nothing renders from it. */
const unfocusedHandlers = new Set<(added: OnshapeSelection[]) => void>();

export function onUnfocusedPick(
    handler: (added: OnshapeSelection[]) => void
): () => void {
    unfocusedHandlers.add(handler);
    return () => {
        unfocusedHandlers.delete(handler);
    };
}

/** Whether a query list is on screen: mounted, and not inside a folded group, which hides it by display alone. */
export function isListShown(listId: string): boolean {
    let node = document.querySelector(`[data-query-list="${listId}"]`);
    if (!node) return false;
    for (; node; node = node.parentElement) {
        if (getComputedStyle(node).display === "none") return false;
    }
    return true;
}

/** Each mounted query list's picks, which the window shows again once a row of any list stops lighting up. */
const picksByList = new Map<string, OnshapeSelection[]>();

export function holdPicks(
    listId: string,
    picks: OnshapeSelection[]
): () => void {
    picksByList.set(listId, picks);
    return () => {
        picksByList.delete(listId);
    };
}

/** Each mounted query list's label, for saying which one limits picks. */
const labels = new Map<string, string>();

export function nameList(listId: string, label: string): () => void {
    labels.set(listId, label);
    return () => {
        labels.delete(listId);
    };
}

export function listLabel(listId: string | undefined): string | undefined {
    return listId === undefined ? undefined : labels.get(listId);
}

/** A list's picks, as it last held them. */
export function heldPicks(listId: string): OnshapeSelection[] {
    return picksByList.get(listId) ?? [];
}

/** The focused list's picks; none with no list focused. */
export function focusedPicks(): OnshapeSelection[] {
    const { focused } = useOnshapeSelection.getState();
    return (focused === undefined ? undefined : picksByList.get(focused)) ?? [];
}

export const useOnshapeSelection = create<SelectionState>()((set, get) => ({
    shown: [],
    isHighlighted: false,
    highlightedKeys: [],
    highlightedAt: 0,
    layout: 0,
    isFinished: false,
    receive: (selection) => {
        const {
            shown: previous,
            awaited,
            focused,
            isHighlighted,
            highlightedKeys,
            highlightedAt
        } = get();
        set({ shown: selection });
        if (awaited) {
            if (
                keysOf(selection) === awaited.keys ||
                Date.now() > awaited.until
            ) {
                set({ awaited: undefined });
            }
            return;
        }
        const added = without(selection, previous);
        if (!focused) {
            // What the app highlighted isn't a pick
            const own = new Set(isHighlighted ? highlightedKeys : []);
            const picked = added.filter(
                (entity) => !own.has(selectionKey(entity))
            );
            if (picked.length > 0) {
                unfocusedHandlers.forEach((handler) => handler(picked));
            }
            return;
        }
        const removed = without(previous, selection);
        if (!isHighlighted) {
            handlers.get(focused)?.({
                added,
                removed,
                isHighlightCleared: false,
                isDeselectRefused: false
            });
            return;
        }
        // While the window shows the app's highlight, what leaves it is the highlight changing (or a late answer to
        // an earlier one), not a deselection; and what the app highlighted isn't a pick
        const highlighted = new Set(highlightedKeys);
        const isOwn = (entity: OnshapeSelection) =>
            highlighted.has(selectionKey(entity));
        // Some of the highlight left and nothing came, well after the app asked for it: a person deselecting
        const isDeselect =
            removed.length > 0 &&
            added.length === 0 &&
            selection.length > 0 &&
            selection.every(isOwn) &&
            Date.now() - highlightedAt > AWAIT_MS;
        handlers.get(focused)?.({
            added: added.filter((entity) => !isOwn(entity)),
            removed: [],
            // Until Onshape can resume a selection, a click in its window after a highlight clears it all
            isHighlightCleared: removed.length > 0 && !selection.some(isOwn),
            isDeselectRefused: isDeselect
        });
    },
    focus: (listId) =>
        set({ focused: listId, active: undefined, isFinished: false }),
    activate: (listId) =>
        set({ focused: listId, active: listId, isFinished: false }),
    // Unfocused, the list stops its request
    finishSelecting: () =>
        set({ focused: undefined, active: undefined, isFinished: true })
}));
