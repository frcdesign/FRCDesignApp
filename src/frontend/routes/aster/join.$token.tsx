import { Button } from "@mantine/core";
import { SignInIcon, UsersThreeIcon } from "@phosphor-icons/react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { type ReactNode } from "react";
import { teamLabel } from "@backend/features/teams/contract";
import { ApiErrorKind } from "@backend/lib/api-error";
import {
    PageError,
    PageLoading,
    PageNotice
} from "../../components/app-notice";
import { useSignIn } from "../../features/accounts/use-sign-in";
import { ASTER_URL } from "../../features/aster/navigation";
import { useNeedsIdentity } from "../../features/auth/access-level";
import {
    useInviteQuery,
    useJoinTeamMutation
} from "../../features/teams/queries";
import { AppError } from "../../lib/errors";
import { IconSize } from "../../lib/style-constants";
import { m } from "../../paraglide/messages";

export const Route = createFileRoute("/aster/join/$token")({
    component: JoinPage
});

/** Where a team's invite link goes. */
function JoinPage(): ReactNode {
    const { token } = Route.useParams();
    const inviteQuery = useInviteQuery(token);
    const join = useJoinTeamMutation(token);
    const needsIdentity = useNeedsIdentity();
    const signIn = useSignIn();
    const navigate = useNavigate();
    const icon = <UsersThreeIcon size={IconSize.SECTION} />;
    const openAster = () => void navigate({ to: ASTER_URL });

    if (inviteQuery.isPending) {
        return <PageLoading title={m.teamJoinLoading()} />;
    }
    if (inviteQuery.isError) {
        const { error } = inviteQuery;
        return error instanceof AppError &&
            error.body.kind === ApiErrorKind.HANDLED ? (
            <PageNotice icon={icon} title={error.body.message} />
        ) : (
            <PageError title={m.teamJoinFailed()} error={error} />
        );
    }
    const team = teamLabel(inviteQuery.data.first);
    if (needsIdentity) {
        return (
            <PageNotice
                icon={icon}
                title={m.teamJoinSignIn({ team })}
                action={
                    <Button leftSection={<SignInIcon />} onClick={signIn}>
                        {m.asterSignInButton()}
                    </Button>
                }
            />
        );
    }
    if (inviteQuery.data.isMember) {
        return (
            <PageNotice
                icon={icon}
                title={m.teamJoinAlready({ team })}
                action={<Button onClick={openAster}>{m.teamJoinOpen()}</Button>}
            />
        );
    }
    return (
        <PageNotice
            icon={icon}
            title={m.teamJoinTitle({ team })}
            description={m.teamJoinDescription()}
            action={
                <Button
                    loading={join.isPending}
                    onClick={() =>
                        join.mutate(undefined, { onSuccess: openAster })
                    }
                >
                    {m.teamJoinButton()}
                </Button>
            }
        />
    );
}
