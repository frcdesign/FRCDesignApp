/** The BOM and cut list the frontend shares; a leaf, so it imports nothing of the Worker's. */
import { type ElementPath } from "../../lib/onshape/path";

export enum BomNodeKind {
    ITEM = "item",
    ASSEMBLY = "assembly"
}

interface BomNodeBase {
    /** Unique within the report. */
    id: string;
    name: string;
    /** How many of it one of its parent holds. */
    quantity: number;
}

/** What measures an item: a part of a Part Studio in the report's `studios`. */
export interface CutSource {
    studioKey: string;
    partId: string;
    /** The BOM counts several configurations as one item, so their sizes may differ. */
    isMixed: boolean;
}

/** A part, or an assembly bought whole. */
export interface BomItem extends BomNodeBase {
    kind: BomNodeKind.ITEM;
    /** Items with the same key are the same thing to buy or make, wherever they're placed. */
    itemKey: string;
    /** The team makes it, rather than buys it. */
    isMade: boolean;
    partNumber?: string;
    /** A known vendor's code, or the text itself. */
    vendor?: string;
    material?: string;
    /** Its vendor's page. */
    url?: string;
    /** Each instance of it, as a path of instance ids from the assembly down. */
    occurrences: string[][];
    /** Absent for what's never cut: a library's part of a set size, or an assembly. */
    cut?: CutSource;
}

export interface BomAssembly extends BomNodeBase {
    kind: BomNodeKind.ASSEMBLY;
    children: BomNode[];
}

export type BomNode = BomItem | BomAssembly;

/** A Part Studio at one edit and configuration. */
export interface BomStudio extends ElementPath {
    /** Pins a workspace's tab to the edit the BOM read. */
    elementMicroversionId?: string;
    configuration?: string;
}

/** GET /api/bom: the assembly's own items, each subassembly with its own. */
export interface BomReportOut {
    children: BomNode[];
    /** The Part Studios to measure for a cut list, by `CutSource.studioKey`. */
    studios: Record<string, BomStudio>;
}

export enum CutKind {
    /** Cut to length: tube, shaft, angle. */
    BAR = "bar",
    /** Cut from sheet or plate. */
    SHEET = "sheet",
    /** Anything else, such as a printed or machined part. */
    OTHER = "other"
}

export enum SectionShape {
    /** Bar, or tube with a wall. */
    RECTANGLE = "rectangle",
    ROUND = "round",
    HEX = "hex",
    ANGLE = "angle",
    CHANNEL = "channel",
    /** Any other extrusion, which its `name` says if anything does; its size is the rectangle around it. */
    PROFILE = "profile"
}

/** A bar's cross section, in meters. */
export interface BarSection {
    shape: SectionShape;
    /** At least `height`; a round's diameter, or a hex's size across its flats. */
    width: number;
    height: number;
    /** Undefined for solid stock. */
    wall?: number;
}

interface MeasuredBase {
    partId: string;
    /** The material its feature printed it from, which it's still printed from while that's its material. */
    printedFrom?: string;
    /** Its feature makes it at its size, as a belt is, so it's never cut. */
    isFinished?: boolean;
}

/** Lengths are in meters. */
export interface BarCut extends MeasuredBase {
    kind: CutKind.BAR;
    length: number;
    section: BarSection;
    /** Its stock, as the feature that made it names it. */
    name?: string;
    /** The lengths its stock is sold in. */
    soldLengths?: number[];
    /** Each end's angle from a square cut, in degrees; undefined for an end that isn't flat, or a part that isn't a frame. */
    angles?: [number | undefined, number | undefined];
}

export interface SheetCut extends MeasuredBase {
    kind: CutKind.SHEET;
    thickness: number;
    length: number;
    width: number;
}

export interface OtherCut extends MeasuredBase {
    kind: CutKind.OTHER;
    /** Longest first. */
    size: [number, number, number];
}

export type MeasuredPart = BarCut | SheetCut | OtherCut;

/** So one request can't measure for longer than it may run. */
export const MAX_STUDIOS_PER_REQUEST = 24;

/** POST /api/bom/cuts */
export interface BomCutsIn {
    studios: Record<string, BomStudio>;
}

export interface BomCutsOut {
    /** By `CutSource.studioKey`; one Onshape refused or couldn't measure is absent. */
    parts: Record<string, MeasuredPart[]>;
}
