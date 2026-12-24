import { Stack, Text } from "@mantine/core";
import { type ReactNode } from "react";
import { PANEL_TITLE_ORDER, Section } from "../../../components/section";
import { FontWeight } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import { featureTips } from "../tips";

interface FeatureScriptTipsProps {
    featureType: string;
}

export function FeatureScriptTips(props: FeatureScriptTipsProps): ReactNode {
    const tips = featureTips(props.featureType);
    if (!tips.length) {
        return null;
    }
    return (
        <Section title={m.featureScriptsTips()} order={PANEL_TITLE_ORDER}>
            {tips.map(({ title, text }) => (
                <Stack key={title} gap={0}>
                    <Text fw={FontWeight.SEMI_BOLD}>{title}</Text>
                    <Text c="dimmed">{text}</Text>
                </Stack>
            ))}
        </Section>
    );
}
