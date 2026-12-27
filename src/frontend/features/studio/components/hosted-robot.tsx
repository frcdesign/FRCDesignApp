import { Button } from "@mantine/core";
import {
    ArrowClockwiseIcon,
    ArrowRightIcon,
    RobotIcon
} from "@phosphor-icons/react";
import { useCanGoBack, useNavigate, useRouter } from "@tanstack/react-router";
import { type ReactNode, useState } from "react";
import type { StudioOut } from "@backend/features/studio/contract";
import {
    PageError,
    PageLoading,
    PageNotice
} from "../../../components/app-notice";
import { Callout, CalloutButton } from "../../../components/callout";
import { Status } from "../../../lib/status";
import { IconSize } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import { AssemblyViewer } from "../../assemblies/components/assembly-viewer";
import { STUDIO_URL } from "../navigation";
import { CompareVersions, ProposalChanges } from "./compare-versions";
import { ProposalNotice } from "./proposal-notice";
import { openShare } from "../open-modals";
import {
    type ShownDocument,
    usePackQueries,
    useReportQuery,
    useSceneQuery,
    useVersionQuery
} from "../queries";
import { useHostedComments } from "../use-hosted-comments";
import { versionLabel } from "../version-label";

interface HostedRobotProps {
    studio: StudioOut;
    /** The view-only link's token it was opened with. */
    link: string | undefined;
    /** An earlier version to show in place of the newest. */
    version?: number;
    /** The version to show what's changed since. */
    compare?: number;
    /** Whether to show all that a proposal changes. */
    changes?: true;
    /** The file of the assembly inside it to show in place of the whole robot. */
    assembly?: string;
}

/** A robot as it was last published or in an earlier version, or how to publish it. */
export function HostedRobot(props: HostedRobotProps): ReactNode {
    const { studio, link, version, compare, changes, assembly } = props;
    const navigate = useNavigate();
    const router = useRouter();
    const canGoBack = useCanGoBack();
    const show = (search: Omit<HostedRobotProps, "studio" | "link">) =>
        void navigate({
            to: `${STUDIO_URL}/$studioId`,
            params: { studioId: studio.id },
            search: { link, ...search }
        });
    const closeCompared = () => (canGoBack ? router.history.back() : show({}));
    const open = (file: string) => show({ version, assembly: file });
    if (compare !== undefined) {
        return (
            <CompareVersions
                studioId={studio.id}
                link={link}
                from={compare}
                onClose={closeCompared}
            />
        );
    }
    if (changes && studio.proposal) {
        return (
            <ProposalChanges
                studioId={studio.id}
                note={studio.proposal.description}
                onClose={closeCompared}
            />
        );
    }
    if (version !== undefined) {
        return (
            <EarlierVersion
                studio={studio}
                number={version}
                assembly={assembly}
                onOpen={open}
            />
        );
    }
    if (studio.documents.length > 0) {
        return (
            <PublishedRobot
                studio={studio}
                link={link}
                assembly={assembly}
                onOpen={open}
                onCompare={(from) => show({ compare: from })}
                notice={
                    studio.proposal && (
                        <ProposalNotice
                            proposal={studio.proposal}
                            onSeeChanges={() => show({ changes: true })}
                        />
                    )
                }
            />
        );
    }
    return (
        <PageNotice
            icon={<RobotIcon size={IconSize.SECTION} />}
            title={m.studioNotPublished()}
            description={studio.manage && m.studioNotPublishedHelp()}
            action={
                studio.manage && (
                    <Button onClick={() => openShare(studio.id, link)}>
                        {m.studioShare()}
                    </Button>
                )
            }
        />
    );
}

interface EarlierVersionProps extends Pick<
    PublishedRobotProps,
    "studio" | "assembly" | "onOpen"
> {
    number: number;
}

function EarlierVersion(props: EarlierVersionProps): ReactNode {
    const { studio, number, assembly, onOpen } = props;
    const versionQuery = useVersionQuery(studio.id, number);
    const navigate = useNavigate();
    if (versionQuery.isPending) {
        return <PageLoading title={m.studioRobotLoading()} />;
    }
    if (versionQuery.isError) {
        return (
            <PageError
                title={m.studioRobotFailed()}
                error={versionQuery.error}
            />
        );
    }
    const { documents, ...version } = versionQuery.data;
    return (
        <PublishedRobot
            // Comments are about the robot as it is now
            studio={{ ...studio, documents, canComment: false }}
            link={undefined}
            assembly={assembly}
            onOpen={onOpen}
            notice={
                <Callout
                    text={m.studioVersionViewing({
                        name: versionLabel(version)
                    })}
                    action={
                        <CalloutButton
                            icon={<ArrowRightIcon />}
                            onClick={() =>
                                void navigate({
                                    to: `${STUDIO_URL}/$studioId`,
                                    params: { studioId: studio.id }
                                })
                            }
                        >
                            {m.studioVersionBack()}
                        </CalloutButton>
                    }
                />
            }
        />
    );
}

interface PublishedRobotProps {
    studio: StudioOut;
    link: string | undefined;
    /** The file of the one to show: the whole robot without. */
    assembly: string | undefined;
    onOpen: (file: string) => void;
    notice?: ReactNode;
    /** Shows what changed since a version; absent where there's no other to compare with. */
    onCompare?: (from: number) => void;
}

function PublishedRobot(props: PublishedRobotProps): ReactNode {
    const { studio, link, assembly, onOpen, notice, onCompare } = props;
    const { id, documents, version } = studio;
    const asked =
        documents.find((document) => document.file === assembly) ??
        documents[0];
    const sceneQuery = useSceneQuery(id, link, asked);
    // One that fails to open leaves the last one shown
    const [last, setLast] = useState<ShownDocument>();
    if (sceneQuery.data && sceneQuery.data !== last) setLast(sceneQuery.data);
    const shown = sceneQuery.data ?? last;
    const {
        packs,
        isError: isMissingParts,
        retry
    } = usePackQueries(id, link, shown?.scene);
    const reportQuery = useReportQuery(id, link, shown?.document ?? asked);
    const comments = useHostedComments(studio, shown);

    if (shown === undefined) {
        return sceneQuery.isError ? (
            <PageError title={m.studioRobotFailed()} error={sceneQuery.error} />
        ) : (
            <PageLoading title={m.studioRobotLoading()} />
        );
    }
    const { isFetching } = sceneQuery;
    const failed = sceneQuery.isError
        ? {
              text: m.studioAssemblyFailed({ name: asked.name }),
              retry: () => void sceneQuery.refetch()
          }
        : isMissingParts
          ? { text: m.studioPartsFailed(), retry }
          : undefined;
    return (
        <AssemblyViewer
            key={shown.document.file}
            scene={shown.scene}
            packs={packs}
            file={shown.document.file}
            report={reportQuery.data}
            documents={documents}
            opening={isFetching ? asked.file : undefined}
            onOpen={onOpen}
            comments={comments}
            versions={
                onCompare && version !== undefined && version > 1
                    ? { version, onCompare }
                    : undefined
            }
            notice={
                failed && !isFetching ? (
                    <Callout
                        status={Status.ERROR}
                        text={failed.text}
                        action={
                            <CalloutButton
                                status={Status.ERROR}
                                icon={<ArrowClockwiseIcon />}
                                onClick={failed.retry}
                            >
                                {m.studioRetry()}
                            </CalloutButton>
                        }
                    />
                ) : (
                    notice
                )
            }
        />
    );
}
