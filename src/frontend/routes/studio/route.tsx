import { Box, Button, Stack } from "@mantine/core";
import { SignInIcon, UsersThreeIcon } from "@phosphor-icons/react";
import { createFileRoute, Outlet } from "@tanstack/react-router";
import { type ReactNode } from "react";
import { PageNotice } from "../../components/app-notice";
import { useNeedsSignIn } from "../../features/auth/access-level";
import { startSignIn } from "../../features/auth/sign-in";
import { StudioNavbar } from "../../features/studio/components/studio-navbar";
import { IconSize } from "../../lib/style-constants";
import { m } from "../../paraglide/messages";

export const Route = createFileRoute("/studio")({
    component: StudioLayout
});

/** A sibling of `/app`, for a whole window rather than the panel. */
function StudioLayout(): ReactNode {
    const needsSignIn = useNeedsSignIn();
    return (
        <Stack gap={0} h="100dvh">
            <StudioNavbar />
            <Box flex={1} mih={0} style={{ overflow: "auto" }}>
                {needsSignIn ? (
                    <PageNotice
                        icon={<UsersThreeIcon size={IconSize.SECTION} />}
                        title={m.studioSignIn()}
                        action={
                            <Button
                                leftSection={<SignInIcon />}
                                onClick={startSignIn}
                            >
                                {m.studioSignInButton()}
                            </Button>
                        }
                    />
                ) : (
                    <Outlet />
                )}
            </Box>
        </Stack>
    );
}
