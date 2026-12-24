import { ActionIcon, Group, Menu, Text } from "@mantine/core";
import {
    CopyIcon,
    PencilSimpleIcon,
    TrashIcon,
    ArrowsDownUpIcon
} from "@phosphor-icons/react";
import { type ReactNode } from "react";
import { StatusColor } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import { DEFAULT_CONFIGURATION_KEY } from "@backend/features/configurations/contract";
import {
    MAX_SAVED_PART_NAME_LENGTH,
    type SavedPart
} from "@backend/features/saved-parts/contract";
import { InsertableOut } from "@backend/features/library/contract";
import { UseSource } from "@backend/features/analytics/usage";
import { openInsertMenuFromRow } from "../../insert/open-insert-menu";
import { useQuickInsert } from "../../insert/quick-insert";
import {
    CardTitle,
    ItemRow,
    type RowMatch
} from "../../../components/item-row";
import { PartNumber } from "../../../components/part-number";
import { OpenDocumentItems } from "../../../components/open-document-items";
import { QuickInsertButton } from "../../insert/components/quick-insert-button";
import { ConfigurationHoverCard } from "../../insert/components/configuration-hover-card";
import { CardThumbnail } from "../../thumbnails/components/thumbnail";
import { useIsAssemblyInPartStudio } from "../../insert/insert-hooks";
import { ChangeOrderItems } from "../../../components/change-order";
import { MenuSection } from "../../../components/app-menu";
import { EditableName } from "../../../components/editable-name";
import { openCannotDeriveAssemblyAlert } from "../../../components/alerts";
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

interface ReplacedByProps {
    /** The replacement's. */
    name: string;
    savedPart: SavedPart;
}

/** In place of the part's name, beside the part number to look for in its replacement. */
function ReplacedBy(props: ReplacedByProps): ReactNode {
    const { name, savedPart } = props;
    const record = savedPart.record;
    return (
        <Group gap={4} miw={0} wrap="nowrap" fz="xs" lh="xs">
            <Text truncate inherit miw={0} c={StatusColor.WARNING}>
                {m.savedPartsReplacedBy({ name })}
            </Text>
            {record?.partNumber && (
                <PartNumber partNumber={record.partNumber} url={record.url}>
                    {record.partNumber}
                </PartNumber>
            )}
        </Group>
    );
}

interface SavedPartCardProps {
    insertable: InsertableOut;
    /** What the element was replaced with, which the row opens to be configured again. */
    replacement?: InsertableOut;
    savedPart: SavedPart;
    searchHit?: SearchHit;
    /** The list's order, which the move items change. */
    order: string[];
    onOrderChange: (order: string[]) => void;
    onReorder: () => void;
}

export function SavedPartCard(props: SavedPartCardProps): ReactNode {
    const { insertable, replacement, savedPart, searchHit } = props;

    const isAssemblyInPartStudio = useIsAssemblyInPartStudio(
        (replacement ?? insertable).elementType
    );
    const isRenaming = useSavedPartsEditing(
        (state) => state.renamingId === savedPart.id
    );
    const updateMutation = useUpdateSavedPartMutation();
    const quickInsert = useQuickInsert({
        insertable,
        selection: savedPart.selection,
        isSaved: true,
        source: UseSource.SAVED
    });
    const deleteMutation = useDeleteSavedPartMutation();

    const thumbnail = (
        <SavedPartThumbnail insertable={insertable} savedPart={savedPart} />
    );
    const left = (
        <Group gap="sm" flex={1} miw={0} wrap="nowrap">
            {thumbnail}
            <EditableName
                name={savedPart.name}
                isEditing={isRenaming}
                onEditingChange={(isEditing) =>
                    useSavedPartsEditing.setState({
                        renamingId: isEditing ? savedPart.id : undefined
                    })
                }
                onRename={(name) =>
                    updateMutation.mutate({ savedPartId: savedPart.id, name })
                }
                maxLength={MAX_SAVED_PART_NAME_LENGTH}
            >
                <CardTitle
                    disabled={isAssemblyInPartStudio}
                    title={savedPart.name}
                    badge={
                        <ConfigurationHoverCard
                            insertable={insertable}
                            selection={savedPart.selection}
                        />
                    }
                    subtitle={
                        replacement && (
                            <ReplacedBy
                                name={replacement.name}
                                savedPart={savedPart}
                            />
                        )
                    }
                    match={toRowMatch(insertable, savedPart, searchHit)}
                />
            </EditableName>
        </Group>
    );

    return (
        <ItemRow
            onClick={(event) => {
                if (isRenaming) return;
                if (isAssemblyInPartStudio) {
                    openCannotDeriveAssemblyAlert();
                    return;
                }
                openInsertMenuFromRow({
                    event,
                    // A replaced part is configured again before it's used
                    quickInsert: replacement ? undefined : quickInsert,
                    ...(replacement
                        ? { insertable: replacement }
                        : {
                              insertable,
                              initialSelection: savedPart.selection,
                              configurationKey: savedPart.configurationKey
                          }),
                    savedPartId: savedPart.id,
                    source: UseSource.SAVED
                });
            }}
            left={left}
            actions={
                <Group gap={4} wrap="nowrap">
                    {!replacement && (
                        <QuickInsertButton
                            insertable={insertable}
                            selection={savedPart.selection}
                            isSaved
                            source={UseSource.SAVED}
                        />
                    )}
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

interface SavedPartTitleProps {
    insertable: InsertableOut;
    savedPart: SavedPart;
}

/** A saved part's row while the list is being reordered. */
export function SavedPartTitle(props: SavedPartTitleProps): ReactNode {
    const { insertable, savedPart } = props;
    return (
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
    );
}
