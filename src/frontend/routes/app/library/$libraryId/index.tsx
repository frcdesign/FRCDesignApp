import { createFileRoute, Outlet } from "@tanstack/react-router";
import { AppSection, AppSections } from "../../../../components/app-section";
import { AppTitle } from "../../../../components/app-title";
import { LibraryStatusBadge } from "../../../../components/library-status-badge";
import { BooksIcon, MagnifyingGlassIcon } from "@phosphor-icons/react";
import { IconSize, PrimaryColor } from "../../../../lib/style-constants";
import { ReactNode, useState } from "react";
import {
    GroupCard,
    GroupTitle
} from "../../../../features/library/components/group-card";
import { SortableList } from "../../../../components/sortable-list";
import { SortableListId, useIsReordering } from "../../../../lib/reordering";
import { ItemTable } from "../../../../components/item-row";
import { m } from "../../../../paraglide/messages";
import { SavedIcon } from "../../../../features/saved-parts/components/save-button";
import { AppIcon } from "../../../../components/app-icon";
import { SearchResults } from "../../../../features/search/components/search-results";
import { UseSource } from "@backend/features/analytics/usage";
import {
    SectionNotice,
    SectionLoading,
    SectionError
} from "../../../../components/app-notice";
import { RequireAccessLevel } from "../../../../features/auth/components/require-access";
import { AddGroupButton } from "../../../../features/library/components/add-group-menu";
import { SavedPartsList } from "../../../../features/saved-parts/components/saved-parts-list";
import { RecentsList } from "../../../../features/recents/components/recents-list";
import { RecentIcon } from "../../../../features/recents/components/recent-icon";
import { useNeedsSignIn } from "../../../../features/auth/access-level";
import {
    useLibraryQuery,
    useSetGroupOrderMutation
} from "../../../../features/library/queries";
import { getLibraryName, useLibraryId } from "../../../../lib/library";
import { getLibraryIcon } from "../../../../lib/tabs";
import { useCadHost } from "../../../../lib/cad-host";
import { getCadName } from "../../../../features/cad/names";
import {
    SectionId,
    setSectionOpened,
    updateUiState,
    useSectionOpened,
    useUiState
} from "../../../../lib/ui-state";
import { useVendorFilters } from "../../../../features/settings/vendor-filters";

export const Route = createFileRoute("/app/library/$libraryId/")({
    component: HomeList,
    // Back in the library itself, which is where entry should resume.
    onEnter: () => {
        updateUiState({ groupId: undefined });
    }
});

/** One accordion section: what it shows, and where its open state lives. */
interface Section {
    value: string;
    /** Names the section, and titles it where `title` is left out. */
    name: string;
    icon: ReactNode;
    /** A title of its own, for a section whose header carries more than a name. */
    title?: ReactNode;
    panel: ReactNode;
    opened: boolean;
    setOpened: (opened: boolean) => void;
}

/** The sections the home list shows, in the order they are stacked. */
function useHomeSections(): Section[] {
    const isSavedOpen = useSectionOpened(SectionId.SAVED);
    const isRecentsOpen = useSectionOpened(SectionId.RECENTS);
    const isLibraryOpen = useSectionOpened(SectionId.LIBRARY);
    const searchQuery = useUiState((state) => state.searchQuery);
    // Not persisted: search results open on every visit, unlike the library.
    const [isSearchOpen, setIsSearchOpen] = useState(true);
    const libraryId = useLibraryId();
    const vendorFilters = useVendorFilters();
    const needsSignIn = useNeedsSignIn();

    const saved: Section = {
        value: "saved",
        name: m.savedPartsSection(),
        icon: <SavedIcon size={IconSize.MEDIUM} />,
        panel: <SavedPartsList />,
        opened: isSavedOpen,
        setOpened: (opened) => setSectionOpened(SectionId.SAVED, opened)
    };

    const recents: Section = {
        value: "recents",
        name: m.librarySectionRecents(),
        icon: <RecentIcon size={IconSize.MEDIUM} />,
        panel: <RecentsList />,
        opened: isRecentsOpen,
        setOpened: (opened) => setSectionOpened(SectionId.RECENTS, opened)
    };

    const search: Section = {
        value: "search",
        name: m.librarySectionSearch(),
        icon: (
            <MagnifyingGlassIcon
                size={IconSize.MEDIUM}
                color={PrimaryColor.FILLED}
            />
        ),
        panel: (
            <SearchResults
                query={searchQuery}
                filters={{ vendors: vendorFilters }}
                source={UseSource.SEARCH}
            />
        ),
        opened: isSearchOpen,
        setOpened: setIsSearchOpen
    };

    const library: Section = {
        value: "library",
        name: getLibraryName(libraryId),
        icon: (
            <AppIcon
                icon={getLibraryIcon(libraryId)}
                size={IconSize.MEDIUM}
                color={PrimaryColor.FILLED}
            />
        ),
        title: <LibraryTitle libraryId={libraryId} />,
        panel: <LibraryList />,
        opened: isLibraryOpen,
        setOpened: (opened) => setSectionOpened(SectionId.LIBRARY, opened)
    };

    // The differing `value` remounts the slot when search starts or ends.
    if (searchQuery) {
        return needsSignIn ? [search] : [saved, recents, search];
    }
    // Both are saved to an Onshape account, so signed out they have nothing to show.
    return needsSignIn ? [library] : [saved, recents, library];
}

