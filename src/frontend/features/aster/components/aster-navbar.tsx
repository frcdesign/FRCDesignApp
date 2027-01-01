import { ActionIcon, Anchor, Button, Group, Text } from "@mantine/core";
import {
    ArrowLeftIcon,
    BookOpenIcon,
    CaretLeftIcon,
    CaretRightIcon,
    ClockCounterClockwiseIcon,
    GitBranchIcon,
    InfoIcon,
    ShareNetworkIcon,
    SignInIcon,
    SparkleIcon
} from "@phosphor-icons/react";
import {
    Link,
    useCanGoBack,
    useLocation,
    useNavigate,
    useParams,
    useRouter,
    useSearch
} from "@tanstack/react-router";
import { type ReactNode } from "react";
import {
    ARTICLES_ID,
    type OpenedProposal
} from "@backend/features/aster/contract";
import { teamLabel } from "@backend/features/teams/contract";
import { ARTICLES } from "../../../../../skill/src/assembly/articles.ts";
import { isArticleId } from "../../../../../skill/src/assembly/read-article.ts";
import {
    FittedSettingsControls,
    NavbarRow,
    SettingsControls
} from "../../../components/app-navbar";
import navbarStyles from "../../../components/app-navbar.module.css";
import { NavbarMenu } from "../../../components/navbar-menu";
import {
    type NavbarAction,
    useSettingsActions
} from "../../../components/settings-actions";
import { useIsNarrow } from "../../../lib/layout";
import { IconSize, StatusColor } from "../../../lib/style-constants";
import styles from "../../../lib/styles.module.css";
import { m } from "../../../paraglide/messages";
import { useNeedsIdentity } from "../../auth/access-level";
import { SignInButton } from "../../accounts/components/sign-in-button";
import { useSignIn } from "../../accounts/use-sign-in";
import { openAiSetup } from "../../agents/open-ai-setup";
import { useAiStatus } from "../../agents/use-ai-status";
import { AiButton } from "../../agents/components/ai-button";
import { robotTeamLine } from "../record-values";
import {
    openRobotAbout,
    openProposals,
    openShare,
    openVersions
} from "../open-modals";
import { ARTICLES_URL } from "../navigation";
import { useDesignQuery } from "../queries";
import { AsterBrand } from "./aster-brand";

/** The brand, then the robot that's open, and the robot's sharing for whoever can change it. */
export function AsterNavbar(): ReactNode {
    const { designId, topic } = useParams({ strict: false });
    const isNarrow = useIsNarrow();
    if (designId && isNarrow) return <NarrowRobotNavbar designId={designId} />;
    return (
        <NavbarRow brand={<AsterBrand />}>
            <Group gap="sm" miw={0}>
                <HistoryButtons />
                {designId && <RobotName designId={designId} />}
            </Group>
            <Group
                gap="xs"
                // A robot's long name gives way to the buttons
                {...(designId
                    ? { ml: "auto", className: styles.noShrink }
                    : { className: navbarStyles.end })}
            >
                {designId && <RobotButtons designId={designId} />}
                <AiButton designId={designId ?? (topic && ARTICLES_ID)} />
                {designId ? <SettingsControls /> : <FittedSettingsControls />}
            </Group>
        </NavbarRow>
    );
}

/** Back to where someone was, and forward again, since an installed app or a phone may have no buttons for it. */
function HistoryButtons(): ReactNode {
    const { history } = useRouter();
    const canGoBack = useCanGoBack();
    // Read again wherever they go
    useLocation();
    // An older browser doesn't say, and does nothing where it can't
    const canGoForward =
        (window as Partial<Window>).navigation?.canGoForward ?? true;
    return (
        <Group gap={0} className={styles.noShrink}>
            <ActionIcon
                title={m.asterBack()}
                disabled={!canGoBack}
                variant="subtle"
                onClick={() => history.back()}
            >
                <CaretLeftIcon size={IconSize.CONTROL} />
            </ActionIcon>
            <ActionIcon
                title={m.asterForward()}
                disabled={!canGoForward}
                variant="subtle"
                onClick={() => history.forward()}
            >
                <CaretRightIcon size={IconSize.CONTROL} />
            </ActionIcon>
        </Group>
    );
}

interface RobotProps {
    designId: string;
}

/** The flower, which goes back to Aster, and the robot's name, with everything else in a menu. */
function NarrowRobotNavbar(props: RobotProps): ReactNode {
    const { designId } = props;
    return (
        <NavbarRow brand={<AsterBrand isMarkOnly />}>
            <Group gap="sm" miw={0} flex={1}>
                <HistoryButtons />
                <RobotName designId={designId} />
            </Group>
            <RobotMenu designId={designId} />
        </NavbarRow>
    );
}

