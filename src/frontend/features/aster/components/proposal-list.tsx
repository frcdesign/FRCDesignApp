import { Menu, Text } from "@mantine/core";
import { modals } from "@mantine/modals";
import {
    ArrowsLeftRightIcon,
    CubeIcon,
    TrashIcon
} from "@phosphor-icons/react";
import { useNavigate } from "@tanstack/react-router";
import type { ReactNode } from "react";
import type { DesignProposal } from "@backend/features/aster/contract";
import { ItemRow, ItemTable } from "../../../components/item-row";
import { formatTimeAgo } from "../../../lib/format-time";
import { StatusColor } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import { ASTER_URL } from "../navigation";
import { useDeleteProposalMutation } from "../queries";
import { HistoryEntry } from "./history-entry";
import { ProposalBadges } from "./proposal-badges";

interface ProposalListProps {
    proposals: DesignProposal[];
    /** Whether the robot can be changed, and so its proposals deleted. */
    canManage: boolean;
}

/** Some of a robot's proposals, in the order given. */
export function ProposalList(props: ProposalListProps): ReactNode {
    const { proposals, canManage } = props;
    return (
        <ItemTable>
            {proposals.map((proposal) => (
                <ProposalRow
                    key={proposal.id}
                    proposal={proposal}
                    canManage={canManage}
                />
            ))}
        </ItemTable>
    );
}

interface ProposalRowProps extends Pick<ProposalListProps, "canManage"> {
    proposal: DesignProposal;
}

function ProposalRow(props: ProposalRowProps): ReactNode {
    const { proposal, canManage } = props;
    const { id, name, description, at, isModeled } = proposal;
    const remove = useDeleteProposalMutation(id);
    const navigate = useNavigate();
    const open = (search: { changes?: true } = {}) => {
        void navigate({
            to: `${ASTER_URL}/$designId`,
            params: { designId: id },
            search
        });
    };
    const confirmDelete = () =>
        modals.openConfirmModal({
            title: m.asterProposalDelete(),
            children: <Text>{m.asterDeleteConfirm({ name })}</Text>,
            labels: {
                confirm: m.asterProposalDelete(),
                cancel: m.asterCancel()
            },
            confirmProps: { color: StatusColor.ERROR },
            onConfirm: () => remove.mutate()
        });
    return (
        <ItemRow
            onClick={() => open()}
            left={
                <HistoryEntry
                    title={name}
                    badge={<ProposalBadges proposal={proposal} />}
                    about={formatTimeAgo(Date.parse(at))}
                    note={description}
                />
            }
            menuItems={
                <>
                    <Menu.Item
                        leftSection={<CubeIcon />}
                        onClick={() => open()}
                    >
                        {m.asterProposalView()}
                    </Menu.Item>
                    {isModeled && (
                        <Menu.Item
                            leftSection={<ArrowsLeftRightIcon />}
                            onClick={() => open({ changes: true })}
                        >
                            {m.asterProposalChanges()}
                        </Menu.Item>
                    )}
                    {canManage && (
                        <Menu.Item
                            leftSection={<TrashIcon />}
                            color={StatusColor.ERROR}
                            onClick={confirmDelete}
                        >
                            {m.asterProposalDelete()}
                        </Menu.Item>
                    )}
                </>
            }
        />
    );
}
