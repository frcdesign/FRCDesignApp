import {
    type BarSection,
    type BomCutsOut,
    type BomItem,
    CutKind,
    SectionShape
} from "@backend/features/bom/contract";
import { type UnitInfo } from "@backend/features/configurations/contract";
import { Unit } from "@backend/features/configurations/enums";
import {
    formatValueWithUnits,
    valueWithUnits
} from "@backend/features/configurations/input-parser";
import { m } from "../../paraglide/messages";
import {
    type BarRow,
    type BarStock,
    type CutPart,
    isFabricated,
    isPrinted,
    measuredPartOf
} from "./cut-list";

/** How the document shows a length. */
export interface LengthDisplay {
    unit: Unit;
    /** Decimal places. */
    precision: number;
}

/** Inches, FRC's own, until the document's units load. */
export function toLengthDisplay(unitInfo: UnitInfo | undefined): LengthDisplay {
    return {
        unit: unitInfo?.lengthUnit ?? Unit.INCH,
        precision: unitInfo?.lengthPrecision ?? 3
    };
}

export function formatLength(meters: number, display: LengthDisplay): string {
    return formatValueWithUnits(
        valueWithUnits(meters, Unit.METER),
        display.unit,
        display.precision
    );
}

/** In the display unit, without it, for a spreadsheet. */
export function lengthNumber(meters: number, display: LengthDisplay): string {
    return formatLength(meters, display).split(" ")[0];
}

/** "2 × 1 × 0.125 in": the unit once, at the end. */
export function formatSizes(meters: number[], display: LengthDisplay): string {
    return meters
        .map((each, index) =>
            index < meters.length - 1
                ? lengthNumber(each, display)
                : formatLength(each, display)
        )
        .join(" × ");
}

/** The finest fraction of an inch stock is named in. */
const FRACTION = 32;

/** Inches a size can be from a fraction and still be named as it: 0.063 in is 1/16". */
const FRACTION_TOLERANCE = 0.001;

function isImperial(unit: Unit): boolean {
    return unit === Unit.INCH || unit === Unit.FOOT || unit === Unit.YARD;
}

/** 1/8", or 1.375" past an inch: how stock is sold, which isn't how a drawing gives a size. */
function toInchName(meters: number): string {
    const inches = meters / 0.0254;
    let numerator = Math.round(inches * FRACTION);
    if (
        inches < 1 &&
        numerator > 0 &&
        Math.abs(inches - numerator / FRACTION) <= FRACTION_TOLERANCE
    ) {
        let denominator = FRACTION;
        while (numerator % 2 === 0) {
            numerator /= 2;
            denominator /= 2;
        }
        return denominator === 1
            ? `${numerator}"`
            : `${numerator}/${denominator}"`;
    }
    return `${Number(inches.toFixed(3))}"`;
}

/** What stock is sold as being that size: 1/8", or 3 mm. */
export function formatStockSize(
    meters: number,
    display: LengthDisplay
): string {
    return isImperial(display.unit)
        ? toInchName(meters)
        : `${Number((meters * 1000).toFixed(2))} mm`;
}

/** 2x1, 1/2"x1/2", or 50x25 mm. */
function formatSection(section: BarSection, display: LengthDisplay): string {
    const sizes = [section.width, section.height].map((each) =>
        formatStockSize(each, display)
    );
    if (!isImperial(display.unit)) {
        return sizes.join("x").replace(" mm", "");
    }
    // Inches go without saying, but for a fraction of one
    return sizes.some((each) => each.includes("/"))
        ? sizes.join("x")
        : sizes.join("x").replaceAll('"', "");
}

/** A bar's stock as someone would ask for it, as 2x1 1/16" wall box tube; a shape with no name of its own goes by what it's sold as. */
export function stockName(
    { name, section }: Pick<BarStock, "name" | "section">,
    display: LengthDisplay
): string {
    const size = formatSection(section, display);
    const across = formatStockSize(section.width, display);
    const wall =
        section.wall === undefined
            ? undefined
            : formatStockSize(section.wall, display);
    switch (section.shape) {
        case SectionShape.RECTANGLE:
            return wall
                ? m.bomStockTube({ size, wall })
                : m.bomStockBar({ size });
        case SectionShape.ROUND:
            return wall
                ? m.bomStockRoundTube({ size: across, wall })
                : m.bomStockRod({ size: across });
        case SectionShape.HEX:
            return wall
                ? m.bomStockHexTube({ size: across, wall })
                : m.bomStockHex({ size: across });
        case SectionShape.ANGLE:
            return m.bomStockAngle({ size, wall: wall ?? "" });
        case SectionShape.CHANNEL:
            return m.bomStockChannel({ size, wall: wall ?? "" });
        case SectionShape.PROFILE:
            return name ?? m.bomStockProfile({ size });
    }
}

/** What a stock's title doesn't say of it: what it's sold as, and its material. */
export function stockDetail(
    stock: Pick<BarStock, "name" | "section" | "material">
): string | undefined {
    const isTitle = stock.section.shape === SectionShape.PROFILE;
    return (
        [isTitle ? undefined : stock.name, stock.material]
            .filter(Boolean)
            .join(" · ") || undefined
    );
}

/** What an item is made from, for its material: 1/8" plate; undefined for one bought at its size, or that isn't cut from stock. */
export function itemStockName(
    item: BomItem,
    measured: BomCutsOut["parts"] | undefined,
    display: LengthDisplay
): string | undefined {
    const part = measured && measuredPartOf(item, measured);
    if (!part || !isFabricated(item, part)) return undefined;
    if (isPrinted(item, part)) return m.bomPrintedParts();
    // Its configurations can be of different stock
    if (item.cut?.isMixed) return undefined;
    switch (part.kind) {
        case CutKind.BAR:
            return stockName(part, display);
        case CutKind.SHEET:
            return sheetName(part.thickness, display);
        case CutKind.OTHER:
            return undefined;
    }
}

/** An end that isn't flat has no one angle. */
function formatAngle(angle: number | undefined): string {
    return angle === undefined ? "?" : `${Math.round(angle * 100) / 100}°`;
}

/** Undefined for a bar cut square at both ends. */
export function formatAngles(angles: BarRow["angles"]): string | undefined {
    return angles?.map(formatAngle).join(" / ");
}

export function sheetName(thickness: number, display: LengthDisplay): string {
    return m.bomStockSheet({ size: formatStockSize(thickness, display) });
}

/** "Rail ×2, Cross ×1", or the name alone where the row's count already says how many. */
export function formatParts(parts: CutPart[]): string {
    return parts.length === 1
        ? parts[0].item.name
        : parts
              .map(({ item, count }) =>
                  m.bomPartCount({ name: item.name, count })
              )
              .join(", ");
}
