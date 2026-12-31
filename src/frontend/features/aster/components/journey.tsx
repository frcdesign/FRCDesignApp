import {
    Badge,
    Card,
    Group,
    Image,
    SimpleGrid,
    Slider,
    Stack,
    Table,
    Text,
    Timeline
} from "@mantine/core";
import {
    ChatCircleTextIcon,
    CubeIcon,
    FlagCheckeredIcon,
    type Icon,
    TableIcon,
    WrenchIcon
} from "@phosphor-icons/react";
import { type ReactNode, useState } from "react";
import {
    FontWeight,
    IconSize,
    PrimaryColor,
    RENDER_BACKGROUND,
    StatusColor
} from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import {
    type AiRun,
    ARCHITECTURES,
    BLOCKS_RUN,
    CRITERIA,
    REAL_CAD_RUN,
    totalOf,
    type Weights
} from "../journey/journey";

const BLOCK_PICTURE_HEIGHT = 110;
const BULLET_SIZE = 28;

/** One robot's way from the rules to the field, saying who did each step, and how long AI took. */
export function Journey(): ReactNode {
    return (
        <Timeline bulletSize={BULLET_SIZE} lineWidth={2} active={STEPS}>
            <Timeline.Item bullet={bulletOf(CubeIcon)}>
                <StepHeading
                    title={m.asterJourneyBlocks()}
                    description={m.asterJourneyBlocksDescription()}
                    badge={<RunBadge run={BLOCKS_RUN} />}
                />
                <BlockRobots />
            </Timeline.Item>
            <Timeline.Item bullet={bulletOf(TableIcon)}>
                <StepHeading
                    title={m.asterJourneyMatrix()}
                    description={m.asterJourneyMatrixDescription()}
                    badge={<TeamBadge />}
                />
                <DecisionMatrix />
            </Timeline.Item>
            <Timeline.Item bullet={bulletOf(WrenchIcon)}>
                <StepHeading
                    title={m.asterJourneyReal()}
                    description={m.asterJourneyRealDescription()}
                    badge={<RunBadge run={REAL_CAD_RUN} />}
                />
            </Timeline.Item>
            <Timeline.Item bullet={bulletOf(ChatCircleTextIcon)}>
                <StepHeading
                    title={m.asterJourneyComments()}
                    description={m.asterAboutAskDescription()}
                    badge={<TeamBadge />}
                />
                <SampleComment />
            </Timeline.Item>
            <Timeline.Item bullet={bulletOf(FlagCheckeredIcon)}>
                <StepHeading
                    title={m.asterJourneyField()}
                    description={m.asterJourneyFieldDescription()}
                    badge={<RunBadge run={undefined} />}
                />
            </Timeline.Item>
        </Timeline>
    );
}

/** Draws the line whole, since every step is one to read. */
const STEPS = 5;

function bulletOf(StepIcon: Icon): ReactNode {
    return <StepIcon size={IconSize.SMALL} />;
}

interface StepHeadingProps {
    title: string;
    description: string;
    badge: ReactNode;
}

function StepHeading(props: StepHeadingProps): ReactNode {
    const { title, description, badge } = props;
    return (
        <Stack gap={4} mb="sm">
            <Group justify="space-between" gap="xs">
                <Text size="md" fw={FontWeight.BOLD}>
                    {title}
                </Text>
                {badge}
            </Group>
            <Text c={StatusColor.DIMMED}>{description}</Text>
        </Stack>
    );
}

interface RunBadgeProps {
    run: AiRun | undefined;
}

/** The model and how long it took, or that there's nothing to show yet. */
function RunBadge(props: RunBadgeProps): ReactNode {
    const { run } = props;
    if (!run) {
        return (
            <Badge color={StatusColor.NEUTRAL}>{m.asterJourneySoon()}</Badge>
        );
    }
    return (
        <Badge tt="none">
            {m.asterJourneyRun({
                model: run.model,
                minutes: String(run.minutes)
            })}
        </Badge>
    );
}

