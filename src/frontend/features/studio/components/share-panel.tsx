import { Button, Divider, Switch, Text, TextInput } from "@mantine/core";
import { modals } from "@mantine/modals";
import { ArrowsClockwiseIcon, KeyIcon, TrashIcon } from "@phosphor-icons/react";
import { useNavigate } from "@tanstack/react-router";
import { type ReactNode, useState } from "react";
import { MAX_STUDIO_NAME_LENGTH } from "@backend/features/studio/contract";
import { AppModalBody } from "../../../components/app-modal";
import { InputRow } from "../../../components/input-row";
import { useAppModal } from "../../../components/open-app-modal";
import { StatusColor } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import { STUDIO_URL } from "../navigation";
import { openUploadKey } from "../open-upload-key";
import {
    useDeleteStudioMutation,
    useNewUploadKeyMutation,
    useStudioQuery,
    useStudioSettingsMutation
} from "../queries";
import { CopyField } from "./copy-field";

interface SharePanelProps {
    studioId: string;
    /** The link it was opened with, which its query is kept under. */
    link: string | undefined;
}

/** Who can see a robot, and what else its managers change. */
export function SharePanel(props: SharePanelProps): ReactNode {
    const { studioId, link } = props;
    const { data: studio } = useStudioQuery(studioId, link);
    const settings = useStudioSettingsMutation(studioId, link);
    const newKey = useNewUploadKeyMutation(studioId);
    const remove = useDeleteStudioMutation(studioId);
    const modal = useAppModal();
    const navigate = useNavigate();
    const [name, setName] = useState(studio?.name ?? "");
    if (!studio?.manage) return null;
    const { linkToken } = studio.manage;

    const saveName = () => {
        const trimmed = name.trim();
        if (!trimmed) setName(studio.name);
        else if (trimmed !== studio.name) settings.mutate({ name: trimmed });
    };
    const confirmNewLink = () =>
        modals.openConfirmModal({
            title: m.studioNewLink(),
            children: <Text>{m.studioNewLinkConfirm()}</Text>,
            onConfirm: () => settings.mutate({ link: "new" })
        });
    const confirmNewKey = () =>
        modals.openConfirmModal({
            title: m.studioNewKey(),
            children: <Text>{m.studioNewKeyConfirm()}</Text>,
            onConfirm: () =>
                newKey.mutate(undefined, {
                    onSuccess: ({ uploadKey }) => openUploadKey(uploadKey)
                })
        });
    const confirmDelete = () =>
        modals.openConfirmModal({
            title: m.studioDelete(),
            children: (
                <Text>{m.studioDeleteConfirm({ name: studio.name })}</Text>
            ),
            labels: { confirm: m.studioDelete(), cancel: m.studioCancel() },
            confirmProps: { color: StatusColor.ERROR },
            onConfirm: () =>
                remove.mutate(undefined, {
                    onSuccess: () => {
                        modal.close();
                        void navigate({ to: STUDIO_URL });
                    }
                })
        });

    return (
        <AppModalBody>
            <Switch
                label={m.studioPublic()}
                description={m.studioPublicDescription()}
                checked={studio.isPublic}
                disabled={settings.isPending}
                onChange={(event) =>
                    settings.mutate({ isPublic: event.currentTarget.checked })
                }
            />
            <Switch
                label={m.studioLink()}
                description={m.studioLinkDescription()}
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
                        label={m.studioLinkUrl()}
                        value={`${window.location.origin}${STUDIO_URL}/${studioId}?link=${linkToken}`}
                    />
                    <InputRow label={m.studioNewLink()}>
                        <Button
                            leftSection={<ArrowsClockwiseIcon />}
                            onClick={confirmNewLink}
                        >
                            {m.studioReplace()}
                        </Button>
                    </InputRow>
                </>
            )}
            <Divider />
            <TextInput
                label={m.studioName()}
                value={name}
                maxLength={MAX_STUDIO_NAME_LENGTH}
                onChange={(event) => setName(event.currentTarget.value)}
                onBlur={saveName}
            />
            <InputRow label={m.studioUploadKey()}>
                <Button
                    leftSection={<KeyIcon />}
                    loading={newKey.isPending}
                    onClick={confirmNewKey}
                >
                    {m.studioReplace()}
                </Button>
            </InputRow>
            <InputRow label={m.studioRobot()}>
                <Button
                    leftSection={<TrashIcon />}
                    color={StatusColor.ERROR}
                    loading={remove.isPending}
                    onClick={confirmDelete}
                >
                    {m.studioDelete()}
                </Button>
            </InputRow>
        </AppModalBody>
    );
}
