import { ActionIcon, Anchor, Button, Group, Text } from "@mantine/core";
import {
    ArrowLeftIcon,
    ClockCounterClockwiseIcon,
    GitBranchIcon,
    type Icon,
    ShareNetworkIcon
} from "@phosphor-icons/react";
import { Link, useParams, useSearch } from "@tanstack/react-router";
import { type ReactNode } from "react";
import type { OpenedProposal } from "@backend/features/studio/contract";
import { teamLabel } from "@backend/features/teams/contract";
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
import { m } from "../../../paraglide/messages";
import { openProposals, openShare, openVersions } from "../open-modals";
import { useStudioQuery } from "../queries";

/** The brand, then where in Studio this is, and the robot's sharing for whoever can change it. */
export function StudioNavbar(): ReactNode {
    const { studioId } = useParams({ strict: false });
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
                {studioId && <ProposalsButton studioId={studioId} />}
                {studioId && <VersionsButton studioId={studioId} />}
                {studioId && <ShareButton studioId={studioId} />}
                {studioId && <RobotSignInButton studioId={studioId} />}
                <SettingsControls />
            </Group>
        </NavbarRow>
    );
}

interface RobotProps {
    studioId: string;
}

function RobotName(props: RobotProps): ReactNode {
    const { studioId } = props;
    const { link } = useSearch({ strict: false });
    const { data: studio } = useStudioQuery(studioId, link);
    if (!studio) return null;
    if (studio.proposal) {
        return (
            <ProposalName name={studio.name} robot={studio.proposal.robot} />
        );
    }
    return (
        <Text truncate>
            {studio.name}{" "}
            <Text span inherit c={StatusColor.DIMMED}>
                {studio.team ? teamLabel(studio.team) : m.studioExample()}
            </Text>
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

/** For the robot's team, once it has one. */
function VersionsButton(props: RobotProps): ReactNode {
    const { studioId } = props;
    const { link } = useSearch({ strict: false });
    const { data: studio } = useStudioQuery(studioId, link);
    if (!studio?.team || !studio.canComment || !studio.published) return null;
    return (
        <NavbarButton
            label={m.studioVersions()}
            icon={ClockCounterClockwiseIcon}
            onClick={() => openVersions(studioId, studio.manage !== undefined)}
        />
    );
}

/** For the robot's team, once there's something to change. */
function ProposalsButton(props: RobotProps): ReactNode {
    const { studioId } = props;
    const { link } = useSearch({ strict: false });
    const { data: studio } = useStudioQuery(studioId, link);
    if (!studio?.team || !studio.canComment || !studio.published) return null;
    if (studio.proposal) return null;
    return (
        <NavbarButton
            label={m.studioProposals()}
            icon={GitBranchIcon}
            onClick={() => openProposals(studioId, studio.manage !== undefined)}
        />
    );
}

function ShareButton(props: RobotProps): ReactNode {
    const { studioId } = props;
    const { link } = useSearch({ strict: false });
    const { data: studio } = useStudioQuery(studioId, link);
    if (!studio?.manage || studio.proposal) return null;
    return (
        <NavbarButton
            label={m.studioShare()}
            icon={ShareNetworkIcon}
            onClick={() => openShare(studioId, link)}
        />
    );
}

/** Beside an example, since every other page asks for a sign-in itself. */
function RobotSignInButton(props: RobotProps): ReactNode {
    const { studioId } = props;
    const { link } = useSearch({ strict: false });
    const { data: studio } = useStudioQuery(studioId, link);
    return studio && <SignInButton />;
}

interface NavbarButtonProps {
    label: string;
    icon: Icon;
    onClick: () => void;
}

/** An icon alone on a phone, where words would leave no room for the robot's name. */
function NavbarButton(props: NavbarButtonProps): ReactNode {
    const { label, icon: ButtonIcon, onClick } = props;
    const isNarrow = useIsNarrow();
    if (isNarrow) {
        return (
            <ActionIcon
                title={label}
                my="auto"
                size="input-sm"
                onClick={onClick}
            >
                <ButtonIcon size={IconSize.CONTROL} />
            </ActionIcon>
        );
    }
    return (
        <Button
            my="auto"
            size="compact-sm"
            leftSection={<ButtonIcon />}
            onClick={onClick}
        >
            {label}
        </Button>
    );
}
