import {
    type BarCut,
    type BarSection,
    type BomCutsOut,
    type BomItem,
    CutKind,
    type MeasuredPart
} from "@backend/features/bom/contract";
import { byName, type PlacedItem } from "./bom-data";

/** A part a cut makes, and how many. */
export interface CutPart {
    item: BomItem;
    count: number;
    /** Each instance of it, wherever it's placed. */
    occurrences: string[][];
}

interface CutRowBase {
    count: number;
    parts: CutPart[];
    occurrences: string[][];
}

/** Lengths are in meters. */
export interface BarRow extends CutRowBase {
    length: number;
    /** Each end's angle from square, in degrees; undefined unless one is cut at an angle or isn't flat. */
    angles?: [number | undefined, number | undefined];
}

export interface SheetRow extends CutRowBase {
    length: number;
    width: number;
}

export interface OtherRow extends CutRowBase {
    /** Longest first. */
    size: [number, number, number];
}

interface StockBase {
    /** The same stock in every report. */
    key: string;
    material?: string;
}

export interface BarStock extends StockBase {
    section: BarSection;
    /** What it's sold as. */
    name?: string;
    /** The lengths it's sold in. */
    soldLengths?: number[];
    rows: BarRow[];
}

export interface SheetStock extends StockBase {
    thickness: number;
    rows: SheetRow[];
}

export enum UnmeasuredReason {
    /** Its Part Studio couldn't be read, or it has no solid body. */
    FAILED = "failed",
    /** The BOM counts several configurations as one. */
    MIXED = "mixed"
}

export interface UnmeasuredPart extends CutPart {
    reason: UnmeasuredReason;
}

export interface CutList {
    bars: BarStock[];
    sheets: SheetStock[];
    others: OtherRow[];
    printed: CutPart[];
    /** Parts that may need cutting, but whose size the list can't give. */
    unmeasured: UnmeasuredPart[];
}

/** Sizes closer than this are the same cut: well under a saw's or router's accuracy. */
const SAME_SIZE = 2e-5;

/** Degrees. */
const SAME_ANGLE = 0.01;

/** Of a bought part, how much longer than its section it is when it's cut from stock, not bought at its size. */
const BOUGHT_BAR_RATIO = 2;

function isBoughtStock(part: MeasuredPart): part is BarCut {
    return (
        part.kind === CutKind.BAR &&
        (part.name !== undefined ||
            part.length >= part.section.width * BOUGHT_BAR_RATIO)
    );
}

/** What the scan made of an item; undefined for one it didn't measure. */
export function measuredPartOf(
    item: BomItem,
    measured: BomCutsOut["parts"]
): MeasuredPart | undefined {
    if (!item.cut) return undefined;
    const { studioKey, partId } = item.cut;
    const studio = measured[studioKey] as MeasuredPart[] | undefined;
    return studio?.find((part) => part.partId === partId);
}

/** Its feature printed it, and nobody's made it of anything else since. */
export function isPrinted(item: BomItem, part: MeasuredPart): boolean {
    return part.printedFrom !== undefined && part.printedFrom === item.material;
}

/** Whether a part is cut from stock, or printed, rather than bought at its size. */
export function isFabricated(item: BomItem, part: MeasuredPart): boolean {
    return !part.isFinished && (item.isMade || isBoughtStock(part));
}

function sizeKey(size: number | undefined): string {
    return size === undefined ? "" : String(Math.round(size / SAME_SIZE));
}

function isSame(a: number, b: number): boolean {
    return Math.abs(a - b) < SAME_SIZE;
}

function toAngles(cut: BarCut): BarRow["angles"] {
    if (
        !cut.angles ||
        cut.angles.every((angle) => angle !== undefined && angle < SAME_ANGLE)
    ) {
        return undefined;
    }
    // A bar can be turned end for end, so the steeper is always first
    const [a, b] = cut.angles;
    return (a ?? Infinity) >= (b ?? Infinity) ? [a, b] : [b, a];
}

function sameAngles(a: BarRow["angles"], b: BarRow["angles"]): boolean {
    if (!a || !b) return a === b;
    return a.every(
        (angle, end) =>
            Math.abs((angle ?? Infinity) - (b[end] ?? Infinity)) < SAME_ANGLE ||
            angle === b[end]
    );
}

/** Adds what a placed item needs to the row it matches, or to one of its own. */
function addTo<T extends CutRowBase>(
    rows: T[],
    placed: PlacedItem,
    row: Omit<T, keyof CutRowBase>,
    matches: (each: T) => boolean
): void {
    const { item, count } = placed;
    const found = rows.find(matches);
    if (!found) {
        rows.push({
            ...row,
            count,
            parts: [{ item, count, occurrences: item.occurrences }],
            occurrences: item.occurrences
        } as T);
        return;
    }
    found.count += count;
    found.occurrences = [...found.occurrences, ...item.occurrences];
    addPart(found.parts, item, count);
}

