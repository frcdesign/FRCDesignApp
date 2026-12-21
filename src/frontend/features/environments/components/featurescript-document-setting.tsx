import { Button, Group, Stack, TextInput } from "@mantine/core";
import { SignInIcon } from "@phosphor-icons/react";
import { useQueryClient } from "@tanstack/react-query";
import { type ReactNode, useState } from "react";
import { ApiErrorKind } from "@backend/lib/api-error";
import { type PreviewSettings } from "@backend/features/environments/picker-contract";
import { InputRow } from "../../../components/input-row";
import {
    SectionLoading,
    SectionNotice,
    ErrorIcon
} from "../../../components/app-notice";
import { AppError } from "../../../lib/errors";
import { showSuccessToast } from "../../../lib/notifications";
import { startSignIn } from "../../auth/sign-in";
import {
    createFeatureScriptDocument,
    saveFeatureScriptDocument,
    SETTINGS_QUERY_KEY,
    useFeatureScriptSettings
} from "../picker-queries";
import { m } from "../../../paraglide/messages";

/** Testing's, on staging and in a Preview: the document Push FeatureScripts writes to. */
export function FeatureScriptDocumentSetting(): ReactNode {
    const { data, error } = useFeatureScriptSettings();
    if (
        error instanceof AppError &&
        error.body.kind === ApiErrorKind.SIGN_IN_REQUIRED
    ) {
        return (
            <InputRow label={m.testingFeatureScriptDocument()}>
                <Button leftSection={<SignInIcon />} onClick={startSignIn}>
                    {m.testingSignIn()}
                </Button>
            </InputRow>
        );
    }
    if (error) {
        return (
            <SectionNotice
                icon={<ErrorIcon />}
                title={m.testingSettingsFailed()}
            />
        );
    }
    if (!data) {
        return <SectionLoading title={m.testingSettingsLoading()} />;
    }
    return <FeatureScriptDocumentInput settings={data} />;
}

interface FeatureScriptDocumentInputProps {
    settings: PreviewSettings;
}

function FeatureScriptDocumentInput(
    props: FeatureScriptDocumentInputProps
): ReactNode {
    const queryClient = useQueryClient();
    const [value, setValue] = useState(
        props.settings.featureScriptDocumentId ?? ""
    );
    const [error, setError] = useState<string>();
    const [saving, setSaving] = useState(false);
    const [creating, setCreating] = useState(false);

    const keep = (settings: PreviewSettings) => {
        queryClient.setQueryData(SETTINGS_QUERY_KEY, settings);
        setValue(settings.featureScriptDocumentId ?? "");
    };

    const save = async () => {
        setError(undefined);
        setSaving(true);
        try {
            keep(await saveFeatureScriptDocument(value.trim() || null));
            showSuccessToast(m.testingFeatureScriptDocumentSaved());
        } catch {
            setError(m.testingDocumentInvalid());
        } finally {
            setSaving(false);
        }
    };

    const create = async () => {
        setError(undefined);
        setCreating(true);
        try {
            keep(await createFeatureScriptDocument());
            showSuccessToast(m.testingDocumentCreated());
        } catch (failure) {
            console.error("Create document failed", failure);
            setError(m.testingCreateDocumentFailed());
        } finally {
            setCreating(false);
        }
    };

    return (
        <Stack gap="xs">
            <TextInput
                label={m.testingFeatureScriptDocument()}
                description={m.testingFeatureScriptDocumentDescription()}
                value={value}
                error={error}
                onChange={(event) => setValue(event.currentTarget.value)}
            />
            <Group gap="sm" justify="flex-end">
                <Button
                    variant="default"
                    loading={creating}
                    onClick={() => void create()}
                >
                    {m.testingCreateDocument()}
                </Button>
                <Button loading={saving} onClick={() => void save()}>
                    {m.testingSave()}
                </Button>
            </Group>
        </Stack>
    );
}
