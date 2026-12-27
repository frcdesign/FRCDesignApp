import { ActionIcon, Anchor, Button, Group, Text } from "@mantine/core";
import { ShareNetworkIcon } from "@phosphor-icons/react";
import { Link, useParams, useSearch } from "@tanstack/react-router";
import { type ReactNode } from "react";
import { teamLabel } from "@backend/features/teams/contract";
import { NavbarRow, SettingsControls } from "../../../components/app-navbar";
import { useIsNarrow } from "../../../lib/layout";
import {
    FontWeight,
    IconSize,
    StatusColor
} from "../../../lib/style-constants";
import styles from "../../../lib/styles.module.css";
import { m } from "../../../paraglide/messages";
import { openShare } from "../open-modals";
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
                {studioId && <ShareButton studioId={studioId} />}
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
    return (
        <Text truncate>
            {studio.name}{" "}
            <Text span inherit c={StatusColor.DIMMED}>
                {studio.team ? teamLabel(studio.team) : m.studioExample()}
            </Text>
        </Text>
    );
}

function ShareButton(props: RobotProps): ReactNode {
    const { studioId } = props;
    const { link } = useSearch({ strict: false });
    const { data: studio } = useStudioQuery(studioId, link);
    const isNarrow = useIsNarrow();
    if (!studio?.manage) return null;
    // Its words would leave no room for the robot's name
    if (isNarrow) {
        return (
            <ActionIcon
                title={m.studioShare()}
                my="auto"
                size="input-sm"
                onClick={() => openShare(studioId, link)}
            >
                <ShareNetworkIcon size={IconSize.CONTROL} />
            </ActionIcon>
        );
    }
    return (
        <Button
            my="auto"
            size="compact-sm"
            leftSection={<ShareNetworkIcon />}
            onClick={() => openShare(studioId, link)}
        >
            {m.studioShare()}
        </Button>
    );
}
