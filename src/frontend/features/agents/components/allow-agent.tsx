import { Button, Card, Group, Stack, Text, Title } from "@mantine/core";
import { WarningIcon } from "@phosphor-icons/react";
import { type ReactNode } from "react";
import {
    findOAuthClient,
    unpackRequest
} from "@backend/features/agents/contract";
import { SectionNotice } from "../../../components/app-notice";
import { IconSize, StatusColor } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import { useAllowAgentMutation } from "../queries";

interface AllowAgentProps {
    /** What the app asked, as `allowPath` packs it. */
    request: string;
}

/** Lets Claude or ChatGPT act for whoever is signed in, once they say so. */
export function AllowAgent(props: AllowAgentProps): ReactNode {
    const { request } = props;
    const allow = useAllowAgentMutation();
    const client = findOAuthClient(unpackRequest(request));
    if (!client) {
        return (
            <SectionNotice
                icon={
                    <WarningIcon
                        size={IconSize.SECTION}
                        color={StatusColor.WARNING}
                    />
                }
                title={m.asterAllowUnknown()}
                description={m.asterAllowUnknownDescription()}
            />
        );
    }
    // Still so once it's answered, while the browser goes back
    const isAnswering = allow.isPending || allow.isSuccess;
    const isAllowing = allow.variables?.isAllowed;
    return (
        <Card>
            <Stack>
                <Title order={3}>{m.asterAllow({ app: client.name })}</Title>
                <Text>{m.asterConnectAgentDescription()}</Text>
                <Text c={StatusColor.DIMMED}>
                    {m.asterAllowReturn({
                        site: new URL(client.redirectUri).hostname
                    })}
                </Text>
                <Group justify="flex-end">
                    <Button
                        variant="default"
                        loading={isAnswering && !isAllowing}
                        disabled={isAnswering}
                        onClick={() =>
                            allow.mutate({ request, isAllowed: false })
                        }
                    >
                        {m.asterAllowCancel()}
                    </Button>
                    <Button
                        loading={isAnswering && isAllowing}
                        disabled={isAnswering}
                        onClick={() =>
                            allow.mutate({ request, isAllowed: true })
                        }
                    >
                        {m.asterConnect()}
                    </Button>
                </Group>
            </Stack>
        </Card>
    );
}
