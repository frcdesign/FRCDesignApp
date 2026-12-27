import { List, Stack, Text } from "@mantine/core";
import type { ReactNode } from "react";
import {
    type GuideId,
    GUIDES
} from "../../../../../skill/src/assembly/guides.ts";
import { FontWeight } from "../../../lib/style-constants";

interface GuideTextProps {
    guide: GuideId;
}

/** What to weigh in deciding about a finding. */
export function GuideText(props: GuideTextProps): ReactNode {
    const { title, points } = GUIDES[props.guide];
    return (
        <Stack gap="xs" pb="sm" pe="md">
            <Text fw={FontWeight.SEMI_BOLD}>{title}</Text>
            <List spacing="xs">
                {points.map((point) => (
                    <List.Item key={point}>{point}</List.Item>
                ))}
            </List>
        </Stack>
    );
}
