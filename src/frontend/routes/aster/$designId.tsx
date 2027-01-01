import { createFileRoute } from "@tanstack/react-router";
import { type ReactNode } from "react";
import { LockIcon } from "@phosphor-icons/react";
import { ApiErrorKind } from "@backend/lib/api-error";
import * as z from "zod";
import { VIEW_IDS } from "../../../../skill/src/assembly/view-ids.ts";
import {
    PageError,
    PageLoading,
    PageNotice
} from "../../components/app-notice";
import { useAgentJobs } from "../../features/aster/agent/agent-jobs";
import { HostedRobot } from "../../features/aster/components/hosted-robot";
import { SECTIONS } from "../../features/assemblies/section-name";
import { SignInNotice } from "../../features/aster/components/sign-in-notice";
import { useCountOpening, useDesignQuery } from "../../features/aster/queries";
import { useAiChanges } from "../../features/aster/use-ai-changes";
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
    /** The version to stop at, in place of the newest. */
    to: z.int().positive().optional().catch(undefined),
    /** Whether to show all that a proposal changes. */
    changes: z.literal(true).optional().catch(undefined),
    /** The file of an assembly inside the robot, shown by itself. */
    assembly: z.string().optional().catch(undefined),
    /** What to point out in it, with commas between. */
    parts: z.string().optional().catch(undefined),
    /** Which of its parts to show, and how. */
    view: z.enum(VIEW_IDS).optional().catch(undefined),
    /** The pose it opens in. */
    pose: z.string().optional().catch(undefined),
    /** The list that's over it on a phone. */
    list: z.enum(SECTIONS).optional().catch(undefined)
});

type RobotSearch = z.infer<typeof RobotSearchType>;

export const Route = createFileRoute("/aster/$designId")({
    component: RobotPage,
    validateSearch: (search: Record<string, unknown>): RobotSearch =>
        parseSearch(RobotSearchType, search)
});

function RobotPage(): ReactNode {
    const { designId } = Route.useParams();
    const {
        link,
        version,
        compare,
        to,
        changes,
        assembly,
        parts,
        view,
        pose,
        list
    } = Route.useSearch();
    const designQuery = useDesignQuery(designId, link);
    useCountOpening(designId, link, designQuery.data !== undefined);
    const { canComment = false, isExample } = designQuery.data ?? {};
    useAiChanges(designId, canComment);
    useAgentJobs(designId, canComment && !isExample);
    if (designQuery.isPending) {
        return <PageLoading title={m.asterRobotLoading()} />;
    }
    const { error } = designQuery;
    if (
        error instanceof AppError &&
        error.body.kind === ApiErrorKind.SIGN_IN_REQUIRED
    ) {
        return <SignInNotice title={m.asterSignInRobot()} isPage />;
    }
    if (error instanceof AppError && error.body.kind === ApiErrorKind.HANDLED) {
        return (
            <PageNotice
                icon={<LockIcon size={IconSize.SECTION} />}
                title={error.body.message}
            />
        );
    }
    // One that fails to be read again stays as it was
    if (!designQuery.data) {
        return (
            <PageError title={m.asterRobotFailed()} error={designQuery.error} />
        );
    }
    return (
        <HostedRobot
            key={`${designId} ${version} ${compare} ${to} ${changes} ${parts}`}
            design={designQuery.data}
            link={link}
            version={version}
            compare={compare}
            to={to}
            changes={changes}
            assembly={assembly}
            parts={parts?.split(",")}
            view={view}
            pose={pose}
            list={list}
        />
    );
}
