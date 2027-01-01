import {
    ActionIcon,
    Button,
    Divider,
    Group,
    Input,
    Menu,
    Popover,
    SegmentedControl,
    Stack,
    Text,
    TextInput
} from "@mantine/core";
import {
    CaretDownIcon,
    type Icon,
    MagnifyingGlassIcon
} from "@phosphor-icons/react";
import {
    IconSize,
    NAVBAR_DIVIDER_COLOR,
    NAVBAR_ROW_HEIGHT,
    StatusColor
} from "../lib/style-constants";
import styles from "../lib/styles.module.css";
import navbarStyles from "./app-navbar.module.css";
import {
    PropsWithChildren,
    ReactNode,
    useEffect,
    useRef,
    useState
} from "react";
import { useDebouncedCallback } from "@mantine/hooks";
import { useSelectAllOnFocus } from "../lib/select-all";

import { AppBrand } from "./app-brand";
import { AppIcon } from "./app-icon";
import { NewBadge } from "./new-feature";
import { DotIndicator } from "./dot-indicator";
import { LibraryStatusBadge } from "./library-status-badge";
import { MenuSection } from "./app-menu";
import { NavbarMenu } from "./navbar-menu";
import { CONTROL_WIDTH, useFittingCount } from "./navbar-room";
import { type NavbarAction, useSettingsActions } from "./settings-actions";
import { VendorMenu } from "../features/settings/components/vendor-filters";
import { getUiState, updateUiState, useUiState } from "../lib/ui-state";
import { getLibraryName, useLibraryId } from "../lib/library";
import { useNeedsSignIn } from "../features/auth/access-level";
import { startSignIn } from "../features/auth/sign-in";
import { getVersionsQuery } from "../lib/versions";
import { useCadHost } from "../lib/cad-host";
import { usePagePickerPointer } from "../features/tour/page-picker-pointer";
import { LibraryId } from "@backend/features/library/library-id";
import { LIBRARY_PROGRAM, Program } from "@backend/features/library/program";
import { getLibraryColor, toShade } from "../theme";
import { queryClient } from "../lib/query-client";
import { ContextBar } from "./context-bar";
import { useIsVersionManager } from "../features/version-manager/navigation";
import { useTargetWorkspace } from "../lib/onshape-params";
import {
    useIsAutoAssembly,
    useIsAutoAssemblyNew
} from "../features/auto-assembly/navigation";
import { useIsFeatureScripts } from "../features/featurescripts/navigation";
import { useIsMassAnalysis } from "../features/mass-analysis/navigation";
import {
    useIsFrcShaper,
    useIsFrcShaperNew
} from "../features/frcshaper/navigation";
import {
    useIsAboutAster,
    useIsAboutAsterNew
} from "../features/aster/navigation";
import { FeatureScriptSearchBar } from "../features/featurescripts/components/featurescript-search-bar";
import { type WorkspacePath } from "@backend/features/version-manager/contract";
import {
    type AppTab,
    isLibraryTab,
    isPartnerTab,
    UtilityTab
} from "../lib/app-tab";
import { m } from "../paraglide/messages";
import {
    getTabName,
    getUtilityColor,
    getLibraryIcon,
    getUtilityIcon,
    rememberTab,
    useNavigateToTab
} from "../lib/tabs";
import { useRefreshVersionManagerMutation } from "../features/version-manager/queries";
import { RefreshButton } from "./refresh-button";
import { EnvironmentMenu } from "../features/environments/components/environment-menu";

interface NavbarRowProps extends PropsWithChildren {
    /** The app's, linking out to FRCDesign.org, without. */
    brand?: ReactNode;
    /** Whether a line sets the brand off from what's after it. @default true */
    isDivided?: boolean;
}

/** Stretched so a full-height child's underline lands on the row's border. */
export function NavbarRow(props: NavbarRowProps): ReactNode {
    const { brand = <AppBrand />, isDivided = true, children } = props;
    return (
        <Group
            gap="sm"
            px="sm"
            h={NAVBAR_ROW_HEIGHT}
            align="stretch"
            className={`${styles.frame} ${styles.dividerBottom}`}
        >
            {brand}
            {children && isDivided && (
                // Mantine's own divider all but vanishes on gray.
                <Divider
                    orientation="vertical"
                    my="sm"
                    color={NAVBAR_DIVIDER_COLOR}
                />
            )}
            {children}
        </Group>
    );
}

