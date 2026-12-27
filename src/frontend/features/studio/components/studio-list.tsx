import {
    ActionIcon,
    Badge,
    Button,
    Card,
    Group,
    Image,
    SimpleGrid,
    Stack,
    Text,
    Title
} from "@mantine/core";
import { PlusIcon, RobotIcon, SparkleIcon } from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";
import { type ReactNode } from "react";
import type { StudioSummary } from "@backend/features/studio/contract";
import { teamLabel } from "@backend/features/teams/contract";
import {
    PageError,
    PageLoading,
    SectionNotice
} from "../../../components/app-notice";
import { useIsNarrow } from "../../../lib/layout";
import {
    FontWeight,
    IconSize,
    RENDER_BACKGROUND,
    StatusColor
} from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import { formatMass } from "../../assemblies/format-mass";
import { useNeedsSignIn } from "../../auth/access-level";
import { useTeamContextQuery } from "../../teams/queries";
import { openNewRobot } from "../open-modals";
import { pictureUrl, useStudiosQuery } from "../queries";
import { SignInNotice } from "./sign-in-notice";

const PICTURE_HEIGHT = 200;

/** Your teams' robots, then the examples, then everyone's public ones. Signed out, only the examples. */
export function StudioList(): ReactNode {
    const needsSignIn = useNeedsSignIn();
    const studiosQuery = useStudiosQuery();
    const teamsQuery = useTeamContextQuery();
    if (studiosQuery.isPending || (teamsQuery.isPending && !needsSignIn)) {
        return <PageLoading title={m.studioLoading()} />;
    }
    if (studiosQuery.isError) {
        return (
            <PageError
                title={m.studioLoadFailed()}
                error={studiosQuery.error}
            />
        );
    }
    const { mine, examples, shared } = studiosQuery.data;
    const teams = teamsQuery.data?.teams ?? [];
    const newRobot = (
        <Button leftSection={<PlusIcon />} onClick={() => openNewRobot(teams)}>
            {m.studioNewRobot()}
        </Button>
    );
    return (
        <Stack gap="xl">
            <Stack>
                <Group justify="space-between">
                    <Title order={3}>{m.studioYours()}</Title>
                    {teams.length > 0 && (
                        <Group gap="xs">
                            <AgentsButton />
                            {mine.length > 0 && newRobot}
                        </Group>
                    )}
                </Group>
                {needsSignIn ? (
                    <SignInNotice title={m.studioSignIn()} />
                ) : teams.length === 0 ? (
                    <SectionNotice
                        icon={<RobotIcon size={IconSize.SECTION} />}
                        title={m.studioNoTeam()}
                        description={m.studioNoTeamDescription()}
                    />
                ) : mine.length === 0 ? (
                    <SectionNotice
                        icon={<RobotIcon size={IconSize.SECTION} />}
                        title={m.studioNoRobots()}
                        action={newRobot}
                    />
                ) : (
                    <StudioCards studios={mine} isOwn />
                )}
            </Stack>
            {examples.length > 0 && (
                <Stack>
                    <Title order={3}>{m.studioExamples()}</Title>
                    <StudioCards studios={examples} />
                </Stack>
            )}
            {shared.length > 0 && (
                <Stack>
                    <Title order={3}>{m.studioPublicRobots()}</Title>
                    <StudioCards studios={shared} />
                </Stack>
            )}
        </Stack>
    );
}

function AgentsButton(): ReactNode {
    const isNarrow = useIsNarrow();
    // Its words would wrap the title beside it
    if (isNarrow) {
        return (
            <ActionIcon
                title={m.studioAgents()}
                variant="default"
                size="input-sm"
                renderRoot={(others) => (
                    <Link to="/studio/connect" {...others} />
                )}
            >
                <SparkleIcon size={IconSize.CONTROL} />
            </ActionIcon>
        );
    }
    return (
        <Button
            variant="default"
            leftSection={<SparkleIcon />}
            renderRoot={(others) => <Link to="/studio/connect" {...others} />}
        >
            {m.studioAgents()}
        </Button>
    );
}

interface StudioCardsProps {
    studios: StudioSummary[];
    /** Says which are public, where some aren't. */
    isOwn?: boolean;
}

function StudioCards(props: StudioCardsProps): ReactNode {
    const { studios, isOwn = false } = props;
    return (
        <SimpleGrid cols={{ base: 1, sm: 2, md: 3 }}>
            {studios.map((studio) => (
                <StudioCard
                    key={studio.id}
                    studio={studio}
                    isPublicShown={isOwn && studio.isPublic}
                />
            ))}
        </SimpleGrid>
    );
}

interface StudioCardProps {
    studio: StudioSummary;
    isPublicShown: boolean;
}

function StudioCard(props: StudioCardProps): ReactNode {
    const { studio, isPublicShown } = props;
    const { id, name, team, published } = studio;
    return (
        <Card
            c="inherit"
            td="none"
            renderRoot={(others) => (
                <Link
                    to="/studio/$studioId"
                    params={{ studioId: id }}
                    {...others}
                />
            )}
        >
            {published && (
                <Card.Section bg={RENDER_BACKGROUND}>
                    <Image
                        src={pictureUrl(id, published.picture)}
                        h={PICTURE_HEIGHT}
                        fit="contain"
                    />
                </Card.Section>
            )}
            <Group justify="space-between" wrap="nowrap" mt={published && "md"}>
                <Text fw={FontWeight.SEMI_BOLD} size="md" truncate>
                    {name}
                </Text>
                {isPublicShown && (
                    <Badge miw="fit-content">{m.studioPublic()}</Badge>
                )}
            </Group>
            {team && <Text c={StatusColor.DIMMED}>{teamLabel(team)}</Text>}
            <Text c={StatusColor.DIMMED}>
                {published ? factsOf(published) : m.studioNotPublished()}
            </Text>
        </Card>
    );
}

function factsOf(published: NonNullable<StudioSummary["published"]>): string {
    const { parts, massGrams, isMassPartial, units } = published;
    const mass = formatMass(massGrams, units);
    return m.studioFacts({
        count: parts,
        mass: isMassPartial ? m.assemblyViewerMassAtLeast({ mass }) : mass
    });
}
