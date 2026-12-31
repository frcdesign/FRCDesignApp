import {
    ActionIcon,
    Badge,
    Button,
    Card,
    createTheme,
    EmptyState,
    Group,
    HoverCard,
    Input,
    Menu,
    Modal,
    Popover,
    rem,
    SegmentedControl,
    Select,
    Table,
    Text,
    Tooltip,
    type MantineColorsTuple
} from "@mantine/core";
import {
    useDashboardLibraryId,
    useIsDashboard
} from "./features/dashboard/dashboard-nav";
import { LibraryId } from "@backend/features/library/library-id";
import { useIsVersionManager } from "./features/version-manager/navigation";
import { useIsAutoAssembly } from "./features/auto-assembly/navigation";
import { useIsFeatureScripts } from "./features/featurescripts/navigation";
import { useIsMassAnalysis } from "./features/mass-analysis/navigation";
import { useIsFrcShaper } from "./features/frcshaper/navigation";
import { useIsAboutAster, useIsAster } from "./features/aster/navigation";
import {
    FILLED_SHADE,
    FontWeight,
    IconSize,
    PrimaryColor,
    StatusColor
} from "./lib/style-constants";

/** Index 6 is the brand color; https://mantine.dev/colors-generator to tune. */
const frcGreen: MantineColorsTuple = [
    "#eef9ee",
    "#dcf1dc",
    "#b6e3b6",
    "#8dd48d",
    "#6bc86b",
    "#56c156",
    "#4cae4f",
    "#3f9942",
    "#318235",
    "#236b28"
];

/** Falls back for unknown libraries and non-library tabs. */
export function getLibraryColor(libraryId: string): string {
    switch (libraryId) {
        case LibraryId.CONFIG_LIB:
            return "orange";
        case LibraryId.MKCAD:
            return "blue";
        default:
            return "frcGreen";
    }
}

/** A color's filled shade, which is what reads as that color beside text. */
export function toShade(color: string): string {
    return `${color}.${FILLED_SHADE}`;
}

export function getLibraryShade(libraryId: string): string {
    return toShade(getLibraryColor(libraryId));
}

/**
 * The colors of the pages that are not a library's. Each says which part of the
 * app is showing, the way a library's color says which library is; the
 * utility pages share blue. An object, since an enum can't repeat a value.
 */
export const AppColor = {
    /** FRCDesign's own, on the dashboard pages that span every library. */
    DASHBOARD: "frcGreen",
    /** The Version Manager acts on the open document, which is no library's. */
    VERSION_MANAGER: "blue",
    /** Auto Assembly's parts are FRCDesign's, but it acts on the open assembly. */
    AUTO_ASSEMBLY: "blue",
    /** FeatureScripts are their own area, released apart from any library. */
    FEATURESCRIPTS: "blue",
    /** Mass Analysis acts on the open assembly, which is no library's. */
    MASS_ANALYSIS: "blue",
    /** FRCShaper's page is an extension's, in its own red. */
    FRCSHAPER: "red",
    /** Aster has a brand of its own, in its flower's color. */
    ASTER: "grape"
} as const;

/**
 * What the app is themed in right now: the page's own color where it has one,
 * and the library's otherwise, a library's dashboard pages included.
 */
export function useAppColor(libraryId: string): string {
    const isDashboard = useIsDashboard();
    const dashboardLibraryId = useDashboardLibraryId();
    const isVersionManager = useIsVersionManager();
    const isAutoAssembly = useIsAutoAssembly();
    const isFeatureScripts = useIsFeatureScripts();
    const isMassAnalysis = useIsMassAnalysis();
    const isFrcShaper = useIsFrcShaper();
    const isAster = useIsAster();
    const isAboutAster = useIsAboutAster();

    if (isDashboard) {
        return dashboardLibraryId
            ? getLibraryColor(dashboardLibraryId)
            : AppColor.DASHBOARD;
    }
    if (isVersionManager) {
        return AppColor.VERSION_MANAGER;
    }
    if (isAutoAssembly) {
        return AppColor.AUTO_ASSEMBLY;
    }
    if (isFeatureScripts) {
        return AppColor.FEATURESCRIPTS;
    }
    if (isMassAnalysis) {
        return AppColor.MASS_ANALYSIS;
    }
    if (isFrcShaper) {
        return AppColor.FRCSHAPER;
    }
    if (isAster || isAboutAster) {
        return AppColor.ASTER;
    }
    return getLibraryColor(libraryId);
}

