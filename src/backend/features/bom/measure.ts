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

/** `StockForm`, in `featurescripts/core/stockTags.fs`. */
enum StockForm {
    PLATE = "PLATE",
    TUBE = "TUBE",
    ANGLE = "ANGLE",
    CHANNEL = "CHANNEL",
    HEX = "HEX",
    PROFILE = "PROFILE",
    PRINTED = "PRINTED",
    FINISHED = "FINISHED"
}

const nullishNumber = z
    .number()
    .nullish()
    .transform((value) => value ?? undefined);
const nullishString = z
    .string()
    .nullish()
    .transform((value) => value?.trim() || undefined);

/** What its feature says a part is cut from, in meters. */
const stockTagSchema = z.object({
    version: z.literal(1),
    form: z.enum(StockForm),
    name: nullishString,
    material: nullishString,
    thickness: nullishNumber,
    width: nullishNumber,
    height: nullishNumber,
    wall: nullishNumber,
    lengths: z.array(z.number())
});

type StockTag = z.infer<typeof stockTagSchema>;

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
        .optional(),
    // One this can't read, from a newer FeatureScript, is as good as none
    stock: stockTagSchema.optional().catch(undefined)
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

/** Meters: a part this much off its tagged thickness has been changed since. */
const PLATE_TOLERANCE = 1e-5;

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

/** Of a tagged size, how far off a part's own may be and still be it; a spline or rounded hex isn't quite its nominal size. */
const TAG_TOLERANCE = 0.1;

function isNear(size: number, tagged: number): boolean {
    return Math.abs(size - tagged) <= tagged * TAG_TOLERANCE;
}

const TAGGED_SHAPES: Partial<Record<StockForm, SectionShape>> = {
    [StockForm.TUBE]: SectionShape.RECTANGLE,
    [StockForm.ANGLE]: SectionShape.ANGLE,
    [StockForm.CHANNEL]: SectionShape.CHANNEL,
    [StockForm.HEX]: SectionShape.HEX,
    [StockForm.PROFILE]: SectionShape.PROFILE
};

/** The section a part's tag gives it, and the axis it runs along; undefined for a part cut into something else since. */
function toTaggedBar(
    part: ScannedPart,
    tag: StockTag
): { axis: number; section: BarSection } | undefined {
    const shape = TAGGED_SHAPES[tag.form];
    if (!shape || !tag.width || !tag.height) {
        return undefined;
    }
    const width = Math.max(tag.width, tag.height);
    const height = Math.min(tag.width, tag.height);
    // The longest of the axes it fits along, since a short tube can fit along another too
    const axis = (part.frame ? [2] : byLength(part)).find((each) => {
        const measured = toSection(part, each);
        return (
            isNear(measured.height, height) &&
            // Across a hex's corners, which its size isn't
            measured.width <= width * (HEX_RATIO + TAG_TOLERANCE) &&
            measured.width >= width * (1 - TAG_TOLERANCE)
        );
    });
    if (axis === undefined) {
        return undefined;
    }
    const { wall } = tag;
    return {
        axis,
        section: { shape, width, height, ...(wall ? { wall } : {}) }
    };
}

/** The part's axes, longest first. */
function byLength({ size }: ScannedPart): number[] {
    return [0, 1, 2].sort((a, b) => size[b] - size[a]);
}

function toMeasuredPart(part: ScannedPart): MeasuredPart {
    const { stock } = part;
    return {
        ...toCut(part),
        ...(stock?.form === StockForm.PRINTED && stock.material
            ? { printedFrom: stock.material }
            : {}),
        ...(stock?.form === StockForm.FINISHED ? { isFinished: true } : {})
    };
}

function toCut(part: ScannedPart): MeasuredPart {
    const { partId, size, frame, stock } = part;
    const tagged = stock && toTaggedBar(part, stock);
    if (frame || tagged) {
        const axis = tagged?.axis ?? 2;
        const name = (tagged && stock.name) ?? frame?.description?.trim();
        return {
            kind: CutKind.BAR,
            partId,
            length: size[axis],
            section: tagged?.section ?? toSection(part, axis),
            ...(name ? { name } : {}),
            ...(tagged && stock.lengths.length > 0
                ? { soldLengths: stock.lengths }
                : {}),
            ...(frame ? { angles: [frame.startAngle, frame.endAngle] } : {})
        };
    }
    const axes = byLength(part);
    const [long, middle, thin] = axes;
    const sheetFill = fill(part, thin);
    // Its feature tagged a plate before it was lightened, so what's left of it doesn't matter
    const isTaggedPlate =
        stock?.form === StockForm.PLATE &&
        stock.thickness !== undefined &&
        Math.abs(size[thin] - stock.thickness) < PLATE_TOLERANCE;
    if (
        size[middle] >= size[thin] * SHEET_WIDTH_RATIO &&
        (isTaggedPlate ||
            (sheetFill >= SHEET_FILL_MIN && sheetFill <= SHEET_FILL_MAX))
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
