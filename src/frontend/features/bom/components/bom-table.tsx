import { Group, Table, Text } from "@mantine/core";
import { type ReactNode } from "react";
import { FontWeight, StatusColor } from "../../../lib/style-constants";
import { useHighlight } from "../../../lib/use-highlight";
import { m } from "../../../paraglide/messages";
import styles from "./bom-table.module.css";

interface BomTableProps {
    columns: BomTableColumn[];
    children: ReactNode;
}

export interface BomTableColumn {
    label: string;
    /** Unset, it takes the rest. */
    width?: number | string;
}

/** Rows of parts under group rows, each with how many at its end. */
export function BomTable({ columns, children }: BomTableProps): ReactNode {
    const { clear } = useHighlight();
    return (
        <Table
            className={styles.table}
            layout="fixed"
            verticalSpacing={6}
            horizontalSpacing="xs"
            stickyHeader
            stickyHeaderOffset="var(--app-shell-header-height, 0px)"
        >
            <Table.Thead>
                <Table.Tr>
                    {columns.map(({ label, width }) => (
                        <Table.Th key={label} w={width}>
                            {label}
                        </Table.Th>
                    ))}
                    <Table.Th w={52} ta="right">
                        {m.bomColumnCount()}
                    </Table.Th>
                </Table.Tr>
            </Table.Thead>
            <Table.Tbody onMouseLeave={clear}>{children}</Table.Tbody>
        </Table>
    );
}

interface GroupRowProps {
    title: string;
    detail?: string;
    /** How many parts it has, for a group that isn't of others. */
    count?: number;
    /** Over the table's columns but the last. */
    span: number;
    /** Over other groups. */
    isOuter?: boolean;
}

export function GroupRow(props: GroupRowProps): ReactNode {
    const { title, detail, count, span, isOuter } = props;
    return (
        <Table.Tr className={isOuter ? styles.outerGroup : styles.group}>
            <Table.Td colSpan={count === undefined ? span + 1 : span}>
                <Group
                    gap="0 var(--mantine-spacing-xs)"
                    align="baseline"
                    wrap="wrap"
                >
                    <Text
                        fw={FontWeight.SEMI_BOLD}
                        size={isOuter ? "md" : "sm"}
                    >
                        {title}
                    </Text>
                    {detail && (
                        <Text size="xs" c={StatusColor.DIMMED}>
                            {detail}
                        </Text>
                    )}
                </Group>
            </Table.Td>
            {count !== undefined && (
                <Table.Td ta="right" c={StatusColor.DIMMED}>
                    {count}
                </Table.Td>
            )}
        </Table.Tr>
    );
}

interface PartRowProps {
    count: number;
    /** What to light up in Onshape while it's hovered. */
    occurrences: string[][];
    /** Its cells, but its count's. */
    children: ReactNode;
}

export function PartRow(props: PartRowProps): ReactNode {
    const { count, occurrences, children } = props;
    const { show } = useHighlight();
    return (
        <Table.Tr onMouseEnter={() => show(occurrences)}>
            {children}
            <Table.Td ta="right">{count}</Table.Td>
        </Table.Tr>
    );
}
