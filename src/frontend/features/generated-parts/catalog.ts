/**
 * A generated studio's configurations as a catalog: a row per part, a column
 * per list parameter, as McMaster-Carr lays out a product's sizes.
 */
import {
    type ConfigurationKey,
    type ConfigurationResult,
    type EnumParameter,
    ParameterType,
    type Selection
} from "@backend/features/configurations/contract";
import {
    appliedValues,
    toSelection
} from "@backend/features/configurations/selection";
import { getVendorName, type Vendor } from "@backend/features/library/vendors";

/** The column a studio without a Vendor parameter shows its one vendor in. */
export const VENDOR_COLUMN_ID = "vendor";

export interface CatalogColumn {
    id: string;
    name: string;
    /** Every option's name, in the parameter's order. */
    options: string[];
}

export interface CatalogRow {
    /** Unique within its studio. */
    id: string;
    selection: Selection;
    configurationKey: ConfigurationKey;
    name?: string;
    partNumber?: string;
    url?: string;
    /** Each column's option name; absent where the parameter is hidden, unless it's locked to one. */
    cells: Partial<Record<string, string>>;
    /** Each cell's position among its column's options, which it sorts by. */
    ranks: Partial<Record<string, number>>;
    /** Whether it's one most teams use. */
    isCommon: boolean;
}

export interface Catalog {
    columns: CatalogColumn[];
    rows: CatalogRow[];
}

function isVendorParameter(parameter: { name: string }): boolean {
    return parameter.name.toLowerCase() === "vendor";
}

/** The column of a part's vendor, whether a parameter or the studio's one vendor. */
export function isVendorColumn(column: CatalogColumn): boolean {
    return column.id === VENDOR_COLUMN_ID || isVendorParameter(column);
}

/** The id of the row for a configuration. */
export function catalogRowId(configurationKey: ConfigurationKey): string {
    // The default's key is empty.
    return configurationKey || "default";
}

/**
 * List parameters are what a part is chosen by; a role (color, tessellation)
 * says how it's drawn, and a quantity is typed rather than picked.
 */
function catalogParameters(result: ConfigurationResult): EnumParameter[] {
    return result.parameters.filter(
        (parameter): parameter is EnumParameter =>
            parameter.type === ParameterType.ENUM &&
            parameter.role === undefined
    );
}

/** `vendors` names the vendor of a studio with no Vendor parameter, when it has one. */
export function toCatalog(
    result: ConfigurationResult,
    vendors: Vendor[]
): Catalog {
    const parameters = catalogParameters(result);
    const fixedVendor =
        !parameters.some(isVendorParameter) && vendors.length === 1
            ? getVendorName(vendors[0])
            : undefined;

    const columns: CatalogColumn[] = [
        ...(fixedVendor
            ? [{ id: VENDOR_COLUMN_ID, name: "Vendor", options: [fixedVendor] }]
            : []),
        ...parameters.map((parameter) => ({
            id: parameter.id,
            name: parameter.name,
            options: parameter.options.map((option) => option.name)
        }))
    ];
    // Vendor goes first, wherever the studio declares it.
    columns.sort(
        (a, b) => Number(isVendorColumn(b)) - Number(isVendorColumn(a))
    );

    const rows = result.records.map((record): CatalogRow => {
        const selection = toSelection(record.values, result.parameters);
        const applied = appliedValues(selection, result.parameters);
        const cells: CatalogRow["cells"] = {};
        const ranks: CatalogRow["ranks"] = {};
        if (fixedVendor) {
            cells[VENDOR_COLUMN_ID] = fixedVendor;
            ranks[VENDOR_COLUMN_ID] = 0;
        }
        for (const parameter of parameters) {
            const value =
                record.locked?.[parameter.id] ?? applied[parameter.id];
            const index = parameter.options.findIndex(
                (option) => option.id === value
            );
            if (index >= 0) {
                cells[parameter.id] = parameter.options[index].name;
                ranks[parameter.id] = index;
            }
        }
        return {
            id: catalogRowId(record.configurationKey),
            selection,
            configurationKey: record.configurationKey,
            name: record.name,
            partNumber: record.partNumber,
            url: record.url,
            cells,
            ranks,
            isCommon: record.isCommon ?? false
        };
    });

    return { columns, rows: rows.sort((a, b) => compareRows(columns, a, b)) };
}

