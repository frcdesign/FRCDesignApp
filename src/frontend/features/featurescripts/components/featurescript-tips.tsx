import {
    Box,
    Card,
    Image,
    SimpleGrid,
    Stack,
    Text,
    useComputedColorScheme
} from "@mantine/core";
import { type ReactNode } from "react";
import { AppHoverCard } from "../../../components/app-hover-card";
import { PANEL_TITLE_ORDER, Section } from "../../../components/section";
import {
    FontWeight,
    PrimaryColor,
    RENDER_BACKGROUND,
    StatusColor
} from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import { featureTips, type FeatureTip, type TipParameter } from "../tips";

/** The tallest a picture on its own gets. */
const PICTURE_HEIGHT = 220;

/** As wide as Onshape's dialog. */
const DIALOG_WIDTH = 278;

/** Stands for the parameter's name in a tip's message, to split it there. */
const PARAMETER = "\u0000";

interface ParameterNameProps {
    parameter: TipParameter;
}

/** A parameter's name, which shows where it is in the feature's dialog. */
function ParameterName(props: ParameterNameProps): ReactNode {
    const { name, light, dark } = props.parameter;
    const colorScheme = useComputedColorScheme();
    return (
        <AppHoverCard
            position="bottom"
            padding="0"
            target={
                <Text
                    span
                    c={PrimaryColor.FILLED}
                    fw={FontWeight.SEMI_BOLD}
                    td="underline dotted"
                    style={{ cursor: "help", textUnderlineOffset: 3 }}
                >
                    {name}
                </Text>
            }
        >
            <Image
                src={colorScheme === "dark" ? dark : light}
                w={DIALOG_WIDTH}
                radius="sm"
                alt={name}
            />
        </AppHoverCard>
    );
}

interface TipProps {
    tip: FeatureTip;
}

function Tip(props: TipProps): ReactNode {
    const { title, text, parameter, pictures } = props.tip;
    const [before, after] = text(PARAMETER).split(PARAMETER);
    return (
        <Stack gap="xs">
            <Box>
                <Text fw={FontWeight.SEMI_BOLD}>{title}</Text>
                <Text component="div" c={StatusColor.DIMMED}>
                    {before}
                    {parameter && <ParameterName parameter={parameter} />}
                    {after}
                </Text>
            </Box>
            <SimpleGrid cols={Math.min(pictures.length, 2)} spacing="xs">
                {pictures.map(({ src, label }) => (
                    <Card key={src} p="xs" radius="sm" bg={RENDER_BACKGROUND}>
                        <Image
                            src={src}
                            fit="contain"
                            mah={PICTURE_HEIGHT}
                            alt=""
                        />
                        {label && (
                            <Text size="xs" c={StatusColor.DIMMED} ta="center">
                                {label}
                            </Text>
                        )}
                    </Card>
                ))}
            </SimpleGrid>
        </Stack>
    );
}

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
            <Stack gap="lg">
                {tips.map((tip) => (
                    <Tip key={tip.title} tip={tip} />
                ))}
            </Stack>
        </Section>
    );
}
