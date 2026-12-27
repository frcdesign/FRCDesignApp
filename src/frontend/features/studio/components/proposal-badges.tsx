import { Badge, Group } from "@mantine/core";
import type { ReactNode } from "react";
import type {
    ProposalStatus,
    StudioProposal
} from "@backend/features/studio/contract";
import { CATEGORY_COLOR, StatusColor } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";

interface ProposalBadgesProps {
    proposal: StudioProposal;
}

/** Whether a proposal is decided on, and how finished it is. */
export function ProposalBadges(props: ProposalBadgesProps): ReactNode {
    const { status, isBlocks } = props.proposal;
    return (
        <Group gap="xs" wrap="nowrap">
            <Badge variant="light" color={STATUS_COLOR[status]}>
                {statusName(status)}
            </Badge>
            {isBlocks && (
                <Badge variant="light" color={StatusColor.WARNING}>
                    {m.studioProposalBlocks()}
                </Badge>
            )}
        </Group>
    );
}

const STATUS_COLOR: Record<ProposalStatus, string> = {
    open: StatusColor.SUCCESS,
    merged: CATEGORY_COLOR,
    closed: StatusColor.NEUTRAL
};

function statusName(status: ProposalStatus): string {
    switch (status) {
        case "open":
            return m.studioProposalOpen();
        case "merged":
            return m.studioProposalMerged();
        case "closed":
            return m.studioProposalClosed();
    }
}
