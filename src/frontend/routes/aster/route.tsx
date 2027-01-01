import { Box, Stack } from "@mantine/core";
import { useDocumentTitle, useFavicon } from "@mantine/hooks";
import { useModals } from "@mantine/modals";
import {
    createFileRoute,
    Outlet,
    useBlocker,
    useParams
} from "@tanstack/react-router";
import { type ReactNode, useEffect } from "react";
import { FRONT_PAGE } from "../../../../skill/src/assembly/articles.ts";
import { Hint } from "@backend/features/hints/contract";
import { WordCardsProvider } from "../../features/assemblies/word-cards";
import { WordsWithCards } from "../../features/aster/components/article-words";
import { AsterNavbar } from "../../features/aster/components/aster-navbar";
import { commentedIdOf, useAsterPushes } from "../../features/aster/queries";
import { useMarkHintSeen } from "../../features/hints/queries";
import { m } from "../../paraglide/messages";

import asterIcon from "/aster-icon.svg";

export const Route = createFileRoute("/aster")({
    component: AsterLayout
});

const withCards = (text: string) => <WordsWithCards>{text}</WordsWithCards>;

/** A sibling of `/app`, for a whole window rather than the panel. */
function AsterLayout(): ReactNode {
    const { modals, closeModal } = useModals();
    const { designId, topic = FRONT_PAGE } = useParams({ strict: false });
    useAsterPushes({ robotId: designId, articlesId: commentedIdOf(topic) });
    useDocumentTitle(m.asterTitle());
    useFavicon(asterIcon);
    const markOpened = useMarkHintSeen(Hint.OPENED_ASTER);
    useEffect(markOpened, [markOpened]);
    // Going back closes what's over the page before it leaves the page
    useBlocker({
        shouldBlockFn: ({ action }) => {
            const top = modals.at(-1);
            if (action !== "BACK" || !top) return false;
            closeModal(top.id);
            return true;
        },
        enableBeforeUnload: false
    });
    return (
        <Stack gap={0} h="100dvh">
            <AsterNavbar />
            <Box flex={1} mih={0} style={{ overflow: "auto" }}>
                <WordCardsProvider value={withCards}>
                    <Outlet />
                </WordCardsProvider>
            </Box>
        </Stack>
    );
}
