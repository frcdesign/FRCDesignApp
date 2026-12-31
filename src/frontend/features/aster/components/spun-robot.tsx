import { Box, SegmentedControl, Stack } from "@mantine/core";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { SectionError, SectionLoading } from "../../../components/app-notice";
import { m } from "../../../paraglide/messages";
import {
    AssemblyCanvas,
    type CanvasHandle
} from "../../assemblies/components/assembly-canvas";
import {
    DEFAULT_MOUSE_CONTROLS,
    type MouseControls
} from "../../assemblies/mouse-controls";
import { useDesignQuery, usePackQueries, useSceneQuery } from "../queries";
import { SHOWN_EXAMPLE } from "./example-picture";

const HEIGHT = 420;
const MOUSE: MouseControls = { ...DEFAULT_MOUSE_CONTROLS, isLeftTurning: true };
const NO_GUIDES = { hasOrigin: false, hasLimits: false };
const NO_PINS: never[] = [];
const NONE: ReadonlySet<string> = new Set();
const ignore = () => undefined;

/** The example robot to turn and to move, with nothing else to press. */
export default function SpunRobot(): ReactNode {
    const canvasRef = useRef<CanvasHandle>(null);
    const [pose, setPose] = useState("start");
    const design = useDesignQuery(SHOWN_EXAMPLE, undefined);
    const document = design.data?.documents[0];
    const { data, isError } = useSceneQuery(SHOWN_EXAMPLE, undefined, document);
    const { packs } = usePackQueries(SHOWN_EXAMPLE, undefined, data?.scene);
    const isShown = data !== undefined;

    useEffect(() => {
        if (isShown) canvasRef.current?.fit();
    }, [isShown, pose]);

    if (design.isError || isError) {
        return <SectionError title={m.asterRobotFailed()} />;
    }
    if (!data) return <SectionLoading title={m.asterRobotLoading()} />;
    return (
        <Stack gap="xs">
            <Box pos="relative" h={HEIGHT}>
                <AssemblyCanvas
                    ref={canvasRef}
                    scene={data.scene}
                    packs={packs}
                    shown={{
                        pose,
                        selected: NONE,
                        hidden: NONE,
                        isGhosted: false,
                        isFixed: true
                    }}
                    mouse={MOUSE}
                    guides={NO_GUIDES}
                    pins={NO_PINS}
                    onPick={ignore}
                    onDoubleTap={ignore}
                    onMenu={ignore}
                    onMove={ignore}
                />
            </Box>
            <SegmentedControl
                value={pose}
                onChange={setPose}
                data={[
                    { value: "start", label: m.asterAboutPoseDriving() },
                    { value: "Deployed", label: m.asterAboutPoseIntaking() },
                    { value: "Score L4", label: m.asterAboutPoseScoring() }
                ]}
            />
        </Stack>
    );
}
