import type {
    FeatureScriptUsage,
    PartUsageOut
} from "@backend/features/analytics/contract";
import { m } from "../../paraglide/messages";

export interface SortState<Column extends string> {
    column: Column;
    descending: boolean;
}

/** Clicking a column sorts by it, then flips direction on each further click. */
function toggleSort<Column extends string>(
    prev: SortState<Column>,
    column: Column,
    descendingFirst: Record<Column, boolean>
): SortState<Column> {
    return prev.column === column
        ? { column, descending: !prev.descending }
        : { column, descending: descendingFirst[column] };
}

export type PartSortColumn = "name" | "groupName" | "usesPerMonth" | "useCount";

/** By rate, so a new part isn't buried under one with three seasons' total. */
export const DEFAULT_PART_SORT: SortState<PartSortColumn> = {
    column: "usesPerMonth",
    descending: true
};

/** Whether a column reads better with its largest value first. */
const PART_DESCENDING_FIRST: Record<PartSortColumn, boolean> = {
    name: false,
    groupName: false,
    usesPerMonth: true,
    useCount: true
};

export function nextPartSort(
    prev: SortState<PartSortColumn>,
    column: PartSortColumn
): SortState<PartSortColumn> {
    return toggleSort(prev, column, PART_DESCENDING_FIRST);
}

function comparePart(
    a: PartUsageOut,
    b: PartUsageOut,
    column: PartSortColumn
): number {
    switch (column) {
        case "name":
            return a.name.localeCompare(b.name);
        case "groupName":
            return a.groupName.localeCompare(b.groupName);
        case "usesPerMonth":
            // Ties are common once rounded, so fall back to the raw total.
            return a.usesPerMonth - b.usesPerMonth || a.useCount - b.useCount;
        case "useCount":
            return a.useCount - b.useCount;
    }
}

/** Matches a part on its own name or its group's. */
function matchesSearch(part: PartUsageOut, search: string): boolean {
    const term = search.trim().toLowerCase();
    if (term === "") return true;
    return (
        part.name.toLowerCase().includes(term) ||
        part.groupName.toLowerCase().includes(term)
    );
}

export function filterAndSortParts(
    parts: PartUsageOut[],
    search: string,
    sort: SortState<PartSortColumn>
): PartUsageOut[] {
    const direction = sort.descending ? -1 : 1;
    // Ties break on name, so the order never depends on how rows arrived.
    const bySort = (a: PartUsageOut, b: PartUsageOut): number =>
        direction * comparePart(a, b, sort.column) ||
        a.name.localeCompare(b.name);

    return parts.filter((part) => matchesSearch(part, search)).toSorted(bySort);
}

export type FeatureScriptSortColumn = "name" | "adds" | "users";

export const DEFAULT_FEATURESCRIPT_SORT: SortState<FeatureScriptSortColumn> = {
    column: "adds",
    descending: true
};

const FEATURESCRIPT_DESCENDING_FIRST: Record<FeatureScriptSortColumn, boolean> =
    { name: false, adds: true, users: true };

export function nextFeatureScriptSort(
    prev: SortState<FeatureScriptSortColumn>,
    column: FeatureScriptSortColumn
): SortState<FeatureScriptSortColumn> {
    return toggleSort(prev, column, FEATURESCRIPT_DESCENDING_FIRST);
}

/** What the table shows for a feature, including one since removed. */
export function featureScriptLabel(feature: FeatureScriptUsage): string {
    return (
        feature.name ??
        m.dashboardFeatureScriptsRemoved({ featureType: feature.featureType })
    );
}

function compareFeatureScript(
    a: FeatureScriptUsage,
    b: FeatureScriptUsage,
    column: FeatureScriptSortColumn
): number {
    switch (column) {
        case "name":
            return featureScriptLabel(a).localeCompare(featureScriptLabel(b));
        case "adds":
            return a.adds - b.adds;
        case "users":
            return a.users - b.users;
    }
}

export function sortFeatureScripts(
    features: FeatureScriptUsage[],
    sort: SortState<FeatureScriptSortColumn>
): FeatureScriptUsage[] {
    const direction = sort.descending ? -1 : 1;
    return features.toSorted(
        (a, b) =>
            direction * compareFeatureScript(a, b, sort.column) ||
            featureScriptLabel(a).localeCompare(featureScriptLabel(b))
    );
}
