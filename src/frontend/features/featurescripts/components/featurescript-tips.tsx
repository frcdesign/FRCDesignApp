import { Card, Image, SimpleGrid, Stack, Text } from "@mantine/core";
import { type ReactNode } from "react";
import { PANEL_TITLE_ORDER, Section } from "../../../components/section";
import { RENDER_BACKGROUND } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import { featureTips } from "../tips";

/** The tallest a picture on its own gets. */
const PICTURE_HEIGHT = 220;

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
            {tips.map(({ title, pictures }) => (
                <Stack key={title} gap="xs">
                    <Text>{title}</Text>
                    <SimpleGrid cols={Math.min(pictures.length, 2)} spacing="xs">
                        {pictures.map(({ src, label }) => (
                            <Card
                                key={src}
                                p="xs"
                                radius="sm"
                                bg={RENDER_BACKGROUND}
                            >
                                <Image
                                    src={src}
                                    fit="contain"
                                    mah={PICTURE_HEIGHT}
                                    alt=""
                                />
                                {label && <Text ta="center">{label}</Text>}
                            </Card>
                        ))}
                    </SimpleGrid>
                </Stack>
            ))}
        </Section>
    );
}
