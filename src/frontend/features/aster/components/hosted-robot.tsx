import { Button, Container } from "@mantine/core";
import {
    ArrowClockwiseIcon,
    ArrowRightIcon,
    RobotIcon
} from "@phosphor-icons/react";
import { useCanGoBack, useNavigate, useRouter } from "@tanstack/react-router";
import { type ReactNode, useState } from "react";
import type { DesignOut } from "@backend/features/aster/contract";
import type { AssemblyScene } from "../../../../../skill/src/assembly/scene.ts";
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
import type { ViewId } from "../../../../../skill/src/assembly/view-ids.ts";
import type { Packs } from "../../assemblies/assembly-stage";
import { ASTER_URL } from "../navigation";
import { CleanupNotice } from "./cleanup-notice";
import { CompareVersions, ProposalChanges } from "./compare-versions";
import { MethodLinks } from "./method-links";
import { ProposalNotice } from "./proposal-notice";
import { RobotMethods } from "./robot-methods";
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
    design: DesignOut;
    /** The view-only link's token it was opened with. */
    link: string | undefined;
    /** An earlier version to show in place of the newest. */
    version?: number;
    /** The version to show what's changed since. */
    compare?: number;
    /** The version to stop at, in place of the newest. */
    to?: number;
    /** Whether to show all that a proposal changes. */
    changes?: true;
    /** The file of the assembly inside it to show in place of the whole robot. */
    assembly?: string;
    /** What to point out in it. */
    parts?: string[];
    /** Which of its parts to show, and how. */
    view?: ViewId;
    /** Whether its plates are being gone through. */
    review?: true;
}

/** A robot as it was last published or in an earlier version, or how to publish it. */
export function HostedRobot(props: HostedRobotProps): ReactNode {
    const { design, link, version, compare, to } = props;
    const { changes, assembly, parts, view, review } = props;
    const navigate = useNavigate();
    const router = useRouter();
    const canGoBack = useCanGoBack();
    const show = (
        search: Omit<HostedRobotProps, "design" | "link" | "parts"> & {
            parts?: string;
        }
    ) =>
        void navigate({
            to: `${ASTER_URL}/$designId`,
            params: { designId: design.id },
            search: { link, ...search }
        });
    const showView = (view: ViewId | undefined) =>
        void navigate({
            to: `${ASTER_URL}/$designId`,
            params: { designId: design.id },
            search: { link, version, assembly, view },
            replace: true
        });
    // Going back from it is to the robot
    const setReviewing = (isOpen: boolean) =>
        void navigate({
            to: `${ASTER_URL}/$designId`,
            params: { designId: design.id },
            search: { link, assembly, view, review: isOpen || undefined },
            replace: !isOpen
        });
    const closeCompared = () => (canGoBack ? router.history.back() : show({}));
    const open = (file: string) => show({ version, assembly: file });
    if (compare !== undefined) {
        return (
            <CompareVersions
                design={design}
                link={link}
                from={compare}
                to={to}
                onClose={closeCompared}
                onShowParts={(names) => show({ parts: names.join(",") })}
            />
        );
    }
    if (changes && design.proposal) {
        return (
            <ProposalChanges
                designId={design.id}
                note={design.proposal.description}
                onClose={closeCompared}
            />
        );
    }
    if (version !== undefined) {
        return (
            <EarlierVersion
                design={design}
                number={version}
                assembly={assembly}
                view={view}
                onView={showView}
                onOpen={open}
            />
        );
    }
    if (design.documents.length > 0) {
        return (
            <PublishedRobot
                design={design}
                link={link}
                assembly={assembly}
                parts={parts}
                view={view}
                onView={showView}
                review={{ isOpen: review ?? false, onChange: setReviewing }}
                onOpen={open}
                onCompare={(from) => show({ compare: from })}
                notice={
                    design.proposal ? (
                        <ProposalNotice
                            proposal={design.proposal}
                            onSeeChanges={() => show({ changes: true })}
                        />
                    ) : (
                        design.manage &&
                        design.published?.isImported && (
                            <CleanupNotice design={design} />
                        )
                    )
                }
            />
        );
    }
    if (design.record) {
        return (
            <Container size="xl" py="xl">
                <RobotMethods design={design} link={link} />
            </Container>
        );
    }
    return (
        <PageNotice
            icon={<RobotIcon size={IconSize.SECTION} />}
            title={m.asterNotPublished()}
            description={design.manage && m.asterNotPublishedHelp()}
            action={
                design.manage && (
                    <Button onClick={() => openShare(design.id, link)}>
                        {m.asterShare()}
                    </Button>
                )
            }
        />
    );
}

