import {
    Box,
    Button,
    Container,
    Group,
    SimpleGrid,
    Stack,
    Stepper,
    Text,
    Title
} from "@mantine/core";
import {
    ArrowSquareOutIcon,
    BookOpenIcon,
    RobotIcon
} from "@phosphor-icons/react";
import { lazy, type ReactNode, Suspense } from "react";
import {
    designPicturePath,
    type DesignSummary
} from "@backend/features/aster/contract";
import type { ArticleId } from "../../../../../skill/src/assembly/articles.ts";
import { SectionLoading } from "../../../components/app-notice";
import { BrandTile } from "../../../components/app-brand";
import { IconSize, StatusColor } from "../../../lib/style-constants";
import { openUrlInNewTab } from "../../../lib/url";
import { m } from "../../../paraglide/messages";
import { ARTICLES_URL, ASTER_URL } from "../navigation";
import { useArticlesQuery, useDesignsQuery } from "../queries";
import { robotTeamLine, seasonLine } from "../record-values";
import { AsterFaq } from "./aster-faq";
import { AboutCard } from "./about-card";
import { ExampleRobot } from "./example-robot";
import { SHOWN_EXAMPLE } from "./example-picture";
import { AsterUses } from "./aster-uses";
import { MadeExamples } from "./made-examples";

import asterMark from "/aster.svg";

const WikiExamples = lazy(() => import("./wiki-examples"));

const MARK_SCALE = 0.85;

/** What Aster is, for somebody who hasn't met it. Aster needs a whole window, so everything opens in a new tab. */
export function AboutAster(): ReactNode {
    return (
        <Container size="md" w="100%" px="md" py="lg">
            <Stack gap="xl">
                <Stack>
                    <Group>
                        <BrandTile
                            mark={asterMark}
                            scale={MARK_SCALE}
                            size={IconSize.SECTION}
                        />
                        <Title order={2}>{m.asterTitle()}</Title>
                    </Group>
                    <Text size="md">{m.asterAboutDescription()}</Text>
                    <Group gap="xs" wrap="wrap">
                        <OpenAsterButton />
                        <Button
                            variant="default"
                            onClick={() =>
                                openUrlInNewTab(`${ASTER_URL}/${SHOWN_EXAMPLE}`)
                            }
                        >
                            {m.asterAboutExample()}
                        </Button>
                    </Group>
                </Stack>
                <AsterUses />
                <MadeExamples />
                <ExampleRobot />
                <Wiki />
                <PastRobots />
                <AsterFaq />
                <GetStarted />
            </Stack>
        </Container>
    );
}

/** Its first step is done once the reader has a robot. */
function GetStarted(): ReactNode {
    const { data } = useDesignsQuery();
    const hasRobot = data !== undefined && data.mine.length > 0;
    return (
        <Stack align="flex-start">
            <Title order={3}>{m.asterAboutStartTitle()}</Title>
            <Stepper
                active={hasRobot ? 1 : 0}
                orientation="vertical"
                allowNextStepsSelect={false}
            >
                <Stepper.Step
                    label={m.asterAboutStartRobot()}
                    description={m.asterAboutStartRobotDescription()}
                />
                <Stepper.Step
                    label={m.asterAboutStartConnect()}
                    description={m.asterAboutStartConnectDescription()}
                />
                <Stepper.Step
                    label={m.asterAboutStartAsk()}
                    description={m.asterAboutStartAskDescription()}
                />
            </Stepper>
            <OpenAsterButton />
        </Stack>
    );
}

function OpenAsterButton(): ReactNode {
    return (
        <Button
            variant="filled"
            leftSection={<ArrowSquareOutIcon />}
            onClick={() => openUrlInNewTab(ASTER_URL)}
        >
            {m.settingsOpenAster()}
        </Button>
    );
}

interface SectionHeadingProps {
    title: string;
    description: string;
}

function SectionHeading(props: SectionHeadingProps): ReactNode {
    const { title, description } = props;
    return (
        <Stack gap={4}>
            <Title order={3}>{title}</Title>
            <Text c={StatusColor.DIMMED}>{description}</Text>
        </Stack>
    );
}

/** The library's robots, left out where the app has none. */
function PastRobots(): ReactNode {
    const { data } = useDesignsQuery();
    const library = data?.library ?? [];
    if (library.length === 0) return null;
    return (
        <Stack>
            <SectionHeading
                title={m.asterAboutPastTitle()}
                description={m.asterAboutPastDescription()}
            />
            <SimpleGrid cols={2}>
                {library.map((robot) => (
                    <PastRobot key={robot.id} robot={robot} />
                ))}
            </SimpleGrid>
            <Text size="xs" c={StatusColor.DIMMED}>
                {m.asterAboutPastCredit()}
            </Text>
        </Stack>
    );
}

interface PastRobotProps {
    robot: DesignSummary;
}

function PastRobot(props: PastRobotProps): ReactNode {
    const { id, name, team, record, published } = props.robot;
    return (
        <AboutCard
            href={`${ASTER_URL}/${id}`}
            picture={published && designPicturePath(id, published.picture)}
            icon={RobotIcon}
            title={name}
        >
            {record && (
                <>
                    <Text>{robotTeamLine(team, record)}</Text>
                    <Text c={StatusColor.DIMMED}>{seasonLine(record)}</Text>
                </>
            )}
        </AboutCard>
    );
}

/** Those most robots need, each with a model to draw. */
const WIKI_TOPICS: readonly ArticleId[] = [
    "elevator",
    "arm-pivot",
    "intake",
    "gearbox"
];

function Wiki(): ReactNode {
    const { data } = useArticlesQuery();
    return (
        <Stack align="flex-start">
            <SectionHeading
                title={m.asterAboutWikiTitle()}
                description={m.asterAboutWikiDescription()}
            />
            <SimpleGrid cols={{ base: 2, sm: 4 }} w="100%">
                {WIKI_TOPICS.map((topic) => {
                    const article = data?.articles.find(
                        (each) => each.topic === topic
                    );
                    return (
                        article && (
                            <AboutCard
                                key={topic}
                                href={`${ARTICLES_URL}/${topic}`}
                                picture={article.picture}
                                icon={BookOpenIcon}
                                title={article.title}
                            />
                        )
                    );
                })}
            </SimpleGrid>
            <Box w="100%">
                <Suspense
                    fallback={<SectionLoading title={m.asterRobotLoading()} />}
                >
                    <WikiExamples />
                </Suspense>
            </Box>
            <Button
                variant="default"
                leftSection={<BookOpenIcon />}
                onClick={() => openUrlInNewTab(ARTICLES_URL)}
            >
                {m.asterAboutWikiOpen()}
            </Button>
        </Stack>
    );
}
