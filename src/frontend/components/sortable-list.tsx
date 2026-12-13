import { Center, Group, Table } from "@mantine/core";
import { useListState } from "@mantine/hooks";
import { DotsSixVerticalIcon } from "@phosphor-icons/react";
import {
    closestCenter,
    DndContext,
    type DragEndEvent,
    PointerSensor,
    useSensor,
    useSensors
} from "@dnd-kit/core";
import {
    restrictToParentElement,
    restrictToVerticalAxis
} from "@dnd-kit/modifiers";
import {
    SortableContext,
    useSortable,
    verticalListSortingStrategy
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { type CSSProperties, type ReactNode, useEffect } from "react";
import { IconSize } from "../lib/style-constants";
import styles from "../lib/styles.module.css";
import { ItemTable } from "./item-row";
import { ReorderBar } from "./reorder-bar";
import { stopReordering } from "../lib/reordering";

interface SortableListProps {
    /** The order it starts from. */
    ids: string[];
    /** A row's content, beside its drag handle. */
    renderRow: (id: string) => ReactNode;
    onSave: (order: string[]) => void;
}

/** The list being dragged into a new order, kept here until it is saved. */
export function SortableList(props: SortableListProps): ReactNode {
    const { ids, renderRow, onSave } = props;
    const [draft, handlers] = useListState(ids);
    const sensors = useSensors(
        // A few pixels before a press becomes a drag.
        useSensor(PointerSensor, { activationConstraint: { distance: 4 } })
    );
    // Leaving the page drops the draft.
    useEffect(() => stopReordering, []);

    const isChanged = draft.some((id, i) => id !== ids[i]);

    const onDragEnd = (event: DragEndEvent) => {
        const { active, over } = event;
        if (!over || active.id === over.id) return;
        handlers.reorder({
            from: draft.indexOf(String(active.id)),
            to: draft.indexOf(String(over.id))
        });
    };

    return (
        <>
            <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                modifiers={[restrictToVerticalAxis, restrictToParentElement]}
                onDragEnd={onDragEnd}
            >
                <SortableContext
                    items={draft}
                    strategy={verticalListSortingStrategy}
                >
                    <ItemTable>
                        {draft.map((id) => (
                            <SortableRow key={id} id={id}>
                                {renderRow(id)}
                            </SortableRow>
                        ))}
                    </ItemTable>
                </SortableContext>
            </DndContext>
            <ReorderBar
                isChanged={isChanged}
                onCancel={stopReordering}
                onSave={() => {
                    onSave(draft);
                    stopReordering();
                }}
            />
        </>
    );
}

interface SortableRowProps {
    id: string;
    children: ReactNode;
}

/** Dragged anywhere, and nothing else. */
function SortableRow(props: SortableRowProps): ReactNode {
    const { id, children } = props;
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging
    } = useSortable({ id });
    const style: CSSProperties = {
        transform: CSS.Translate.toString(transform),
        transition,
        cursor: isDragging ? "grabbing" : "grab",
        position: "relative",
        zIndex: isDragging ? 1 : undefined,
        // Pointer drags only; the page would otherwise scroll under a touch.
        touchAction: "none"
    };
    return (
        <Table.Tr
            ref={setNodeRef}
            style={style}
            bg={isDragging ? "var(--mantine-color-body)" : undefined}
            {...attributes}
            {...listeners}
        >
            <Table.Td>
                {/* The row takes the drag, so a thumbnail's hover never opens under it. */}
                <Group wrap="nowrap" style={{ pointerEvents: "none" }}>
                    {children}
                    <Center className={styles.noShrink}>
                        <DotsSixVerticalIcon size={IconSize.MEDIUM} />
                    </Center>
                </Group>
            </Table.Td>
        </Table.Tr>
    );
}
