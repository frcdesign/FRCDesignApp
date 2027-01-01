import { AspectRatio, SimpleGrid, Stack, Text, Title } from "@mantine/core";
import { type ReactNode } from "react";
import { FontWeight, StatusColor } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import blocks from "../film/blocks.mp4";
import blocksStill from "../film/blocks.webp";
import checks from "../film/checks.mp4";
import checksStill from "../film/checks.webp";
import real from "../film/real.mp4";
import realStill from "../film/real.webp";
import review from "../film/review.mp4";
import reviewStill from "../film/review.webp";

/** As `scripts/aster-film.ts` draws them. */
const CLIP_RATIO = 5 / 4;

/** Each use with a short clip that goes around on its own. */
export function AsterUses(): ReactNode {
    return (
        <Stack>
            <Title order={3}>{m.asterAboutUsesTitle()}</Title>
            <SimpleGrid cols={{ base: 1, sm: 2 }} verticalSpacing="lg">
                <Use
                    clip={blocks}
                    still={blocksStill}
                    title={m.asterAboutBlocksTitle()}
                    description={m.asterAboutBlocksDescription()}
                />
                <Use
                    clip={real}
                    still={realStill}
                    title={m.asterAboutPartsTitle()}
                    description={m.asterAboutPartsDescription()}
                />
                <Use
                    clip={checks}
                    still={checksStill}
                    title={m.asterAboutChecksTitle()}
                    description={m.asterAboutChecksDescription()}
                />
                <Use
                    clip={review}
                    still={reviewStill}
                    title={m.asterAboutReviewTitle()}
                    description={m.asterAboutReviewDescription()}
                />
            </SimpleGrid>
            <Text size="xs" c={StatusColor.DIMMED}>
                {m.asterAboutVideoNote()}
            </Text>
        </Stack>
    );
}

interface UseProps {
    clip: string;
    /** Shown until the clip loads. */
    still: string;
    title: string;
    description: string;
}

function Use(props: UseProps): ReactNode {
    const { clip, still, title, description } = props;
    return (
        <Stack gap="xs">
            <AspectRatio
                ratio={CLIP_RATIO}
                bdrs="md"
                style={{ overflow: "hidden" }}
            >
                <video
                    src={clip}
                    poster={still}
                    autoPlay
                    loop
                    muted
                    playsInline
                />
            </AspectRatio>
            <Stack gap={2}>
                <Text fw={FontWeight.BOLD}>{title}</Text>
                <Text c={StatusColor.DIMMED}>{description}</Text>
            </Stack>
        </Stack>
    );
}
