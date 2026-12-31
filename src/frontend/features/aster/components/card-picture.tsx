import { Box, Center, Image } from "@mantine/core";
import type { Icon } from "@phosphor-icons/react";
import { type ReactNode } from "react";
import {
    IconSize,
    MUTED_MARK,
    RENDER_BACKGROUND
} from "../../../lib/style-constants";

interface CardPictureProps {
    /** Its icon stands in without. */
    src: string | undefined;
    /** Holds its room until it's known whether there's one. */
    isPending?: boolean;
    height: number;
    icon: Icon;
}

/** The thumbnail of a robot or an article, for its card's `Card.Section`. */
export function CardPicture(props: CardPictureProps): ReactNode {
    const { src, isPending, height, icon: Icon } = props;
    return (
        <Box bg={RENDER_BACKGROUND}>
            {src ? (
                <Image src={src} h={height} fit="contain" loading="lazy" />
            ) : (
                <Center h={height} c={MUTED_MARK}>
                    {!isPending && <Icon size={IconSize.PAGE} />}
                </Center>
            )}
        </Box>
    );
}
