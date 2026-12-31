import { Box, Image } from "@mantine/core";
import { type ReactNode } from "react";
import { RENDER_BACKGROUND } from "../../../lib/style-constants";
import { robotOf } from "../article-groups";
import { useArticlesQuery } from "../queries";

const SIZE = 48;

interface RobotThumbnailProps {
    /** An article's, which has one only if it's on a library robot. */
    topic: string;
}

/** A library robot, small enough for beside its name. */
export function RobotThumbnail(props: RobotThumbnailProps): ReactNode {
    const { topic } = props;
    const { data } = useArticlesQuery();
    if (!robotOf(topic)) return null;
    const picture = data?.articles.find(
        (article) => article.topic === topic
    )?.picture;
    return (
        <Box w={SIZE} h={SIZE} flex="none" bg={RENDER_BACKGROUND} bdrs="sm">
            {picture && (
                <Image src={picture} h={SIZE} fit="cover" loading="lazy" />
            )}
        </Box>
    );
}
