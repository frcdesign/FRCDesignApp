import { useShowHidden } from "../../../../../features/auth/access-level";
import { AppTitle } from "../../../../../components/app-title";
import {
    createFileRoute,
    Outlet,
    useNavigate,
    useParams
} from "@tanstack/react-router";
import { Box, Button, Group } from "@mantine/core";
import {
    ArrowLeftIcon,
    ArrowUUpLeftIcon,
    EyeSlashIcon
} from "@phosphor-icons/react";
import { AppIcon } from "../../../../../components/app-icon";
import { StatusIcon } from "../../../../../components/status-icon";
import { Status } from "../../../../../lib/status";
import { IconSize } from "../../../../../lib/style-constants";
import { ReactNode } from "react";
import { SearchResults } from "../../../../../features/search/components/search-results";
import { UseSource } from "@backend/features/analytics/usage";
import { GroupOut, Insertables } from "@backend/features/library/contract";
import { filterInsertables } from "../../../../../features/search/filter";
import { GroupMenuItems } from "../../../../../features/library/components/group-card";
import { InsertableCard } from "../../../../../features/library/components/insertable-card";
import { FolderSections } from "../../../../../features/library/components/folder-sections";
import { sectionsByFolder } from "../../../../../features/library/folders";
import { ItemTable } from "../../../../../components/item-row";
import { AppContextMenu, MenuButton } from "../../../../../components/app-menu";
import { SearchCallout } from "../../../../../features/search/components/search-errors";
import {
    SectionNotice,
    SectionLoading,
    SectionError,
    PageNotice,
    ErrorIcon
} from "../../../../../components/app-notice";
import { ClearFiltersButton } from "../../../../../features/settings/components/vendor-filters";
import { useVendorFilters } from "../../../../../features/settings/vendor-filters";
import {
    useIsGroupLoading,
    useLibraryQuery
} from "../../../../../features/library/queries";
import { m } from "../../../../../paraglide/messages";
import { useLibraryId } from "../../../../../lib/library";
import { updateUiState, useUiState } from "../../../../../lib/ui-state";
import styles from "../../../../../lib/styles.module.css";

export const Route = createFileRoute("/app/library/$libraryId/groups/$groupId")(
    {
        component: GroupList,
        onEnter: (match) => {
            updateUiState({ groupId: match.params.groupId });
        }
    }
);

function GroupList(): ReactNode {
    const navigate = useNavigate();
    const libraryQuery = useLibraryQuery();
    const libraryId = useLibraryId();
    const { groupId } = useParams({
        from: "/app/library/$libraryId/groups/$groupId"
    });

    const searchQuery = useUiState((state) => state.searchQuery);
    const vendorFilters = useVendorFilters();

    if (libraryQuery.isPending) {
        return <SectionLoading title={m.groupPageLoading()} />;
    } else if (libraryQuery.isError) {
        return (
            <SectionError
                title={m.groupPageLoadFailed()}
                error={libraryQuery.error}
            />
        );
    }
    const groups = libraryQuery.data.groups;
    const insertables = libraryQuery.data.insertables;

    const group = groups[groupId];

    if (!group) {
        return (
            <PageNotice
                icon={<ErrorIcon />}
                title={m.groupPageNotFound()}
                justifyUp
                action={
                    <Button
                        leftSection={<ArrowUUpLeftIcon size={IconSize.SMALL} />}
                        onClick={() => {
                            void navigate({
                                to: "/app/library/$libraryId",
                                params: { libraryId }
                            });
                        }}
                    >
                        {m.groupPageGoBack()}
                    </Button>
                }
            />
        );
    }

    let content: ReactNode;
    if (searchQuery) {
        content = (
            <SearchResults
                query={searchQuery}
                filters={{
                    vendors: vendorFilters,
                    groupId: group.id
                }}
                source={UseSource.GROUP_SEARCH}
            />
        );
    } else {
        content = <GroupListContent group={group} insertables={insertables} />;
    }

    return (
        <>
            <GroupHeaderRow group={group} />
            {/* The group's own scroll container, so the header above it stays
                put and the page never scrolls on its behalf. It takes the room
                its list wants and no more, capped at what the main region has
                left — which is what `min-height` allows it to shrink to. */}
            <Box
                className={styles.dividerBottom}
                mih={0}
                style={{ overflowY: "auto" }}
            >
                {content}
                <Outlet />
            </Box>
        </>
    );
}

interface GroupHeaderRowProps {
    group: GroupOut;
}

function GroupHeaderRow(props: GroupHeaderRowProps): ReactNode {
    const { group } = props;
    const navigate = useNavigate();
    const libraryId = useLibraryId();
    const menuItems = <GroupMenuItems group={group} />;

    const header = (
        <Box
            // The same header the library's sections draw, divider and all.
            className={`interactive ${styles.sectionHeader} ${styles.dividerBottom}`}
            onClick={() =>
                void navigate({
                    to: "/app/library/$libraryId",
                    params: { libraryId }
                })
            }
            px="md"
            display="flex"
        >
            <Group justify="space-between" flex={1}>
                <AppTitle
                    icon={<ArrowLeftIcon size={IconSize.MEDIUM} />}
                    title={group.name}
                />
                <MenuButton>{menuItems}</MenuButton>
            </Group>
        </Box>
    );

    return <AppContextMenu menuItems={menuItems}>{header}</AppContextMenu>;
}

interface GroupListCardsProps {
    group: GroupOut;
    insertables: Insertables;
}

function GroupListContent(props: GroupListCardsProps): ReactNode {
    const { group, insertables } = props;

    const showHidden = useShowHidden();
    const vendorFilters = useVendorFilters();
    const isLoading = useIsGroupLoading(group.id);

    const groupInsertables = group.insertableOrder
        .map((insertableId) => insertables[insertableId])
        .filter((insertable) => !!insertable);

    if (groupInsertables.length === 0) {
        if (isLoading) {
            return <SectionLoading title={m.groupPageLoadingDocument()} />;
        }
        return group.isLoaded ? (
            <SectionNotice
                icon={<AppIcon icon={EyeSlashIcon} size={IconSize.SECTION} />}
                title={m.groupPageNoVisibleElements()}
            />
        ) : (
            <SectionNotice
                icon={<ErrorIcon />}
                title={m.groupPageDocumentFailed()}
                description={m.groupPageDocumentFailedHelp()}
            />
        );
    }

    const result = filterInsertables(groupInsertables, {
        vendors: vendorFilters,
        visibleOnly: !showHidden
    });

    if (result.insertables.length === 0) {
        return (
            <SectionNotice
                icon={
                    <StatusIcon
                        status={Status.WARNING}
                        size={IconSize.SECTION}
                        raised={false}
                    />
                }
                title={m.groupPageFilteredOut()}
                action={<ClearFiltersButton />}
            />
        );
    }

    // Only a group shown by folder names any.
    const sections = sectionsByFolder(result.insertables);
    const content = sections.some((section) => section.folder) ? (
        <FolderSections sections={sections} />
    ) : (
        <ItemTable>
            {result.insertables.map((insertable) => (
                <InsertableCard key={insertable.id} insertable={insertable} />
            ))}
        </ItemTable>
    );

    return (
        <>
            <SearchCallout objectLabel="element" filtered={result.filtered} />
            {content}
        </>
    );
}
