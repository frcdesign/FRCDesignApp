import { AppLink } from "../../components/app-link";
import {
    Group,
    SimpleGrid,
    Stack,
    Text,
    Title,
    UnstyledButton
} from "@mantine/core";
import { type Icon } from "@phosphor-icons/react";
import { ReactNode } from "react";
import { LibraryId } from "@backend/features/library/library-id";
import { type AppTab, UtilityTab } from "../../lib/app-tab";
import { AppBrandMark } from "../../components/app-brand";
import { AppModal, AppModalBody } from "../../components/app-modal";
import { AppIcon } from "../../components/app-icon";
import { NewBadge } from "../../components/new-feature";
import { LoopingClip } from "../../components/looping-clip";
import { FontWeight, IconSize, StatusColor } from "../../lib/style-constants";
import { getLibraryName } from "../../lib/library";
import {
    getLibraryIcon,
    getUtilityColor,
    getUtilityIcon,
    getUtilityName,
    rememberTab,
    useNavigateToTab
} from "../../lib/tabs";
import { getLibraryShade, toShade } from "../../theme";
import { useUiState } from "../../lib/ui-state";
import { Hint } from "@backend/features/hints/contract";
import {
    markHintSeen,
    useHasSeenScreen,
    useMarkHintSeen
} from "../hints/queries";
import { m } from "../../paraglide/messages";
import { useCadHost } from "../../lib/cad-host";
import { SolidworksLogo } from "../cad/components/solidworks-logo";
import { useShownAgain } from "./splash-screen-again";
import { openUrlInNewTab, SOLIDWORKS_SETUP_URL } from "../../lib/url";
import aster from "./film/aster.mp4";
import asterStill from "./film/aster.still.webp";
import features from "./film/features.mp4";
import featuresStill from "./film/features.still.webp";
import hardware from "./film/hardware.mp4";
import hardwareStill from "./film/hardware.still.webp";
import versions from "./film/versions.mp4";
import versionsStill from "./film/versions.still.webp";
import styles from "../../lib/styles.module.css";

interface LibraryChoice {
    libraryId: LibraryId;
    description: () => string;
}

interface Tool {
    tab: UtilityTab;
    description: () => string;
    clip: string;
    /** Shown until the clip loads. */
    still: string;
    isNew?: boolean;
}

/** What the app is offered for. MKCad is deprecated, so nobody is started in it. */
const LIBRARIES: LibraryChoice[] = [
    {
        libraryId: LibraryId.FRC_DESIGN_LIB,
        description: m.splashScreenFrcDesignLibDescription
    },
    {
        libraryId: LibraryId.CONFIG_LIB,
        description: m.splashScreenConfigLibDescription
    }
];

/** In the page picker's order, each with its clip. */
const TOOLS: Tool[] = [
    {
        tab: UtilityTab.FEATURESCRIPTS,
        description: m.splashScreenFeatureScriptsDescription,
        clip: features,
        still: featuresStill
    },
    {
        tab: UtilityTab.VERSION_MANAGER,
        description: m.splashScreenVersionManagerDescription,
        clip: versions,
        still: versionsStill
    },
    {
        tab: UtilityTab.AUTO_ASSEMBLY,
        description: m.splashScreenAutoAssemblyDescription,
        clip: hardware,
        still: hardwareStill
    },
    {
        tab: UtilityTab.ASTER,
        description: m.splashScreenAsterDescription,
        clip: aster,
        still: asterStill,
        isNew: true
    }
];

/** As `scripts/tour-film.ts` draws them. */
const CLIP_RATIO = 16 / 9;

/** FIRST's own site, which their notice has to name. */
const FIRST_URL = "https://www.firstinspires.org";

/** The registration these names carry, raised off the name it follows. */
function RegisteredMark(): ReactNode {
    return <sup>&reg;</sup>;
}

/** A message's ® raised. */
function withRegisteredMarks(text: string): ReactNode[] {
    const nodes: ReactNode[] = [];
    let start = 0;
    for (const match of text.matchAll(/®/g)) {
        nodes.push(
            text.slice(start, match.index),
            <RegisteredMark key={match.index} />
        );
        start = match.index + 1;
    }
    nodes.push(text.slice(start));
    return nodes;
}

interface CardTextProps {
    icon: Icon;
    /** A Mantine shade, which the icon takes unless it has its own colors. */
    shade?: string;
    name: ReactNode;
    isNew?: boolean;
    description: ReactNode;
}

function CardText(props: CardTextProps): ReactNode {
    const { icon, shade, name, isNew, description } = props;
    return (
        <Group gap="sm" wrap="nowrap">
            <AppIcon icon={icon} size={IconSize.CONTROL} color={shade} />
            <Stack gap={0} flex={1} miw={0} ta="left">
                <Group gap="xs">
                    <Text fw={FontWeight.BOLD}>{name}</Text>
                    {isNew && <NewBadge />}
                </Group>
                <Text size="sm" lh={1.3} c={StatusColor.DIMMED}>
                    {description}
                </Text>
            </Stack>
        </Group>
    );
}

