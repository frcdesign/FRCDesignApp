import { Box, Image } from "@mantine/core";
import { type ReactNode } from "react";
import { RENDER_BACKGROUND } from "../../../lib/style-constants";
import { pictureUrl, useDesignsQuery } from "../queries";

/** Its id in `scripts/aster-examples.ts`. */
export const SHOWN_EXAMPLE = "reefscape";

interface ExamplePictureProps {
    height: number;
}

/** The example robot, with its room held until it's there. */
export function ExamplePicture(props: ExamplePictureProps): ReactNode {
    const { height } = props;
    const { data } = useDesignsQuery();
    const picture = data?.examples.find(({ id }) => id === SHOWN_EXAMPLE)
        ?.published?.picture;
    return (
        <Box h={height} bg={RENDER_BACKGROUND} bdrs="md">
            {picture && (
                <Image
                    src={pictureUrl(SHOWN_EXAMPLE, picture)}
                    h={height}
                    fit="contain"
                />
            )}
        </Box>
    );
}
