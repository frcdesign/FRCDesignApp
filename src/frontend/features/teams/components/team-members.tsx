import { ActionIcon, Button, Group, Select, Stack, Text } from "@mantine/core";
import { modals } from "@mantine/modals";
import {
    ArrowsClockwiseIcon,
    LinkBreakIcon,
    LinkIcon,
    TrashIcon
} from "@phosphor-icons/react";
import { type ReactNode } from "react";
import {
    type InvitedMember,
    joinPath,
    type TeamMembersOut,
    TeamRole
} from "@backend/features/teams/contract";
import { CopyField } from "../../../components/copy-field";
import { SectionError } from "../../../components/app-notice";
import { StatusColor } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import {
    useRemoveMemberMutation,
    useSetMemberRoleMutation,
    useTeamInviteMutation,
    useTeamMembersQuery
} from "../queries";

interface TeamMembersProps {
    teamId: string;
}

/** The link that joins the team, and who has joined by it. */
export function TeamMembers(props: TeamMembersProps): ReactNode {
    const { teamId } = props;
    const membersQuery = useTeamMembersQuery(teamId);
    if (membersQuery.isError) {
        return (
            <SectionError
                title={m.teamMembersFailed()}
                error={membersQuery.error}
            />
        );
    }
    if (!membersQuery.data) return null;
    const { members, invite } = membersQuery.data;
    return (
        <Stack gap="sm">
            <InviteLink teamId={teamId} invite={invite} />
            <Text size="sm" c={StatusColor.DIMMED}>
                {m.teamMembersDescription()}
            </Text>
            {members.map((member) => (
                <MemberRow
                    key={member.userId}
                    teamId={teamId}
                    member={member}
                />
            ))}
        </Stack>
    );
}

interface InviteLinkProps {
    teamId: string;
    invite: TeamMembersOut["invite"];
}

function InviteLink(props: InviteLinkProps): ReactNode {
    const { teamId, invite } = props;
    const change = useTeamInviteMutation(teamId);
    if (!invite) {
        return (
            <Button
                leftSection={<LinkIcon />}
                loading={change.isPending}
                onClick={() => change.mutate("new")}
            >
                {m.teamInviteCreate()}
            </Button>
        );
    }
    const date = new Date(invite.expiresAt).toLocaleDateString(undefined, {
        dateStyle: "medium"
    });
    return (
        <>
            <CopyField
                label={m.teamInviteLink()}
                description={m.teamInviteDescription({ date })}
                value={window.location.origin + joinPath(invite.token)}
            />
            <Group gap="xs" grow>
                <Button
                    variant="default"
                    leftSection={<ArrowsClockwiseIcon />}
                    disabled={change.isPending}
                    onClick={() => change.mutate("new")}
                >
                    {m.teamInviteReplace()}
                </Button>
                <Button
                    variant="default"
                    leftSection={<LinkBreakIcon />}
                    disabled={change.isPending}
                    onClick={() => change.mutate("none")}
                >
                    {m.teamInviteOff()}
                </Button>
            </Group>
        </>
    );
}

function roleLabel(role: TeamRole): string {
    switch (role) {
        case TeamRole.ADMIN:
            return m.teamMemberAdmin();
        case TeamRole.MEMBER:
            return m.teamMemberMember();
    }
}

interface MemberRowProps {
    teamId: string;
    member: InvitedMember;
}

function MemberRow(props: MemberRowProps): ReactNode {
    const { teamId, member } = props;
    const { userId, role, isYou } = member;
    const setRole = useSetMemberRoleMutation(teamId);
    const remove = useRemoveMemberMutation(teamId);
    const name = member.name ?? m.teamMemberUnnamed();
    const confirmRemove = () =>
        modals.openConfirmModal({
            title: m.teamMemberRemove(),
            children: <Text>{m.teamMemberRemoveConfirm({ name })}</Text>,
            labels: { confirm: m.teamMemberRemove(), cancel: m.teamCancel() },
            confirmProps: { color: StatusColor.ERROR },
            onConfirm: () => remove.mutate(userId)
        });
    return (
        <Group justify="space-between" wrap="nowrap">
            <Text size="sm" truncate>
                {isYou ? m.teamMemberYou({ name }) : name}
            </Text>
            <Group gap={4} wrap="nowrap">
                <Select
                    title={m.teamMemberRole()}
                    size="xs"
                    w={110}
                    data={Object.values(TeamRole).map((value) => ({
                        value,
                        label: roleLabel(value)
                    }))}
                    value={role}
                    disabled={setRole.isPending}
                    allowDeselect={false}
                    checkIconPosition="right"
                    onChange={(value) => {
                        if (value) setRole.mutate({ userId, role: value });
                    }}
                />
                {/* Leaving is the way out for yourself */}
                <ActionIcon
                    variant="subtle"
                    color={StatusColor.ERROR}
                    title={m.teamMemberRemove()}
                    disabled={isYou}
                    loading={remove.isPending}
                    onClick={confirmRemove}
                >
                    <TrashIcon />
                </ActionIcon>
            </Group>
        </Group>
    );
}
