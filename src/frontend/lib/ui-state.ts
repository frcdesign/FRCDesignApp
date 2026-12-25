/**
 * What the app shows and remembers in this browser. Components read it through
 * `useUiState` with a selector, so each re-renders only for its own fields.
 * The Onshape launch, which is per tab, is `useOnshapeLaunch`.
 */
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { useShallow } from "zustand/react/shallow";
import type { AccessLevel } from "@backend/features/auth/access-level";
import type { LibraryId } from "@backend/features/library/library-id";
import type { Vendor } from "@backend/features/library/vendors";
import type { PartialSelection } from "@backend/features/configurations/contract";
import type { Hint } from "@backend/features/hints/contract";
import type { AppTab } from "./app-tab";
import { SelectionMode } from "@backend/features/auto-assembly/contract";
import { Program } from "@backend/features/library/program";

export enum Theme {
    DARK = "dark",
    LIGHT = "light"
}

/** How the insert menu picks a generated part's configuration: by its parameters, or from a list of every one. */
export enum ConfigurationView {
    FORM = "form",
    LIST = "list"
}

export enum BomView {
    PARTS = "parts",
    CUTS = "cuts"
}

export enum BomGroupBy {
    VENDOR = "vendor",
    ASSEMBLY = "assembly",
    MATERIAL = "material",
    NONE = "none"
}

/** Every folding section whose open state is remembered, on a page or in a card. */
export enum SectionId {
    /** Spelled as browsers already hold it. */
    SAVED = "favorites",
    RECENTS = "recents",
    LIBRARY = "library",
    /** The Version Manager's two lists. */
    PARENTS = "parents",
    CHILDREN = "children",
    /** The admin card's. */
    BUILD_CHECKS = "build-checks",
    SETTINGS = "settings",
    CONFIGURATION = "configuration",
    USAGE = "usage",
    /** The settings menu's. */
    ADMIN_SETTINGS = "admin-settings",
    TESTING = "testing"
}

/** Until someone opens or closes it. Saved and Configuration are long, and wanted less. */
const OPENED_BY_DEFAULT: Record<SectionId, boolean> = {
    [SectionId.SAVED]: false,
    [SectionId.RECENTS]: true,
    [SectionId.LIBRARY]: true,
    [SectionId.PARENTS]: true,
    [SectionId.CHILDREN]: true,
    [SectionId.BUILD_CHECKS]: true,
    [SectionId.SETTINGS]: true,
    [SectionId.CONFIGURATION]: false,
    [SectionId.USAGE]: true,
    [SectionId.ADMIN_SETTINGS]: true,
    [SectionId.TESTING]: false
};

interface UiState {
    theme: Theme;
    /** The competition the page menu lists libraries for, and Auto Assembly builds for. */
    program: Program;
    /** Undefined until one is picked, which the welcome asks for. */
    tabId?: AppTab;
    /** The group last opened in that tab; undefined for the tab itself. */
    groupId?: string;
    /** Sections someone opened or closed; the rest are at their default. */
    sections: Partial<Record<SectionId, boolean>>;
    /** Per library; a library with no entry has every vendor active. */
    vendorFilters: Partial<Record<LibraryId, Vendor[]>>;
    searchQuery: string;
    configurationView: ConfigurationView;
    /** Whether the insert menu's list shows its filters. */
    catalogFilters: boolean;
    fasten: boolean;
    /** What an insert and fasten's picks are: circular edges, or faces with edges to exclude. */
    fastenSelectionMode: SelectionMode;
    /** How many times an insert and fasten has offered the circular edges tip; see `insert-tips`. */
    fastenCircularEdgesTipCount: number;
    /** The access level to view the app as; absent means the granted default. */
    accessLevel?: AccessLevel;
    /** So a relaunch can reopen the insert menu. */
    openInsertableId?: string;
    openSelection?: PartialSelection;
    openSavedPartId?: string;
    bomView: BomView;
    /** What the BOM's parts are grouped by. */
    bomGroupBy: BomGroupBy;
    /** Whether the cut list is split by assembly, rather than by stock alone. */
    bomCutsByAssembly: boolean;
    /** The length each stock comes in, in meters, by its key; see `cut-list`. */
    bomStockLengths: Partial<Record<string, number>>;
    /** What a saw cut takes, in meters. */
    bomSawKerf: number;
    /** Hints dismissed in this browser, which a refetch of the server's list can't bring back. */
    seenHints: Hint[];
}

/** In localStorage, the persist default. */
export const useUiState = create<UiState>()(
    persist(
        (): UiState => ({
            theme: Theme.DARK,
            program: Program.FRC,
            sections: {},
            vendorFilters: {},
            searchQuery: "",
            configurationView: ConfigurationView.FORM,
            catalogFilters: true,
            fasten: true,
            bomView: BomView.PARTS,
            bomGroupBy: BomGroupBy.VENDOR,
            bomCutsByAssembly: false,
            bomStockLengths: {},
            // 1/8 in, a chop saw's
            bomSawKerf: 0.003175,
            seenHints: [],
            fastenSelectionMode: SelectionMode.LOCATIONS,
            fastenCircularEdgesTipCount: 0
        }),
        { name: "uiState", version: 1, migrate: migrateUiState }
    )
);

/** Version 0 kept a boolean per page section; they move into `sections`. */
export function migrateUiState(persisted: unknown, version: number): UiState {
    const state = persisted as UiState & Record<string, unknown>;
    if (version >= 1) return state;
    const {
        isFavoritesOpen,
        isRecentsOpen,
        isLibraryOpen,
        isParentsOpen,
        isChildrenOpen,
        ...rest
    } = state;
    const sections: Partial<Record<SectionId, boolean>> = {};
    const carried: [SectionId, unknown][] = [
        [SectionId.SAVED, isFavoritesOpen],
        [SectionId.RECENTS, isRecentsOpen],
        [SectionId.LIBRARY, isLibraryOpen],
        [SectionId.PARENTS, isParentsOpen],
        [SectionId.CHILDREN, isChildrenOpen]
    ];
    for (const [id, opened] of carried) {
        if (typeof opened === "boolean") sections[id] = opened;
    }
    return { ...rest, sections };
}

export function useSectionOpened(id: SectionId): boolean {
    return useUiState((state) => state.sections[id] ?? OPENED_BY_DEFAULT[id]);
}

export function setSectionOpened(id: SectionId, opened: boolean): void {
    useUiState.setState((state) => ({
        sections: { ...state.sections, [id]: opened }
    }));
}

/** Those of `ids` that are open, as `AppSections` takes them. */
export function useOpenedSections(ids: SectionId[]): SectionId[] {
    return useUiState(
        useShallow((state) =>
            ids.filter((id) => state.sections[id] ?? OPENED_BY_DEFAULT[id])
        )
    );
}

/** Opens exactly the `opened` of `ids`, as `AppSections` reports them. */
export function setOpenedSections(ids: SectionId[], opened: string[]): void {
    useUiState.setState((state) => ({
        sections: {
            ...state.sections,
            ...Object.fromEntries(ids.map((id) => [id, opened.includes(id)]))
        }
    }));
}

export function getUiState(): UiState {
    return useUiState.getState();
}

export function updateUiState(update: Partial<UiState>): void {
    useUiState.setState(update);
}
