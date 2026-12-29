import { Menu, Text } from "@mantine/core";
import { modals } from "@mantine/modals";
import {
    ArrowsLeftRightIcon,
    CubeIcon,
    GitBranchIcon,
    TrashIcon
} from "@phosphor-icons/react";
import { useNavigate } from "@tanstack/react-router";
import type { ReactNode } from "react";
import type { DesignProposal } from "@backend/features/aster/contract";
import { AppModalBody } from "../../../components/app-modal";
import {
    SectionError,
    SectionLoading,
    SectionNotice
} from "../../../components/app-notice";
import { CardTitle, ItemRow, ItemTable } from "../../../components/item-row";
import { useAppModal } from "../../../components/open-app-modal";
import { formatTimeAgo } from "../../../lib/format-time";
import { IconSize, StatusColor } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import { ASTER_URL } from "../navigation";
import { useDeleteProposalMutation, useProposalsQuery } from "../queries";
import { ProposalBadges } from "./proposal-badges";

interface ProposalListProps {
    designId: string;
    /** Whether the robot can be changed, and so its proposals deleted. */
    canManage: boolean;
}

/** A robot's proposals, those to decide on first. */
export function ProposalList(props: ProposalListProps): ReactNode {
    const { designId, canManage } = props;
    const proposalsQuery = useProposalsQuery(designId);
    if (proposalsQuery.isPending) {
        return <SectionLoading title={m.asterProposalsLoading()} />;
    }
    if (proposalsQuery.isError) {
        return (
            <SectionError
                title={m.asterProposalsFailed()}
                error={proposalsQuery.error}
            />
        );
    }
    const { proposals } = proposalsQuery.data;
    if (proposals.length === 0) {
        return (
            <SectionNotice
                icon={<GitBranchIcon size={IconSize.SECTION} />}
                title={m.asterNoProposals()}
                description={m.asterNoProposalsDescription()}
            />
        );
    }
    const isOpen = ({ status }: DesignProposal) => status === "open";
    return (
        <AppModalBody gap={0}>
            <ItemTable>
                {[
                    ...proposals.filter(isOpen),
                    ...proposals.filter((each) => !isOpen(each))
                ].map((proposal) => (
                    <ProposalRow
                        key={proposal.id}
                        proposal={proposal}
                        canManage={canManage}
                    />
                ))}
            </ItemTable>
        </AppModalBody>
    );
}

interface ProposalRowProps extends Pick<ProposalListProps, "canManage"> {
    proposal: DesignProposal;
}

function ProposalRow(props: ProposalRowProps): ReactNode {
    const { proposal, canManage } = props;
    const { id, name, at, isModeled } = proposal;
    const remove = useDeleteProposalMutation(id);
    const navigate = useNavigate();
    const modal = useAppModal();
    const open = (search: { changes?: true } = {}) => {
        modal.close();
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
                <CardTitle
                    title={name}
                    subtitle={
                        <Text size="sm" c={StatusColor.DIMMED} truncate>
                            {formatTimeAgo(Date.parse(at))}
                        </Text>
                    }
                    badge={<ProposalBadges proposal={proposal} />}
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