/** The page picker with the brand and settings, over search and its filters, then the context bar. */
export function AppNavbar(): ReactNode {
    // Search and its filters belong to a library; FeatureScripts has a search
    // of its own there, and the other utilities' pages fill the room.
    const isVersionManager = useIsVersionManager();
    const isAutoAssembly = useIsAutoAssembly();
    const isFeatureScripts = useIsFeatureScripts();
    const isMassAnalysis = useIsMassAnalysis();
    const isFrcShaper = useIsFrcShaper();
    const isAboutAster = useIsAboutAster();
    const isLibrary =
        !isVersionManager &&
        !isAutoAssembly &&
        !isFeatureScripts &&
        !isMassAnalysis &&
        !isFrcShaper &&
        !isAboutAster;
    const workspace = useTargetWorkspace();

    return (
        <Stack gap={0}>
            <NavbarRow>
                {/* The picker's own padding already sets it off from the select */}
                <Group gap={4} miw={0}>
                    <ProgramSelect />
                    <PagePicker />
                </Group>
                <Group gap="xs" className={navbarStyles.end}>
                    <EnvironmentMenu />
                    <SignInButton />
                    {isVersionManager && workspace && (
                        <VersionManagerRefreshButton workspace={workspace} />
                    )}
                    <FittedSettingsControls />
                </Group>
            </NavbarRow>
            {isLibrary && (
                <Group gap="xs" px="sm" h={NAVBAR_ROW_HEIGHT}>
                    <SearchBar />
                    <VendorMenu />
                </Group>
            )}
            {isFeatureScripts && (
                <Group gap="xs" px="sm" h={NAVBAR_ROW_HEIGHT}>
                    <FeatureScriptSearchBar />
                </Group>
            )}
            <ContextBar isLibrary={isLibrary} isAutoAssembly={isAutoAssembly} />
        </Stack>
    );
}

export function SignInButton(): ReactNode {
    const needsSignIn = useNeedsSignIn();
    const cadHost = useCadHost();
    // Otherwise the button flashes on every load for someone signed in.
    if (!needsSignIn || cadHost) return null;

    return (
        <Button variant="outline" size="sm" my="auto" onClick={startSignIn}>
            Sign in
        </Button>
    );
}

/** One of the app's top-level pages, as the page picker lists it. */
interface AppPage {
    tab: AppTab;
    /** The heading the menu lists it under: the libraries, the utilities or the partners. */
    group: string;
    icon: Icon;
    /** The color the page themes the app in, which its icon and badge take. */
    color: string;
    badge?: ReactNode;
    /** Worth pointing out behind the closed menu. */
    isNew?: boolean;
}

function useAppPages(): AppPage[] {
    const isAutoAssemblyNew = useIsAutoAssemblyNew();
    const isFrcShaperNew = useIsFrcShaperNew();
    const isAboutAsterNew = useIsAboutAsterNew();
    const program = useUiState((state) => state.program);
    const cadHost = useCadHost();

    const libraries = programLibraries(program).map((libraryId) => ({
        tab: libraryId,
        group: m.pagePickerLibraries(),
        icon: getLibraryIcon(libraryId),
        color: getLibraryColor(libraryId),
        badge: (
            <LibraryStatusBadge
                libraryId={libraryId}
                color={getLibraryColor(libraryId)}
            />
        )
    }));

    const utility = (tab: UtilityTab, isNew = false): AppPage => ({
        tab,
        group: isPartnerTab(tab)
            ? m.pagePickerPartners()
            : m.pagePickerUtilities(),
        icon: getUtilityIcon(tab),
        color: getUtilityColor(tab),
        badge: isNew ? <NewBadge /> : undefined,
        isNew
    });

    // The utilities all act on Onshape.
    if (cadHost) return libraries;
    return [
        ...libraries,
        // Listed everywhere: a page without what it acts on says what it needs.
        utility(UtilityTab.FEATURESCRIPTS),
        utility(UtilityTab.VERSION_MANAGER),
        utility(UtilityTab.AUTO_ASSEMBLY, isAutoAssemblyNew),
        utility(UtilityTab.MASS_ANALYSIS),
        utility(UtilityTab.ASTER, isAboutAsterNew),
        utility(UtilityTab.FRCSHAPER, isFrcShaperNew)
    ];
}

/** The pages under their headings, each heading where its first page comes. */
function groupPages(pages: AppPage[]): [string, AppPage[]][] {
    const groups = new Map<string, AppPage[]>();
    for (const page of pages) {
        groups.set(page.group, [...(groups.get(page.group) ?? []), page]);
    }
    return [...groups];
}

