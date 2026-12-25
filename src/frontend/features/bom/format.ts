import { type BarSection, SectionShape } from "@backend/features/bom/contract";
import { type UnitInfo } from "@backend/features/configurations/contract";
import { Unit } from "@backend/features/configurations/enums";
import {
    formatValueWithUnits,
    valueWithUnits
} from "@backend/features/configurations/input-parser";
import { m } from "../../paraglide/messages";
import { type BarRow, type BarStock, type CutPart, isTube } from "./cut-list";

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

/** A bar's stock, as someone would ask for it: its profile's name, or its size and shape. */
export function stockName(
    { profile, section }: Pick<BarStock, "profile" | "section">,
    display: LengthDisplay
): string {
    return profile ?? sectionName(section, display);
}

function sectionName(section: BarSection, display: LengthDisplay): string {
    const { shape, width, height, wall } = section;
    const walls = wall === undefined ? [] : [wall];
    const isHollow = isTube(section);
    switch (shape) {
        case SectionShape.RECTANGLE: {
            const size = formatSizes([width, height, ...walls], display);
            return isHollow
                ? m.bomStockTube({ size })
                : m.bomStockBar({ size });
        }
        case SectionShape.ROUND: {
            const size = formatSizes([width, ...walls], display);
            return isHollow
                ? m.bomStockRoundTube({ size })
                : m.bomStockRod({ size });
        }
        case SectionShape.HEX: {
            const size = formatSizes([width, ...walls], display);
            return isHollow
                ? m.bomStockHexTube({ size })
                : m.bomStockHex({ size });
        }
        case SectionShape.PROFILE: {
            const size = formatSizes([width, height, ...walls], display);
            return m.bomStockProfile({ size });
        }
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
    return m.bomStockSheet({ size: formatLength(thickness, display) });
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
