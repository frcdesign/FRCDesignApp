import { Button, Card, Group, Stack, Text, Title } from "@mantine/core";
import { CheckIcon } from "@phosphor-icons/react";
import { type ReactNode } from "react";
import {
    agentCode,
    type ConnectAgentIn
} from "@backend/features/agents/contract";
import { SectionNotice } from "../../../components/app-notice";
import { IconSize, StatusColor } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import { useConnectAgentMutation } from "../queries";

interface ConnectAgentProps {
    agent: ConnectAgentIn;
}

/** Lets an agent act for whoever is signed in, once they've checked that it's theirs. */
export function ConnectAgent(props: ConnectAgentProps): ReactNode {
    const { agent } = props;
    const connect = useConnectAgentMutation();
    if (connect.isSuccess) {
        return (
            <SectionNotice
                icon={
                    <CheckIcon
                        size={IconSize.SECTION}
                        color={StatusColor.SUCCESS}
                    />
                }
                title={m.studioConnected()}
                description={m.studioConnectedDescription()}
            />
        );
    }
    return (
        <Card>
            <Stack>
                <Title order={3}>{m.studioConnectAgent()}</Title>
                <Text>{m.studioConnectAgentDescription()}</Text>
                <div>
                    <Text size="xl" ff="monospace">
                        {agentCode(agent.keyHash)}
                    </Text>
                    <Text c={StatusColor.DIMMED}>{agent.name}</Text>
                </div>
                <Text>{m.studioConnectAgentCode()}</Text>
                <Group justify="flex-end">
                    <Button
                        loading={connect.isPending}
                        onClick={() => connect.mutate(agent)}
                    >
                        {m.studioConnect()}
                    </Button>
                </Group>
            </Stack>
        </Card>
    );
}