function programLibraries(program: Program): LibraryId[] {
    return Object.values(LibraryId).filter(
        (libraryId) => LIBRARY_PROGRAM[libraryId] === program
    );
}

/** The tab the app is showing. */
function useCurrentTab(): AppTab {
    const currentLibraryId = useLibraryId();
    const isVersionManager = useIsVersionManager();
    const isAutoAssembly = useIsAutoAssembly();
    const isFeatureScripts = useIsFeatureScripts();
    const isMassAnalysis = useIsMassAnalysis();
    const isFrcShaper = useIsFrcShaper();
    const isAboutAster = useIsAboutAster();

    if (isVersionManager) return UtilityTab.VERSION_MANAGER;
    if (isAutoAssembly) return UtilityTab.AUTO_ASSEMBLY;
    if (isFeatureScripts) return UtilityTab.FEATURESCRIPTS;
    if (isMassAnalysis) return UtilityTab.MASS_ANALYSIS;
    if (isFrcShaper) return UtilityTab.FRCSHAPER;
    if (isAboutAster) return UtilityTab.ASTER;
    return currentLibraryId;
}

/** FRC or FTC: the libraries the page menu lists, and what Auto Assembly builds. */
function ProgramSelect(): ReactNode {
    const program = useUiState((state) => state.program);
    const current = useCurrentTab();
    const navigateToTab = useNavigateToTab();
    const libraryProgram = isLibraryTab(current)
        ? LIBRARY_PROGRAM[current]
        : undefined;

    // A library opened from its url brings its program along.
    useEffect(() => {
        if (libraryProgram) updateUiState({ program: libraryProgram });
    }, [libraryProgram]);

    const selectProgram = (picked: Program) => {
        updateUiState({ program: picked });
        const [library] = programLibraries(picked);
        if (libraryProgram && libraryProgram !== picked && library) {
            updateUiState({ tabId: library });
            navigateToTab(library);
        }
    };

    return (
        <SegmentedControl
            size="xs"
            my="auto"
            className={styles.noShrink}
            value={program}
            onChange={selectProgram}
            data={Object.values(Program)}
        />
    );
}

/** The app's top-level pages, as a dropdown naming the one showing. */
function PagePicker(): ReactNode {
    const pages = useAppPages();
    const current = useCurrentTab();
    const navigateToTab = useNavigateToTab();

    const pointer = usePagePickerPointer();

    const currentPage = pages.find((page) => page.tab === current);

    // Warm the versions on hover, so picking one has nothing left to wait for.
    const prefetchVersions = () => {
        void queryClient.prefetchQuery(getVersionsQuery());
    };

    const selectPage = (tab: AppTab) => {
        rememberTab(tab);
        navigateToTab(tab);
    };

    return (
        <Menu position="bottom-start" onOpen={pointer.close}>
            <Popover
                opened={pointer.isShown}
                position="bottom-start"
                width={240}
                withArrow
                shadow="md"
            >
                <Popover.Target>
                    {/* The dot wraps the target: the menu hands its props to the
                button, and the wrapper is what the row centres. */}
                    <DotIndicator
                        shown={pages.some((page) => page.isNew)}
                        my="auto"
                        miw={0}
                    >
                        <Menu.Target>
                            <Button
                                maw="100%"
                                styles={{
                                    label: {
                                        display: "block",
                                        // Trimmed, a "g" is cut off.
                                        textBoxTrim: "none",
                                        height: "auto",
                                        textOverflow: "ellipsis"
                                    }
                                }}
                                variant="subtle"
                                color={StatusColor.NEUTRAL}
                                px="xs"
                                onMouseEnter={prefetchVersions}
                                leftSection={
                                    currentPage && (
                                        <AppIcon
                                            icon={currentPage.icon}
                                            size={IconSize.MEDIUM}
                                            color={toShade(currentPage.color)}
                                        />
                                    )
                                }
                                rightSection={
                                    <CaretDownIcon size={IconSize.SMALL} />
                                }
                            >
                                {getTabName(current)}
                            </Button>
                        </Menu.Target>
                    </DotIndicator>
                </Popover.Target>
                <Popover.Dropdown>
                    <Stack gap="xs" align="flex-start">
                        <Text>{m.pagePickerPointer()}</Text>
                        <Button size="compact-sm" onClick={pointer.close}>
                            {m.pagePickerPointerClose()}
                        </Button>
                    </Stack>
                </Popover.Dropdown>
            </Popover>
            <Menu.Dropdown>
                {groupPages(pages).map(([group, grouped]) => (
                    <MenuSection key={group} label={group}>
                        {grouped.map((page) => (
                            <Menu.Item
                                key={page.tab}
                                disabled={page.tab === current}
                                leftSection={
                                    <DotIndicator
                                        shown={page.isNew ?? false}
                                        offset={-1}
                                    >
                                        {/* Inline, it sits on a line of text above the label's center */}
                                        <AppIcon
                                            icon={page.icon}
                                            size={IconSize.MEDIUM}
                                            color={toShade(page.color)}
                                            style={{ display: "block" }}
                                        />
                                    </DotIndicator>
                                }
                                onClick={() => selectPage(page.tab)}
                            >
                                <Group gap="xs">
                                    {getTabName(page.tab)}
                                    {page.badge}
                                </Group>
                            </Menu.Item>
                        ))}
                    </MenuSection>
                ))}
            </Menu.Dropdown>
        </Menu>
    );
}

