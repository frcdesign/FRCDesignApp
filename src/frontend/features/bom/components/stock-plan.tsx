import { Group, Stack, Table, Text } from "@mantine/core";
import { type ReactNode } from "react";
import { Callout } from "../../../components/callout";
import { Status } from "../../../lib/status";
import { StatusColor } from "../../../lib/style-constants";
import { updateUiState, useUiState } from "../../../lib/ui-state";
import { m } from "../../../paraglide/messages";
import { countOf } from "../bom-data";
import { type BarStock, totalLength } from "../cut-list";
import { planCuts, type PlannedStick } from "../cut-plan";
import { formatLength, type LengthDisplay } from "../format";
import { LengthInput } from "./length-input";

interface StockPlanProps {
    stock: BarStock;
    display: LengthDisplay;
}

/** How many lengths of the stock to buy, and what to cut from each: of the longest it's sold in, unless another's given. */
export function StockPlan({ stock, display }: StockPlanProps): ReactNode {
    const stockLengths = useUiState((state) => state.bomStockLengths);
    const kerf = useUiState((state) => state.bomSawKerf);
    const { soldLengths = [] } = stock;
    const stockLength =
        stockLengths[stock.key] ??
        (soldLengths.length > 0 ? Math.max(...soldLengths) : 0);
    const plan =
        stockLength > 0 ? planCuts(stock.rows, stockLength, kerf) : undefined;

    return (
        <Stack gap="xs" pb="xs">
            <Group align="end" gap="sm">
                <LengthInput
                    label={m.bomStockLength()}
                    placeholder={m.bomStockLengthPlaceholder()}
                    value={stockLength || undefined}
                    display={display}
                    w={120}
                    onChange={(length) =>
                        updateUiState({
                            bomStockLengths: {
                                ...stockLengths,
                                // 0 plans nothing, even of stock with a length it's sold in
                                [stock.key]: length ?? 0
                            }
                        })
                    }
                />
                <div>
                    {plan && (
                        <Text inherit>
                            {m.bomStockNeeded({ count: countOf(plan.sticks) })}
                        </Text>
                    )}
                    <Text size="xs" c={StatusColor.DIMMED}>
                        {m.bomTotalLength({
                            length: formatLength(totalLength(stock), display)
                        })}
                    </Text>
                </div>
            </Group>
            {plan && plan.tooLong > 0 && (
                <Callout
                    status={Status.WARNING}
                    text={m.bomCutsTooLong({ count: plan.tooLong })}
                />
            )}
            {plan && plan.sticks.length > 0 && (
                <Table
                    layout="fixed"
                    fz="xs"
                    verticalSpacing={4}
                    horizontalSpacing={0}
                    withRowBorders={false}
                    highlightOnHover={false}
                >
                    <Table.Thead>
                        <Table.Tr c={StatusColor.DIMMED}>
                            <Table.Th>{m.bomColumnCuts()}</Table.Th>
                            <Table.Th w={80}>{m.bomColumnLeft()}</Table.Th>
                            <Table.Th w={36} ta="right">
                                {m.bomColumnCount()}
                            </Table.Th>
                        </Table.Tr>
                    </Table.Thead>
                    <Table.Tbody>
                        {plan.sticks.map((stick) => (
                            <Table.Tr key={JSON.stringify(stick.cuts)}>
                                <Table.Td>
                                    {formatCuts(stick, display)}
                                </Table.Td>
                                <Table.Td>
                                    {formatLength(stick.left, display)}
                                </Table.Td>
                                <Table.Td ta="right">{stick.count}</Table.Td>
                            </Table.Tr>
                        ))}
                    </Table.Tbody>
                </Table>
            )}
        </Stack>
    );
}

/** "30 in ×2, 26.5 in" */
function formatCuts(stick: PlannedStick, display: LengthDisplay): string {
    return stick.cuts
        .map(({ length, count }) => {
            const name = formatLength(length, display);
            return count === 1 ? name : m.bomPartCount({ name, count });
        })
        .join(", ");
}
