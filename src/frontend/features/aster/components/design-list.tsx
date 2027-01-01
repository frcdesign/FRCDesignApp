import {
    ActionIcon,
    Badge,
    Button,
    Card,
    Group,
    SimpleGrid,
    Stack,
    Text,
    Title
} from "@mantine/core";
import {
    BookOpenIcon,
    type Icon,
    PlusIcon,
    RobotIcon,
    WrenchIcon
} from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";
import { type ReactNode, useEffect } from "react";
import {
    designPicturePath,
    type DesignSummary
} from "@backend/features/aster/contract";
import {
    PageError,
    PageLoading,
    SectionNotice
} from "../../../components/app-notice";
import { useIsNarrow } from "../../../lib/layout";
import {
    FontWeight,
    IconSize,
    StatusColor
} from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import { formatMass } from "../../assemblies/format-mass";
import { useNeedsIdentity } from "../../auth/access-level";
import { openCreateTeam } from "../../teams/open-create-team";
import { useTeamContextQuery } from "../../teams/queries";
import { ARTICLES_URL, TEAM_SETUP_URL } from "../navigation";
import { openNewRobot } from "../open-modals";
import { useDesignsQuery } from "../queries";
import { robotTeamLine, seasonLine } from "../record-values";
import { CardPicture } from "./card-picture";
import type { RobotTransfer } from "./new-robot-form";
import { SignInNotice } from "./sign-in-notice";

const PICTURE_HEIGHT = 200;

interface DesignListProps {
    /** One a CAD program is sending, which asks what to make of it. */
    transfer?: RobotTransfer;
    /** Once it has asked. */
    onAsked?: () => void;
}

/** Your teams' robots, then the library's and the examples, then everyone's public ones. Signed out, only what comes with the app. */
export function DesignList(props: DesignListProps): ReactNode {
    const { transfer, onAsked } = props;
    const needsSignIn = useNeedsIdentity();
    const designsQuery = useDesignsQuery();
    const teamsQuery = useTeamContextQuery();
    const myTeams = teamsQuery.data?.teams;
    useEffect(() => {
        if (!transfer || needsSignIn || !myTeams) return;
        openNewRobot(myTeams, undefined, transfer);
        onAsked?.();
    }, [transfer, needsSignIn, myTeams, onAsked]);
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
                    <Group gap="xs">
                        <PageButton
                            label={m.asterArticles()}
                            icon={BookOpenIcon}
                            to={ARTICLES_URL}
                        />
                        {!needsSignIn && (
                            <PageButton
                                label={m.asterSetup()}
                                icon={WrenchIcon}
                                to={TEAM_SETUP_URL}
                            />
                        )}
                        {!needsSignIn && mine.length > 0 && newRobot}
                    </Group>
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

interface PageButtonProps {
    label: string;
    icon: Icon;
    to: string;
}

function PageButton(props: PageButtonProps): ReactNode {
    const { label, icon: PageIcon, to } = props;
    const isNarrow = useIsNarrow();
    // Its words would wrap the title beside it
    if (isNarrow) {
        return (
            <ActionIcon
                title={label}
                variant="default"
                size="input-sm"
                renderRoot={(others) => <Link to={to} {...others} />}
            >
                <PageIcon size={IconSize.CONTROL} />
            </ActionIcon>
        );
    }
    return (
        <Button
            variant="default"
            leftSection={<PageIcon />}
            renderRoot={(others) => <Link to={to} {...others} />}
        >
            {label}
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
    const whose = robotTeamLine(team, record);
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
            <Card.Section>
                <CardPicture
                    src={published && designPicturePath(id, published.picture)}
                    height={PICTURE_HEIGHT}
                    icon={RobotIcon}
                />
            </Card.Section>
            <Group justify="space-between" wrap="nowrap" mt="md">
                <Text fw={FontWeight.SEMI_BOLD} size="md" truncate>
                    {name}
                </Text>
                <Group gap="xs" wrap="nowrap">
                    {published?.isImported && (
                        <Badge color="yellow">{m.asterCleanup()}</Badge>
                    )}
                    {isPublicShown && <Badge>{m.asterPublic()}</Badge>}
                </Group>
            </Group>
            {whose && <Text c={StatusColor.DIMMED}>{whose}</Text>}
            <Text c={StatusColor.DIMMED}>
                {record
                    ? seasonLine(record)
                    : published
                      ? factsOf(published)
                      : m.asterNotPublished()}
            </Text>
        </Card>
    );
}

function factsOf(published: NonNullable<DesignSummary["published"]>): string {
    const { parts, massGrams, isMassPartial, units } = published;
    const mass = formatMass(massGrams, units);
    return m.asterFacts({
        count: parts,
        mass: isMassPartial ? m.assemblyViewerMassAtLeast({ mass }) : mass
    });
}