function addPart(parts: CutPart[], item: BomItem, count: number): void {
    const part = parts.find((each) => each.item.itemKey === item.itemKey);
    if (part) {
        part.count += count;
        part.occurrences = [...part.occurrences, ...item.occurrences];
    } else {
        parts.push({ item, count, occurrences: item.occurrences });
    }
}

function getOrAdd<T>(map: Map<string, T>, key: string, make: () => T): T {
    const found = map.get(key) ?? make();
    map.set(key, found);
    return found;
}

/** What to cut for the placed items, by the stock it's cut from. */
export function toCutList(
    placed: PlacedItem[],
    measured: BomCutsOut["parts"]
): CutList {
    const bars = new Map<string, BarStock>();
    const sheets = new Map<string, SheetStock>();
    const others: OtherRow[] = [];
    const printed: CutPart[] = [];
    const unmeasured: UnmeasuredPart[] = [];

    for (const each of placed) {
        const { item, count } = each;
        if (!item.cut) continue;
        const cut = measuredPartOf(item, measured);
        if (!cut) {
            // One with no solid body, such as a motor's composite, isn't cut
            if (item.isMade || !(item.cut.studioKey in measured)) {
                unmeasured.push({
                    item,
                    count,
                    occurrences: item.occurrences,
                    reason: UnmeasuredReason.FAILED
                });
            }
            continue;
        }
        if (!isFabricated(item, cut)) continue;
        if (isPrinted(item, cut)) {
            addPart(printed, item, count);
            continue;
        }
        if (item.cut.isMixed) {
            unmeasured.push({
                item,
                count,
                occurrences: item.occurrences,
                reason: UnmeasuredReason.MIXED
            });
            continue;
        }

        const { material } = item;
        switch (cut.kind) {
            case CutKind.BAR: {
                const { section, name, soldLengths, length } = cut;
                const key = [
                    material ?? "",
                    name ?? "",
                    section.shape,
                    sizeKey(section.width),
                    sizeKey(section.height),
                    sizeKey(section.wall)
                ].join("|");
                const stock = getOrAdd(bars, key, () => ({
                    key,
                    material,
                    section,
                    name,
                    soldLengths,
                    rows: []
                }));
                const angles = toAngles(cut);
                addTo<BarRow>(
                    stock.rows,
                    each,
                    { length, angles },
                    (row) =>
                        isSame(row.length, length) &&
                        sameAngles(row.angles, angles)
                );
                break;
            }
            case CutKind.SHEET: {
                const { thickness, length, width } = cut;
                const key = [material ?? "", sizeKey(thickness)].join("|");
                const stock = getOrAdd(sheets, key, () => ({
                    key,
                    material,
                    thickness,
                    rows: []
                }));
                // Two plates of a size are rarely the same shape
                addTo<SheetRow>(
                    stock.rows,
                    each,
                    { length, width },
                    (row) => row.parts[0].item.itemKey === item.itemKey
                );
                break;
            }
            case CutKind.OTHER:
                addTo<OtherRow>(
                    others,
                    each,
                    { size: cut.size },
                    (row) => row.parts[0].item.itemKey === item.itemKey
                );
        }
    }

    const byLongest = (a: { length: number }, b: { length: number }) =>
        b.length - a.length;
    const byPart = (a: CutRowBase, b: CutRowBase) =>
        byName.compare(a.parts[0].item.name, b.parts[0].item.name);
    for (const stock of bars.values()) stock.rows.sort(byLongest);
    for (const stock of sheets.values()) stock.rows.sort(byPart);
    others.sort(byPart);
    printed.sort((a, b) => byName.compare(a.item.name, b.item.name));
    return {
        bars: [...bars.values()].sort(
            (a, b) =>
                byName.compare(a.material ?? "", b.material ?? "") ||
                b.section.width - a.section.width ||
                b.section.height - a.section.height
        ),
        sheets: [...sheets.values()].sort(
            (a, b) =>
                byName.compare(a.material ?? "", b.material ?? "") ||
                b.thickness - a.thickness
        ),
        others,
        printed,
        unmeasured
    };
}

/** Meters of the stock its cuts use, but for what the saw takes. */
export function totalLength(stock: BarStock): number {
    return stock.rows.reduce((sum, row) => sum + row.length * row.count, 0);
}

export function isEmptyCutList(list: CutList): boolean {
    return (
        list.bars.length === 0 &&
        list.sheets.length === 0 &&
        list.others.length === 0 &&
        list.printed.length === 0 &&
        list.unmeasured.length === 0
    );
}
