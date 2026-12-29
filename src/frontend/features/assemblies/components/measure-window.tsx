import { Text } from "@mantine/core";
import type { ReactNode } from "react";
import type { Vec3 } from "../../../../../skill/src/assembly/frames.ts";
import type { AssemblyScene } from "../../../../../skill/src/assembly/scene.ts";
import { FontWeight, StatusColor } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import { formatLength } from "../format-length";
import { lengthsBetween } from "../measure";
import { ViewerWindow } from "./viewer-window";

interface MeasureWindowProps {
    /** In meters: none, one, or both. */
    ends: readonly Vec3[];
    units: AssemblyScene["units"];
    onClose: () => void;
}

/** How far apart two points of an assembly are. */
export function MeasureWindow(props: MeasureWindowProps): ReactNode {
    const { ends, units, onClose } = props;
    const [from, to] = ends;
    const lengths = to && lengthsBetween(from, to);
    const format = (meters: number) => formatLength(meters, units);
    return (
        <ViewerWindow
            name="measure"
            width="22rem"
            // Above the buttons in the corner
            initialPlace={{ bottom: 72, right: 16 }}
            title={
                <Text fw={FontWeight.SEMI_BOLD}>
                    {lengths
                        ? format(lengths.straight)
                        : m.assemblyViewerMeasure()}
                </Text>
            }
            onClose={onClose}
            canSwipe
        >
            <Text fz="sm" px="sm" pb="sm" c={StatusColor.DIMMED}>
                {lengths
                    ? m.assemblyViewerMeasureAxes({
                          x: format(lengths.x),
                          y: format(lengths.y),
                          z: format(lengths.z)
                      })
                    : m.assemblyViewerMeasureHint()}
            </Text>
        </ViewerWindow>
    );
}
