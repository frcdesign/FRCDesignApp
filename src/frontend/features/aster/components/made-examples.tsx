import { Badge, Card, Group, Image, ScrollArea, Text } from "@mantine/core";
import { type ReactNode } from "react";
import {
    FontWeight,
    RENDER_BACKGROUND,
    StatusColor
} from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import { ASTER_URL } from "../navigation";
import { MADE_EXAMPLES, type MadeExample } from "../examples/examples";

const CARD_WIDTH = 220;
const PICTURE_HEIGHT = 150;

/** What was made with Aster, side by side to scroll through, each with what it took. */
export function MadeExamples(): ReactNode {
    return (
        <ScrollArea scrollbars="x" offsetScrollbars>
            <Group wrap="nowrap" align="stretch">
                {MADE_EXAMPLES.map((example) => (
                    <MadeCard key={example.id} example={example} />
                ))}
            </Group>
        </ScrollArea>
    );
}

interface MadeCardProps {
    example: MadeExample;
}

function MadeCard(props: MadeCardProps): ReactNode {
    const { id, name, description, picture, run } = props.example;
    return (
        <Card
            component="a"
            href={`${ASTER_URL}/${id}`}
            target="_blank"
            c="inherit"
            td="none"
            padding="sm"
            w={CARD_WIDTH}
            flex="none"
        >
            <Card.Section bg={RENDER_BACKGROUND}>
                <Image src={picture} h={PICTURE_HEIGHT} fit="contain" />
            </Card.Section>
            <Text fw={FontWeight.SEMI_BOLD} mt="sm">
                {name()}
            </Text>
            <Text c={StatusColor.DIMMED} mb="xs">
                {description()}
            </Text>
            <Badge tt="none" mt="auto">
                {m.asterMadeRun({
                    model: run.model,
                    minutes: String(run.minutes)
                })}
            </Badge>
        </Card>
    );
}
