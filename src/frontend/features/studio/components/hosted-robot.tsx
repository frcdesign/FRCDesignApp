import { Button } from "@mantine/core";
import { ArrowClockwiseIcon, RobotIcon } from "@phosphor-icons/react";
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
import { openShare } from "../open-modals";
import { usePackQueries, useReportQuery, useSceneQuery } from "../queries";
import { useHostedComments } from "../use-hosted-comments";

interface HostedRobotProps {
    studio: StudioOut;
    /** The view-only link's token it was opened with. */
    link: string | undefined;
}

/** A robot as it was last published, or how to publish it. */
export function HostedRobot(props: HostedRobotProps): ReactNode {
    const { studio, link } = props;
    if (studio.documents.length > 0) {
        return <PublishedRobot studio={studio} link={link} />;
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

function PublishedRobot(props: HostedRobotProps): ReactNode {
    const { studio, link } = props;
    const { id, documents } = studio;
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
            notice={
                isError && (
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
                )
            }
        />
    );
}
