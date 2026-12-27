import { Badge, Menu, Text } from "@mantine/core";
import { modals } from "@mantine/modals";
import {
    ArrowCounterClockwiseIcon,
    ClockCounterClockwiseIcon,
    CubeIcon,
    PencilSimpleIcon,
    TrashIcon
} from "@phosphor-icons/react";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { type ReactNode, useState } from "react";
import {
    MAX_VERSION_NAME_LENGTH,
    type StudioVersion
} from "@backend/features/studio/contract";
import { AppModalBody } from "../../../components/app-modal";
import { SectionError, SectionLoading } from "../../../components/app-notice";
import { EditableName } from "../../../components/editable-name";
import { CardTitle, ItemRow, ItemTable } from "../../../components/item-row";
import { useAppModal } from "../../../components/open-app-modal";
import { formatTimeAgo } from "../../../lib/format-time";
import { StatusColor } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import { STUDIO_URL } from "../navigation";
import {
    useDeleteVersionMutation,
    useNameVersionMutation,
    useRestoreVersionMutation,
    useVersionsQuery
} from "../queries";
import { versionLabel } from "../version-label";

interface VersionListProps {
    studioId: string;
    /** Whether they can be changed, not only opened. */
    canManage: boolean;
}

/** A robot's versions, the newest first. */
export function VersionList(props: VersionListProps): ReactNode {
    const { studioId, canManage } = props;
    const versionsQuery = useVersionsQuery(studioId);
    if (versionsQuery.isPending) {
        return <SectionLoading title={m.studioVersionsLoading()} />;
    }
    if (versionsQuery.isError) {
        return (
            <SectionError
                title={m.studioVersionsFailed()}
                error={versionsQuery.error}
            />
        );
    }
    return (
        <AppModalBody gap={0}>
            <ItemTable>
                {versionsQuery.data.versions.map((version, i) => (
                    <VersionRow
                        key={version.number}
                        studioId={studioId}
                        version={version}
                        isCurrent={i === 0}
                        canManage={canManage}
                    />
                ))}
            </ItemTable>
        </AppModalBody>
    );
}

interface VersionRowProps extends VersionListProps {
    version: StudioVersion;
    isCurrent: boolean;
}

function VersionRow(props: VersionRowProps): ReactNode {
    const { studioId, version, isCurrent, canManage } = props;
    const { number, name, at } = version;
    const nameMutation = useNameVersionMutation(studioId);
    const restoreMutation = useRestoreVersionMutation(studioId);
    const deleteMutation = useDeleteVersionMutation(studioId);
    const [isRenaming, setIsRenaming] = useState(false);
    const navigate = useNavigate();
    const { compare: compared } = useSearch({ strict: false });
    const modal = useAppModal();
    const label = versionLabel(version);
    const when = formatTimeAgo(Date.parse(at));

    const show = (search: { version?: number; compare?: number }) => {
        modal.close();
        void navigate({
            to: `${STUDIO_URL}/$studioId`,
            params: { studioId },
            search,
            // Closing a comparison goes back, which is never to another one
            replace: compared !== undefined && search.compare !== undefined
        });
    };
    const open = (shown: number | undefined) => show({ version: shown });
    const confirmDelete = () =>
        modals.openConfirmModal({
            title: m.studioVersionDelete(),
            children: <Text>{m.studioDeleteConfirm({ name: label })}</Text>,
            labels: {
                confirm: m.studioVersionDelete(),
                cancel: m.studioCancel()
            },
            confirmProps: { color: StatusColor.ERROR },
            onConfirm: () => deleteMutation.mutate(number)
        });

    return (
        <ItemRow
            onClick={() => {
                if (!isRenaming) open(isCurrent ? undefined : number);
            }}
            left={
                <EditableName
                    name={label}
                    isEditing={isRenaming}
                    onEditingChange={setIsRenaming}
                    onRename={(next) =>
                        nameMutation.mutate({ number, name: next })
                    }
                    maxLength={MAX_VERSION_NAME_LENGTH}
                >
                    <CardTitle
                        title={label}
                        subtitle={
                            <Text size="sm" c={StatusColor.DIMMED} truncate>
                                {name === undefined
                                    ? when
                                    : m.studioVersionWhen({ number, when })}
                            </Text>
                        }
                        badge={
                            isCurrent && (
                                <Badge variant="light">
                                    {m.studioVersionCurrent()}
                                </Badge>
                            )
                        }
                    />
                </EditableName>
            }
            menuItems={
                <>
                    <Menu.Item
                        leftSection={<CubeIcon />}
                        onClick={() => open(isCurrent ? undefined : number)}
                    >
                        {m.studioVersionOpen()}
                    </Menu.Item>
                    {!isCurrent && (
                        <Menu.Item
                            leftSection={<ClockCounterClockwiseIcon />}
                            onClick={() => show({ compare: number })}
                        >
                            {m.studioVersionCompare()}
                        </Menu.Item>
                    )}
                    {canManage && (
                        <Menu.Item
                            leftSection={<PencilSimpleIcon />}
                            onClick={() => setIsRenaming(true)}
                        >
                            {m.studioVersionRename()}
                        </Menu.Item>
                    )}
                    {canManage && !isCurrent && (
                        <>
                            <Menu.Item
                                leftSection={<ArrowCounterClockwiseIcon />}
                                disabled={restoreMutation.isPending}
                                onClick={() =>
                                    restoreMutation.mutate(number, {
                                        onSuccess: () => open(undefined)
                                    })
                                }
                            >
                                {m.studioVersionRestore()}
                            </Menu.Item>
                            <Menu.Item
                                leftSection={<TrashIcon />}
                                color={StatusColor.ERROR}
                                onClick={confirmDelete}
                            >
                                {m.studioVersionDelete()}
                            </Menu.Item>
                        </>
                    )}
                </>
            }
        />
    );
}
