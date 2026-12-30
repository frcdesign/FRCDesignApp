import {
    Button,
    Group,
    Select,
    SimpleGrid,
    Stack,
    Text,
    Title
} from "@mantine/core";
import { CubeIcon, LightbulbIcon } from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import {
    libraryMethodsOn,
    libraryModelsOn
} from "../../../../../skill/src/assembly/library-robots.ts";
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
import { IconSize, StatusColor } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import { useNeedsIdentity } from "../../auth/access-level";
import { useMethodsQuery } from "../queries";
import { robotTeamLabel } from "../record-values";
import { MethodCard } from "./method-card";
import { SignInNotice } from "./sign-in-notice";

const ALL = "all";

interface MethodLibraryProps {
    /** Every topic without. */
    topic: TopicId | undefined;
    onTopic: (topic: TopicId | undefined) => void;
}

/** What worked on the library's robots and every team's, by what it's for. Signed out, only the library's. */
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
    const needsSignIn = useNeedsIdentity();
    const methodsQuery = useMethodsQuery(topic, !needsSignIn);
    const { methods: teams = [], canApprove = false } = methodsQuery.data ?? {};
    const built = libraryMethodsOn(topic);
    const methods = [...built, ...teams];
    const models = libraryModelsOn(topic);
    return (
        <>
            {models.length > 0 && (
                <Group gap="xs" wrap="wrap">
                    <Text c={StatusColor.DIMMED}>{m.asterMethodModels()}</Text>
                    {models.map(({ title, file, parts, robot }) => (
                        <Button
                            key={robot.id}
                            variant="default"
                            leftSection={<CubeIcon />}
                            renderRoot={(others) => (
                                <Link
                                    to="/aster/$designId"
                                    params={{ designId: robot.id }}
                                    search={{
                                        assembly: file,
                                        parts: parts?.join(",")
                                    }}
                                    {...others}
                                />
                            )}
                        >
                            {m.asterMethodModel({
                                team:
                                    robotTeamLabel(robot.team, robot) ??
                                    robot.name,
                                season: String(robot.season),
                                name: title
                            })}
                        </Button>
                    ))}
                </Group>
            )}
            {methods.length > 0 && (
                <SimpleGrid cols={{ base: 1, sm: 2, md: 3 }}>
                    {methods.map((method) => (
                        <MethodCard
                            key={method.id}
                            method={method}
                            canApprove={canApprove && !built.includes(method)}
                        />
                    ))}
                </SimpleGrid>
            )}
            {needsSignIn ? (
                <SignInNotice title={m.asterMethodsSignIn()} />
            ) : methodsQuery.isPending ? (
                <SectionLoading title={m.asterMethodsLoading()} />
            ) : methodsQuery.isError ? (
                <SectionError
                    title={m.asterMethodsFailed()}
                    error={methodsQuery.error}
                />
            ) : (
                methods.length === 0 && (
                    <SectionNotice
                        icon={<LightbulbIcon size={IconSize.SECTION} />}
                        title={m.asterMethodsNone()}
                        description={m.asterMethodsNoneHelp()}
                    />
                )
            )}
        </>
    );
}
