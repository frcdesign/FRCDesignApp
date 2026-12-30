import { Button, Container } from "@mantine/core";
import {
    ArrowClockwiseIcon,
    ArrowRightIcon,
    RobotIcon
} from "@phosphor-icons/react";
import { useCanGoBack, useNavigate, useRouter } from "@tanstack/react-router";
import { type ReactNode, useState } from "react";
import type {
    DesignDocument,
    DesignOut
} from "@backend/features/aster/contract";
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
import type { Packs } from "../../assemblies/assembly-stage";
import { usePartEditor } from "../editing/use-part-editor";
import { ASTER_URL, PROVEN_URL } from "../navigation";
import { CompareVersions, ProposalChanges } from "./compare-versions";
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
    /** Whether to show all that a proposal changes. */
    changes?: true;
    /** The file of the assembly inside it to show in place of the whole robot. */
    assembly?: string;
}

/** A robot as it was last published or in an earlier version, or how to publish it. */
export function HostedRobot(props: HostedRobotProps): ReactNode {
    const { design, link, version, compare, changes, assembly } = props;
    const navigate = useNavigate();
    const router = useRouter();
    const canGoBack = useCanGoBack();
    const show = (search: Omit<HostedRobotProps, "design" | "link">) =>
        void navigate({
            to: `${ASTER_URL}/$designId`,
            params: { designId: design.id },
            search: { link, ...search }
        });
    const closeCompared = () => (canGoBack ? router.history.back() : show({}));
    const open = (file: string) => show({ version, assembly: file });
    if (compare !== undefined) {
        return (
            <CompareVersions
                designId={design.id}
                link={link}
                from={compare}
                onClose={closeCompared}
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
                onOpen={open}
            />
        );
    }
    if (design.documents.length > 0) {
        return (
            <PublishedRobot
                design={design}
                isNewest
                link={link}
                assembly={assembly}
                onOpen={open}
                onCompare={(from) => show({ compare: from })}
                notice={
                    design.proposal && (
                        <ProposalNotice
                            proposal={design.proposal}
                            onSeeChanges={() => show({ changes: true })}
                        />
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
    "design" | "assembly" | "onOpen"
> {
    number: number;
}

function EarlierVersion(props: EarlierVersionProps): ReactNode {
    const { design, number, assembly, onOpen } = props;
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
            design={{
                ...design,
                documents,
                checking: version.manifest.checking,
                canComment: false
            }}
            isNewest={false}
            link={undefined}
            assembly={assembly}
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

/** How long a check could take. One that hasn't ended by now was left by whoever made the edit. */
const MOST_CHECKING_MS = 5 * 60_000;

function isCheckingNow(
    { checking }: DesignOut,
    { file }: DesignDocument
): boolean {
    return (
        checking !== undefined &&
        checking.files.includes(file) &&
        Date.now() - new Date(checking.since).getTime() < MOST_CHECKING_MS
    );
}

interface PublishedRobotProps {
    design: DesignOut;
    link: string | undefined;
    /** The file of the one to show: the whole robot without. */
    assembly: string | undefined;
    onOpen: (file: string) => void;
    /** Whether it's the robot as it is now, and not an earlier version. */
    isNewest: boolean;
    notice?: ReactNode;
    /** Shows what changed since a version; absent where there's no other to compare with. */
    onCompare?: (from: number) => void;
}

function PublishedRobot(props: PublishedRobotProps): ReactNode {
    const { design, link, assembly, isNewest } = props;
    const { onOpen, notice, onCompare } = props;
    const { id, documents, version } = design;
    const asked =
        documents.find((document) => document.file === assembly) ??
        documents[0];
    const sceneQuery = useSceneQuery(id, link, asked);
    // One that fails to open leaves the last one shown
    const [last, setLast] = useState<ShownDocument>();
    if (sceneQuery.data && sceneQuery.data !== last) setLast(sceneQuery.data);
    const shown = sceneQuery.data ?? last;
    const { editor, preview } = usePartEditor(design, shown, isNewest);
    const scene = preview ?? shown?.scene;
    const {
        packs,
        isError: isMissingParts,
        retry
    } = usePackQueries(id, link, scene);
    // One that changes while it's shown stays as it was until all of it has come
    const [whole, setWhole] = useState<Drawn>();
    if (
        shown &&
        scene &&
        whole?.scene !== scene &&
        packs.every((pack) => pack !== undefined)
    ) {
        setWhole({ file: shown.document.file, scene, packs });
    }
    const isChanging =
        whole !== undefined && whole.file === shown?.document.file;
    const drawn = isChanging ? whole : { scene: scene!, packs };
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
            editor={editor}
            file={shown.document.file}
            report={reportQuery.data}
            isChecking={isCheckingNow(design, shown.document)}
            documents={documents}
            opening={isFetching ? asked.file : undefined}
            onOpen={onOpen}
            provenUrl={PROVEN_URL}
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
