import {
    Box,
    Button,
    Container,
    Group,
    List,
    SimpleGrid,
    Stack,
    Text,
    Title
} from "@mantine/core";
import {
    ArrowSquareOutIcon,
    BookOpenIcon,
    CheckCircleIcon,
    GitBranchIcon,
    type Icon,
    NutIcon,
    RobotIcon
} from "@phosphor-icons/react";
import { type ReactNode } from "react";
import {
    designPicturePath,
    type DesignSummary
} from "@backend/features/aster/contract";
import type { ArticleId } from "../../../../../skill/src/assembly/articles.ts";
import { AppIcon } from "../../../components/app-icon";
import {
    FontWeight,
    IconSize,
    PrimaryColor,
    StatusColor
} from "../../../lib/style-constants";
import { openUrlInNewTab } from "../../../lib/url";
import { m } from "../../../paraglide/messages";
import { ARTICLES_URL, ASTER_URL } from "../navigation";
import { useArticlesQuery, useDesignsQuery } from "../queries";
import { robotTeamLine, seasonLine } from "../record-values";
import { AboutCard } from "./about-card";
import asterFilm from "../film/aster-film.mp4";
import asterFilmStart from "../film/aster-film.webp";
import { ExampleRobot } from "./example-robot";
import { SHOWN_EXAMPLE } from "./example-picture";
import { MadeExamples } from "./made-examples";

/** Wider than this and it takes the whole window. */
const FILM_WIDTH = 540;

/** What Aster is, for somebody who hasn't met it. Aster needs a whole window, so everything opens in a new tab. */
export function AboutAster(): ReactNode {
    return (
        <Container size="md" w="100%" px="md" py="lg">
            <Stack gap="xl">
                <Stack>
                    <Title order={2}>{m.asterTitle()}</Title>
                    <Film />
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
                <MadeExamples />
                <ExampleRobot />
                <SimpleGrid cols={{ base: 1, sm: 3 }}>
                    <Point
                        icon={NutIcon}
                        title={m.asterAboutPartsTitle()}
                        description={m.asterAboutPartsDescription()}
                    />
                    <Point
                        icon={CheckCircleIcon}
                        title={m.asterAboutChecksTitle()}
                        description={m.asterAboutChecksDescription()}
                    />
                    <Point
                        icon={GitBranchIcon}
                        title={m.asterAboutProposalsTitle()}
                        description={m.asterAboutProposalsDescription()}
                    />
                </SimpleGrid>
                <Wiki />
                <PastRobots />
                <Stack align="flex-start">
                    <Title order={3}>{m.asterAboutStartTitle()}</Title>
                    <List type="ordered" spacing="xs">
                        <List.Item>{m.asterAboutStartSignIn()}</List.Item>
                        <List.Item>{m.asterAboutStartConnect()}</List.Item>
                        <List.Item>{m.asterAboutStartAsk()}</List.Item>
                    </List>
                    <OpenAsterButton />
                </Stack>
            </Stack>
        </Container>
    );
}

/** From a prompt to a redesigned intake; `scripts/aster-film.ts` draws it. */
function Film(): ReactNode {
    return (
        <Stack gap={4} maw={FILM_WIDTH} w="100%" mx="auto">
            <Box
                component="video"
                src={asterFilm}
                poster={asterFilmStart}
                controls
                autoPlay
                muted
                playsInline
                display="block"
                w="100%"
                bdrs="md"
                style={{ aspectRatio: 1 }}
            />
            <Text size="xs" c={StatusColor.DIMMED}>
                {m.asterAboutVideoNote()}
            </Text>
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

interface PointProps {
    icon: Icon;
    title: string;
    description: string;
}

function Point(props: PointProps): ReactNode {
    const { icon, title, description } = props;
    return (
        <Group align="flex-start" gap="sm">
            <AppIcon
                icon={icon}
                size={IconSize.CONTROL}
                color={PrimaryColor.FILLED}
            />
            <Stack gap={2} flex={1}>
                <Text fw={FontWeight.BOLD}>{title}</Text>
                <Text c={StatusColor.DIMMED}>{description}</Text>
            </Stack>
        </Group>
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
