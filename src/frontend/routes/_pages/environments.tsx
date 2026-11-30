import { Button, Radio, Stack, Text, Title } from "@mantine/core";
import { SignInIcon } from "@phosphor-icons/react";
import { createFileRoute } from "@tanstack/react-router";
import { type ReactNode, useState } from "react";
import { type PrEnvironment } from "@backend/features/environments/contract";
import { PageNotice, SectionLoading } from "../../components/app-notice";
import { useIsSignedIn } from "../../features/auth/access-level";
import { startSignIn } from "../../features/auth/sign-in";
import {
    chooseEnvironment,
    useEnvironmentList
} from "../../features/environments/queries";
import { m } from "../../paraglide/messages";

export const Route = createFileRoute("/_pages/environments")({
    component: Environments
});

const STAGING_VALUE = "staging";

/**
 * Staging's selector: which build this browser's panel opens. The page keeps
 * the launch's query, so choosing reopens the panel through `/init`.
 */
function Environments(): ReactNode {
    const signedIn = useIsSignedIn();
    if (!signedIn) {
        return (
            <PageNotice
                title={m.environmentsSignInTitle()}
                description={m.environmentsSignInDescription()}
                action={
                    <Button leftSection={<SignInIcon />} onClick={startSignIn}>
                        {m.environmentsSignIn()}
                    </Button>
                }
            />
        );
    }
    return <EnvironmentChooser />;
}

function EnvironmentChooser(): ReactNode {
    const { data, isPending, isError } = useEnvironmentList();
    const [choosing, setChoosing] = useState(false);
    if (isPending) return <SectionLoading title={m.environmentsLoading()} />;
    if (isError) return <PageNotice title={m.environmentsFailed()} />;

    const choose = async (value: string) => {
        setChoosing(true);
        const number = value === STAGING_VALUE ? null : Number(value);
        await chooseEnvironment(number);
        window.location.href = openUrl(number, data.environments);
    };

    return (
        <Stack p="md" gap="sm">
            <Title order={4}>{m.environmentsTitle()}</Title>
            <Text size="sm" c="dimmed">
                {m.environmentsDescription()}
            </Text>
            <Radio.Group
                value={
                    data.chosen === undefined
                        ? STAGING_VALUE
                        : String(data.chosen)
                }
                onChange={(value) => void choose(value)}
            >
                <Stack gap="xs">
                    <Radio
                        value={STAGING_VALUE}
                        label={m.environmentsStaging()}
                        disabled={choosing}
                    />
                    {data.environments.map((environment) => (
                        <Radio
                            key={environment.number}
                            value={String(environment.number)}
                            disabled={choosing}
                            label={m.environmentsPr({
                                number: environment.number,
                                title: environment.title
                            })}
                            description={environment.branch}
                        />
                    ))}
                </Stack>
            </Radio.Group>
            {data.environments.length === 0 && (
                <Text size="sm" c="dimmed">
                    {m.environmentsNone()}
                </Text>
            )}
        </Stack>
    );
}

/** Back through `/init` when the panel launched this page; otherwise the chosen build itself. */
function openUrl(number: number | null, environments: PrEnvironment[]): string {
    const search = window.location.search;
    if (new URLSearchParams(search).has("documentId")) return `/init${search}`;
    const chosen = environments.find((each) => each.number === number);
    return chosen ? chosen.url : "/";
}
