import { Stack, Text, UnstyledButton } from "@mantine/core";
import type { ReactNode } from "react";
import { FontWeight, StatusColor } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import { formatAmount } from "../format-amount";
import type { MovingMechanism } from "../mechanisms";
import styles from "./focus-list.module.css";

interface MovementListProps {
    mechanisms: MovingMechanism[];
    /** The one shown, by its driver's id. */
    movement: string;
    onPick: (movement: string) => void;
}

/** What moves on a robot, by mechanism, and how far. */
export function MovementList(props: MovementListProps): ReactNode {
    const { mechanisms, movement, onPick } = props;
    return (
        <Stack gap="sm" px="sm" py="xs">
            <Text fz="sm" c={StatusColor.DIMMED}>
                {m.assemblyViewerMechanismsHelp()}
            </Text>
            {mechanisms.map(({ id, name, movements }) => (
                <Stack key={id ?? ""} gap={2}>
                    <Text fz="sm" fw={FontWeight.SEMI_BOLD}>
                        {name}
                    </Text>
                    {movements.map(({ id, name, driver, travel }) => (
                        <UnstyledButton
                            key={id}
                            className={styles.row}
                            data-active={id === movement || undefined}
                            onClick={() => onPick(id)}
                        >
                            <Text fz="sm" truncate flex={1}>
                                {name}
                            </Text>
                            <Text fz="sm" c={StatusColor.DIMMED}>
                                {formatAmount(travel, driver)}
                            </Text>
                        </UnstyledButton>
                    ))}
                </Stack>
            ))}
        </Stack>
    );
}
