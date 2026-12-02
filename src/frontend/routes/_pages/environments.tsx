import {
    Button,
    Divider,
    Group,
    Radio,
    Stack,
    Text,
    TextInput,
    Title
} from "@mantine/core";
import { SignInIcon } from "@phosphor-icons/react";
import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { type ReactNode, useState } from "react";
import { type EnvironmentList } from "@backend/features/environments/picker-contract";
import { SEED_PREVIEW } from "@backend/features/environments/names";
import { PageNotice, SectionLoading } from "../../components/app-notice";
import { AppError } from "../../lib/errors";
import { useIsSignedIn } from "../../features/auth/access-level";
import { startSignIn } from "../../features/auth/sign-in";
import {
    chooseEnvironment,
    ENVIRONMENTS_QUERY_KEY,
    saveFeatureScriptDocument,
    useEnvironmentList
} from "../../features/environments/picker-queries";
import { m } from "../../paraglide/messages";

export const Route = createFileRoute("/_pages/environments")({
    component: Environments
});

const STAGING_VALUE = "staging";

/**
 * Staging's picker: which build this browser's panel opens, and the settings
 * staging grants a Preview. The page keeps the launch's query, so choosing
 * reopens the panel through `/init`.
 */
function Environments(): ReactNode {
    const signedIn = useIsSignedIn();
    if (!signedIn) {
        return (
            <PageNotice
                title={m.environmentsSignInTitle()}
                action={
                    <Button leftSection={<SignInIcon />} onClick={startSignIn}>
                        {m.environmentsSignIn()}
                    </Button>
                }
            />
        );
    }
    return <Picker />;
}

function Picker(): ReactNode {
    const { data, isPending, error } = useEnvironmentList();
    const [choosing, setChoosing] = useState(false);
    if (isPending) return <SectionLoading title={m.environmentsLoading()} />;
    if (error) {
        return error instanceof AppError && error.request?.status === 429 ? (
            <PageNotice
                title={m.environmentsRateLimited()}
                description={m.environmentsRateLimitedDescription()}
            />
        ) : (
            <PageNotice title={m.environmentsFailed()} />
        );
    }

    const choose = async (value: string) => {
        setChoosing(true);
        await chooseEnvironment(value === STAGING_VALUE ? null : value);
        window.location.href = `/init${window.location.search}`;
    };

    return (
        <Stack p="md" gap="sm">
            <Title order={4}>{m.environmentsTitle()}</Title>
            <Radio.Group
                value={data.chosen ?? STAGING_VALUE}
                onChange={(value) => void choose(value)}
            >
                <Stack gap="xs">
                    <Radio
                        value={STAGING_VALUE}
                        label={m.environmentsStaging()}
                        disabled={choosing}
                    />
                    {data.previews.map((preview) => (
                        <Radio
                            key={preview.name}
                            value={preview.name}
                            disabled={choosing}
                            label={m.environmentsPr({
                                number: preview.number,
                                title: preview.title
                            })}
                            description={preview.branch}
                        />
                    ))}
                    {data.canOpenSeed && (
                        <Radio
                            value={SEED_PREVIEW}
                            label={m.environmentsSeed()}
                            disabled={choosing}
                        />
                    )}
                </Stack>
            </Radio.Group>
            {data.previews.length === 0 && (
                <Text size="sm" c="dimmed">
                    {m.environmentsNone()}
                </Text>
            )}
            <Divider />
            <Settings settings={data.settings} />
        </Stack>
    );
}

interface SettingsProps {
    settings: EnvironmentList["settings"];
}

function Settings(props: SettingsProps): ReactNode {
    const queryClient = useQueryClient();
    const [value, setValue] = useState(
        props.settings.isBackendDocument
            ? ""
            : props.settings.featureScriptDocumentId
    );
    const [error, setError] = useState<string>();
    const save = async (document: string | null) => {
        setError(undefined);
        try {
            await saveFeatureScriptDocument(document);
            await queryClient.invalidateQueries({
                queryKey: ENVIRONMENTS_QUERY_KEY
            });
        } catch {
            setError(m.environmentsSettingsInvalid());
        }
    };
    return (
        <Stack gap="xs" id="settings">
            <Title order={5}>{m.environmentsSettings()}</Title>
            <TextInput
                label={m.environmentsFeatureScriptDocument()}
                description={m.environmentsFeatureScriptDocumentDescription()}
                placeholder={m.environmentsBackendDocument()}
                value={value}
                error={error}
                onChange={(event) => setValue(event.currentTarget.value)}
            />
            <Group gap="xs">
                <Button
                    size="xs"
                    onClick={() => void save(value.trim() || null)}
                >
                    {m.environmentsSave()}
                </Button>
                <Button
                    size="xs"
                    variant="default"
                    onClick={() => {
                        setValue("");
                        void save(null);
                    }}
                >
                    {m.environmentsUseBackend()}
                </Button>
            </Group>
        </Stack>
    );
}
