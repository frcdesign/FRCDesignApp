import { Button, Group, Stack, Text } from "@mantine/core";
import {
    ArrowSquareOutIcon,
    InfoIcon,
    PencilSimpleIcon
} from "@phosphor-icons/react";
import type { ReactNode } from "react";
import type { DesignOut } from "@backend/features/aster/contract";
import { blueAllianceUrl } from "@backend/features/aster/records-contract";
import { SectionNotice } from "../../../components/app-notice";
import { IconSize, StatusColor } from "../../../lib/style-constants";
import { openUrlInNewTab } from "../../../lib/url";
import { m } from "../../../paraglide/messages";
import { openRecordForm } from "../open-record-form";
import { robotTeamLine, seasonLine } from "../record-values";

interface RobotAboutProps {
    design: DesignOut;
    link: string | undefined;
}

/** When a robot played. Whoever can change the robot says when here. */
export function RobotAbout(props: RobotAboutProps): ReactNode {
    const { design, link } = props;
    const { id, team, record, manage } = design;
    const cadUrl = record?.cadUrl;
    if (!record) {
        return (
            <SectionNotice
                icon={<InfoIcon size={IconSize.SECTION} />}
                title={m.asterRecordNone()}
                description={m.asterPastRobotDescription()}
                action={
                    manage && (
                        <Button onClick={() => openRecordForm(id, link)}>
                            {m.asterPastRobot()}
                        </Button>
                    )
                }
            />
        );
    }
    const blueAlliance = blueAllianceUrl(team, record);
    return (
        <Stack>
            <Group justify="space-between" wrap="wrap">
                <Stack gap={0}>
                    <Text c={StatusColor.DIMMED}>
                        {robotTeamLine(team, record)}
                    </Text>
                    <Text c={StatusColor.DIMMED}>{seasonLine(record)}</Text>
                </Stack>
                <Group gap="xs" wrap="wrap">
                    {cadUrl && (
                        <Button
                            variant="default"
                            leftSection={<ArrowSquareOutIcon />}
                            onClick={() => openUrlInNewTab(cadUrl)}
                        >
                            {m.asterOpenCad()}
                        </Button>
                    )}
                    {blueAlliance && (
                        <Button
                            variant="default"
                            leftSection={<ArrowSquareOutIcon />}
                            onClick={() => openUrlInNewTab(blueAlliance)}
                        >
                            {m.asterBlueAlliance()}
                        </Button>
                    )}
                    {manage && (
                        <Button
                            variant="default"
                            leftSection={<PencilSimpleIcon />}
                            onClick={() => openRecordForm(id, link, record)}
                        >
                            {m.asterRecordEdit()}
                        </Button>
                    )}
                </Group>
            </Group>
        </Stack>
    );
}
