import { Box, Button, Stack } from "@mantine/core";
import { lazy, type ReactNode, Suspense, useState } from "react";
import { Rotate3dIcon } from "../../../components/rotate-3d-icon";
import { SectionLoading } from "../../../components/app-notice";
import { m } from "../../../paraglide/messages";
import { ExamplePicture } from "./example-picture";

const PICTURE_HEIGHT = 320;

const SpunRobot = lazy(() => import("./spun-robot"));

/** The example robot, as a picture until someone asks to turn it: it's 10 MB, and would catch the page's scrolling. */
export function ExampleRobot(): ReactNode {
    const [isSpun, setIsSpun] = useState(false);
    if (isSpun) {
        return (
            <Suspense
                fallback={<SectionLoading title={m.asterRobotLoading()} />}
            >
                <SpunRobot />
            </Suspense>
        );
    }
    return (
        <Stack align="center">
            <Box w="100%">
                <ExamplePicture height={PICTURE_HEIGHT} />
            </Box>
            <Button
                variant="default"
                leftSection={<Rotate3dIcon />}
                onClick={() => setIsSpun(true)}
            >
                {m.asterAboutSpin()}
            </Button>
        </Stack>
    );
}
