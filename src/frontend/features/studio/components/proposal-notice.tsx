import { Button, Card, Group, Stack, Text } from "@mantine/core";
import { modals } from "@mantine/modals";
import {
    ArrowsLeftRightIcon,
    ArrowCounterClockwiseIcon,
    GitMergeIcon,
    XIcon
} from "@phosphor-icons/react";
import { useNavigate } from "@tanstack/react-router";
import type { ReactNode } from "react";
import type { OpenedProposal } from "@backend/features/studio/contract";
import { Callout } from "../../../components/callout";
import { Status } from "../../../lib/status";
import { m } from "../../../paraglide/messages";
import { STUDIO_URL } from "../navigation";
import {
    useMergeProposalMutation,
    useProposalStatusMutation
} from "../queries";
import { ProposalBadges } from "./proposal-badges";

interface ProposalNoticeProps {
    proposal: OpenedProposal;
    onSeeChanges: () => void;
}

/** What a proposal is for, and its team's decision on it. */
export function ProposalNotice(props: ProposalNoticeProps): ReactNode {
    const { proposal, onSeeChanges } = props;
    const { id, name, description, robot, status } = proposal;
    const { isModeled, isBlocks, isBehind, canMerge } = proposal;
    const merge = useMergeProposalMutation(id);
    const setStatus = useProposalStatusMutation(id);
    const navigate = useNavigate();
    const isOpen = status === "open";
    const confirmMerge = () =>
        modals.openConfirmModal({
            title: m.studioProposalMerge(),
            children: (
                <Stack gap="xs">
                    <Text>
                        {m.studioProposalMergeConfirm({
                            name,
                            robot: robot.name
                        })}
                    </Text>
                    {isBlocks && (
                        <Callout
                            status={Status.WARNING}
                            text={m.studioProposalMergeBlocks()}
                        />
                    )}
                </Stack>
            ),
            labels: {
                confirm: m.studioProposalMerge(),
                cancel: m.studioCancel()
            },
            onConfirm: () =>
                merge.mutate(undefined, {
                    onSuccess: () =>
                        void navigate({
                            to: `${STUDIO_URL}/$studioId`,
                            params: { studioId: robot.id }
                        })
                })
        });

    return (
        <Card withBorder p="sm">
            <Stack gap="xs">
                <ProposalBadges proposal={proposal} />
                <Text
                    size="sm"
                    mah="8rem"
                    style={{ whiteSpace: "pre-wrap", overflowY: "auto" }}
                >
                    {description}
                </Text>
                {isOpen && isBehind && (
                    <Callout
                        status={Status.WARNING}
                        text={m.studioProposalBehind()}
                    />
                )}
                {!isModeled && <Callout text={m.studioProposalNotModeled()} />}
                <Group gap="xs">
                    {isModeled && (
                        <Button
                            size="compact-sm"
                            variant="default"
                            leftSection={<ArrowsLeftRightIcon />}
                            onClick={onSeeChanges}
                        >
                            {m.studioProposalChanges()}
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
                            {m.studioProposalMerge()}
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
                                ? m.studioProposalClose()
                                : m.studioProposalReopen()}
                        </Button>
                    )}
                </Group>
            </Stack>
        </Card>
    );
}
