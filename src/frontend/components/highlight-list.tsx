import { Card, Group, Stack } from "@mantine/core";
import { type ReactNode } from "react";
import { sendHighlightMessage, showFocused } from "../lib/messages";
import { useTargetElement } from "../lib/onshape-params";
import styles from "./highlight-list.module.css";

interface HighlightListProps {
    children: ReactNode;
}

/** A card of rows, each lighting its parts up in Onshape while hovered. */
export function HighlightList({ children }: HighlightListProps): ReactNode {
    const target = useTargetElement();

    const leave = (): void => {
        if (target) {
            showFocused(target);
        }
    };

    return (
        <Card p="xs">
            <Stack gap={0} onMouseLeave={leave}>
                {children}
            </Stack>
        </Card>
    );
}

interface HighlightRowProps {
    /** Each instance to light up, as a path of instance ids. */
    occurrences: string[][];
    children: ReactNode;
}

export function HighlightRow(props: HighlightRowProps): ReactNode {
    const { occurrences, children } = props;
    const target = useTargetElement();

    const show = (): void => {
        if (target) {
            sendHighlightMessage(
                target,
                occurrences.map((occurrencePath) => ({ occurrencePath }))
            );
        }
    };

    return (
        <Group
            className={styles.row}
            justify="space-between"
            wrap="nowrap"
            px="xs"
            py={6}
            onMouseEnter={show}
        >
            {children}
        </Group>
    );
}
