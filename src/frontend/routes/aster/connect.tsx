import { Container, Stack } from "@mantine/core";
import { createFileRoute } from "@tanstack/react-router";
import { type ReactNode } from "react";
import {
    AGENT_KEY_HASH,
    MAX_AGENT_NAME_LENGTH
} from "@backend/features/agents/contract";
import * as z from "zod";
import { AgentList } from "../../features/agents/components/agent-list";
import { ConnectAgent } from "../../features/agents/components/connect-agent";
import { useNeedsIdentity } from "../../features/auth/access-level";
import { SignInNotice } from "../../features/aster/components/sign-in-notice";
import { parseSearch } from "../../lib/search-params";
import { m } from "../../paraglide/messages";

/** What the plugin's `login` puts in the url; see `connectPath`. */
const ConnectSearchType = z.object({
    key: z.string().regex(AGENT_KEY_HASH).optional().catch(undefined),
    name: z.string().optional().catch(undefined)
});

type ConnectSearch = z.infer<typeof ConnectSearchType>;

export const Route = createFileRoute("/aster/connect")({
    component: ConnectPage,
    validateSearch: (search: Record<string, unknown>): ConnectSearch =>
        parseSearch(ConnectSearchType, search)
});

function ConnectPage(): ReactNode {
    const { key, name } = Route.useSearch();
    const needsSignIn = useNeedsIdentity();
    const shownName = name?.trim().slice(0, MAX_AGENT_NAME_LENGTH);
    if (needsSignIn) return <SignInNotice title={m.asterSignIn()} isPage />;
    return (
        <Container size="xs" py="xl">
            <Stack gap="xl">
                {key && (
                    <ConnectAgent
                        key={key}
                        agent={{ keyHash: key, name: shownName || "AI agent" }}
                    />
                )}
                <AgentList isEmptyShown={!key} />
            </Stack>
        </Container>
    );
}
