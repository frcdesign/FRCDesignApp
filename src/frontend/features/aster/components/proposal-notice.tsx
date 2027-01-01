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
import type { OpenedProposal } from "@backend/features/aster/contract";
import { Callout } from "../../../components/callout";
import { Status } from "../../../lib/status";
import { m } from "../../../paraglide/messages";
import { ASTER_URL } from "../navigation";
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
            title: m.asterProposalMerge(),
            children: (
                <Stack gap="xs">
                    <Text>
                        {m.asterProposalMergeConfirm({
                            name,
                            robot: robot.name
                        })}
                    </Text>
                    {isBlocks && (
                        <Callout
                            status={Status.WARNING}
                            text={m.asterProposalMergeBlocks()}
                        />
                    )}
                </Stack>
            ),
            labels: {
                confirm: m.asterProposalMerge(),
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
                        text={m.asterProposalBehind()}
                    />
                )}
                {!isModeled && <Callout text={m.asterProposalNotModeled()} />}
                <Group gap="xs" wrap="wrap">
                    {isModeled && (
                        <Button
                            size="compact-sm"
                            variant="default"
                            leftSection={<ArrowsLeftRightIcon />}
                            onClick={onSeeChanges}
                        >
                            {m.asterProposalChanges()}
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
                            {m.asterProposalMerge()}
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
                                ? m.asterProposalClose()
                                : m.asterProposalReopen()}
                        </Button>
                    )}
                </Group>
            </Stack>
        </Card>
    );
}
