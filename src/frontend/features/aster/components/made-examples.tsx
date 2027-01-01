import { Badge, SimpleGrid, Stack, Text, Title } from "@mantine/core";
import { RobotIcon } from "@phosphor-icons/react";
import { type ReactNode } from "react";
import { designPicturePath } from "@backend/features/aster/contract";
import { StatusColor } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import { ASTER_URL } from "../navigation";
import { useDesignsQuery } from "../queries";
import { AboutCard } from "./about-card";

/** What a run took, from the run itself. */
interface AiRun {
    prompts: number;
    /** As people know it, such as "Opus 5.6 medium". */
    model: string;
    /** From each prompt to its end, everything it waited on included. */
    hours: number;
}

interface MadeExample {
    /** Its id in `scripts/aster-examples.ts`. */
    id: string;
    description: () => string;
    /** Absent for one nobody recorded. */
    run?: AiRun;
}

const MADE_EXAMPLES: readonly MadeExample[] = [
    {
        id: "coral-robot",
        description: m.asterMadeCoralRobotDescription,
        run: { prompts: 1, model: "Opus 5.6 medium", hours: 1.5 }
    },
    {
        id: "thrifty-elevator",
        description: m.asterMadeElevatorDescription
    },
    {
        id: "wcp-elevator",
        description: m.asterMadeWcpElevatorDescription
    }
];

/** What was made with Aster, left out where the app has none. */
export function MadeExamples(): ReactNode {
    const { data } = useDesignsQuery();
    const made = MADE_EXAMPLES.flatMap(({ id, ...example }) => {
        const robot = data?.examples.find((each) => each.id === id);
        return robot ? [{ robot, ...example }] : [];
    });
    if (made.length === 0) return null;
    return (
        <Stack>
            <Title order={3}>{m.asterMadeTitle()}</Title>
            <SimpleGrid cols={{ base: 1, sm: 2 }}>
                {made.map(({ robot, description, run }) => (
                    <AboutCard
                        key={robot.id}
                        href={`${ASTER_URL}/${robot.id}`}
                        picture={
                            robot.published &&
                            designPicturePath(robot.id, robot.published.picture)
                        }
                        icon={RobotIcon}
                        title={robot.name}
                    >
                        <Text c={StatusColor.DIMMED}>{description()}</Text>
                        {run && (
                            <Badge tt="none" mt="xs">
                                {m.asterMadeRun(run)}
                            </Badge>
                        )}
                    </AboutCard>
                ))}
            </SimpleGrid>
        </Stack>
    );
}
