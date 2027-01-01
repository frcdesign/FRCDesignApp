import { Badge, Menu, Text } from "@mantine/core";
import { modals } from "@mantine/modals";
import {
    ArrowCounterClockwiseIcon,
    ArrowsLeftRightIcon,
    ClockCounterClockwiseIcon,
    CubeIcon,
    GitBranchIcon,
    PencilSimpleIcon,
    TrashIcon
} from "@phosphor-icons/react";
import { useNavigate } from "@tanstack/react-router";
import { type ReactNode, useState } from "react";
import {
    MAX_VERSION_NAME_LENGTH,
    type DesignVersion
} from "@backend/features/aster/contract";
import { EditableName } from "../../../components/editable-name";
import { ItemRow, ItemTable } from "../../../components/item-row";
import { formatTimeAgo } from "../../../lib/format-time";
import { StatusColor } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import { ASTER_URL } from "../navigation";
import {
    useDeleteVersionMutation,
    useNameVersionMutation,
    useRestoreVersionMutation
} from "../queries";
import { versionLabel } from "../version-label";
import { HistoryEntry } from "./history-entry";

interface VersionListProps {
    designId: string;
    /** The newest first. */
    versions: DesignVersion[];
    /** Whether they can be changed, not only opened. */
    canManage: boolean;
    /** The number of the one that's open, in place of the newest. */
    shown?: number;
    /** The proposal a version was merged from, by its number. */
    mergedFrom: ReadonlyMap<number, string>;
}

/** A robot's versions, each with what changed in it. */
export function VersionList(props: VersionListProps): ReactNode {
    const { designId, versions, canManage, shown, mergedFrom } = props;
    return (
        <ItemTable>
            {versions.map((version, i) => (
                <VersionRow
                    key={version.number}
                    designId={designId}
                    version={version}
                    before={versions.at(i + 1)?.number}
                    isCurrent={i === 0}
                    isShown={version.number === shown}
                    proposalId={mergedFrom.get(version.number)}
                    canManage={canManage}
                />
            ))}
        </ItemTable>
    );
}

interface VersionRowProps extends Pick<
    VersionListProps,
    "designId" | "canManage"
> {
    version: DesignVersion;
    /** The number of the one before it, unless it's the first. */
    before: number | undefined;
    isCurrent: boolean;
    isShown: boolean;
    /** The proposal it was merged from. */
    proposalId: string | undefined;
}

/** Shows what a version changed, and the robot as it was from its menu. */
function VersionRow(props: VersionRowProps): ReactNode {
    const { designId, version, before, canManage } = props;
    const { isCurrent, isShown, proposalId } = props;
    const { number, name, at, note } = version;
    const nameMutation = useNameVersionMutation(designId);
    const restoreMutation = useRestoreVersionMutation(designId);
    const deleteMutation = useDeleteVersionMutation(designId);
    const [isRenaming, setIsRenaming] = useState(false);
    const navigate = useNavigate();
    const label = versionLabel(version);
    const when = formatTimeAgo(Date.parse(at));

    const show = (search: {
        version?: number;
        compare?: number;
        to?: number;
    }) =>
        void navigate({
            to: `${ASTER_URL}/$designId`,
            params: { designId },
            search
        });
    const open = () => show({ version: isCurrent ? undefined : number });
    const seeChanges =
        before !== undefined
            ? () => show({ compare: before, to: number })
            : undefined;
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
                if (!isRenaming) (seeChanges ?? open)();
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
                    <HistoryEntry
                        title={label}
                        badge={
                            (isCurrent || isShown) && (
                                <Badge variant={isShown ? "filled" : "light"}>
                                    {isShown
                                        ? m.asterVersionShown()
                                        : m.asterVersionCurrent()}
                                </Badge>
                            )
                        }
                        about={[
                            name === undefined
                                ? when
                                : m.asterVersionWhen({ number, when }),
                            authorOf(version)
                        ]
                            .filter(Boolean)
                            .join(" · ")}
                        note={note}
                    />
                </EditableName>
            }
            menuItems={
                <>
                    {seeChanges && (
                        <Menu.Item
                            leftSection={<ArrowsLeftRightIcon />}
                            onClick={seeChanges}
                        >
                            {m.asterSeeChanges()}
                        </Menu.Item>
                    )}
                    <Menu.Item leftSection={<CubeIcon />} onClick={open}>
                        {m.asterVersionOpen()}
                    </Menu.Item>
                    {proposalId !== undefined && (
                        <Menu.Item
                            leftSection={<GitBranchIcon />}
                            onClick={() =>
                                void navigate({
                                    to: `${ASTER_URL}/$designId`,
                                    params: { designId: proposalId }
                                })
                            }
                        >
                            {m.asterVersionWorkspace()}
                        </Menu.Item>
                    )}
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
                                        onSuccess: () => show({})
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

/** Who made it, or whose agent did, where that's known. */
function authorOf({ by, author }: DesignVersion): string | undefined {
    if (by !== "ai") return author;
    return author
        ? m.assemblyViewerByAiFor({ name: author })
        : m.assemblyViewerByAi();
}
