import { Container } from "@mantine/core";
import { LockIcon } from "@phosphor-icons/react";
import { createFileRoute } from "@tanstack/react-router";
import type { ReactNode } from "react";
import {
    PageError,
    PageLoading,
    PageNotice
} from "../../../components/app-notice";
import { ChecksPage } from "../../../features/aster/components/checks-page";
import { useChecksQuery } from "../../../features/aster/queries";
import { useIsWikiAdmin } from "../../../features/aster/use-review";
import { useAccessData } from "../../../features/auth/access-level";
import { IconSize } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";

export const Route = createFileRoute("/aster/articles/checks")({
    component: Checks
});

function Checks(): ReactNode {
    const { isPending } = useAccessData();
    const isAdmin = useIsWikiAdmin();
    const { data, error } = useChecksQuery(isAdmin);
    if (!isPending && !isAdmin) {
        return (
            <PageNotice
                icon={<LockIcon size={IconSize.SECTION} />}
                title={m.asterChecksAdmins()}
            />
        );
    }
    if (!data) {
        return error ? (
            <PageError title={m.asterChecksFailed()} error={error} />
        ) : (
            <PageLoading title={m.asterChecksLoading()} />
        );
    }
    return (
        <Container size="xl" py="xl">
            <ChecksPage {...data} />
        </Container>
    );
}
