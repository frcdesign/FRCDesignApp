import { Badge, Divider, Group, Text } from "@mantine/core";
import { ShieldCheckIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import type { DesignOut } from "@backend/features/aster/contract";
import { SectionError, SectionLoading } from "../../../components/app-notice";
import { FontWeight } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import { useProposalsQuery, useVersionsQuery } from "../queries";
import { ProposalList } from "./proposal-list";
import { VersionList } from "./version-list";

interface HistoryListProps {
    design: DesignOut;
    /** The number of the version that's open, in place of the newest. */
    shown?: number;
}

/** What waits for the team's decision, then every version of a robot. A proposal has only versions. */
export function HistoryList(props: HistoryListProps): ReactNode {
    const { design, shown } = props;
    const { id, proposal, manage, isProtected } = design;
    const versionsQuery = useVersionsQuery(id);
    const proposalsQuery = useProposalsQuery(id, !proposal);
    if (versionsQuery.isPending) {
        return <SectionLoading title={m.asterVersionsLoading()} />;
    }
    if (versionsQuery.isError) {
        return (
            <SectionError
                title={m.asterVersionsFailed()}
                error={versionsQuery.error}
            />
        );
    }
    const canManage = manage !== undefined;
    const proposals = proposalsQuery.data?.proposals ?? [];
    const open = proposals.filter(({ status }) => status === "open");
    const closed = proposals.filter(({ status }) => status === "closed");
    const mergedFrom = new Map(
        proposals.flatMap(({ id, mergedVersion }) =>
            mergedVersion === undefined ? [] : [[mergedVersion, id] as const]
        )
    );
    return (
        <>
            {proposalsQuery.isError && (
                <SectionError
                    title={m.asterProposalsFailed()}
                    error={proposalsQuery.error}
                />
            )}
            {open.length > 0 && (
                <>
                    <Heading name={m.asterProposals()} />
                    <ProposalList proposals={open} canManage={canManage} />
                </>
            )}
            <Heading name={m.asterVersions()}>
                {isProtected && (
                    <Badge variant="light" leftSection={<ShieldCheckIcon />}>
                        {m.asterProtected()}
                    </Badge>
                )}
            </Heading>
            <VersionList
                designId={id}
                versions={versionsQuery.data.versions}
                canManage={canManage}
                shown={shown}
                mergedFrom={mergedFrom}
            />
            {closed.length > 0 && (
                <>
                    <Heading name={m.asterProposalsClosed()} />
                    <ProposalList proposals={closed} canManage={canManage} />
                </>
            )}
        </>
    );
}

interface HeadingProps {
    name: string;
    children?: ReactNode;
}

function Heading(props: HeadingProps): ReactNode {
    const { name, children } = props;
    return (
        <Divider
            label={
                <Group gap="xs">
                    <Text size="sm" fw={FontWeight.SEMI_BOLD}>
                        {name}
                    </Text>
                    {children}
                </Group>
            }
            labelPosition="left"
            mx="sm"
            my="xs"
        />
    );
}
