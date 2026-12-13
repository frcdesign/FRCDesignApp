import { ActionIcon, Center, Group, Menu, Table } from "@mantine/core";
import {
    CopyIcon,
    DotsSixVerticalIcon,
    PencilSimpleIcon,
    TrashIcon,
    ArrowsDownUpIcon
} from "@phosphor-icons/react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { type CSSProperties, type ReactNode } from "react";
import { m } from "../../../paraglide/messages";
import { DEFAULT_CONFIGURATION_KEY } from "@backend/features/configurations/contract";
import {
    MAX_SAVED_PART_NAME_LENGTH,
    type SavedPart
} from "@backend/features/saved-parts/contract";
import { InsertableOut } from "@backend/features/library/contract";
import { UseSource } from "@backend/features/analytics/usage";
import { openInsertMenu } from "../../insert/open-insert-menu";
import {
    CardTitle,
    ItemRow,
    type RowMatch
} from "../../../components/item-row";
import { OpenDocumentItems } from "../../../components/open-document-items";
import { QuickInsertButton } from "../../insert/components/quick-insert-button";
import { ConfigurationHoverCard } from "../../insert/components/configuration-hover-card";
import { CardThumbnail } from "../../thumbnails/components/thumbnail";
import { useIsAssemblyInPartStudio } from "../../insert/insert-hooks";
import { ChangeOrderItems } from "../../../components/change-order";
import { MenuSection } from "../../../components/app-menu";
import { InlineRenameInput } from "../../../components/inline-rename";
import { openCannotDeriveAssemblyAlert } from "../../../components/alerts";
import { IconSize } from "../../../lib/style-constants";
import styles from "../../../lib/styles.module.css";
import { SearchHit } from "../../search/search";
import {
    useDeleteSavedPartMutation,
    useDuplicateSavedPart,
    useUpdateSavedPartMutation
} from "../queries";
import { useSavedPartsEditing } from "../editing";
import { SavedIcon } from "./save-button";

interface SavedPartThumbnailProps {
    insertable: InsertableOut;
    savedPart: SavedPart;
}

function SavedPartThumbnail(props: SavedPartThumbnailProps): ReactNode {
    const { insertable, savedPart } = props;
    return (
        <CardThumbnail
            smallThumbnailUrl={insertable.smallThumbnailUrl}
            largeThumbnailUrl={insertable.largeThumbnailUrl}
            target={{
                elementId: insertable.elementId,
                microversionId: insertable.microversionId,
                configurationKey:
                    savedPart.configurationKey ?? DEFAULT_CONFIGURATION_KEY,
                isGenerated: insertable.isGenerated,
                renderSource: {
                    insertableId: insertable.id,
                    selection: savedPart.selection ?? {},
                    isGenerated: insertable.isGenerated
                }
            }}
        />
    );
}

/** Its configuration's part, or the element's name once the saved part is renamed. */
function toRowMatch(
    insertable: InsertableOut,
    savedPart: SavedPart,
    searchHit: SearchHit | undefined
): RowMatch {
    return {
        positions: searchHit?.positions ?? [],
        partNumberPositions: searchHit?.partNumberPositions,
        partNumber: savedPart.record?.partNumber,
        partName: savedPart.record?.name ?? insertable.name,
        url: savedPart.record?.url
    };
}

interface SavedPartCardProps {
    insertable: InsertableOut;
    savedPart: SavedPart;
    searchHit?: SearchHit;
    /** The list's order, which the move items change. */
    order: string[];
    onOrderChange: (order: string[]) => void;
    onReorder: () => void;
}

