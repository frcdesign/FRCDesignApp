import { createFileRoute, Outlet } from "@tanstack/react-router";
import { AppSection, AppSections } from "../../../../components/app-section";
import { AppTitle } from "../../../../components/app-title";
import { LibraryStatusBadge } from "../../../../components/library-status-badge";
import { BooksIcon, MagnifyingGlassIcon } from "@phosphor-icons/react";
import { IconSize, PrimaryColor } from "../../../../lib/style-constants";
import { ReactNode, useState } from "react";
import { GroupCard } from "../../../../features/library/components/group-card";
import { ItemTable } from "../../../../components/item-row";
import { FavoriteIcon } from "../../../../features/favorites/components/favorite-button";
import { SearchResults } from "../../../../features/search/components/search-results";
import { UseSource } from "@backend/features/analytics/usage";
import {
    SectionNotice,
    SectionLoading,
    SectionError
} from "../../../../components/app-notice";
import { RequireAccessLevel } from "../../../../features/auth/components/require-access";
import { AddGroupButton } from "../../../../features/library/components/add-group-menu";
import { FavoritesList } from "../../../../features/favorites/components/favorites-list";
import { RecentsList } from "../../../../features/recents/components/recents-list";
import { RecentIcon } from "../../../../features/recents/components/recent-icon";
import { useNeedsSignIn } from "../../../../features/auth/access-level";
import { useLibraryQuery } from "../../../../features/library/queries";
import { getLibraryName, useLibraryId } from "../../../../lib/library";
import {
    SectionId,
    setSectionOpened,
    updateUiState,
    useSectionOpened,
    useUiState
} from "../../../../lib/ui-state";
import { useVendorFilters } from "../../../../features/settings/vendor-filters";
import { EmptyTeamLibrary } from "../../../../features/teams/components/empty-team-library";
import { isTeamLibraryId } from "@backend/features/library/library-id";
import { m } from "../../../../paraglide/messages";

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
    const isFavoritesOpen = useSectionOpened(SectionId.FAVORITES);
    const isRecentsOpen = useSectionOpened(SectionId.RECENTS);
    const isLibraryOpen = useSectionOpened(SectionId.LIBRARY);
    const searchQuery = useUiState((state) => state.searchQuery);
    // Not persisted: search results open on every visit, unlike the library.
    const [isSearchOpen, setIsSearchOpen] = useState(true);
    const libraryId = useLibraryId();
    const vendorFilters = useVendorFilters();
    const needsSignIn = useNeedsSignIn();

    const favorites: Section = {
        value: "favorites",
        name: "Favorites",
        icon: <FavoriteIcon size={IconSize.MEDIUM} />,
        panel: <FavoritesList />,
        opened: isFavoritesOpen,
        setOpened: (opened) => setSectionOpened(SectionId.FAVORITES, opened)
    };

    const recents: Section = {
        value: "recents",
        name: "Recently Used",
        icon: <RecentIcon size={IconSize.MEDIUM} />,
        panel: <RecentsList />,
        opened: isRecentsOpen,
        setOpened: (opened) => setSectionOpened(SectionId.RECENTS, opened)
    };

    const search: Section = {
        value: "search",
        name: "Search Results",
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
        icon: <BooksIcon size={IconSize.MEDIUM} color={PrimaryColor.FILLED} />,
        title: <LibraryTitle libraryId={libraryId} />,
        panel: <LibraryList />,
        opened: isLibraryOpen,
        setOpened: (opened) => setSectionOpened(SectionId.LIBRARY, opened)
    };

    // The differing `value` remounts the slot when search starts or ends.
    if (searchQuery) {
        return needsSignIn ? [search] : [favorites, recents, search];
    }
    // Both are saved to an Onshape account, so signed out they have nothing to show.
    return needsSignIn ? [library] : [favorites, recents, library];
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
    const libraryId = useLibraryId();

    if (libraryQuery.isPending) {
        return <SectionLoading title={m.libraryLoadingGroups()} />;
    } else if (libraryQuery.isError) {
        return (
            <SectionError
                title={m.libraryLoadGroupsFailed()}
                error={libraryQuery.error}
            />
        );
    }

    const groups = libraryQuery.data.groups;
    const groupOrder = libraryQuery.data.groupOrder;

    if (groupOrder.length <= 0 && isTeamLibraryId(libraryId)) {
        return <EmptyTeamLibrary />;
    }
    if (groupOrder.length <= 0) {
        return (
            <SectionNotice
                title={m.libraryNoGroups()}
                action={
                    <RequireAccessLevel>
                        <AddGroupButton />
                    </RequireAccessLevel>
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
