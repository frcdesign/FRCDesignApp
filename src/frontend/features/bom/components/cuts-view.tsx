import { Table, Text } from "@mantine/core";
import { Fragment, type ReactNode } from "react";
import { StatusColor } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import { type BomGroup, countOf } from "../bom-data";
import { type BarStock, type CutList, UnmeasuredReason } from "../cut-list";
import {
    formatAngles,
    formatLength,
    formatParts,
    formatSizes,
    type LengthDisplay,
    sheetName,
    stockDetail,
    stockName
} from "../format";
import { BomTable, GroupRow, PartRow } from "./bom-table";
import { StockPlan } from "./stock-plan";

/** The cut and the part. */
const SPAN = 2;

interface CutsViewProps {
    groups: BomGroup<CutList>[];
    display: LengthDisplay;
}

/** What to cut, by stock; under each assembly where it's split by one. */
export function CutsView({ groups, display }: CutsViewProps): ReactNode {
    return (
        <BomTable
            columns={[
                { label: m.bomColumnCut(), width: "40%" },
                { label: m.bomColumnPart() }
            ]}
        >
            {groups.map(({ key, name, items }) => (
                <Fragment key={key}>
                    {name !== undefined && (
                        <GroupRow title={name} span={SPAN} isOuter />
                    )}
                    <CutRows
                        list={items}
                        display={display}
                        withPlans={name === undefined}
                    />
                </Fragment>
            ))}
        </BomTable>
    );
}

interface CutRowsProps {
    list: CutList;
    display: LengthDisplay;
    /** Stock is bought for the whole list, so a part of one plans nothing. */
    withPlans: boolean;
}

function CutRows({ list, display, withPlans }: CutRowsProps): ReactNode {
    const { bars, sheets, others, printed, unmeasured } = list;
    return (
        <>
            {bars.map((stock) => (
                <BarRows
                    key={stock.key}
                    stock={stock}
                    display={display}
                    withPlan={withPlans}
                />
            ))}
            {sheets.map((stock) => (
                <Fragment key={stock.key}>
                    <GroupRow
                        title={sheetName(stock.thickness, display)}
                        detail={stock.material ?? m.bomGroupNoMaterial()}
                        count={countOf(stock.rows)}
                        span={SPAN}
                    />
                    {stock.rows.map((row) => (
                        <CutRow
                            key={row.parts[0].item.itemKey}
                            cut={formatSizes([row.length, row.width], display)}
                            part={formatParts(row.parts)}
                            count={row.count}
                            occurrences={row.occurrences}
                        />
                    ))}
                </Fragment>
            ))}
            {others.length > 0 && (
                <GroupRow
                    title={m.bomOtherParts()}
                    count={countOf(others)}
                    span={SPAN}
                />
            )}
            {others.map((row) => (
                <CutRow
                    key={row.parts[0].item.itemKey}
                    cut={formatSizes(row.size, display)}
                    part={formatParts(row.parts)}
                    detail={row.parts[0].item.material}
                    count={row.count}
                    occurrences={row.occurrences}
                />
            ))}
            {printed.length > 0 && (
                <GroupRow
                    title={m.bomPrintedParts()}
                    count={countOf(printed)}
                    span={SPAN}
                />
            )}
            {printed.map((part) => (
                <CutRow
                    key={part.item.itemKey}
                    part={part.item.name}
                    detail={part.item.material}
                    count={part.count}
                    occurrences={part.occurrences}
                />
            ))}
            {unmeasured.length > 0 && (
                <GroupRow
                    title={m.bomUnmeasuredParts()}
                    count={countOf(unmeasured)}
                    span={SPAN}
                />
            )}
            {unmeasured.map((part) => (
                <CutRow
                    key={part.item.id}
                    part={part.item.name}
                    detail={unmeasuredDetail(part.reason)}
                    count={part.count}
                    occurrences={part.occurrences}
                />
            ))}
        </>
    );
}

/** The group's title says the rest. */
function unmeasuredDetail(reason: UnmeasuredReason): string | undefined {
    switch (reason) {
        case UnmeasuredReason.FAILED:
            return undefined;
        case UnmeasuredReason.MIXED:
            return m.bomUnmeasuredMixed();
    }
}

interface BarRowsProps {
    stock: BarStock;
    display: LengthDisplay;
    withPlan: boolean;
}

function BarRows({ stock, display, withPlan }: BarRowsProps): ReactNode {
    return (
        <>
            <GroupRow
                title={stockName(stock, display)}
                detail={stockDetail(stock)}
                count={countOf(stock.rows)}
                span={SPAN}
            />
            {stock.rows.map((row) => {
                const angles = formatAngles(row.angles);
                return (
                    <CutRow
                        key={`${row.length}|${angles}`}
                        cut={formatLength(row.length, display)}
                        angles={angles}
                        part={formatParts(row.parts)}
                        count={row.count}
                        occurrences={row.occurrences}
                    />
                );
            })}
            {withPlan && (
                <Table.Tr>
                    <Table.Td colSpan={SPAN + 1}>
                        <StockPlan stock={stock} display={display} />
                    </Table.Td>
                </Table.Tr>
            )}
        </>
    );
}

interface CutRowProps {
    /** Unset for a part with no size to give, whose name takes its place. */
    cut?: string;
    angles?: string;
    part: string;
    detail?: string;
    count: number;
    occurrences: string[][];
}

function CutRow(props: CutRowProps): ReactNode {
    const { cut, angles, part, detail, count, occurrences } = props;
    return (
        <PartRow count={count} occurrences={occurrences}>
            {cut && (
                <Table.Td>
                    {cut}
                    {angles && (
                        <Text size="xs" c={StatusColor.DIMMED}>
                            {angles}
                        </Text>
                    )}
                </Table.Td>
            )}
            <Table.Td colSpan={cut ? 1 : SPAN}>
                {part}
                {detail && (
                    <Text size="xs" c={StatusColor.DIMMED}>
                        {detail}
                    </Text>
                )}
            </Table.Td>
        </PartRow>
    );
}