interface EarlierVersionProps extends Pick<
    PublishedRobotProps,
    "design" | "assembly" | "view" | "onView" | "onOpen"
> {
    number: number;
}

function EarlierVersion(props: EarlierVersionProps): ReactNode {
    const { design, number, assembly, view, onView, onOpen } = props;
    const versionQuery = useVersionQuery(design.id, number);
    const navigate = useNavigate();
    if (versionQuery.isPending) {
        return <PageLoading title={m.asterRobotLoading()} />;
    }
    if (versionQuery.isError) {
        return (
            <PageError
                title={m.asterRobotFailed()}
                error={versionQuery.error}
            />
        );
    }
    const { documents, ...version } = versionQuery.data;
    return (
        <PublishedRobot
            // Comments are about the robot as it is now
            design={{ ...design, documents, canComment: false }}
            link={undefined}
            assembly={assembly}
            view={view}
            onView={onView}
            onOpen={onOpen}
            notice={
                <Callout
                    text={m.asterVersionViewing({
                        name: versionLabel(version)
                    })}
                    action={
                        <CalloutButton
                            icon={<ArrowRightIcon />}
                            onClick={() =>
                                void navigate({
                                    to: `${ASTER_URL}/$designId`,
                                    params: { designId: design.id }
                                })
                            }
                        >
                            {m.asterVersionBack()}
                        </CalloutButton>
                    }
                />
            }
        />
    );
}

/** An assembly with every part of it there to draw. */
interface Drawn {
    file: string;
    scene: AssemblyScene;
    packs: Packs;
}

interface PublishedRobotProps {
    design: DesignOut;
    link: string | undefined;
    /** The file of the one to show: the whole robot without. */
    assembly: string | undefined;
    /** What to point out in it at first. */
    parts?: string[];
    view: ViewId | undefined;
    onView: (view: ViewId | undefined) => void;
    review?: { isOpen: boolean; onChange: (isOpen: boolean) => void };
    onOpen: (file: string) => void;
    notice?: ReactNode;
    /** Shows what changed since a version; absent where there's no other to compare with. */
    onCompare?: (from: number) => void;
}

function PublishedRobot(props: PublishedRobotProps): ReactNode {
    const { design, link, assembly, parts, view, onView } = props;
    const { review, onOpen, notice, onCompare } = props;
    const { id, documents, version } = design;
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
    // One that changes while it's shown stays as it was until all of it has come
    const [whole, setWhole] = useState<Drawn>();
    if (
        shown &&
        whole?.scene !== shown.scene &&
        packs.every((pack) => pack !== undefined)
    ) {
        setWhole({ file: shown.document.file, scene: shown.scene, packs });
    }
    const reportQuery = useReportQuery(id, link, shown?.document ?? asked);
    const comments = useHostedComments(design, shown);

    if (shown === undefined) {
        return sceneQuery.isError ? (
            <PageError title={m.asterRobotFailed()} error={sceneQuery.error} />
        ) : (
            <PageLoading title={m.asterRobotLoading()} />
        );
    }
    const { isFetching } = sceneQuery;
    const drawn =
        whole?.file === shown.document.file
            ? whole
            : { scene: shown.scene, packs };
    const failed = sceneQuery.isError
        ? {
              text: m.asterAssemblyFailed({ name: asked.name }),
              retry: () => void sceneQuery.refetch()
          }
        : isMissingParts
          ? { text: m.asterPartsFailed(), retry }
          : undefined;
    return (
        <AssemblyViewer
            key={shown.document.file}
            scene={drawn.scene}
            packs={drawn.packs}
            file={shown.document.file}
            report={reportQuery.data}
            documents={documents}
            pointedOut={parts}
            startingView={view}
            onView={onView}
            review={review}
            opening={isFetching ? asked.file : undefined}
            onOpen={onOpen}
            isChecked={!(design.isExample && design.record)}
            renderMethods={(topic) => <MethodLinks topic={topic} />}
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
                                {m.asterRetry()}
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
