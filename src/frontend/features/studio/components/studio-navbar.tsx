import {
    ActionIcon,
    Anchor,
    Button,
    Center,
    Group,
    Menu,
    Text
} from "@mantine/core";
import {
    ArrowLeftIcon,
    ClockCounterClockwiseIcon,
    DotsThreeIcon,
    GearIcon,
    GitBranchIcon,
    type Icon,
    MoonIcon,
    ShareNetworkIcon,
    SignInIcon,
    SunIcon,
    UsersThreeIcon
} from "@phosphor-icons/react";
import { Link, useParams, useSearch } from "@tanstack/react-router";
import { type ReactNode } from "react";
import type { OpenedProposal } from "@backend/features/studio/contract";
import { teamLabel } from "@backend/features/teams/contract";
import { AppBrandMark } from "../../../components/app-brand";
import {
    NavbarRow,
    SettingsControls,
    SignInButton
} from "../../../components/app-navbar";
import { useIsNarrow } from "../../../lib/layout";
import {
    FontWeight,
    IconSize,
    StatusColor
} from "../../../lib/style-constants";
import styles from "../../../lib/styles.module.css";
import { useThemeToggle } from "../../../lib/theme-toggle";
import { m } from "../../../paraglide/messages";
import { useIsSignedIn, useNeedsSignIn } from "../../auth/access-level";
import { startSignIn } from "../../auth/sign-in";
import { openSettingsMenu } from "../../settings/open-settings-menu";
import { openTeamPanel } from "../../teams/open-team-panel";
import { openProposals, openShare, openVersions } from "../open-modals";
import { useStudioQuery } from "../queries";

/** The brand, then where in Studio this is, and the robot's sharing for whoever can change it. */
export function StudioNavbar(): ReactNode {
    const { studioId } = useParams({ strict: false });
    const isNarrow = useIsNarrow();
    if (studioId && isNarrow) return <NarrowRobotNavbar studioId={studioId} />;
    return (
        <NavbarRow>
            <Group gap="sm" miw={0}>
                <Anchor
                    fw={FontWeight.SEMI_BOLD}
                    size="sm"
                    c="inherit"
                    className={styles.noShrink}
                    renderRoot={(others) => <Link to="/studio" {...others} />}
                >
                    {m.studioTitle()}
                </Anchor>
                {studioId && <RobotName studioId={studioId} />}
            </Group>
            <Group gap="xs" ml="auto" className={styles.noShrink}>
                {studioId && <RobotButtons studioId={studioId} />}
                <SettingsControls />
            </Group>
        </NavbarRow>
    );
}

interface RobotProps {
    studioId: string;
}

/** The book, which goes back to Studio, and the robot's name, with everything else in a menu. */
function NarrowRobotNavbar(props: RobotProps): ReactNode {
    const { studioId } = props;
    return (
        <NavbarRow
            brand={
                <Center
                    renderRoot={(others) => <Link to="/studio" {...others} />}
                >
                    <AppBrandMark />
                </Center>
            }
        >
            <Group gap="sm" miw={0} flex={1}>
                <RobotName studioId={studioId} />
            </Group>
            <RobotMenu studioId={studioId} />
        </NavbarRow>
    );
}

function RobotName(props: RobotProps): ReactNode {
    const { studioId } = props;
    const { link } = useSearch({ strict: false });
    const { data: studio } = useStudioQuery(studioId, link);
    const isNarrow = useIsNarrow();
    if (!studio) return null;
    if (studio.proposal) {
        return (
            <ProposalName name={studio.name} robot={studio.proposal.robot} />
        );
    }
    return (
        <Text truncate>
            {studio.name}
            {!isNarrow && (
                <Text span inherit c={StatusColor.DIMMED}>
                    {" "}
                    {studio.team ? teamLabel(studio.team) : m.studioExample()}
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
            to="/studio/$studioId"
            params={{ studioId: robot.id }}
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

interface NavbarAction {
    label: string;
    icon: Icon;
    onClick: () => void;
}

/** What the caller can open about a robot. */
function useRobotActions(studioId: string): NavbarAction[] {
    const { link } = useSearch({ strict: false });
    const { data: studio } = useStudioQuery(studioId, link);
    if (!studio) return [];
    const { team, canComment, published, proposal, manage } = studio;
    const canManage = manage !== undefined;
    const actions: NavbarAction[] = [];
    // For the robot's team, once there's something to change
    const isTeams = team && canComment && published;
    if (isTeams && !proposal) {
        actions.push({
            label: m.studioProposals(),
            icon: GitBranchIcon,
            onClick: () => openProposals(studioId, canManage)
        });
    }
    if (isTeams) {
        actions.push({
            label: m.studioVersions(),
            icon: ClockCounterClockwiseIcon,
            onClick: () => openVersions(studioId, canManage)
        });
    }
    if (canManage && !proposal) {
        actions.push({
            label: m.studioShare(),
            icon: ShareNetworkIcon,
            onClick: () => openShare(studioId, link)
        });
    }
    return actions;
}

/** Each a button, and a sign-in beside an example, since every other page asks for one itself. */
function RobotButtons(props: RobotProps): ReactNode {
    const { studioId } = props;
    const { link } = useSearch({ strict: false });
    const { data: studio } = useStudioQuery(studioId, link);
    const actions = useRobotActions(studioId);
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
            {studio && <SignInButton />}
        </>
    );
}

/** All that the navbar's buttons do where there's room for them. */
function RobotMenu(props: RobotProps): ReactNode {
    const { studioId } = props;
    const { link } = useSearch({ strict: false });
    const { data: studio } = useStudioQuery(studioId, link);
    const robotActions = useRobotActions(studioId);
    const themeToggle = useThemeToggle();
    const isSignedIn = useIsSignedIn();
    const needsSignIn = useNeedsSignIn();
    const appActions: NavbarAction[] = [
        ...(studio && needsSignIn
            ? [
                  {
                      label: m.studioSignInButton(),
                      icon: SignInIcon,
                      onClick: startSignIn
                  }
              ]
            : []),
        {
            label: themeToggle.label,
            icon: themeToggle.isDark ? SunIcon : MoonIcon,
            onClick: themeToggle.onClick
        },
        ...(isSignedIn
            ? [
                  {
                      label: m.teamButton(),
                      icon: UsersThreeIcon,
                      onClick: () => openTeamPanel()
                  }
              ]
            : []),
        {
            label: m.navbarSettings(),
            icon: GearIcon,
            onClick: () => openSettingsMenu()
        }
    ];
    const itemOf = ({ label, icon: ItemIcon, onClick }: NavbarAction) => (
        <Menu.Item
            key={label}
            leftSection={<ItemIcon size={IconSize.SMALL} />}
            onClick={onClick}
        >
            {label}
        </Menu.Item>
    );
    return (
        <Menu position="bottom-end" width={200}>
            <Menu.Target>
                <ActionIcon title={m.studioMenu()} my="auto" size="input-sm">
                    <DotsThreeIcon size={IconSize.CONTROL} />
                </ActionIcon>
            </Menu.Target>
            <Menu.Dropdown>
                {robotActions.map(itemOf)}
                {robotActions.length > 0 && <Menu.Divider />}
                {appActions.map(itemOf)}
            </Menu.Dropdown>
        </Menu>
    );
}
