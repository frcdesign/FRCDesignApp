import { Group, Select, SimpleGrid, Stack, Title } from "@mantine/core";
import { LightbulbIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import {
    TOPIC_IDS,
    type TopicId,
    TOPICS
} from "../../../../../skill/src/assembly/topics.ts";
import {
    SectionError,
    SectionLoading,
    SectionNotice
} from "../../../components/app-notice";
import { IconSize } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import { useMethodsQuery } from "../queries";
import { MethodCard } from "./method-card";

const ALL = "all";

interface MethodLibraryProps {
    /** Every topic without. */
    topic: TopicId | undefined;
    onTopic: (topic: TopicId | undefined) => void;
}

/** What worked on every team's past robots, by what it's for. */
export function MethodLibrary(props: MethodLibraryProps): ReactNode {
    const { topic, onTopic } = props;
    return (
        <Stack gap="xl">
            <Group justify="space-between" wrap="wrap">
                <Title order={3}>{m.asterMethods()}</Title>
                <Select
                    data={[
                        { value: ALL, label: m.asterMethodAllTopics() },
                        ...TOPIC_IDS.map((value) => ({
                            value,
                            label: TOPICS[value]
                        }))
                    ]}
                    value={topic ?? ALL}
                    onChange={(value) =>
                        onTopic(TOPIC_IDS.find((each) => each === value))
                    }
                    searchable
                    allowDeselect={false}
                />
            </Group>
            <Methods topic={topic} />
        </Stack>
    );
}

function Methods(props: Pick<MethodLibraryProps, "topic">): ReactNode {
    const { topic } = props;
    const methodsQuery = useMethodsQuery(topic);
    if (methodsQuery.isPending) {
        return <SectionLoading title={m.asterMethodsLoading()} />;
    }
    if (methodsQuery.isError) {
        return (
            <SectionError
                title={m.asterMethodsFailed()}
                error={methodsQuery.error}
            />
        );
    }
    const { methods, canApprove } = methodsQuery.data;
    if (methods.length === 0) {
        return (
            <SectionNotice
                icon={<LightbulbIcon size={IconSize.SECTION} />}
                title={m.asterMethodsNone()}
                description={m.asterMethodsNoneHelp()}
            />
        );
    }
    return (
        <SimpleGrid cols={{ base: 1, sm: 2, md: 3 }}>
            {methods.map((method) => (
                <MethodCard
                    key={method.id}
                    method={method}
                    canApprove={canApprove}
                />
            ))}
        </SimpleGrid>
    );
}
