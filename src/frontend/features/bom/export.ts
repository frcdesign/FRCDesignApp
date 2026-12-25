import { type BomItem } from "@backend/features/bom/contract";
import { getUnitDisplayStr } from "@backend/features/configurations/enums";
import { vendorLabel } from "@backend/features/library/vendors";
import { m } from "../../paraglide/messages";
import { type BomGroup, type BomPart } from "./bom-data";
import { type CutList } from "./cut-list";
import {
    formatAngles,
    formatParts,
    type LengthDisplay,
    lengthNumber,
    sheetName,
    stockName
} from "./format";

/** A header, then its rows. */
export type ExportTable = string[][];

/** Without a column every row leaves blank. */
function withoutBlankColumns(table: ExportTable): ExportTable {
    const [header, ...rows] = table;
    const kept = header.map((_, column) =>
        rows.some((row) => row[column] !== "")
    );
    return rows.length === 0
        ? table
        : table.map((row) => row.filter((_, column) => kept[column]));
}

/** `isByAssembly` names each group's assembly; the vendor and material have columns already. `stockOf` names what an item is made from. */
export function toPartsTable(
    groups: BomGroup<BomPart[]>[],
    isByAssembly: boolean,
    stockOf: (item: BomItem) => string | undefined
): ExportTable {
    return withoutBlankColumns([
        [
            m.bomColumnAssembly(),
            m.bomColumnName(),
            m.bomColumnQuantity(),
            m.bomColumnVendor(),
            m.bomColumnPartNumber(),
            m.bomColumnStock(),
            m.bomColumnMaterial(),
            m.bomColumnLink()
        ],
        ...groups.flatMap(({ name, items }) =>
            items.map(({ item, count }) => [
                isByAssembly ? (name ?? "") : "",
                item.name,
                String(count),
                item.vendor ? vendorLabel(item.vendor) : "",
                item.partNumber ?? "",
                stockOf(item) ?? "",
                item.material ?? "",
                item.url ?? ""
            ])
        )
    ]);
}

export function toCutsTable(
    groups: BomGroup<CutList>[],
    display: LengthDisplay
): ExportTable {
    const unit = getUnitDisplayStr(display.unit);
    const sizes = (...meters: number[]): string[] =>
        [0, 1, 2].map((index) =>
            index < meters.length ? lengthNumber(meters[index], display) : ""
        );
    return withoutBlankColumns([
        [
            m.bomColumnAssembly(),
            m.bomColumnStock(),
            m.bomColumnMaterial(),
            m.bomColumnParts(),
            m.bomColumnQuantity(),
            m.bomColumnLength({ unit }),
            m.bomColumnWidth({ unit }),
            m.bomColumnHeight({ unit }),
            m.bomColumnAngles()
        ],
        ...groups.flatMap(({ name = "", items: list }) => [
            ...list.bars.flatMap((stock) =>
                stock.rows.map((row) => [
                    name,
                    stockName(stock, display),
                    stock.material ?? "",
                    formatParts(row.parts),
                    String(row.count),
                    ...sizes(row.length),
                    formatAngles(row.angles) ?? ""
                ])
            ),
            ...list.sheets.flatMap((stock) =>
                stock.rows.map((row) => [
                    name,
                    sheetName(stock.thickness, display),
                    stock.material ?? "",
                    formatParts(row.parts),
                    String(row.count),
                    ...sizes(row.length, row.width),
                    ""
                ])
            ),
            ...list.others.map((row) => [
                name,
                m.bomOtherParts(),
                row.parts[0].item.material ?? "",
                formatParts(row.parts),
                String(row.count),
                ...sizes(...row.size),
                ""
            ]),
            ...list.printed.map((part) => [
                name,
                m.bomPrintedParts(),
                part.item.material ?? "",
                part.item.name,
                String(part.count),
                ...sizes(),
                ""
            ]),
            ...list.unmeasured.map((part) => [
                name,
                m.bomUnmeasuredParts(),
                part.item.material ?? "",
                part.item.name,
                String(part.count),
                ...sizes(),
                ""
            ])
        ])
    ]);
}

/** A spreadsheet runs text starting with one of these as a formula. */
const FORMULA = /^[=+@-]/;

function toCell(text: string): string {
    const safe = FORMULA.test(text) ? `'${text}` : text;
    return /[",\n\t]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

export function toCsv(table: ExportTable): string {
    return table.map((row) => row.map(toCell).join(",")).join("\r\n");
}

/** What pastes into a spreadsheet as cells. */
export function toTsv(table: ExportTable): string {
    return table.map((row) => row.map(toCell).join("\t")).join("\n");
}

export function downloadCsv(table: ExportTable, name: string): void {
    // The byte order mark is what has Excel read it as UTF-8
    const url = URL.createObjectURL(
        new Blob(["\uFEFF", toCsv(table)], { type: "text/csv" })
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = `${name}.csv`;
    link.click();
    // The click starts the download before the url is let go.
    setTimeout(() => URL.revokeObjectURL(url));
}
