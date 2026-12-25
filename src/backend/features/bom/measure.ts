/** Tells what a scanned part is cut from: bar, sheet, or neither. Pure. */
import { z } from "zod";
import {
    type BarSection,
    CutKind,
    type MeasuredPart,
    SectionShape
} from "./contract";

const triple = z.tuple([z.number(), z.number(), z.number()]);
const optionalNumber = z.number().optional();

const scannedPartSchema = z.object({
    partId: z.string(),
    size: triple,
    volume: z.number(),
    areas: triple,
    /** An array's undefined entries arrive as undefined or null. */
    walls: z
        .array(z.number().nullish())
        .transform((walls) => walls.map((wall) => wall ?? undefined)),
    round: z.tuple([z.boolean(), z.boolean(), z.boolean()]),
    frame: z
        .object({
            description: z.string().optional(),
            standard: z.string().optional(),
            startAngle: optionalNumber,
            endAngle: optionalNumber
        })
        .optional()
});

const scanSchema = z.object({ parts: z.array(scannedPartSchema) });

/** In meters, along the part's own axes; a frame's length is its third. */
type ScannedPart = z.infer<typeof scannedPartSchema>;

/** Sheet is at least this many times as wide as it's thick, or it's flat bar. */
const SHEET_WIDTH_RATIO = 4;

/** Of the prism its largest face makes, how much is left of sheet after pockets. */
const SHEET_FILL_MIN = 0.5;

/** Of the prism its end makes, how much is left of bar after holes through its sides. */
const BAR_FILL_MIN = 0.55;

/** Holes in the end itself, such as a shaft's tapped one, leave the rest more than the end's prism. */
const BAR_FILL_MAX = 1.2;

/** A face's prism holds no less than the part, but for rounding. */
const SHEET_FILL_MAX = 1.02;

/** A hexagon's width across corners over its width across flats. */
const HEX_RATIO = 2 / Math.sqrt(3);
const HEX_RATIO_TOLERANCE = 0.005;

/** Of the area bar or tube of its size would have, less where corners are rounded; angle and channel have under 0.7. */
const RECTANGLE_AREA_MIN = 0.8;

function isRectangular(section: BarSection, area: number): boolean {
    const { width, height, wall } = section;
    const hollow =
        wall === undefined ? 0 : (width - 2 * wall) * (height - 2 * wall);
    // A frame mitred at both ends has no square end to measure
    return area === 0 || area >= (width * height - hollow) * RECTANGLE_AREA_MIN;
}

function toSection(part: ScannedPart, axis: number): BarSection {
    const width = Math.max(
        part.size[(axis + 1) % 3],
        part.size[(axis + 2) % 3]
    );
    const height = Math.min(
        part.size[(axis + 1) % 3],
        part.size[(axis + 2) % 3]
    );
    const wall = part.walls[axis];
    const walled = wall === undefined ? {} : { wall };
    if (part.round[axis]) {
        return { shape: SectionShape.ROUND, width, height, ...walled };
    }
    if (Math.abs(width / height - HEX_RATIO) < HEX_RATIO_TOLERANCE) {
        return {
            shape: SectionShape.HEX,
            width: height,
            height,
            ...walled
        };
    }
    const section = {
        shape: SectionShape.RECTANGLE,
        width,
        height,
        ...walled
    };
    return isRectangular(section, part.areas[axis])
        ? section
        : { ...section, shape: SectionShape.PROFILE };
}

/** How much of the prism of its largest face across `axis` the part fills; 0 with no such face. */
function fill(part: ScannedPart, axis: number): number {
    const prism = part.areas[axis] * part.size[axis];
    return prism > 0 ? part.volume / prism : 0;
}

function toMeasuredPart(part: ScannedPart): MeasuredPart {
    const { partId, size, frame } = part;
    if (frame) {
        const profile = frame.description?.trim();
        return {
            kind: CutKind.BAR,
            partId,
            length: size[2],
            section: toSection(part, 2),
            ...(profile ? { profile } : {}),
            angles: [frame.startAngle, frame.endAngle]
        };
    }
    // Longest first
    const axes = [0, 1, 2].sort((a, b) => size[b] - size[a]);
    const [long, middle, thin] = axes;
    const sheetFill = fill(part, thin);
    if (
        size[middle] >= size[thin] * SHEET_WIDTH_RATIO &&
        sheetFill >= SHEET_FILL_MIN &&
        sheetFill <= SHEET_FILL_MAX
    ) {
        return {
            kind: CutKind.SHEET,
            partId,
            thickness: size[thin],
            length: size[long],
            width: size[middle]
        };
    }
    // A short spacer is still cut from round stock, along the axis it's round about
    const barAxis =
        axes.find((axis) => part.round[axis] && isBar(part, axis)) ??
        (isBar(part, long) ? long : undefined);
    if (barAxis !== undefined) {
        return {
            kind: CutKind.BAR,
            partId,
            length: size[barAxis],
            section: toSection(part, barAxis)
        };
    }
    return {
        kind: CutKind.OTHER,
        partId,
        size: [size[long], size[middle], size[thin]]
    };
}

function isBar(part: ScannedPart, axis: number): boolean {
    const barFill = fill(part, axis);
    return barFill >= BAR_FILL_MIN && barFill <= BAR_FILL_MAX;
}

/** The scan's answer, as plain JSON, told apart. */
export function toMeasuredParts(scan: unknown): MeasuredPart[] {
    return scanSchema.parse(scan).parts.map(toMeasuredPart);
}
