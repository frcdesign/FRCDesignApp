import { Box, Stack } from "@mantine/core";
import { useModals } from "@mantine/modals";
import { createFileRoute, Outlet, useBlocker } from "@tanstack/react-router";
import { type ReactNode } from "react";
import { StudioNavbar } from "../../features/studio/components/studio-navbar";

export const Route = createFileRoute("/studio")({
    component: StudioLayout
});

/** A sibling of `/app`, for a whole window rather than the panel. */
function StudioLayout(): ReactNode {
    const { modals, closeModal } = useModals();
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
            <StudioNavbar />
            <Box flex={1} mih={0} style={{ overflow: "auto" }}>
                <Outlet />
            </Box>
        </Stack>
    );
}
