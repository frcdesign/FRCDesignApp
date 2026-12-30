import { Container } from "@mantine/core";
import { createFileRoute } from "@tanstack/react-router";
import { type ReactNode } from "react";
import * as z from "zod";
import { AllowAgent } from "../../features/agents/components/allow-agent";
import { SignInNotice } from "../../features/aster/components/sign-in-notice";
import { useNeedsIdentity } from "../../features/auth/access-level";
import { parseSearch } from "../../lib/search-params";
import { m } from "../../paraglide/messages";

/** What an app asked, on its way to being allowed; see `allowPath`. */
const AllowSearchType = z.object({
    request: z.string().optional().catch(undefined)
});

type AllowSearch = z.infer<typeof AllowSearchType>;

export const Route = createFileRoute("/aster/allow")({
    component: AllowPage,
    validateSearch: (search: Record<string, unknown>): AllowSearch =>
        parseSearch(AllowSearchType, search)
});

function AllowPage(): ReactNode {
    const { request = "" } = Route.useSearch();
    const needsSignIn = useNeedsIdentity();
    if (needsSignIn) return <SignInNotice title={m.asterSignIn()} isPage />;
    return (
        <Container size="xs" py="xl">
            <AllowAgent request={request} />
        </Container>
    );
}
