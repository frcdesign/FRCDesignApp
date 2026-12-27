import { createFileRoute } from "@tanstack/react-router";
import { type ReactNode } from "react";
import { LockIcon } from "@phosphor-icons/react";
import { ApiErrorKind } from "@backend/lib/api-error";
import * as z from "zod";
import {
    PageError,
    PageLoading,
    PageNotice
} from "../../components/app-notice";
import { HostedRobot } from "../../features/studio/components/hosted-robot";
import { SignInNotice } from "../../features/studio/components/sign-in-notice";
import { useStudioQuery } from "../../features/studio/queries";
import { AppError } from "../../lib/errors";
import { IconSize } from "../../lib/style-constants";
import { parseSearch } from "../../lib/search-params";
import { m } from "../../paraglide/messages";

const RobotSearchType = z.object({
    /** A view-only link's token. */
    link: z.string().optional().catch(undefined),
    /** An earlier version, which only the team can open. */
    version: z.int().positive().optional().catch(undefined),
    /** A version to show what's changed since, which only the team can. */
    compare: z.int().positive().optional().catch(undefined),
    /** Whether to show all that a proposal changes. */
    changes: z.literal(true).optional().catch(undefined),
    /** The file of an assembly inside the robot, shown by itself. */
    assembly: z.string().optional().catch(undefined)
});

type RobotSearch = z.infer<typeof RobotSearchType>;

export const Route = createFileRoute("/studio/$studioId")({
    component: RobotPage,
    validateSearch: (search: Record<string, unknown>): RobotSearch =>
        parseSearch(RobotSearchType, search)
});

function RobotPage(): ReactNode {
    const { studioId } = Route.useParams();
    const { link, version, compare, changes, assembly } = Route.useSearch();
    const studioQuery = useStudioQuery(studioId, link);
    if (studioQuery.isPending) {
        return <PageLoading title={m.studioRobotLoading()} />;
    }
    const { error } = studioQuery;
    if (
        error instanceof AppError &&
        error.body.kind === ApiErrorKind.SIGN_IN_REQUIRED
    ) {
        return <SignInNotice title={m.studioSignInRobot()} isPage />;
    }
    if (error instanceof AppError && error.body.kind === ApiErrorKind.HANDLED) {
        return (
            <PageNotice
                icon={<LockIcon size={IconSize.SECTION} />}
                title={error.body.message}
            />
        );
    }
    if (studioQuery.isError) {
        return (
            <PageError
                title={m.studioRobotFailed()}
                error={studioQuery.error}
            />
        );
    }
    return (
        <HostedRobot
            key={`${studioId} ${version} ${compare} ${changes}`}
            studio={studioQuery.data}
            link={link}
            version={version}
            compare={compare}
            changes={changes}
            assembly={assembly}
        />
    );
}
