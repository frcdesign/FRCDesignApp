import { Button, Group, SimpleGrid, Stack, Text } from "@mantine/core";
import {
    ArrowSquareOutIcon,
    LightbulbIcon,
    PencilSimpleIcon,
    PlusIcon
} from "@phosphor-icons/react";
import type { ReactNode } from "react";
import type { DesignOut } from "@backend/features/aster/contract";
import {
    SectionError,
    SectionLoading,
    SectionNotice
} from "../../../components/app-notice";
import { IconSize, StatusColor } from "../../../lib/style-constants";
import { openUrlInNewTab } from "../../../lib/url";
import { m } from "../../../paraglide/messages";
import { openMethodForm, openRecordForm } from "../open-method-forms";
import { useRobotMethodsQuery } from "../queries";
import { MethodCard } from "./method-card";

interface RobotMethodsProps {
    design: DesignOut;
    link: string | undefined;
}

/** When a robot played, and what worked on it. Whoever can change the robot changes them here. */
export function RobotMethods(props: RobotMethodsProps): ReactNode {
    const { design, link } = props;
    const { id, record, documents, manage } = design;
    const methodsQuery = useRobotMethodsQuery(id, link);
    const cadUrl = record?.cadUrl;
    if (!record) {
        return (
            <SectionNotice
                icon={<LightbulbIcon size={IconSize.SECTION} />}
                title={m.asterMethodsNone()}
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
    const add = manage && (
        <Button
            leftSection={<PlusIcon />}
            onClick={() => openMethodForm(id, documents)}
        >
            {m.asterMethodAdd()}
        </Button>
    );
    return (
        <Stack>
            <Group justify="space-between" wrap="wrap">
                <Text c={StatusColor.DIMMED}>
                    {[
                        m.asterSeasonOf({ season: String(record.season) }),
                        record.results
                    ]
                        .filter(Boolean)
                        .join(" · ")}
                </Text>
                <Group gap="xs" wrap="wrap">
                    {cadUrl && (
                        <Button
                            variant="default"
                            leftSection={<ArrowSquareOutIcon />}
                            onClick={() => openUrlInNewTab(cadUrl)}
                        >
                            {m.asterMethodOpenCad()}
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
                    {add}
                </Group>
            </Group>
            {methodsQuery.isPending ? (
                <SectionLoading title={m.asterMethodsLoading()} />
            ) : methodsQuery.isError ? (
                <SectionError
                    title={m.asterMethodsFailed()}
                    error={methodsQuery.error}
                />
            ) : methodsQuery.data.methods.length === 0 ? (
                <SectionNotice
                    icon={<LightbulbIcon size={IconSize.SECTION} />}
                    title={m.asterMethodsNone()}
                />
            ) : (
                <SimpleGrid cols={{ base: 1, sm: 2 }}>
                    {methodsQuery.data.methods.map((method) => (
                        <MethodCard
                            key={method.id}
                            method={method}
                            canApprove={methodsQuery.data.canApprove}
                            link={link}
                            isOnRobot
                            onEdit={
                                manage &&
                                (() => openMethodForm(id, documents, method))
                            }
                        />
                    ))}
                </SimpleGrid>
            )}
        </Stack>
    );
}