// Phosphor icons default to 1em, so an icon in a section takes this size unless it sets its own.
const ICON_SECTION = { fontSize: rem(IconSize.SMALL) };

const FLOATING = {
    shadow: "md",
    withArrow: true,
    // So a card beside a row on a phone is pushed on screen, not cut off.
    middlewares: { flip: true, shift: { crossAxis: true, padding: 8 } }
};

/** The frame stays neutral; the page's color is an accent on its controls. */
export function createAppTheme(primaryColor: string) {
    return createTheme({
        colors: { frcGreen },
        primaryColor,
        // Mantine's "md" default reads soft for a dense CAD panel.
        defaultRadius: "sm",
        // Drops Mantine's 1px press-down nudge.
        activeClassName: "",
        components: {
            Tooltip: Tooltip.extend({
                defaultProps: {
                    withArrow: true,
                    multiline: true,
                    maw: 260,
                    // Touch is off by default, leaving touchscreens no way to read one.
                    events: { hover: true, focus: true, touch: true }
                }
            }),
            Card: Card.extend({
                defaultProps: { withBorder: true, padding: "lg", radius: "md" }
            }),
            Text: Text.extend({ defaultProps: { size: "sm" } }),
            Group: Group.extend({ defaultProps: { wrap: "nowrap" } }),
            Button: Button.extend({
                defaultProps: { variant: "light" },
                styles: { section: ICON_SECTION }
            }),
            ActionIcon: ActionIcon.extend({
                defaultProps: { variant: "subtle", color: StatusColor.NEUTRAL }
            }),
            Badge: Badge.extend({
                // It clips its own text rather than let a row wrap or overflow
                defaultProps: {
                    variant: "light",
                    size: "sm",
                    miw: "max-content"
                }
            }),
            Menu: Menu.extend({
                defaultProps: { shadow: "md" },
                styles: { itemSection: ICON_SECTION }
            }),
            Popover: Popover.extend({ defaultProps: FLOATING }),
            HoverCard: HoverCard.extend({
                // Tapping is off by default, as a Tooltip's touch is.
                defaultProps: {
                    ...FLOATING,
                    events: { hover: true, focus: true, touch: true }
                }
            }),
            Input: Input.extend({ styles: { section: ICON_SECTION } }),
            // Mantine dims an icon that sets no color; ours take the library's.
            EmptyState: EmptyState.extend({
                vars: () => ({
                    root: {
                        "--empty-state-indicator-color": PrimaryColor.FILLED
                    }
                })
            }),
            Modal: Modal.extend({ defaultProps: { centered: true } }),
            // Mantine's track is the navbar's own gray, and its pick white on a white modal
            SegmentedControl: SegmentedControl.extend({
                vars: () => ({
                    root: { "--sc-shadow": "var(--mantine-shadow-xs)" }
                }),
                styles: {
                    root: {
                        backgroundColor: "var(--mantine-color-border-subtle)"
                    }
                }
            }),
            // Its list opens against the field, with no arrow between them
            Select: Select.extend({
                defaultProps: {
                    comboboxProps: { withArrow: false },
                    // Firefox on Android puts its caret handle on a focused read-only input.
                    onMouseDown: (event) => {
                        if (event.currentTarget.readOnly) {
                            event.preventDefault();
                        }
                    }
                }
            }),
            Table: Table.extend({
                defaultProps: { highlightOnHover: true },
                // Headings the weight of other labels, not Mantine's bold.
                styles: { th: { fontWeight: FontWeight.SEMI_BOLD } }
            })
        }
    });
}