/** By each column's option order in turn, as a catalog lists sizes; hidden cells last. */
function compareRows(
    columns: CatalogColumn[],
    a: CatalogRow,
    b: CatalogRow
): number {
    for (const column of columns) {
        const difference =
            (a.ranks[column.id] ?? Infinity) - (b.ranks[column.id] ?? Infinity);
        if (difference !== 0 && !Number.isNaN(difference)) return difference;
    }
    return 0;
}

/** The rows whose name, part number or cells hold every word of `query`. */
export function searchCatalogRows(
    allRows: CatalogRow[],
    query: string
): CatalogRow[] {
    const words = query
        .toLowerCase()
        .split(/\s+/)
        .filter((word) => word.length > 0);
    if (words.length === 0) return allRows;
    return allRows.filter((row) => {
        const text = [row.name, row.partNumber, ...Object.values(row.cells)]
            .join(" ")
            .toLowerCase();
        return words.every((word) => text.includes(word));
    });
}

/** Columns with more than one value among `rows`: the rest say nothing a row doesn't share. */
export function varyingColumns(
    columns: CatalogColumn[],
    rows: CatalogRow[]
): CatalogColumn[] {
    return columns.filter(
        (column) => new Set(rows.map((row) => row.cells[column.id])).size > 1
    );
}

/** Each filtered column's chosen option; a column choosing none keeps every row. */
export type CatalogChoices = Partial<Record<string, string>>;

/** The rows holding each column's chosen option, but for `except`'s. */
export function chosenRows(
    rows: CatalogRow[],
    choices: CatalogChoices,
    except?: string
): CatalogRow[] {
    const chosen = Object.entries(choices).filter(
        (entry): entry is [string, string] =>
            entry[0] !== except && entry[1] !== undefined
    );
    return rows.filter((row) =>
        chosen.every(([id, option]) => row.cells[id] === option)
    );
}

export interface CatalogFilter {
    column: CatalogColumn;
    /** The rows the other filters keep, which its options come from. */
    rows: CatalogRow[];
}

/** In column order: Vendor always, and each other column that's chosen or would narrow what the other filters keep. */
export function catalogFilters(
    columns: CatalogColumn[],
    rows: CatalogRow[],
    choices: CatalogChoices
): CatalogFilter[] {
    return columns
        .map((column) => ({
            column,
            rows: chosenRows(rows, choices, column.id)
        }))
        .filter(
            (filter) =>
                isVendorColumn(filter.column) ||
                choices[filter.column.id] !== undefined ||
                varyingColumns([filter.column], filter.rows).length > 0
        );
}

export interface OptionCount {
    option: string;
    count: number;
}

/** How many of `rows` hold each of a column's options, for those some row holds, in the parameter's order. */
export function optionCounts(
    column: CatalogColumn,
    rows: CatalogRow[]
): OptionCount[] {
    const counts = new Map<string, number>();
    for (const row of rows) {
        const cell = row.cells[column.id];
        if (cell !== undefined) counts.set(cell, (counts.get(cell) ?? 0) + 1);
    }
    return column.options.flatMap((option) => {
        const count = counts.get(option);
        return count ? [{ option, count }] : [];
    });
}

/** What a part is chosen by first, in the order a card names it: a screw's head or a nut's type, then its size. */
const CATEGORY_COLUMN_NAMES = ["head", "type", "size", "shaft size"];

/** A bearing or bushing, which has dimensions besides its size, is chosen by its shaft: 1/2 in hex, before whether it's flanged. */
const SHAFT_CATEGORY_COLUMN_NAMES = ["size", "bore"];

function columnName(column: CatalogColumn): string {
    return column.name.toLowerCase();
}

/** The columns parts are split by, in the order a card names them. */
function categoryColumns(columns: CatalogColumn[]): CatalogColumn[] {
    const names = columns.some((column) => columnName(column) === "dimensions")
        ? SHAFT_CATEGORY_COLUMN_NAMES
        : CATEGORY_COLUMN_NAMES;
    return names.flatMap((name) =>
        columns.filter((column) => columnName(column) === name)
    );
}

/** The most rows listed at once; more are split into categories first, as McMaster-Carr splits screws by head. */
export const MAX_LIST_ROWS = 50;

