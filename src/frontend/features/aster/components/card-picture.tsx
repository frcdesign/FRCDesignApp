import { Box, Center, Image, Loader } from "@mantine/core";
import type { Icon } from "@phosphor-icons/react";
import { type ReactNode, useState } from "react";
import {
    IconSize,
    MUTED_MARK,
    RENDER_BACKGROUND
} from "../../../lib/style-constants";

interface CardPictureProps {
    /** Its icon stands in without, or where it fails to load. */
    src: string | undefined;
    /** Whether it isn't known yet if there's one. */
    isPending?: boolean;
    height: number;
    icon: Icon;
}

/** The thumbnail of a robot or an article, for its card's `Card.Section`. */
export function CardPicture(props: CardPictureProps): ReactNode {
    const { src, isPending = false, height, icon: Icon } = props;
    const [loaded, setLoaded] = useState<string>();
    const [failed, setFailed] = useState<string>();
    const hasPicture = src !== undefined && src !== failed;
    const isLoading = hasPicture ? src !== loaded : isPending;
    return (
        <Box bg={RENDER_BACKGROUND} h={height} pos="relative">
            {hasPicture && (
                <Image
                    src={src}
                    h={height}
                    fit="contain"
                    loading="lazy"
                    onLoad={() => setLoaded(src)}
                    onError={() => setFailed(src)}
                />
            )}
            {(isLoading || !hasPicture) && (
                <Center pos="absolute" inset={0} c={MUTED_MARK}>
                    {isLoading ? <Loader /> : <Icon size={IconSize.PAGE} />}
                </Center>
            )}
        </Box>
    );
}
