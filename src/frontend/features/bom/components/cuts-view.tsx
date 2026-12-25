import { Group, Stack, Text, Title } from "@mantine/core";
import { type ReactNode } from "react";
import {
    HighlightList,
    HighlightRow
} from "../../../components/highlight-list";
import { Section } from "../../../components/section";
import { FontWeight, StatusColor } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import { type BomGroup } from "../bom-data";
import {
    type BarStock,
    type CutList,
    totalLength,
    UnmeasuredReason
} from "../cut-list";
import {
    formatAngles,
    formatLength,
    formatParts,
    formatSizes,
    type LengthDisplay,
    sheetName,
    stockName
} from "../format";
import { RowCount } from "./row-count";
import { StockPlan } from "./stock-plan";

interface CutsViewProps {
    groups: BomGroup<CutList>[];
    display: LengthDisplay;
}

/** What to cut, by stock; under each assembly where it's split by one. */
export function CutsView({ groups, display }: CutsViewProps): ReactNode {
    return groups.map(({ key, name, items }) =>
        name === undefined ? (
            <CutSections key={key} list={items} display={display} withPlans />
        ) : (
            <Stack key={key} gap="md">
                <Title order={3}>{name}</Title>
                <CutSections list={items} display={display} />
            </Stack>
        )
    );
}

interface CutSectionsProps {
    list: CutList;
    display: LengthDisplay;
    /** Stock is bought for the whole list, so a part of one plans nothing. */
    withPlans?: boolean;
}

function CutSections(props: CutSectionsProps): ReactNode {
    const { list, display, withPlans } = props;
    const order = withPlans ? 3 : 5;
    return (
        <>
            {list.bars.map((stock) => (
                <BarSectionCard
                    key={stock.key}
                    stock={stock}
                    display={display}
                    order={order}
                    withPlan={withPlans}
                />
            ))}
            {list.sheets.map((stock) => (
                <Section
                    key={stock.key}
                    order={order}
                    title={sheetName(stock.thickness, display)}
                    caption={stock.material ?? m.bomGroupNoMaterial()}
                >
                    <HighlightList>
                        {stock.rows.map((row) => (
                            <CutRow
                                key={row.parts[0].item.itemKey}
                                title={formatSizes(
                                    [row.length, row.width],
                                    display
                                )}
                                caption={formatParts(row.parts)}
                                count={row.count}
                                occurrences={row.occurrences}
                            />
                        ))}
                    </HighlightList>
                </Section>
            ))}
            {list.others.length > 0 && (
                <Section order={order} title={m.bomOtherParts()}>
                    <HighlightList>
                        {list.others.map((row) => {
                            const { item } = row.parts[0];
                            const size = formatSizes(row.size, display);
                            return (
                                <CutRow
                                    key={item.itemKey}
                                    title={item.name}
                                    caption={[size, item.material]
                                        .filter(Boolean)
                                        .join(" · ")}
                                    count={row.count}
                                    occurrences={row.occurrences}
                                />
                            );
                        })}
                    </HighlightList>
                </Section>
            )}
            {list.unmeasured.length > 0 && (
                <Section order={order} title={m.bomUnmeasuredParts()}>
                    <HighlightList>
                        {list.unmeasured.map((part) => (
                            <CutRow
                                key={part.item.id}
                                title={part.item.name}
                                caption={unmeasuredCaption(part.reason)}
                                count={part.count}
                                occurrences={part.item.occurrences}
                            />
                        ))}
                    </HighlightList>
                </Section>
            )}
        </>
    );
}

/** The section's title says the rest. */
function unmeasuredCaption(reason: UnmeasuredReason): string | undefined {
    switch (reason) {
        case UnmeasuredReason.FAILED:
            return undefined;
        case UnmeasuredReason.MIXED:
            return m.bomUnmeasuredMixed();
    }
}

interface BarSectionCardProps {
    stock: BarStock;
    display: LengthDisplay;
    order: 3 | 5;
    withPlan?: boolean;
}

function BarSectionCard(props: BarSectionCardProps): ReactNode {
    const { stock, display, order, withPlan } = props;
    return (
        <Section
            order={order}
            title={stockName(stock, display)}
            caption={stock.material ?? m.bomGroupNoMaterial()}
        >
            <HighlightList>
                {stock.rows.map((row) => {
                    const angles = formatAngles(row.angles);
                    return (
                        <CutRow
                            key={`${row.length}|${angles}`}
                            title={formatLength(row.length, display)}
                            detail={angles}
                            caption={formatParts(row.parts)}
                            count={row.count}
                            occurrences={row.occurrences}
                        />
                    );
                })}
            </HighlightList>
            <Text size="sm" c={StatusColor.DIMMED}>
                {m.bomTotalLength({
                    length: formatLength(totalLength(stock), display)
                })}
            </Text>
            {withPlan && <StockPlan stock={stock} display={display} />}
        </Section>
    );
}

interface CutRowProps {
    title: string;
    /** Beside the title: a bar's end angles. */
    detail?: string;
    caption?: string;
    count: number;
    occurrences: string[][];
}

function CutRow(props: CutRowProps): ReactNode {
    const { title, detail, caption, count, occurrences } = props;
    return (
        <HighlightRow occurrences={occurrences}>
            <Stack gap={0} miw={0}>
                <Group gap="xs" wrap="nowrap">
                    <Text fw={FontWeight.SEMI_BOLD} truncate title={title}>
                        {title}
                    </Text>
                    {detail && <Text c={StatusColor.DIMMED}>{detail}</Text>}
                </Group>
                {caption && (
                    <Text
                        size="xs"
                        c={StatusColor.DIMMED}
                        truncate
                        title={caption}
                    >
                        {caption}
                    </Text>
                )}
            </Stack>
            <RowCount count={count} />
        </HighlightRow>
    );
}
