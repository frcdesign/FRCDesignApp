import { Button, Group, Menu, Stack, Tabs } from "@mantine/core";
import { CaretDownIcon } from "@phosphor-icons/react";
import { useIsFetching, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useParams, useRouterState } from "@tanstack/react-router";
import { type ReactNode, useEffect, useRef } from "react";
import { LibraryId } from "@backend/features/library/library-id";
import { getLibraryName } from "../../lib/library";
import { NAVBAR_ROW_HEIGHT } from "../../lib/style-constants";
import { NavbarRow, SettingsControls } from "../../components/app-navbar";
import { RefreshButton } from "../../components/refresh-button";
import { RangeControl } from "./range-control";
import {
    DASHBOARDS,
    DEFAULT_LIBRARY,
    toDashboardKey,
    useDashboards,
    type DashboardKey
} from "./dashboard-nav";
import styles from "../../lib/styles.module.css";

interface DashboardTabsProps {
    current: DashboardKey;
}

export function DashboardNavbar(): ReactNode {
    const pathname = useRouterState({ select: (s) => s.location.pathname });
    const current = toDashboardKey(pathname);
    const { needsLibrary, hasRange } = DASHBOARDS.find(
        (entry) => entry.key === current
    )!;

    return (
        <Stack gap={0}>
            <NavbarRow>
                <DashboardTabs current={current} />
                <Group gap="xs" ml="auto">
                    <DashboardRefreshButton />
                    <SettingsControls />
                </Group>
            </NavbarRow>
            {hasRange && (
                <Group
                    gap="sm"
                    px="sm"
                    h={NAVBAR_ROW_HEIGHT}
                    align="center"
                    className={styles.dividerBottom}
                >
                    {needsLibrary && <LibraryMenu dashboard={current} />}
                    <Group gap="sm" ml="auto">
                        <RangeControl />
                    </Group>
                </Group>
            )}
        </Stack>
    );
}

/** Switches between the dashboards, keeping library and range. */
function DashboardTabs({ current }: DashboardTabsProps): ReactNode {
    const navigate = useNavigate();
    const params = useParams({ strict: false });
    const libraryId = params.libraryId ?? DEFAULT_LIBRARY;
    const dashboards = useDashboards();
    const listRef = useRef<HTMLDivElement>(null);
    // A phone shows one or two at a time
    useEffect(() => {
        listRef.current
            ?.querySelector("[data-active]")
            ?.scrollIntoView?.({ block: "nearest", inline: "center" });
    }, [current]);

    return (
        <Tabs
            value={current}
            onChange={(value) => {
                const target = DASHBOARDS.find((entry) => entry.key === value);
                if (!target) return;
                void navigate({
                    to: target.to,
                    // Harmless on the app dashboard, which ignores it.
                    params: { libraryId }
                });
            }}
            styles={TAB_STYLES}
        >
            <Tabs.List ref={listRef}>
                {dashboards.map((entry) => (
                    <Tabs.Tab key={entry.key} value={entry.key}>
                        {entry.label}
                    </Tabs.Tab>
                ))}
            </Tabs.List>
        </Tabs>
    );
}

interface LibraryMenuProps {
    dashboard: DashboardKey;
}

/** Repoints the current library-scoped dashboard at another library. */
function LibraryMenu({ dashboard }: LibraryMenuProps): ReactNode {
    const navigate = useNavigate();
    const params = useParams({ strict: false });
    const current = params.libraryId ?? DEFAULT_LIBRARY;

    const target = DASHBOARDS.find((entry) => entry.key === dashboard);

    return (
        <Menu position="bottom-start">
            <Menu.Target>
                <Button
                    variant="default"
                    size="compact-sm"
                    rightSection={<CaretDownIcon />}
                >
                    {getLibraryName(current)}
                </Button>
            </Menu.Target>
            <Menu.Dropdown>
                {Object.values(LibraryId).map((libraryId) => (
                    <Menu.Item
                        key={libraryId}
                        disabled={libraryId === current}
                        onClick={() =>
                            void navigate({
                                to:
                                    target?.to ??
                                    "/dashboard/library/$libraryId",
                                params: { libraryId },
                                // The part belongs to the old library.
                                search: { element: undefined }
                            })
                        }
                    >
                        {getLibraryName(libraryId)}
                    </Menu.Item>
                ))}
            </Menu.Dropdown>
        </Menu>
    );
}

/** Refetches whatever the current dashboard is showing. */
function DashboardRefreshButton(): ReactNode {
    const queryClient = useQueryClient();
    const fetching = useIsFetching({ queryKey: ["analytics"] }) > 0;

    return (
        <RefreshButton
            loading={fetching}
            onClick={() =>
                void queryClient.invalidateQueries({ queryKey: ["analytics"] })
            }
        />
    );
}

const TAB_STYLES = {
    // Hides the line under the tab list alone; the row owns one that spans it.
    root: { "--tab-border-color": "transparent", minWidth: 0 },
    // So the underline lands on the row's border.
    list: {
        height: "100%",
        flexWrap: "nowrap",
        overflowX: "auto",
        scrollbarWidth: "none"
    },
    // Pulled onto that divider, so the active tab's indicator replaces it.
    tab: { marginBottom: -1, paddingInline: "var(--mantine-spacing-sm)" }
} as const;