export function SavedPartCard(props: SavedPartCardProps): ReactNode {
    const { insertable, savedPart, searchHit } = props;

    const isAssemblyInPartStudio = useIsAssemblyInPartStudio(
        insertable.elementType
    );
    const isRenaming = useSavedPartsEditing(
        (state) => state.renamingId === savedPart.id
    );
    const updateMutation = useUpdateSavedPartMutation();
    const deleteMutation = useDeleteSavedPartMutation();

    const thumbnail = (
        <SavedPartThumbnail insertable={insertable} savedPart={savedPart} />
    );
    const left = isRenaming ? (
        <Group gap="sm" flex={1} miw={0} wrap="nowrap">
            {thumbnail}
            <InlineRenameInput
                value={savedPart.name}
                maxLength={MAX_SAVED_PART_NAME_LENGTH}
                onRename={(name) =>
                    updateMutation.mutate({ savedPartId: savedPart.id, name })
                }
                onDone={() =>
                    useSavedPartsEditing.setState({ renamingId: undefined })
                }
            />
        </Group>
    ) : (
        <CardTitle
            disabled={isAssemblyInPartStudio}
            title={savedPart.name}
            badge={
                <ConfigurationHoverCard
                    insertable={insertable}
                    selection={savedPart.selection}
                />
            }
            thumbnail={thumbnail}
            match={toRowMatch(insertable, savedPart, searchHit)}
        />
    );

    return (
        <ItemRow
            onClick={() => {
                if (isRenaming) return;
                if (isAssemblyInPartStudio) {
                    openCannotDeriveAssemblyAlert();
                    return;
                }
                openInsertMenu({
                    insertable,
                    initialSelection: savedPart.selection,
                    configurationKey: savedPart.configurationKey,
                    savedPartId: savedPart.id,
                    source: UseSource.SAVED
                });
            }}
            left={left}
            actions={
                <Group gap={4} wrap="nowrap">
                    <QuickInsertButton
                        insertable={insertable}
                        selection={savedPart.selection}
                        isSaved
                        source={UseSource.SAVED}
                    />
                    {/* On a saved part, the bookmark is that one save: clicking it deletes. */}
                    <ActionIcon
                        title={m.savedPartsDelete()}
                        onClick={(event) => {
                            event.stopPropagation();
                            deleteMutation.mutate({ savedPart, insertable });
                        }}
                    >
                        <SavedIcon />
                    </ActionIcon>
                </Group>
            }
            menuItems={<SavedPartMenuItems {...props} />}
        />
    );
}

function SavedPartMenuItems(props: SavedPartCardProps): ReactNode {
    const { insertable, savedPart, order, onOrderChange, onReorder } = props;
    const duplicate = useDuplicateSavedPart();
    const deleteMutation = useDeleteSavedPartMutation();

    return (
        <>
            <MenuSection label={m.libraryMenuSaved()}>
                <Menu.Item
                    leftSection={<PencilSimpleIcon />}
                    onClick={() =>
                        useSavedPartsEditing.setState({
                            renamingId: savedPart.id
                        })
                    }
                >
                    {m.savedPartsRename()}
                </Menu.Item>
                <Menu.Item
                    leftSection={<CopyIcon />}
                    onClick={() => duplicate(savedPart, insertable)}
                >
                    {m.savedPartsDuplicate()}
                </Menu.Item>
                <Menu.Item
                    leftSection={<ArrowsDownUpIcon />}
                    onClick={onReorder}
                >
                    {m.savedPartsReorder()}
                </Menu.Item>
                <ChangeOrderItems
                    id={savedPart.id}
                    order={order}
                    onOrderChange={onOrderChange}
                />
                <Menu.Item
                    leftSection={<TrashIcon />}
                    color="red"
                    onClick={() =>
                        deleteMutation.mutate({ savedPart, insertable })
                    }
                >
                    {m.savedPartsDelete()}
                </Menu.Item>
            </MenuSection>
            <MenuSection label={m.libraryMenuDocument()}>
                <OpenDocumentItems
                    path={insertable.path}
                    selection={savedPart.selection}
                />
            </MenuSection>
        </>
    );
}

interface SortableSavedPartRowProps {
    insertable: InsertableOut;
    savedPart: SavedPart;
}

/** A row while the list is being reordered: dragged anywhere, and nothing else. */
export function SortableSavedPartRow(
    props: SortableSavedPartRowProps
): ReactNode {
    const { insertable, savedPart } = props;
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging
    } = useSortable({ id: savedPart.id });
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
                <Group wrap="nowrap">
                    <CardTitle
                        title={savedPart.name}
                        thumbnail={
                            <SavedPartThumbnail
                                insertable={insertable}
                                savedPart={savedPart}
                            />
                        }
                        match={toRowMatch(insertable, savedPart, undefined)}
                    />
                    <Center className={styles.noShrink}>
                        <DotsSixVerticalIcon size={IconSize.MEDIUM} />
                    </Center>
                </Group>
            </Table.Td>
        </Table.Tr>
    );
}
