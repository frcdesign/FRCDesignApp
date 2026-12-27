import { Button } from "@mantine/core";
import {
    ArrowClockwiseIcon,
    ArrowRightIcon,
    RobotIcon
} from "@phosphor-icons/react";
import { useNavigate } from "@tanstack/react-router";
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
import { CompareVersions } from "./compare-versions";
import { openShare } from "../open-modals";
import {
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
}

/** A robot as it was last published or in an earlier version, or how to publish it. */
export function HostedRobot(props: HostedRobotProps): ReactNode {
    const { studio, link, version, compare } = props;
    const navigate = useNavigate();
    const showCompared = (from?: number) =>
        void navigate({
            to: `${STUDIO_URL}/$studioId`,
            params: { studioId: studio.id },
            search: { link, compare: from }
        });
    if (compare !== undefined) {
        return (
            <CompareVersions
                studioId={studio.id}
                link={link}
                from={compare}
                onClose={() => showCompared()}
            />
        );
    }
    if (version !== undefined) {
        return <EarlierVersion studio={studio} number={version} />;
    }
    if (studio.documents.length > 0) {
        return (
            <PublishedRobot
                studio={studio}
                link={link}
                onCompare={showCompared}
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

interface EarlierVersionProps {
    studio: StudioOut;
    number: number;
}

function EarlierVersion(props: EarlierVersionProps): ReactNode {
    const { studio, number } = props;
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
    notice?: ReactNode;
    /** Shows what changed since a version; absent where there's no other to compare with. */
    onCompare?: (from: number) => void;
}

function PublishedRobot(props: PublishedRobotProps): ReactNode {
    const { studio, link, notice, onCompare } = props;
    const { id, documents, version } = studio;
    const [file, setFile] = useState(documents[0].file);
    const asked =
        documents.find((document) => document.file === file) ?? documents[0];
    const sceneQuery = useSceneQuery(id, link, asked);
    const shown = sceneQuery.data;
    const { packs, isError, retry } = usePackQueries(id, link, shown?.scene);
    const reportQuery = useReportQuery(id, link, shown?.document ?? asked);
    const comments = useHostedComments(studio, shown);

    if (shown === undefined) {
        return sceneQuery.isError ? (
            <PageError title={m.studioRobotFailed()} error={sceneQuery.error} />
        ) : (
            <PageLoading title={m.studioRobotLoading()} />
        );
    }
    return (
        <AssemblyViewer
            key={shown.document.file}
            scene={shown.scene}
            packs={packs}
            file={shown.document.file}
            report={reportQuery.data}
            documents={documents}
            opening={sceneQuery.isPlaceholderData ? asked.file : undefined}
            onOpen={setFile}
            comments={comments}
            versions={
                onCompare && version !== undefined && version > 1
                    ? { version, onCompare }
                    : undefined
            }
            notice={
                isError ? (
                    <Callout
                        status={Status.ERROR}
                        text={m.studioPartsFailed()}
                        action={
                            <CalloutButton
                                status={Status.ERROR}
                                icon={<ArrowClockwiseIcon />}
                                onClick={retry}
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