/** The most parts a category has to be folded in with the other small ones. */
const MAX_SMALL_CATEGORY_ROWS = 2;

/** The fewest parts categories average before they're split by one column instead, as nuts are by type and washers by size. */
const MIN_AVERAGE_CATEGORY_ROWS = 3;

export interface CategoryCell {
    column: CatalogColumn;
    option: string;
}

export interface CatalogCategory {
    id: string;
    /** Its option of each category column the rows differ in, head or type first; none for the small ones together. */
    cells: CategoryCell[];
    /** In catalog order. */
    rows: CatalogRow[];
    /** Whether it holds a part most teams use. */
    isCommon: boolean;
    /** Whether it's every small category, folded into one. */
    isOther: boolean;
    /** Whether choosing its cells' options keeps its rows alone. */
    isChosenByCells: boolean;
}

/** The small categories as one, last, but for those of common parts, and while there are others to set them apart from. */
function foldSmall(categories: CatalogCategory[]): CatalogCategory[] {
    const isSmall = (category: CatalogCategory) =>
        !category.isCommon && category.rows.length <= MAX_SMALL_CATEGORY_ROWS;
    const small = categories.filter(isSmall);
    if (small.length < 2 || small.length === categories.length) {
        return categories;
    }
    return [
        ...categories.filter((category) => !isSmall(category)),
        {
            id: "other",
            cells: [],
            rows: small.flatMap((category) => category.rows),
            isCommon: false,
            isOther: true,
            isChosenByCells: false
        }
    ];
}

/** `rows` split by the category columns they differ in; undefined while they're few enough to list, or all of one category. */
export function catalogCategories(
    columns: CatalogColumn[],
    rows: CatalogRow[]
): CatalogCategory[] | undefined {
    if (rows.length <= MAX_LIST_ROWS) return undefined;
    const splitBy = varyingColumns(categoryColumns(columns), rows);
    if (splitBy.length === 0) return undefined;

    const categories = splitRows(splitBy, rows);
    if (rows.length >= categories.length * MIN_AVERAGE_CATEGORY_ROWS) {
        return foldSmall(categories);
    }
    const [fewest] = splitBy
        .map((column) => splitRows([column], rows))
        .sort((a, b) => a.length - b.length);
    return foldSmall(fewest);
}

/** By each of `splitBy`'s options in turn, in their order. */
function splitRows(
    splitBy: CatalogColumn[],
    rows: CatalogRow[]
): CatalogCategory[] {
    const categories = new Map<string, CatalogCategory>();
    for (const row of rows) {
        const cells = splitBy.flatMap((column): CategoryCell[] => {
            const option = row.cells[column.id];
            return option === undefined ? [] : [{ column, option }];
        });
        const id = JSON.stringify(
            splitBy.map((column) => row.cells[column.id])
        );
        const category = categories.get(id);
        if (category) {
            category.rows.push(row);
            category.isCommon ||= row.isCommon;
        } else {
            categories.set(id, {
                id,
                cells,
                rows: [row],
                isCommon: row.isCommon,
                isOther: false,
                isChosenByCells: cells.length === splitBy.length
            });
        }
    }
    return [...categories.values()].sort((a, b) =>
        compareRows(splitBy, a.rows[0], b.rows[0])
    );
}

/** The part whose picture stands for a category: its first, but a quarter of the way up its lengths, as the shortest screw is nearly all head. */
export function categoryExample(
    columns: CatalogColumn[],
    rows: CatalogRow[]
): CatalogRow {
    const [first] = rows;
    const isLength = (column: CatalogColumn) =>
        column.name.toLowerCase() === "length";
    if (!columns.some(isLength)) return first;
    const lengths = rows.filter((row) =>
        columns.every(
            (column) =>
                isLength(column) ||
                row.cells[column.id] === first.cells[column.id]
        )
    );
    return lengths[Math.floor(lengths.length / 4)];
}

/** `choices` narrowed to one category, keeping the other columns' choices. */
export function chooseCategory(
    choices: CatalogChoices,
    category: CatalogCategory
): CatalogChoices {
    return {
        ...choices,
        ...Object.fromEntries(
            category.cells.map(({ column, option }) => [column.id, option])
        )
    };
}