function TeamBadge(): ReactNode {
    return (
        <Badge tt="none" color={StatusColor.INFO}>
            {m.asterJourneyTeam()}
        </Badge>
    );
}

function BlockRobots(): ReactNode {
    return (
        <SimpleGrid cols={3} spacing="xs">
            {ARCHITECTURES.map(({ id, name, idea, picture }) => (
                <Stack key={id} gap={4}>
                    <Image
                        src={picture}
                        h={BLOCK_PICTURE_HEIGHT}
                        fit="contain"
                        bg={RENDER_BACKGROUND}
                        radius="sm"
                    />
                    <Text fw={FontWeight.SEMI_BOLD}>{name()}</Text>
                    <Text size="xs" c={StatusColor.DIMMED}>
                        {idea()}
                    </Text>
                </Stack>
            ))}
        </SimpleGrid>
    );
}

const MAX_WEIGHT = 5;
const EVEN_WEIGHTS: Weights = {
    points: 3,
    speed: 3,
    climb: 3,
    build: 3,
    light: 3
};

/** Whoever reads it sets the weights, so that the choice is theirs. */
function DecisionMatrix(): ReactNode {
    const [weights, setWeights] = useState(EVEN_WEIGHTS);
    const totals = ARCHITECTURES.map((each) => totalOf(each, weights));
    const best = Math.max(...totals);
    return (
        <Table layout="fixed" highlightOnHover={false} horizontalSpacing={6}>
            <Table.Thead>
                <Table.Tr>
                    <Table.Th w="40%" />
                    {ARCHITECTURES.map(({ id, name }) => (
                        <Table.Th key={id} ta="center">
                            {name()}
                        </Table.Th>
                    ))}
                </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
                {CRITERIA.map(({ id, name }) => (
                    <Table.Tr key={id}>
                        <Table.Td>
                            <Text>{name()}</Text>
                            <Slider
                                size="sm"
                                min={0}
                                max={MAX_WEIGHT}
                                thumbLabel={name()}
                                value={weights[id]}
                                onChange={(weight) =>
                                    setWeights({ ...weights, [id]: weight })
                                }
                            />
                        </Table.Td>
                        {ARCHITECTURES.map((each) => (
                            <Table.Td key={each.id} ta="center">
                                {each.scores[id]}
                            </Table.Td>
                        ))}
                    </Table.Tr>
                ))}
            </Table.Tbody>
            <Table.Tfoot>
                <Table.Tr>
                    <Table.Th>{m.asterJourneyTotal()}</Table.Th>
                    {ARCHITECTURES.map(({ id }, index) => (
                        <Table.Th
                            key={id}
                            ta="center"
                            c={
                                totals[index] === best
                                    ? PrimaryColor.FILLED
                                    : undefined
                            }
                        >
                            {totals[index]}
                        </Table.Th>
                    ))}
                </Table.Tr>
            </Table.Tfoot>
        </Table>
    );
}

/** Written out rather than pictured, so it's readable in the panel. */
function SampleComment(): ReactNode {
    return (
        <Card>
            <Stack gap="sm">
                <Said
                    by={m.asterAboutAskTeam()}
                    text={m.asterAboutAskQuestion()}
                    badge={<Badge>{m.asterExample()}</Badge>}
                />
                <Said by={m.asterAboutAskAi()} text={m.asterAboutAskAnswer()} />
            </Stack>
        </Card>
    );
}

interface SaidProps {
    by: string;
    text: string;
    badge?: ReactNode;
}

function Said(props: SaidProps): ReactNode {
    const { by, text, badge } = props;
    return (
        <Stack gap={2}>
            <Group justify="space-between">
                <Text fw={FontWeight.BOLD}>{by}</Text>
                {badge}
            </Group>
            <Text>{text}</Text>
        </Stack>
    );
}
