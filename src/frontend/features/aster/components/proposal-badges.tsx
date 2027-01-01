import { Badge, Group } from "@mantine/core";
import type { ReactNode } from "react";
import type {
    ProposalStatus,
    DesignProposal
} from "@backend/features/aster/contract";
import { CATEGORY_COLOR, StatusColor } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";

interface ProposalBadgesProps {
    proposal: DesignProposal;
}

/** Whether a workspace is merged or closed, and how finished it is. */
export function ProposalBadges(props: ProposalBadgesProps): ReactNode {
    const { status, isBlocks } = props.proposal;
    return (
        <Group gap="xs" wrap="nowrap">
            {status !== "open" && (
                <Badge variant="light" color={STATUS_COLOR[status]}>
                    {statusName(status)}
                </Badge>
            )}
            {isBlocks && (
                <Badge variant="light" color={StatusColor.WARNING}>
                    {m.asterWorkspaceBlocks()}
                </Badge>
            )}
        </Group>
    );
}

type DecidedStatus = Exclude<ProposalStatus, "open">;

const STATUS_COLOR: Record<DecidedStatus, string> = {
    merged: CATEGORY_COLOR,
    closed: StatusColor.NEUTRAL
};

function statusName(status: DecidedStatus): string {
    switch (status) {
        case "merged":
            return m.asterWorkspaceMerged();
        case "closed":
            return m.asterWorkspaceClosed();
    }
}
