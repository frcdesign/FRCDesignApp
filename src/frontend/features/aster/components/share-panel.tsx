import { Button, Divider, Switch, Text, TextInput } from "@mantine/core";
import { modals } from "@mantine/modals";
import { ArrowsClockwiseIcon, KeyIcon, TrashIcon } from "@phosphor-icons/react";
import { useNavigate } from "@tanstack/react-router";
import { type ReactNode, useState } from "react";
import { MAX_DESIGN_NAME_LENGTH } from "@backend/features/aster/contract";
import { AppModalBody } from "../../../components/app-modal";
import { InputRow } from "../../../components/input-row";
import { useAppModal } from "../../../components/open-app-modal";
import { StatusColor } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import { ASTER_URL } from "../navigation";
import { openUploadKey } from "../open-upload-key";
import {
    useDeleteDesignMutation,
    useNewUploadKeyMutation,
    useDesignQuery,
    useDesignSettingsMutation
} from "../queries";
import { CopyField } from "../../../components/copy-field";

interface SharePanelProps {
    designId: string;
    /** The link it was opened with, which its query is kept under. */
    link: string | undefined;
}

/** Who can see a robot, and what else its managers change. */
export function SharePanel(props: SharePanelProps): ReactNode {
    const { designId, link } = props;
    const { data: design } = useDesignQuery(designId, link);
    const settings = useDesignSettingsMutation(designId, link);
    const newKey = useNewUploadKeyMutation(designId);
    const remove = useDeleteDesignMutation(designId);
    const modal = useAppModal();
    const navigate = useNavigate();
    const [name, setName] = useState(design?.name ?? "");
    if (!design?.manage) return null;
    const { linkToken } = design.manage;

    const saveName = () => {
        const trimmed = name.trim();
        if (!trimmed) setName(design.name);
        else if (trimmed !== design.name) settings.mutate({ name: trimmed });
    };
    const confirmNewLink = () =>
        modals.openConfirmModal({
            title: m.asterNewLink(),
            children: <Text>{m.asterNewLinkConfirm()}</Text>,
            onConfirm: () => settings.mutate({ link: "new" })
        });
    const confirmNewKey = () =>
        modals.openConfirmModal({
            title: m.asterNewKey(),
            children: <Text>{m.asterNewKeyConfirm()}</Text>,
            onConfirm: () =>
                newKey.mutate(undefined, {
                    onSuccess: ({ uploadKey }) => openUploadKey(uploadKey)
                })
        });
    const confirmDelete = () =>
        modals.openConfirmModal({
            title: m.asterDelete(),
            children: (
                <Text>{m.asterDeleteConfirm({ name: design.name })}</Text>
            ),
            labels: { confirm: m.asterDelete(), cancel: m.asterCancel() },
            confirmProps: { color: StatusColor.ERROR },
            onConfirm: () =>
                remove.mutate(undefined, {
                    onSuccess: () => {
                        modal.close();
                        void navigate({ to: ASTER_URL });
                    }
                })
        });

    return (
        <AppModalBody>
            <Switch
                label={m.asterPublic()}
                description={m.asterPublicDescription()}
                checked={design.isPublic}
                disabled={settings.isPending}
                onChange={(event) =>
                    settings.mutate({ isPublic: event.currentTarget.checked })
                }
            />
            <Switch
                label={m.asterLink()}
                description={m.asterLinkDescription()}
                checked={linkToken !== undefined}
                disabled={settings.isPending}
                onChange={(event) =>
                    settings.mutate({
                        link: event.currentTarget.checked ? "new" : "none"
                    })
                }
            />
            {linkToken && (
                <>
                    <CopyField
                        label={m.asterLinkUrl()}
                        value={`${window.location.origin}${ASTER_URL}/${designId}?link=${linkToken}`}
                    />
                    <InputRow label={m.asterNewLink()}>
                        <Button
                            leftSection={<ArrowsClockwiseIcon />}
                            onClick={confirmNewLink}
                        >
                            {m.asterReplace()}
                        </Button>
                    </InputRow>
                </>
            )}
            <Divider />
            <TextInput
                label={m.asterName()}
                value={name}
                maxLength={MAX_DESIGN_NAME_LENGTH}
                onChange={(event) => setName(event.currentTarget.value)}
                onBlur={saveName}
            />
            <InputRow label={m.asterUploadKey()}>
                <Button
                    leftSection={<KeyIcon />}
                    loading={newKey.isPending}
                    onClick={confirmNewKey}
                >
                    {m.asterReplace()}
                </Button>
            </InputRow>
            <InputRow label={m.asterRobot()}>
                <Button
                    leftSection={<TrashIcon />}
                    color={StatusColor.ERROR}
                    loading={remove.isPending}
                    onClick={confirmDelete}
                >
                    {m.asterDelete()}
                </Button>
            </InputRow>
        </AppModalBody>
    );
}
