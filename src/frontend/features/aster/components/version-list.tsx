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
    type DesignVersion
} from "@backend/features/aster/contract";
import { AppModalBody } from "../../../components/app-modal";
import { SectionError, SectionLoading } from "../../../components/app-notice";
import { EditableName } from "../../../components/editable-name";
import { CardTitle, ItemRow, ItemTable } from "../../../components/item-row";
import { useAppModal } from "../../../components/open-app-modal";
import { formatTimeAgo } from "../../../lib/format-time";
import { StatusColor } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import { ASTER_URL } from "../navigation";
import {
    useDeleteVersionMutation,
    useNameVersionMutation,
    useRestoreVersionMutation,
    useVersionsQuery
} from "../queries";
import { versionLabel } from "../version-label";

interface VersionListProps {
    designId: string;
    /** Whether they can be changed, not only opened. */
    canManage: boolean;
}

/** A robot's versions, the newest first. */
export function VersionList(props: VersionListProps): ReactNode {
    const { designId, canManage } = props;
    const versionsQuery = useVersionsQuery(designId);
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
    return (
        <AppModalBody gap={0}>
            <ItemTable>
                {versionsQuery.data.versions.map((version, i) => (
                    <VersionRow
                        key={version.number}
                        designId={designId}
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
    version: DesignVersion;
    isCurrent: boolean;
}

function VersionRow(props: VersionRowProps): ReactNode {
    const { designId, version, isCurrent, canManage } = props;
    const { number, name, at } = version;
    const nameMutation = useNameVersionMutation(designId);
    const restoreMutation = useRestoreVersionMutation(designId);
    const deleteMutation = useDeleteVersionMutation(designId);
    const [isRenaming, setIsRenaming] = useState(false);
    const navigate = useNavigate();
    const { compare: compared } = useSearch({ strict: false });
    const modal = useAppModal();
    const label = versionLabel(version);
    const when = formatTimeAgo(Date.parse(at));

    const show = (search: { version?: number; compare?: number }) => {
        modal.close();
        void navigate({
            to: `${ASTER_URL}/$designId`,
            params: { designId },
            search,
            // Closing a comparison goes back, which is never to another one
            replace: compared !== undefined && search.compare !== undefined
        });
    };
    const open = (shown: number | undefined) => show({ version: shown });
    const confirmDelete = () =>
        modals.openConfirmModal({
            title: m.asterVersionDelete(),
            children: <Text>{m.asterDeleteConfirm({ name: label })}</Text>,
            labels: {
                confirm: m.asterVersionDelete(),
                cancel: m.asterCancel()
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
                                    : m.asterVersionWhen({ number, when })}
                            </Text>
                        }
                        badge={
                            isCurrent && (
                                <Badge variant="light">
                                    {m.asterVersionCurrent()}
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
                        {m.asterVersionOpen()}
                    </Menu.Item>
                    {!isCurrent && (
                        <Menu.Item
                            leftSection={<ClockCounterClockwiseIcon />}
                            onClick={() => show({ compare: number })}
                        >
                            {m.asterVersionCompare()}
                        </Menu.Item>
                    )}
                    {canManage && (
                        <Menu.Item
                            leftSection={<PencilSimpleIcon />}
                            onClick={() => setIsRenaming(true)}
                        >
                            {m.asterVersionRename()}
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
                                {m.asterVersionRestore()}
                            </Menu.Item>
                            <Menu.Item
                                leftSection={<TrashIcon />}
                                color={StatusColor.ERROR}
                                onClick={confirmDelete}
                            >
                                {m.asterVersionDelete()}
                            </Menu.Item>
                        </>
                    )}
                </>
            }
        />
    );
}
