import { Card, Group, Stack } from "@mantine/core";
import { type ReactNode } from "react";
import { useHighlight } from "../lib/use-highlight";
import styles from "./highlight-list.module.css";

interface HighlightListProps {
    children: ReactNode;
}

/** A card of rows, each lighting its parts up in Onshape while hovered. */
export function HighlightList({ children }: HighlightListProps): ReactNode {
    const { clear } = useHighlight();

    return (
        <Card p="xs">
            <Stack gap={0} onMouseLeave={clear}>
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
    const { show } = useHighlight();

    return (
        <Group
            className={styles.row}
            justify="space-between"
            wrap="nowrap"
            px="xs"
            py={6}
            onMouseEnter={() => show(occurrences)}
        >
            {children}
        </Group>
    );
}
