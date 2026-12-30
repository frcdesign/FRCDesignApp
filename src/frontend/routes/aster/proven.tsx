import { Container } from "@mantine/core";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { type ReactNode } from "react";
import * as z from "zod";
import { TOPIC_IDS } from "../../../../skill/src/assembly/topics.ts";
import { MethodLibrary } from "../../features/aster/components/method-library";
import { SignInNotice } from "../../features/aster/components/sign-in-notice";
import { useNeedsIdentity } from "../../features/auth/access-level";
import { parseSearch } from "../../lib/search-params";
import { m } from "../../paraglide/messages";

/** Guides and checks link to a topic here, so its name in the url never changes. */
const MethodSearchType = z.object({
    topic: z.enum(TOPIC_IDS).optional().catch(undefined)
});

type MethodSearch = z.infer<typeof MethodSearchType>;

export const Route = createFileRoute("/aster/proven")({
    component: MethodsPage,
    validateSearch: (search: Record<string, unknown>): MethodSearch =>
        parseSearch(MethodSearchType, search)
});

function MethodsPage(): ReactNode {
    const { topic } = Route.useSearch();
    const navigate = useNavigate();
    const needsSignIn = useNeedsIdentity();
    if (needsSignIn) {
        return <SignInNotice title={m.asterMethodsSignIn()} isPage />;
    }
    return (
        <Container size="xl" py="xl">
            <MethodLibrary
                topic={topic}
                onTopic={(next) =>
                    void navigate({
                        to: "/aster/proven",
                        search: { topic: next }
                    })
                }
            />
        </Container>
    );
}
