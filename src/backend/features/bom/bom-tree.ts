/** Reads an assembly's BOM from Onshape into a tree, which each report makes its own of. Pure. */
import type {
    OnshapeBom,
    OnshapeBomHeader,
    OnshapeBomItemSource,
    OnshapeBomRow
} from "../../lib/onshape/types";

export enum BomColumn {
    NAME = "name",
    QUANTITY = "quantity",
    MASS = "mass",
    MATERIAL = "material",
    VENDOR = "vendor",
    PART_NUMBER = "partnumber",
    DESCRIPTION = "description"
}

export interface BomRowNode {
    row: OnshapeBomRow;
    /** The row's place in the BOM. */
    index: number;
    name: string;
    /** How many of it one of its parent holds. */
    quantity: number;
    source: OnshapeBomItemSource & { documentId: string; elementId: string };
    /** Undefined for a part; empty for a subassembly the BOM lists nothing of. */
    children?: BomRowNode[];
    cell: (column: BomColumn) => unknown;
}

/** The cell shapes are undocumented, so each takes the value itself or an object holding it. */
export function parseText(value: unknown): string | undefined {
    if (typeof value === "string") {
        return value.trim() === "" ? undefined : value;
    }
    if (typeof value === "object" && value !== null) {
        const object = value as Record<string, unknown>;
        return parseText(object.displayName ?? object.name ?? object.value);
    }
    return undefined;
}

function parseQuantity(value: unknown): number {
    const quantity = typeof value === "string" ? Number(value) : value;
    return typeof quantity === "number" && quantity > 0 ? quantity : 1;
}

/** Picked out by name, as the metadata's properties are; "Mass override" is its own column. */
function findColumns(headers: OnshapeBomHeader[]): Map<string, string> {
    const known = new Set<string>(Object.values(BomColumn));
    const columns = new Map<string, string>();
    for (const header of headers) {
        for (const text of [header.name, header.propertyName]) {
            const name = (text ?? "").toLowerCase().replace(/\s+/g, "");
            if (known.has(name) && !columns.has(name)) {
                columns.set(name, header.id);
            }
        }
    }
    return columns;
}

function isStringArray(value: unknown): value is string[] {
    return (
        Array.isArray(value) && value.every((each) => typeof each === "string")
    );
}

/** Undocumented: each is taken as a path of instance ids, joined by `/` or as an array. */
export function parseOccurrences(value: unknown): string[][] {
    if (!Array.isArray(value)) return [];
    return value.flatMap((occurrence: unknown) => {
        if (typeof occurrence === "string") {
            const path = occurrence.split("/").filter((id) => id !== "");
            return path.length > 0 ? [path] : [];
        }
        if (isStringArray(occurrence) && occurrence.length > 0) {
            return [occurrence];
        }
        const path = (occurrence as { path?: unknown } | null)?.path;
        return isStringArray(path) && path.length > 0 ? [path] : [];
    });
}

/** The same Part Studio, part and configuration wherever it's placed. */
export function partKeyOf(source: BomRowNode["source"]): string {
    return [
        source.documentId,
        source.wvmId ?? "",
        source.elementId,
        source.partId ?? "",
        source.configuration ?? ""
    ].join("|");
}

/**
 * The BOM's rows as a tree. A row is a subassembly when the row after it is
 * deeper, or it names no part; one added by hand has no geometry and is left
 * out.
 */
export function toBomTree(bom: OnshapeBom): BomRowNode[] {
    const columns = findColumns(bom.headers ?? []);
    const rows = bom.rows ?? [];
    const root: BomRowNode[] = [];
    // The open subassemblies, outermost first, each at the depth of its children.
    const stack: { depth: number; children: BomRowNode[] }[] = [
        { depth: 0, children: root }
    ];

    rows.forEach((row, index) => {
        const depth = row.indentLevel ?? 0;
        while (stack.length > 1 && stack[stack.length - 1].depth > depth) {
            stack.pop();
        }
        const { documentId, elementId } = row.itemSource ?? {};
        if (row.itemSource?.nonGeometricItemId || !documentId || !elementId) {
            return;
        }
        const source = { ...row.itemSource, documentId, elementId };
        const cell = (column: BomColumn) => {
            const header = columns.get(column);
            return header === undefined
                ? undefined
                : row.headerIdToValue?.[header];
        };
        const nextDepth = rows[index + 1]?.indentLevel ?? 0;
        const isAssembly = nextDepth > depth || !source.partId;
        const node: BomRowNode = {
            row,
            index,
            name:
                parseText(cell(BomColumn.NAME)) ??
                row.name ??
                (source.partId || row.rowId || row.id || String(index)),
            quantity: parseQuantity(cell(BomColumn.QUANTITY)),
            source,
            ...(isAssembly ? { children: [] } : {}),
            cell
        };
        stack[stack.length - 1].children.push(node);
        if (node.children) {
            stack.push({ depth: depth + 1, children: node.children });
        }
    });

    return root;
}