interface SettingsControlsProps {
    /** Off on the feedback page, which is the form itself. @default true */
    hasFeedback?: boolean;
}

/** The theme toggle, the team, feedback and settings, flush: a row of icons, not separate controls. */
export function SettingsControls(props: SettingsControlsProps): ReactNode {
    const actions = useSettingsActions(props.hasFeedback);
    return (
        <Group gap={0}>
            {actions.map((action) => (
                <ControlButton key={action.label} {...action} />
            ))}
        </Group>
    );
}

/** The same, with those that don't fit in a menu. Goes in a group with the `end` class. */
export function FittedSettingsControls(): ReactNode {
    const actions = useSettingsActions();
    const { ref, count } = useFittingCount(actions.length);
    // The menu takes a button's place
    const shown = count < actions.length ? Math.max(count - 1, 0) : count;
    const folded = actions.slice(shown);
    return (
        <Group
            ref={ref}
            gap={0}
            justify="flex-end"
            className={navbarStyles.fitted}
            style={{ flexBasis: actions.length * CONTROL_WIDTH }}
            miw={CONTROL_WIDTH}
        >
            {actions.slice(0, shown).map((action) => (
                <ControlButton key={action.label} {...action} />
            ))}
            {folded.length > 0 && <NavbarMenu groups={[folded]} />}
        </Group>
    );
}

function ControlButton(props: NavbarAction): ReactNode {
    const { label, icon: ControlIcon, onClick } = props;
    return (
        <ActionIcon
            title={label}
            my="auto"
            // Matches the filter button.
            size={CONTROL_WIDTH}
            onClick={onClick}
        >
            <ControlIcon size={IconSize.CONTROL} />
        </ActionIcon>
    );
}

interface VersionManagerRefreshButtonProps {
    workspace: WorkspacePath;
}

/** Reads the linked documents again, past what the server cached of them. */
function VersionManagerRefreshButton(
    props: VersionManagerRefreshButtonProps
): ReactNode {
    const { workspace } = props;
    const refresh = useRefreshVersionManagerMutation(workspace);
    return (
        <RefreshButton
            loading={refresh.isPending}
            onClick={() => refresh.mutate()}
        />
    );
}

const SEARCH_DEBOUNCE_MS = 200;

function SearchBar() {
    const ref = useRef<HTMLInputElement>(null);
    const selectAll = useSelectAllOnFocus();
    const libraryId = useLibraryId();
    // Local state, so a keystroke re-renders only the input.
    const [query, setQuery] = useState(() => getUiState().searchQuery ?? "");
    const runSearch = useDebouncedCallback(
        (value: string) => {
            updateUiState({ searchQuery: value === "" ? undefined : value });
        },
        // Flushed on unmount, so what was typed is what comes back next time.
        { delay: SEARCH_DEBOUNCE_MS, flushOnUnmount: true }
    );

    // `autoFocus` fires before the ref attaches, so onFocus can't select.
    useEffect(() => {
        ref.current?.select();
    }, []);

    const clearButton = query ? (
        <Input.ClearButton
            onClick={() => {
                setQuery("");
                // Nothing to wait out: the list should empty on the click.
                runSearch.cancel();
                updateUiState({ searchQuery: undefined });
            }}
        />
    ) : undefined;

    return (
        <TextInput
            type="search"
            // The panel opens to a library the caller is here to search.
            autoFocus
            flex={1}
            leftSection={<MagnifyingGlassIcon />}
            placeholder={`Search ${getLibraryName(libraryId)}...`}
            ref={ref}
            value={query}
            {...selectAll}
            onChange={(event) => {
                const value = event.currentTarget.value;
                setQuery(value);
                runSearch(value);
            }}
            rightSection={clearButton}
        />
    );
}
