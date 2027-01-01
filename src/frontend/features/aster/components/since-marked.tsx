import { Button, Group, Stack } from "@mantine/core";
import { EyeIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { PageError, PageLoading } from "../../../components/app-notice";
import { m } from "../../../paraglide/messages";
import { useSinceMarkedQuery } from "../queries";
import { ChangedWords } from "./article-change";

interface SinceMarkedProps {
    topic: string;
    piece: string;
    onKeep: () => void;
}

/** What's different in a section or a card since it was marked. */
export function SinceMarked(props: SinceMarkedProps): ReactNode {
    const { topic, piece, onKeep } = props;
    const { data, error } = useSinceMarkedQuery(topic, piece);
    if (error) {
        return <PageError title={m.asterArticleChangeFailed()} error={error} />;
    }
    if (!data) return <PageLoading title={m.asterSeeChanges()} />;
    return (
        <Stack>
            <ChangedWords before={data.before ?? {}} after={data.after} />
            <Group justify="flex-end">
                <Button leftSection={<EyeIcon />} onClick={onKeep}>
                    {m.asterMarkSeen()}
                </Button>
            </Group>
        </Stack>
    );
}
