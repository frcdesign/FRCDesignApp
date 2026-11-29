import { Group, Table } from "@mantine/core";
import { CaretDownIcon, CaretUpIcon } from "@phosphor-icons/react";
import { type ReactNode } from "react";
import { IconSize } from "../../lib/style-constants";
import { type SortState } from "./table-sort";

export interface SortableColumn<Column extends string> {
    label: string;
    column: Column;
    align?: "right";
    /** Left off the column that absorbs the leftover width. */
    width?: number;
}

interface SortableThProps<
    Column extends string
> extends SortableColumn<Column> {
    sort: SortState<Column>;
    onToggle: (column: Column) => void;
}

/** A heading that sorts its table by its column when clicked. */
export function SortableTh<Column extends string>({
    label,
    column,
    sort,
    onToggle,
    align,
    width
}: SortableThProps<Column>): ReactNode {
    const active = sort.column === column;
    const Caret = sort.descending ? CaretDownIcon : CaretUpIcon;

    return (
        <Table.Th
            w={width}
            ta={align}
            onClick={() => onToggle(column)}
            style={{ cursor: "pointer", userSelect: "none" }}
        >
            <Group gap={4} justify={align === "right" ? "flex-end" : undefined}>
                {label}
                {/* Reserved even when inactive, so the header never reflows. */}
                <Caret
                    size={IconSize.TINY}
                    opacity={active ? 1 : 0}
                    weight="bold"
                />
            </Group>
        </Table.Th>
    );
}
