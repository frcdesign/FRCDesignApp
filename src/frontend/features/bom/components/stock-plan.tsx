import { Group, Stack, Text } from "@mantine/core";
import { type ReactNode } from "react";
import { Callout } from "../../../components/callout";
import { Status } from "../../../lib/status";
import { StatusColor } from "../../../lib/style-constants";
import { updateUiState, useUiState } from "../../../lib/ui-state";
import { m } from "../../../paraglide/messages";
import { countOf } from "../bom-data";
import { type BarStock } from "../cut-list";
import { planCuts, type PlannedStick } from "../cut-plan";
import { formatLength, type LengthDisplay } from "../format";
import { LengthInput } from "./length-input";
import { RowCount } from "./row-count";

interface StockPlanProps {
    stock: BarStock;
    display: LengthDisplay;
}

/** How many lengths of the stock to buy, and what to cut from each, once its length is given. */
export function StockPlan({ stock, display }: StockPlanProps): ReactNode {
    const stockLengths = useUiState((state) => state.bomStockLengths);
    const kerf = useUiState((state) => state.bomSawKerf);
    const stockLength = stockLengths[stock.key];
    const plan = stockLength
        ? planCuts(stock.rows, stockLength, kerf)
        : undefined;

    return (
        <Stack gap="xs">
            <Group align="end" gap="sm">
                <LengthInput
                    label={m.bomStockLength()}
                    placeholder={m.bomStockLengthPlaceholder()}
                    value={stockLength}
                    display={display}
                    w={140}
                    onChange={(length) =>
                        updateUiState({
                            bomStockLengths: {
                                ...stockLengths,
                                // A stock of no length plans nothing
                                [stock.key]: length || undefined
                            }
                        })
                    }
                />
                {plan && (
                    <Text py={6}>
                        {m.bomStockNeeded({ count: countOf(plan.sticks) })}
                    </Text>
                )}
            </Group>
            {plan && plan.tooLong > 0 && (
                <Callout
                    status={Status.WARNING}
                    text={m.bomCutsTooLong({ count: plan.tooLong })}
                />
            )}
            {plan?.sticks.map((stick) => (
                <StickRow
                    key={JSON.stringify(stick.cuts)}
                    stick={stick}
                    display={display}
                />
            ))}
        </Stack>
    );
}

interface StickRowProps {
    stick: PlannedStick;
    display: LengthDisplay;
}

function StickRow({ stick, display }: StickRowProps): ReactNode {
    const cuts = stick.cuts
        .map(({ length, count }) =>
            count === 1
                ? formatLength(length, display)
                : m.bomPartCount({ name: formatLength(length, display), count })
        )
        .join(", ");
    return (
        <Group justify="space-between" wrap="nowrap" fz="sm">
            <Stack gap={0} miw={0}>
                <Text inherit>{cuts}</Text>
                <Text size="xs" c={StatusColor.DIMMED}>
                    {m.bomStockLeft({
                        length: formatLength(stick.left, display)
                    })}
                </Text>
            </Stack>
            {stick.count > 1 && <RowCount count={stick.count} />}
        </Group>
    );
}
