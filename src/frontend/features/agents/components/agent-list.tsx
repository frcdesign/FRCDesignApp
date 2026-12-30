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
    /** Whether it's headed, where nothing above says what it lists. @default true */
    isTitled?: boolean;
}

/** The agents that act for whoever is signed in. */
export function AgentList(props: AgentListProps): ReactNode {
    const { isEmptyShown, isTitled = true } = props;
    const agentsQuery = useAgentsQuery();
    const disconnect = useDisconnectAgentMutation();
    if (agentsQuery.isPending) {
        return <SectionLoading title={m.asterAgentsLoading()} />;
    }
    if (agentsQuery.isError) {
        return (
            <SectionError
                title={m.asterAgentsFailed()}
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
                title={m.asterNoAgents()}
                description={m.asterNoAgentsDescription()}
            />
        );
    }
    return (
        <Stack>
            {isTitled && <Title order={3}>{m.asterAgents()}</Title>}
            {agents.map(({ id, name, lastUsedAt }) => (
                <Card key={id}>
                    <Group justify="space-between" wrap="nowrap">
                        <div style={{ minWidth: 0 }}>
                            <Text truncate>{name}</Text>
                            <Text size="sm" c={StatusColor.DIMMED}>
                                {m.asterAgentLastUsed({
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
                            {m.asterDisconnect()}
                        </Button>
                    </Group>
                </Card>
            ))}
        </Stack>
    );
}