interface PageCardProps extends CardTextProps {
    /** Across the top. */
    picture?: ReactNode;
    onClick: () => void;
}

/** A page to start in: a library or a tool. */
function PageCard(props: PageCardProps): ReactNode {
    const { picture, onClick, ...text } = props;
    return (
        <UnstyledButton
            className={`interactive ${styles.outlined}`}
            p="xs"
            onClick={onClick}
        >
            <Stack gap="xs">
                {picture}
                <CardText {...text} />
            </Stack>
        </UnstyledButton>
    );
}

/** FIRST's required notice, and whose the SOLIDWORKS logo is. */
function TrademarkDisclaimer(): ReactNode {
    return (
        <Text size="xs" c={StatusColor.DIMMED} ta="center">
            FRC
            <RegisteredMark /> and FTC
            <RegisteredMark /> are registered trademarks of{" "}
            <Text component="span" inherit fs="italic">
                FIRST
            </Text>
            <RegisteredMark /> (
            <AppLink href={FIRST_URL} inherit withIcon={false}>
                www.firstinspires.org
            </AppLink>
            ) which is not overseeing, involved with, or responsible for this
            activity, product, or service.{" "}
            {withRegisteredMarks(m.splashScreenSolidworksTrademark())}
        </Text>
    );
}

/**
 * Shows what's here besides parts, and asks which library or tool to start in,
 * which becomes the tab. Shown once to everybody; somebody with a tab already
 * can close it.
 */
export function SplashScreen(): ReactNode {
    const tabId = useUiState((state) => state.tabId);
    const hasSeen = useHasSeenScreen(Hint.SAW_SPLASH_SCREEN);
    const markSeen = useMarkHintSeen(Hint.SAW_SPLASH_SCREEN);
    const shownAgain = useShownAgain((state) => state.shown);
    const navigateToTab = useNavigateToTab();
    const cadHost = useCadHost();

    const close = () => {
        markSeen();
        // It has a card for Aster, so nobody gets both in a row
        markHintSeen(Hint.SAW_ASTER_POPUP);
        useShownAgain.setState({ shown: false });
    };

    const selectTab = (tabId: AppTab) => {
        close();
        rememberTab(tabId);
        navigateToTab(tabId);
    };

    // Most of what it offers acts on Onshape.
    if (cadHost) return null;

    return (
        <AppModal
            opened={tabId === undefined || !hasSeen || shownAgain}
            onClose={close}
            dismissible={tabId !== undefined}
            size="lg"
        >
            <AppModalBody>
                <Group gap="sm" wrap="nowrap">
                    <AppBrandMark size={IconSize.SECTION} />
                    <Stack gap={0}>
                        <Title order={5}>{m.splashScreenTitle()}</Title>
                        <Text size="sm" c={StatusColor.DIMMED}>
                            {m.splashScreenDescription()}
                        </Text>
                    </Stack>
                </Group>
                <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="xs">
                    {TOOLS.map(({ tab, description, clip, still, isNew }) => (
                        <PageCard
                            key={tab}
                            picture={
                                <LoopingClip
                                    clip={clip}
                                    still={still}
                                    ratio={CLIP_RATIO}
                                />
                            }
                            icon={getUtilityIcon(tab)}
                            shade={toShade(getUtilityColor(tab))}
                            name={getUtilityName(tab)}
                            isNew={isNew}
                            description={description()}
                            onClick={() => selectTab(tab)}
                        />
                    ))}
                    <PageCard
                        icon={SolidworksLogo}
                        name={
                            <>
                                {m.cadSolidworks()}
                                <RegisteredMark />
                            </>
                        }
                        isNew
                        description={m.splashScreenSolidworksDescription()}
                        onClick={() => openUrlInNewTab(SOLIDWORKS_SETUP_URL)}
                    />
                    <PageCard
                        icon={getUtilityIcon(UtilityTab.FRCSHAPER)}
                        shade={toShade(getUtilityColor(UtilityTab.FRCSHAPER))}
                        name={getUtilityName(UtilityTab.FRCSHAPER)}
                        description={m.splashScreenFrcShaperDescription()}
                        onClick={() => selectTab(UtilityTab.FRCSHAPER)}
                    />
                </SimpleGrid>
                <TrademarkDisclaimer />
            </AppModalBody>
            {/* Pinned, so the tools are on the way to a library and never in it. */}
            <Stack
                gap="xs"
                p="sm"
                flex="0 0 auto"
                className={`${styles.frame} ${styles.dividerTop}`}
            >
                <Text fw={FontWeight.BOLD}>{m.splashScreenLibraries()}</Text>
                <SimpleGrid cols={2} spacing="xs">
                    {LIBRARIES.map(({ libraryId, description }) => (
                        <PageCard
                            key={libraryId}
                            icon={getLibraryIcon(libraryId)}
                            shade={getLibraryShade(libraryId)}
                            name={getLibraryName(libraryId)}
                            description={withRegisteredMarks(description())}
                            onClick={() => selectTab(libraryId)}
                        />
                    ))}
                </SimpleGrid>
            </Stack>
        </AppModal>
    );
}
