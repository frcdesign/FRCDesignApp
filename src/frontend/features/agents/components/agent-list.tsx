import { Button, Card, Group, Stack, Text, Title } from "@mantine/core";
import { SparkleIcon } from "@phosphor-icons/react";
import { type ReactNode } from "react";
import {
    SectionError,
    SectionLoading,
    SectionNotice
} from "../../../components/app-notice";
import { IconSize, StatusColor } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import { useAgentsQuery, useDisconnectAgentMutation } from "../queries";

interface AgentListProps {
    /** Whether to say so when there are none. */
    isEmptyShown: boolean;
}

/** The agents that act for whoever is signed in. */
export function AgentList(props: AgentListProps): ReactNode {
    const { isEmptyShown } = props;
    const agentsQuery = useAgentsQuery();
    const disconnect = useDisconnectAgentMutation();
    if (agentsQuery.isPending) {
        return <SectionLoading title={m.studioAgentsLoading()} />;
    }
    if (agentsQuery.isError) {
        return (
            <SectionError
                title={m.studioAgentsFailed()}
                error={agentsQuery.error}
            />
        );
    }
    const { agents } = agentsQuery.data;
    if (agents.length === 0) {
        if (!isEmptyShown) return null;
        return (
            <SectionNotice
                icon={<SparkleIcon size={IconSize.SECTION} />}
                title={m.studioNoAgents()}
                description={m.studioNoAgentsDescription()}
            />
        );
    }
    return (
        <Stack>
            <Title order={3}>{m.studioAgents()}</Title>
            {agents.map(({ id, name, lastUsedAt }) => (
                <Card key={id}>
                    <Group justify="space-between" wrap="nowrap">
                        <div style={{ minWidth: 0 }}>
                            <Text truncate>{name}</Text>
                            <Text size="sm" c={StatusColor.DIMMED}>
                                {m.studioAgentLastUsed({
                                    date: new Date(
                                        lastUsedAt
                                    ).toLocaleDateString(undefined, {
                                        dateStyle: "medium"
                                    })
                                })}
                            </Text>
                        </div>
                        <Button
                            variant="default"
                            miw="fit-content"
                            loading={
                                disconnect.isPending &&
                                disconnect.variables === id
                            }
                            onClick={() => disconnect.mutate(id)}
                        >
                            {m.studioDisconnect()}
                        </Button>
                    </Group>
                </Card>
            ))}
        </Stack>
    );
}
