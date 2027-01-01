import { Button, Card, Group, Stack, Text } from "@mantine/core";
import { modals } from "@mantine/modals";
import {
    ArrowsLeftRightIcon,
    ArrowClockwiseIcon,
    ArrowCounterClockwiseIcon,
    GitMergeIcon,
    XIcon
} from "@phosphor-icons/react";
import { useNavigate } from "@tanstack/react-router";
import type { ReactNode } from "react";
import type { OpenedProposal } from "@backend/features/aster/contract";
import { Callout, CalloutButton } from "../../../components/callout";
import { Status } from "../../../lib/status";
import { m } from "../../../paraglide/messages";
import { ASTER_URL } from "../navigation";
import {
    useMergeProposalMutation,
    useProposalStatusMutation,
    useUpdateProposalMutation
} from "../queries";
import { ProposalBadges } from "./proposal-badges";
import { WorkspaceBadge } from "./workspace-badge";

interface ProposalNoticeProps {
    proposal: OpenedProposal;
    onSeeChanges: () => void;
}

/** Says that this isn't the robot itself but a workspace, what it's for, and what its team can do with it. */
export function ProposalNotice(props: ProposalNoticeProps): ReactNode {
    const { proposal, onSeeChanges } = props;
    const { id, name, description, robot, status } = proposal;
    const { isModeled, isBlocks, isBehind, canMerge } = proposal;
    const merge = useMergeProposalMutation(id);
    const setStatus = useProposalStatusMutation(id);
    const update = useUpdateProposalMutation(id);
    const navigate = useNavigate();
    const isOpen = status === "open";
    const confirmMerge = () =>
        modals.openConfirmModal({
            title: m.asterWorkspaceMerge(),
            children: (
                <Stack gap="xs">
                    <Text>
                        {m.asterWorkspaceMergeConfirm({
                            name,
                            robot: robot.name
                        })}
                    </Text>
                    {isBlocks && (
                        <Callout
                            status={Status.WARNING}
                            text={m.asterWorkspaceMergeBlocks()}
                        />
                    )}
                </Stack>
            ),
            labels: {
                confirm: m.asterWorkspaceMerge(),
                cancel: m.asterCancel()
            },
            onConfirm: () =>
                merge.mutate(undefined, {
                    onSuccess: () =>
                        void navigate({
                            to: `${ASTER_URL}/$designId`,
                            params: { designId: robot.id }
                        })
                })
        });

    return (
        <Card withBorder p="sm">
            <Stack gap="xs">
                <Group gap="xs">
                    <WorkspaceBadge />
                    <ProposalBadges proposal={proposal} />
                </Group>
                {description && (
                    <Text
                        size="sm"
                        mah="8rem"
                        style={{ whiteSpace: "pre-wrap", overflowY: "auto" }}
                    >
                        {description}
                    </Text>
                )}
                {isOpen && isBehind && (
                    <Callout
                        status={Status.WARNING}
                        text={
                            isModeled
                                ? m.asterWorkspaceStale()
                                : m.asterWorkspaceOutdated()
                        }
                        action={
                            !isModeled && (
                                <CalloutButton
                                    status={Status.WARNING}
                                    icon={<ArrowClockwiseIcon />}
                                    onClick={() => update.mutate()}
                                >
                                    {m.asterWorkspaceUpdate()}
                                </CalloutButton>
                            )
                        }
                    />
                )}
                {!isModeled && <Callout text={m.asterWorkspaceNotModeled()} />}
                <Group gap="xs" wrap="wrap">
                    {isModeled && (
                        <Button
                            size="compact-sm"
                            variant="default"
                            leftSection={<ArrowsLeftRightIcon />}
                            onClick={onSeeChanges}
                        >
                            {m.asterWorkspaceChanges()}
                        </Button>
                    )}
                    {isOpen && isModeled && canMerge && (
                        <Button
                            size="compact-sm"
                            leftSection={<GitMergeIcon />}
                            disabled={isBehind}
                            loading={merge.isPending}
                            onClick={confirmMerge}
                        >
                            {m.asterWorkspaceMerge()}
                        </Button>
                    )}
                    {status !== "merged" && (
                        <Button
                            size="compact-sm"
                            variant="default"
                            leftSection={
                                isOpen ? (
                                    <XIcon />
                                ) : (
                                    <ArrowCounterClockwiseIcon />
                                )
                            }
                            loading={setStatus.isPending}
                            onClick={() =>
                                setStatus.mutate(isOpen ? "closed" : "open")
                            }
                        >
                            {isOpen
                                ? m.asterWorkspaceClose()
                                : m.asterWorkspaceReopen()}
                        </Button>
                    )}
                </Group>
            </Stack>
        </Card>
    );
}
