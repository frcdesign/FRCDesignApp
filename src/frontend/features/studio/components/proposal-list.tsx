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
import type { StudioProposal } from "@backend/features/studio/contract";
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
import { STUDIO_URL } from "../navigation";
import { useDeleteProposalMutation, useProposalsQuery } from "../queries";
import { ProposalBadges } from "./proposal-badges";

interface ProposalListProps {
    studioId: string;
    /** Whether the robot can be changed, and so its proposals deleted. */
    canManage: boolean;
}

/** A robot's proposals, those to decide on first. */
export function ProposalList(props: ProposalListProps): ReactNode {
    const { studioId, canManage } = props;
    const proposalsQuery = useProposalsQuery(studioId);
    if (proposalsQuery.isPending) {
        return <SectionLoading title={m.studioProposalsLoading()} />;
    }
    if (proposalsQuery.isError) {
        return (
            <SectionError
                title={m.studioProposalsFailed()}
                error={proposalsQuery.error}
            />
        );
    }
    const { proposals } = proposalsQuery.data;
    if (proposals.length === 0) {
        return (
            <SectionNotice
                icon={<GitBranchIcon size={IconSize.SECTION} />}
                title={m.studioNoProposals()}
                description={m.studioNoProposalsDescription()}
            />
        );
    }
    const isOpen = ({ status }: StudioProposal) => status === "open";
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
    proposal: StudioProposal;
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
            to: `${STUDIO_URL}/$studioId`,
            params: { studioId: id },
            search
        });
    };
    const confirmDelete = () =>
        modals.openConfirmModal({
            title: m.studioProposalDelete(),
            children: <Text>{m.studioDeleteConfirm({ name })}</Text>,
            labels: {
                confirm: m.studioProposalDelete(),
                cancel: m.studioCancel()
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
                        {m.studioProposalView()}
                    </Menu.Item>
                    {isModeled && (
                        <Menu.Item
                            leftSection={<ArrowsLeftRightIcon />}
                            onClick={() => open({ changes: true })}
                        >
                            {m.studioProposalChanges()}
                        </Menu.Item>
                    )}
                    {canManage && (
                        <Menu.Item
                            leftSection={<TrashIcon />}
                            color={StatusColor.ERROR}
                            onClick={confirmDelete}
                        >
                            {m.studioProposalDelete()}
                        </Menu.Item>
                    )}
                </>
            }
        />
    );
}
