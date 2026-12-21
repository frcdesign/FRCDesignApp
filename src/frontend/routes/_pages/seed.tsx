import { Button, Group, Stack, Text, Title } from "@mantine/core";
import { createFileRoute } from "@tanstack/react-router";
import { type ReactNode, useState } from "react";
import {
    PageNotice,
    SectionLoading,
    ErrorIcon
} from "../../components/app-notice";
import {
    archiveSeedPage,
    buildSeed,
    finalizeSeed,
    useSeedStatus
} from "../../features/environments/queries";
import { m } from "../../paraglide/messages";

export const Route = createFileRoute("/_pages/seed")({
    component: Seed
});

/**
 * The seed's Preview: the owner builds the seed here, and Rebuild seed waits
 * for the archive.
 */
function Seed(): ReactNode {
    const { data, isPending, isError, refetch } = useSeedStatus();
    const [working, setWorking] = useState(false);
    if (isPending) return <SectionLoading title={m.seedLoading()} />;
    if (isError)
        return <PageNotice icon={<ErrorIcon />} title={m.seedFailed()} />;

    const run = async (work: () => Promise<void>) => {
        setWorking(true);
        try {
            await work();
        } finally {
            setWorking(false);
            await refetch();
        }
    };
    const finish = async () => {
        await finalizeSeed();
        let cursor: string | undefined;
        do {
            cursor = (await archiveSeedPage(cursor)).cursor;
        } while (cursor !== undefined);
    };
    const failed = data.groups.filter((group) => group.failed).length;

    return (
        <Stack p="md" gap="sm">
            <Title order={4}>{m.seedTitle()}</Title>
            <Text size="sm">
                {data.archived
                    ? m.seedArchived()
                    : data.busy
                      ? m.seedLoadingGroups({ count: data.groups.length })
                      : m.seedGroups({ count: data.groups.length, failed })}
            </Text>
            <Group gap="xs">
                <Button
                    size="xs"
                    loading={working}
                    disabled={data.busy}
                    onClick={() => void run(buildSeed)}
                >
                    {m.seedBuild()}
                </Button>
                <Button
                    size="xs"
                    variant="default"
                    loading={working}
                    disabled={data.busy || data.groups.length === 0}
                    onClick={() => void run(finish)}
                >
                    {m.seedFinish()}
                </Button>
            </Group>
        </Stack>
    );
}
