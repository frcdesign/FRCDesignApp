import { ActionIcon, Anchor, Button, Group, Menu, Text } from "@mantine/core";
import {
    ArrowLeftIcon,
    ClockCounterClockwiseIcon,
    DotsThreeIcon,
    GearIcon,
    GitBranchIcon,
    type Icon,
    LightbulbIcon,
    MoonIcon,
    ShareNetworkIcon,
    SignInIcon,
    SparkleIcon,
    SunIcon,
    UsersThreeIcon
} from "@phosphor-icons/react";
import { Link, useParams, useSearch } from "@tanstack/react-router";
import { type ReactNode } from "react";
import type { OpenedProposal } from "@backend/features/aster/contract";
import { teamLabel } from "@backend/features/teams/contract";
import { NavbarRow, SettingsControls } from "../../../components/app-navbar";
import { useIsNarrow } from "../../../lib/layout";
import { IconSize, StatusColor } from "../../../lib/style-constants";
import styles from "../../../lib/styles.module.css";
import { useThemeToggle } from "../../../lib/theme-toggle";
import { m } from "../../../paraglide/messages";
import { useIsIdentified, useNeedsIdentity } from "../../auth/access-level";
import { SignInButton } from "../../accounts/components/sign-in-button";
import { useSignIn } from "../../accounts/use-sign-in";
import { openAiSetup } from "../../agents/open-ai-setup";
import { useAiStatus } from "../../agents/use-ai-status";
import { AiButton } from "../../agents/components/ai-button";
import { openSettingsMenu } from "../../settings/open-settings-menu";
import { openTeamPanel } from "../../teams/open-team-panel";
import { robotTeamLabel } from "../record-values";
import {
    openMethods,
    openProposals,
    openShare,
    openVersions
} from "../open-modals";
import { useDesignQuery } from "../queries";
import { AsterBrand } from "./aster-brand";

/** The brand, then the robot that's open, and the robot's sharing for whoever can change it. */
export function AsterNavbar(): ReactNode {
    const { designId } = useParams({ strict: false });
    const isNarrow = useIsNarrow();
    if (designId && isNarrow) return <NarrowRobotNavbar designId={designId} />;
    return (
        <NavbarRow brand={<AsterBrand />} isDivided={designId !== undefined}>
            {designId && (
                <Group gap="sm" miw={0}>
                    <RobotName designId={designId} />
                </Group>
            )}
            <Group gap="xs" ml="auto" className={styles.noShrink}>
                {designId && <RobotButtons designId={designId} />}
                <AiButton designId={designId} />
                <SettingsControls />
            </Group>
        </NavbarRow>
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
                        ? (robotTeamLabel(design.team, design.record) ??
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

interface NavbarAction {
    label: string;
    icon: Icon;
    onClick: () => void;
}

/** What the caller can open about a robot. */
function useRobotActions(designId: string): NavbarAction[] {
    const { link } = useSearch({ strict: false });
    const { data: design } = useDesignQuery(designId, link);
    if (!design) return [];
    const { isExample, canComment, published, proposal, manage, record } =
        design;
    const canManage = manage !== undefined;
    const actions: NavbarAction[] = [];
    // One with nothing published has them on its page
    if (published && !proposal && (record || canManage)) {
        actions.push({
            label: m.asterMethods(),
            icon: LightbulbIcon,
            onClick: () => openMethods(designId, link)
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
    const themeToggle = useThemeToggle();
    const isIdentified = useIsIdentified();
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
        {
            label: themeToggle.label,
            icon: themeToggle.isDark ? SunIcon : MoonIcon,
            onClick: themeToggle.onClick
        },
        ...(isIdentified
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
                <ActionIcon title={m.asterMenu()} my="auto" size="input-sm">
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
