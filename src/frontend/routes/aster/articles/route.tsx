import { Box, Group } from "@mantine/core";
import { createFileRoute, Outlet } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { ArticleNav } from "../../../features/aster/components/article-nav";
import { useHasRoom } from "../../../lib/layout";

export const Route = createFileRoute("/aster/articles")({
    component: ArticlesLayout
});

function ArticlesLayout(): ReactNode {
    const hasRoom = useHasRoom(1000);
    return (
        <Group gap={0} align="start" wrap="nowrap">
            {hasRoom && <ArticleNav />}
            <Box flex={1} miw={0}>
                <Outlet />
            </Box>
        </Group>
    );
}