function RobotName(props: RobotProps): ReactNode {
    const { designId } = props;
    const { link } = useSearch({ strict: false });
    const { data: design } = useDesignQuery(designId, link);
    const isNarrow = useIsNarrow();
    if (!design) return null;
    if (design.proposal) {
        return (
            <ProposalName name={design.name} robot={design.proposal.robot} />
        );
    }
    return (
        <Text truncate>
            {design.name}
            {!isNarrow && (
                <Text span inherit c={StatusColor.DIMMED}>
                    {" "}
                    {design.isExample
                        ? (robotTeamLine(design.team, design.record) ??
                          m.asterExample())
                        : design.team && teamLabel(design.team)}
                </Text>
            )}
        </Text>
    );
}

interface ProposalNameProps {
    name: string;
    robot: OpenedProposal["robot"];
}

/** After the robot it would change, which is only an arrow back on a phone. */
function ProposalName(props: ProposalNameProps): ReactNode {
    const { name, robot } = props;
    const isNarrow = useIsNarrow();
    const toRobot = (others: object) => (
        <Link
            to="/aster/$designId"
            params={{ designId: robot.id }}
            {...others}
        />
    );
    if (isNarrow) {
        return (
            <Group gap={4} wrap="nowrap" miw={0}>
                <ActionIcon
                    title={robot.name}
                    variant="subtle"
                    renderRoot={toRobot}
                >
                    <ArrowLeftIcon size={IconSize.CONTROL} />
                </ActionIcon>
                <Text truncate>{name}</Text>
            </Group>
        );
    }
    return (
        <Text truncate>
            <Anchor inherit renderRoot={toRobot}>
                {robot.name}
            </Anchor>
            {` / ${name}`}
        </Text>
    );
}

/** What the caller can open about a robot. */
function useRobotActions(designId: string): NavbarAction[] {
    const { link } = useSearch({ strict: false });
    const { data: design } = useDesignQuery(designId, link);
    const navigate = useNavigate();
    if (!design) return [];
    const { isExample, canComment, published, proposal, manage, record } =
        design;
    const canManage = manage !== undefined;
    const actions: NavbarAction[] = [];
    if (isArticleId(designId) && ARTICLES[designId]) {
        actions.push({
            label: m.asterRobotWriteup(),
            icon: BookOpenIcon,
            onClick: () =>
                void navigate({
                    to: `${ARTICLES_URL}/$topic`,
                    params: { topic: designId }
                })
        });
        // One with nothing published says it on its page
    } else if (published && !proposal && (record || canManage)) {
        actions.push({
            label: m.asterRobotAbout(),
            icon: InfoIcon,
            onClick: () => openRobotAbout(designId, link)
        });
    }
    // For the robot's team, once there's something to change
    const isTeams = !isExample && canComment && published;
    if (isTeams && !proposal) {
        actions.push({
            label: m.asterProposals(),
            icon: GitBranchIcon,
            onClick: () => openProposals(designId, canManage)
        });
    }
    if (isTeams) {
        actions.push({
            label: m.asterVersions(),
            icon: ClockCounterClockwiseIcon,
            onClick: () => openVersions(designId, canManage)
        });
    }
    if (canManage && !proposal) {
        actions.push({
            label: m.asterShare(),
            icon: ShareNetworkIcon,
            onClick: () => openShare(designId, link)
        });
    }
    return actions;
}

/** Each a button, and a sign-in beside an example, since every other page asks for one itself. */
function RobotButtons(props: RobotProps): ReactNode {
    const { designId } = props;
    const { link } = useSearch({ strict: false });
    const { data: design } = useDesignQuery(designId, link);
    const actions = useRobotActions(designId);
    return (
        <>
            {actions.map(({ label, icon: ActionIcon, onClick }) => (
                <Button
                    key={label}
                    my="auto"
                    size="compact-sm"
                    leftSection={<ActionIcon />}
                    onClick={onClick}
                >
                    {label}
                </Button>
            ))}
            {design && <SignInButton />}
        </>
    );
}

/** All that the navbar's buttons do where there's room for them. */
function RobotMenu(props: RobotProps): ReactNode {
    const { designId } = props;
    const { link } = useSearch({ strict: false });
    const { data: design } = useDesignQuery(designId, link);
    const robotActions = useRobotActions(designId);
    const settingsActions = useSettingsActions();
    const needsIdentity = useNeedsIdentity();
    const signIn = useSignIn();
    const aiStatus = useAiStatus(designId);
    const appActions: NavbarAction[] = [
        ...(aiStatus
            ? [
                  {
                      label: aiStatus.label,
                      icon: SparkleIcon,
                      onClick: () => openAiSetup(designId)
                  }
              ]
            : []),
        ...(design && needsIdentity
            ? [
                  {
                      label: m.asterSignInButton(),
                      icon: SignInIcon,
                      onClick: signIn
                  }
              ]
            : []),
        ...settingsActions
    ];
    return <NavbarMenu groups={[robotActions, appActions]} />;
}