interface SectionAccordionProps {
    sections: Section[];
}

/** Stacks the sections, each opening and closing on its own. */
function SectionAccordion(props: SectionAccordionProps): ReactNode {
    const { sections } = props;
    const handleChange = (opened: string[]) => {
        for (const section of sections) {
            section.setOpened(opened.includes(section.value));
        }
    };

    return (
        <AppSections
            opened={sections
                .filter((section) => section.opened)
                .map((section) => section.value)}
            onChange={handleChange}
        >
            {sections.map((section) => (
                <AppSection
                    key={section.value}
                    value={section.value}
                    name={section.name}
                    title={section.title}
                    icon={section.icon}
                >
                    {section.panel}
                </AppSection>
            ))}
        </AppSections>
    );
}

function HomeList(): ReactNode {
    const sections = useHomeSections();
    return (
        <>
            <SectionAccordion sections={sections} />
            <Outlet />
        </>
    );
}

/** The library's name, and a badge when it is not simply supported. */
interface LibraryTitleProps {
    libraryId: string;
}

function LibraryTitle(props: LibraryTitleProps): ReactNode {
    const { libraryId } = props;
    return (
        <AppTitle
            title={getLibraryName(libraryId)}
            rightSection={<LibraryStatusBadge libraryId={libraryId} />}
        />
    );
}

function LibraryList() {
    const libraryQuery = useLibraryQuery();
    const isReordering = useIsReordering(SortableListId.GROUPS);
    const setGroupOrderMutation = useSetGroupOrderMutation();
    const cadHost = useCadHost();

    if (libraryQuery.isPending) {
        return <SectionLoading title={m.libraryGroupsLoading()} />;
    } else if (libraryQuery.isError) {
        return (
            <SectionError
                title={m.libraryGroupsLoadFailed()}
                error={libraryQuery.error}
            />
        );
    }

    const groups = libraryQuery.data.groups;
    const groupOrder = libraryQuery.data.groupOrder;

    if (groupOrder.length <= 0) {
        return (
            <SectionNotice
                icon={<AppIcon icon={BooksIcon} size={IconSize.SECTION} />}
                title={
                    cadHost
                        ? m.cadLibraryEmpty({ program: getCadName(cadHost) })
                        : m.libraryNoGroups()
                }
                action={
                    <RequireAccessLevel>
                        <AddGroupButton />
                    </RequireAccessLevel>
                }
            />
        );
    }

    if (isReordering) {
        return (
            <SortableList
                ids={groupOrder.filter((groupId) => groups[groupId])}
                renderRow={(groupId) => {
                    const group = groups[groupId];
                    return group && <GroupTitle group={group} />;
                }}
                onSave={(order) =>
                    setGroupOrderMutation.mutate([
                        ...order,
                        ...groupOrder.filter((groupId) => !groups[groupId])
                    ])
                }
            />
        );
    }

    return (
        <ItemTable>
            {groupOrder.map((groupId) => {
                const group = groups[groupId];
                if (!group) {
                    return null;
                }
                return <GroupCard key={group.id} group={group} />;
            })}
        </ItemTable>
    );
}
