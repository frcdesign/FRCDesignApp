import { Menu } from "@mantine/core";
import {
    ArrowRightIcon,
    ArrowsDownUpIcon,
    EyeIcon,
    EyeSlashIcon,
    TrashIcon
} from "@phosphor-icons/react";
import { openDeleteConfirm } from "../../../components/alerts";
import { IconSize, StatusColor } from "../../../lib/style-constants";
import { useNavigate } from "@tanstack/react-router";
import { PropsWithChildren, ReactNode } from "react";
import { GroupOut } from "@backend/features/library/contract";
import { ChangeOrderItems } from "../../../components/change-order";
import { AdminMenuSection, MenuSection } from "../../../components/app-menu";
import { ReloadThumbnailMenuItem } from "./reload-thumbnail-item";
import { UpdateReferencesMenuItem } from "./update-references-item";
import { CardTitle, ItemRow } from "../../../components/item-row";
import { OpenDocumentItems } from "../../../components/open-document-items";
import { AddGroupItem } from "./add-group-menu";
import { GroupChangesBadge } from "./changes-badges";
import { CardThumbnail } from "../../thumbnails/components/thumbnail";
import { GroupStatusBadge } from "../../build-status/components/build-status";
import {
    useBuildStatusQuery,
    useSetVisibilityMutation
} from "../../build-status/queries";
import {
    useDeleteGroupMutation,
    useLibraryQuery,
    useSetGroupOrderMutation
} from "../queries";
import { useIsHome, useLibraryId } from "../../../lib/library";
import { SortableListId, startReordering } from "../../../lib/reordering";
import { m } from "../../../paraglide/messages";

interface GroupCardProps extends PropsWithChildren {
    group: GroupOut;
}

export function GroupCard(props: GroupCardProps): ReactNode {
    const { group } = props;
    const navigate = useNavigate();
    const libraryId = useLibraryId();
    return (
        <ItemRow
            onClick={() => {
                void navigate({
                    to: "/app/library/$libraryId/groups/$groupId",
                    params: { libraryId, groupId: group.id }
                });
            }}
            left={
                <GroupTitle
                    group={group}
                    badge={
                        <>
                            <GroupStatusBadge
                                groupId={group.id}
                                name={group.name}
                            />
                            <GroupChangesBadge documentId={group.documentId} />
                        </>
                    }
                />
            }
            rightSection={<ArrowRightIcon size={IconSize.SMALL} />}
            moreButton={false}
            menuItems={<GroupMenuItems group={group} />}
        />
    );
}

interface GroupTitleProps {
    group: GroupOut;
    badge?: ReactNode;
}

/** A group's thumbnail and name; alone, its row while the list is being reordered. */
export function GroupTitle(props: GroupTitleProps): ReactNode {
    const { group, badge } = props;
    return (
        <CardTitle
            title={group.name}
            disabled={!group.isLoaded}
            thumbnail={
                <CardThumbnail
                    smallThumbnailUrl={group.smallThumbnailUrl}
                    largeThumbnailUrl={group.largeThumbnailUrl}
                />
            }
            badge={badge}
        />
    );
}

interface GroupMenuItemsProps {
    group: GroupOut;
}

export function GroupMenuItems(props: GroupMenuItemsProps): ReactNode {
    const { group } = props;
    return (
        <>
            <MenuSection label={m.libraryMenuDocument()}>
                <OpenDocumentItems path={group.path} />
            </MenuSection>
            {/* Owns its own section, so a group with no build status leaves no
                Admin label standing over nothing. */}
            <GroupAdminMenuItems group={group} />
        </>
    );
}

interface GroupAdminMenuItemsProps {
    group: GroupOut;
}

function GroupAdminMenuItems({ group }: GroupAdminMenuItemsProps): ReactNode {
    const groupId = group.id;
    const isHome = useIsHome();
    const buildStatusQuery = useBuildStatusQuery();
    const libraryQuery = useLibraryQuery();
    const groupStatus = buildStatusQuery.data?.groups[groupId];
    const groupOrder = libraryQuery.data?.groupOrder ?? [];
    const setGroupOrderMutation = useSetGroupOrderMutation();

    if (!groupStatus) return null;

    return (
        <AdminMenuSection>
            {isHome && (
                <Menu.Item
                    leftSection={<ArrowsDownUpIcon />}
                    onClick={() => startReordering(SortableListId.GROUPS)}
                >
                    {m.libraryReorderGroups()}
                </Menu.Item>
            )}
            {isHome && (
                <ChangeOrderItems
                    id={groupId}
                    order={groupOrder}
                    onOrderChange={(newOrder) =>
                        setGroupOrderMutation.mutate(newOrder)
                    }
                />
            )}
            <ShowAllElementsMenuItem
                insertableOrder={groupStatus.insertableOrder}
            />
            <HideAllElementsMenuItem
                insertableOrder={groupStatus.insertableOrder}
            />
            <ReloadThumbnailMenuItem target={{ groupId }} />
            <UpdateReferencesMenuItem documentId={group.documentId} />
            {isHome && (
                <>
                    <Menu.Divider />
                    <DeleteGroupMenuItem groupId={groupId} name={group.name} />
                    <AddGroupItem />
                </>
            )}
        </AdminMenuSection>
    );
}

interface AllElementsVisibilityProps {
    insertableOrder: string[];
}

function ShowAllElementsMenuItem(props: AllElementsVisibilityProps): ReactNode {
    const status = useBuildStatusQuery().data;
    // Showing a replaced part undoes its replacement, which is done one at a time.
    const mutation = useSetVisibilityMutation(
        props.insertableOrder.filter(
            (id) => !status?.insertables[id]?.replacedById
        )
    );
    return (
        <Menu.Item
            color={StatusColor.INFO}
            leftSection={<EyeIcon />}
            onClick={() => mutation.mutate(true)}
        >
            {m.libraryShowAllElements()}
        </Menu.Item>
    );
}

function HideAllElementsMenuItem(props: AllElementsVisibilityProps): ReactNode {
    const status = useBuildStatusQuery().data;
    // A FeatureScript part can't be hidden.
    const insertableIds = props.insertableOrder.filter(
        (id) => !status?.insertables[id]?.isGenerated
    );
    const mutation = useSetVisibilityMutation(insertableIds);
    if (insertableIds.length === 0) {
        return null;
    }
    return (
        <Menu.Item
            color={StatusColor.ERROR}
            leftSection={<EyeSlashIcon />}
            onClick={() => mutation.mutate(false)}
        >
            {m.libraryHideAllElements()}
        </Menu.Item>
    );
}

interface DeleteGroupMenuItemProps {
    groupId: string;
    name: string;
}

function DeleteGroupMenuItem(props: DeleteGroupMenuItemProps): ReactNode {
    const { groupId, name } = props;
    const mutation = useDeleteGroupMutation(groupId);

    const confirmDelete = () => {
        openDeleteConfirm({
            title: m.libraryDeleteGroupTitle(),
            text: m.libraryDeleteGroupConfirm({ name }),
            confirmLabel: m.libraryDeleteGroupConfirmLabel(),
            onConfirm: () => mutation.mutate()
        });
    };

    return (
        <Menu.Item
            leftSection={<TrashIcon />}
            color={StatusColor.ERROR}
            onClick={confirmDelete}
        >
            {m.libraryDeleteGroup()}
        </Menu.Item>
    );
}
