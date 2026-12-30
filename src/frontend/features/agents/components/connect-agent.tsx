import {
    Button,
    Card,
    Checkbox,
    Group,
    Stack,
    Text,
    Title
} from "@mantine/core";
import { CheckIcon } from "@phosphor-icons/react";
import { type ReactNode, useState } from "react";
import {
    agentCode,
    type ConnectAgentIn
} from "@backend/features/agents/contract";
import {
    AccessLevel,
    isWithinAccessLevel
} from "@backend/features/auth/access-level";
import { DEFAULT_LIBRARY } from "@backend/features/library/library-id";
import { SectionNotice } from "../../../components/app-notice";
import { IconSize, StatusColor } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import { useEveryLibraryAccess } from "../../auth/access-level";
import { useConnectAgentMutation } from "../queries";

interface ConnectAgentProps {
    agent: ConnectAgentIn;
}

/** Lets an agent act for whoever is signed in, once they've checked that it's theirs. */
export function ConnectAgent(props: ConnectAgentProps): ReactNode {
    const { agent } = props;
    const connect = useConnectAgentMutation();
    const { maxAccessLevel } = useEveryLibraryAccess()[DEFAULT_LIBRARY];
    const [canDownload, setCanDownload] = useState(false);
    if (connect.isSuccess) {
        return (
            <SectionNotice
                icon={
                    <CheckIcon
                        size={IconSize.SECTION}
                        color={StatusColor.SUCCESS}
                    />
                }
                title={m.asterConnected()}
                description={m.asterConnectedDescription()}
            />
        );
    }
    return (
        <Card>
            <Stack>
                <Title order={3}>{m.asterConnectAgent()}</Title>
                <Text>{m.asterConnectAgentDescription()}</Text>
                <div>
                    <Text size="xl" ff="monospace">
                        {agentCode(agent.keyHash)}
                    </Text>
                    <Text c={StatusColor.DIMMED}>{agent.name}</Text>
                </div>
                <Text>{m.asterConnectAgentCode()}</Text>
                {isWithinAccessLevel(AccessLevel.ADMIN, maxAccessLevel) && (
                    <Checkbox
                        label={m.asterConnectDownload()}
                        description={m.asterConnectDownloadDescription()}
                        checked={canDownload}
                        onChange={(event) =>
                            setCanDownload(event.currentTarget.checked)
                        }
                    />
                )}
                <Group justify="flex-end">
                    <Button
                        loading={connect.isPending}
                        onClick={() =>
                            connect.mutate({ ...agent, canDownload })
                        }
                    >
                        {m.asterConnect()}
                    </Button>
                </Group>
            </Stack>
        </Card>
    );
}
