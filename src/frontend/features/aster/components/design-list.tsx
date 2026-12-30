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
import { LightbulbIcon, PlusIcon, RobotIcon } from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";
import { type ReactNode } from "react";
import type { DesignSummary } from "@backend/features/aster/contract";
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
import { useNeedsIdentity } from "../../auth/access-level";
import { openCreateTeam } from "../../teams/open-create-team";
import { useTeamContextQuery } from "../../teams/queries";
import { PROVEN_URL } from "../navigation";
import { openNewRobot } from "../open-modals";
import { pictureUrl, useDesignsQuery } from "../queries";
import { robotTeamLabel } from "../record-values";
import { SignInNotice } from "./sign-in-notice";

const PICTURE_HEIGHT = 200;

/** Your teams' robots, then the library's and the examples, then everyone's public ones. Signed out, only what comes with the app. */
export function DesignList(): ReactNode {
    const needsSignIn = useNeedsIdentity();
    const designsQuery = useDesignsQuery();
    const teamsQuery = useTeamContextQuery();
    if (designsQuery.isPending || (teamsQuery.isPending && !needsSignIn)) {
        return <PageLoading title={m.asterLoading()} />;
    }
    if (designsQuery.isError) {
        return (
            <PageError title={m.asterLoadFailed()} error={designsQuery.error} />
        );
    }
    const { mine, examples, library, shared } = designsQuery.data;
    const teams = teamsQuery.data?.teams ?? [];
    const newRobot = (
        <Button leftSection={<PlusIcon />} onClick={() => openNewRobot(teams)}>
            {m.asterNewRobot()}
        </Button>
    );
    return (
        <Stack gap="xl">
            <Stack>
                <Group justify="space-between">
                    <Title order={3}>{m.asterYours()}</Title>
                    {!needsSignIn && (
                        <Group gap="xs">
                            <MethodsButton />
                            {mine.length > 0 && newRobot}
                        </Group>
                    )}
                </Group>
                {needsSignIn ? (
                    <SignInNotice title={m.asterSignIn()} />
                ) : mine.length === 0 ? (
                    <SectionNotice
                        icon={<RobotIcon size={IconSize.SECTION} />}
                        title={m.asterNoRobots()}
                        description={
                            teams.length === 0
                                ? m.asterNoTeamDescription()
                                : undefined
                        }
                        action={
                            teams.length === 0 ? (
                                <Group gap="xs">
                                    {newRobot}
                                    <Button
                                        variant="default"
                                        onClick={openCreateTeam}
                                    >
                                        {m.teamCreate()}
                                    </Button>
                                </Group>
                            ) : (
                                newRobot
                            )
                        }
                    />
                ) : (
                    <DesignCards designs={mine} isOwn />
                )}
            </Stack>
            {library.length > 0 && (
                <Stack>
                    <Title order={3}>{m.asterLibraryRobots()}</Title>
                    <DesignCards designs={library} />
                </Stack>
            )}
            {examples.length > 0 && (
                <Stack>
                    <Title order={3}>{m.asterExamples()}</Title>
                    <DesignCards designs={examples} />
                </Stack>
            )}
            {shared.length > 0 && (
                <Stack>
                    <Title order={3}>{m.asterPublicRobots()}</Title>
                    <DesignCards designs={shared} />
                </Stack>
            )}
        </Stack>
    );
}

function MethodsButton(): ReactNode {
    const isNarrow = useIsNarrow();
    // Its words would wrap the title beside it
    if (isNarrow) {
        return (
            <ActionIcon
                title={m.asterMethods()}
                variant="default"
                size="input-sm"
                renderRoot={(others) => <Link to={PROVEN_URL} {...others} />}
            >
                <LightbulbIcon size={IconSize.CONTROL} />
            </ActionIcon>
        );
    }
    return (
        <Button
            variant="default"
            leftSection={<LightbulbIcon />}
            renderRoot={(others) => <Link to={PROVEN_URL} {...others} />}
        >
            {m.asterMethods()}
        </Button>
    );
}

interface DesignCardsProps {
    designs: DesignSummary[];
    /** Says which are public, where some aren't. */
    isOwn?: boolean;
}

function DesignCards(props: DesignCardsProps): ReactNode {
    const { designs, isOwn = false } = props;
    return (
        <SimpleGrid cols={{ base: 1, sm: 2, md: 3 }}>
            {designs.map((design) => (
                <DesignCard
                    key={design.id}
                    design={design}
                    isPublicShown={isOwn && design.isPublic}
                />
            ))}
        </SimpleGrid>
    );
}

interface DesignCardProps {
    design: DesignSummary;
    isPublicShown: boolean;
}

function DesignCard(props: DesignCardProps): ReactNode {
    const { design, isPublicShown } = props;
    const { id, name, team, record, published } = design;
    const whose = robotTeamLabel(team, record);
    return (
        <Card
            c="inherit"
            td="none"
            renderRoot={(others) => (
                <Link
                    to="/aster/$designId"
                    params={{ designId: id }}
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
                <Group gap="xs" wrap="nowrap">
                    {published?.isImported && (
                        <Badge miw="fit-content" color="yellow">
                            {m.asterCleanup()}
                        </Badge>
                    )}
                    {isPublicShown && (
                        <Badge miw="fit-content">{m.asterPublic()}</Badge>
                    )}
                </Group>
            </Group>
            {whose && <Text c={StatusColor.DIMMED}>{whose}</Text>}
            {record && (
                <Text c={StatusColor.DIMMED}>
                    {m.asterSeasonOf({ season: String(record.season) })}
                </Text>
            )}
            {(published || !record) && (
                <Text c={StatusColor.DIMMED}>
                    {published
                        ? factsOf(published, !!record)
                        : m.asterNotPublished()}
                </Text>
            )}
        </Card>
    );
}

function factsOf(
    published: NonNullable<DesignSummary["published"]>,
    isPast: boolean
): string {
    const { parts, massGrams, isMassPartial, units } = published;
    const mass = formatMass(massGrams, units);
    // Too few of an imported robot's parts have a material for a total to mean much
    if (isMassPartial && isPast) {
        return m.assemblyViewerPartCount({ count: parts });
    }
    return m.asterFacts({
        count: parts,
        mass: isMassPartial ? m.assemblyViewerMassAtLeast({ mass }) : mass
    });
}
