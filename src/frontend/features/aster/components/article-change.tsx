import { Button, Card, Group, Stack, Text } from "@mantine/core";
import { ArrowCounterClockwiseIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { PageError, PageLoading } from "../../../components/app-notice";
import { StatusColor } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import { changedWords } from "../article-changes";
import {
    useArticleChangeQuery,
    useArticleQuery,
    useUndoArticleMutation
} from "../queries";

interface ArticleChangePanelProps {
    topic: string;
    number: number;
    onClose: () => void;
}

interface ChangedWordsProps {
    before: object;
    after: object;
}

/** Each thing that's different, as it was and as it is. */
export function ChangedWords(props: ChangedWordsProps): ReactNode {
    return changedWords(props.before, props.after).map(
        ({ at, before, after }) => (
            <Card key={at}>
                <Text size="xs" c={StatusColor.DIMMED}>
                    {at}
                </Text>
                {before && (
                    <Text c={StatusColor.ERROR} td="line-through">
                        {before}
                    </Text>
                )}
                {after && <Text c={StatusColor.SUCCESS}>{after}</Text>}
            </Card>
        )
    );
}

/** What one change did to an article's words, with a way to undo the newest. */
export function ArticleChangePanel(props: ArticleChangePanelProps): ReactNode {
    const { topic, number, onClose } = props;
    const { data, error } = useArticleChangeQuery(topic, number);
    const { data: article } = useArticleQuery(topic);
    const { mutate, isPending } = useUndoArticleMutation(topic);
    if (error) {
        return <PageError title={m.asterArticleChangeFailed()} error={error} />;
    }
    if (!data) return <PageLoading title={m.asterSeeChanges()} />;
    return (
        <Stack>
            <ChangedWords {...data} />
            {article?.version === number && (
                <Group justify="flex-end">
                    <Button
                        variant="default"
                        leftSection={<ArrowCounterClockwiseIcon />}
                        loading={isPending}
                        onClick={() =>
                            mutate({ number }, { onSuccess: onClose })
                        }
                    >
                        {m.asterUndoChange()}
                    </Button>
                </Group>
            )}
        </Stack>
    );
}
