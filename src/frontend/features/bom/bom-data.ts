import {
    type BomAssembly,
    type BomItem,
    type BomNode,
    BomNodeKind
} from "@backend/features/bom/contract";
import { getVendorName, parseVendor } from "@backend/features/library/vendors";
import { BomGroupBy } from "../../lib/ui-state";
import { m } from "../../paraglide/messages";

/** An item where it's placed, with how many of it that makes. */
export interface PlacedItem {
    item: BomItem;
    count: number;
    /** The subassemblies it's in, outermost first; empty at the top level. */
    trail: BomAssembly[];
}

/** Every item under `nodes`, counted `quantity` times over. */
export function placeItems(
    nodes: BomNode[],
    quantity: number,
    trail: BomAssembly[] = []
): PlacedItem[] {
    return nodes.flatMap((node) => {
        const count = node.quantity * quantity;
        return node.kind === BomNodeKind.ITEM
            ? [{ item: node, count, trail }]
            : placeItems(node.children, count, [...trail, node]);
    });
}

export interface AssemblyChoice {
    assembly: BomAssembly;
    /** How many subassemblies it's in. */
    depth: number;
}

/** Every subassembly, each before those in it. */
export function listAssemblies(nodes: BomNode[], depth = 0): AssemblyChoice[] {
    return nodes.flatMap((node) =>
        node.kind === BomNodeKind.ASSEMBLY
            ? [
                  { assembly: node, depth },
                  ...listAssemblies(node.children, depth + 1)
              ]
            : []
    );
}

/** What one of the assembly picked holds: the whole report's, for one no longer in it. */
export function childrenOf(
    nodes: BomNode[],
    assemblyId: string | undefined
): BomNode[] {
    return (
        listAssemblies(nodes).find((each) => each.assembly.id === assemblyId)
            ?.assembly.children ?? nodes
    );
}

export interface BomPart {
    item: BomItem;
    count: number;
    occurrences: string[][];
}

export interface BomGroup<T> {
    key: string;
    /** Undefined for the only group, of everything. */
    name?: string;
    /** More of what its items share. */
    detail?: string;
    items: T;
}

export const byName = new Intl.Collator(undefined, { numeric: true });

/** The same item placed in several assemblies, counted as one. */
export function mergeParts(placed: PlacedItem[]): BomPart[] {
    const parts = new Map<string, BomPart>();
    for (const { item, count } of placed) {
        const part = parts.get(item.itemKey);
        if (part) {
            part.count += count;
            part.occurrences = [...part.occurrences, ...item.occurrences];
        } else {
            parts.set(item.itemKey, {
                item,
                count,
                occurrences: item.occurrences
            });
        }
    }
    return [...parts.values()].sort((a, b) =>
        byName.compare(a.item.name, b.item.name)
    );
}

interface GroupLabel {
    key: string;
    name?: string;
    detail?: string;
    /** Lower goes first; those with the same go by name. */
    order: number;
}

function vendorGroup(item: BomItem): GroupLabel {
    // What a team makes is last: this is the order to buy in
    if (item.isMade) {
        return { key: "made", name: m.bomGroupMade(), order: 2 };
    }
    if (!item.vendor) {
        return { key: "none", name: m.bomGroupNoVendor(), order: 1 };
    }
    const vendor = parseVendor(item.vendor);
    const name = vendor ? getVendorName(vendor) : item.vendor;
    return { key: `vendor-${name}`, name, order: 0 };
}

function materialGroup(
    { material }: BomItem,
    stock: string | undefined
): GroupLabel {
    if (stock === undefined) {
        return material
            ? { key: `material-${material}`, name: material, order: 1 }
            : { key: "none", name: m.bomGroupNoMaterial(), order: 2 };
    }
    return {
        key: `stock-${stock}|${material ?? ""}`,
        name: stock,
        detail: material,
        order: 0
    };
}

function assemblyGroup(trail: BomAssembly[], index: number): GroupLabel {
    return {
        key: `assembly-${trail.at(-1)?.id ?? ""}`,
        name:
            trail.length > 0
                ? trail.map((each) => each.name).join(" › ")
                : m.bomGroupTopLevel(),
        // As the BOM lists them
        order: trail.length > 0 ? index + 1 : 0
    };
}

/** The placed items under what they're grouped by; `stockOf` names what an item is made from, where that's known. */
export function groupItems(
    placed: PlacedItem[],
    groupBy: BomGroupBy,
    stockOf: (item: BomItem) => string | undefined = () => undefined
): BomGroup<PlacedItem[]>[] {
    const labelOf = (each: PlacedItem, index: number): GroupLabel => {
        switch (groupBy) {
            case BomGroupBy.VENDOR:
                return vendorGroup(each.item);
            case BomGroupBy.ASSEMBLY:
                return assemblyGroup(each.trail, index);
            case BomGroupBy.MATERIAL:
                return materialGroup(each.item, stockOf(each.item));
            case BomGroupBy.NONE:
                return { key: "all", order: 0 };
        }
    };
    const groups = new Map<string, GroupLabel & { items: PlacedItem[] }>();
    placed.forEach((each, index) => {
        const label = labelOf(each, index);
        const group = groups.get(label.key);
        if (group) {
            group.items.push(each);
        } else {
            groups.set(label.key, { ...label, items: [each] });
        }
    });
    return [...groups.values()]
        .sort(
            (a, b) =>
                a.order - b.order || byName.compare(a.name ?? "", b.name ?? "")
        )
        .map(({ key, name, detail, items }) => ({ key, name, detail, items }));
}

export function countOf(items: { count: number }[]): number {
    return items.reduce((sum, each) => sum + each.count, 0);
}
