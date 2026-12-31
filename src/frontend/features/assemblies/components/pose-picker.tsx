import { SegmentedControl, Select } from "@mantine/core";
import type { ReactNode } from "react";
import { useIsPhone } from "../../../lib/layout";
import { m } from "../../../paraglide/messages";

interface PosePickerProps {
    poses: string[];
    /** The one it starts a match in, where that isn't how it's drawn. */
    startingPose?: string;
    /** Absent once something was dragged from it. */
    pose?: string;
    onChange: (pose: string) => void;
    /** Whether it opens as a list, as it does on a phone. */
    isSelect?: boolean;
}

function labelOf(pose: string, startingPose: string): string {
    if (pose !== "start") {
        return pose === startingPose
            ? m.assemblyViewerPoseStarting({ pose })
            : pose;
    }
    return pose === startingPose
        ? m.assemblyViewerPoseStart()
        : m.assemblyViewerPoseDrawn();
}

/** Which pose is drawn, in the drawing's corner; nothing where there's only one. */
export function PosePicker(props: PosePickerProps): ReactNode {
    const { poses, startingPose = "start", pose, onChange, isSelect } = props;
    const isPhone = useIsPhone();
    if (poses.length < 2 && pose) return null;
    const data = poses.map((value) => ({
        value,
        label: labelOf(value, startingPose)
    }));
    return isSelect || isPhone ? (
        <Select
            w={isSelect ? undefined : "9rem"}
            flex={isSelect ? 1 : undefined}
            value={pose ?? null}
            placeholder={m.assemblyViewerMoved()}
            onChange={(value) => value && onChange(value)}
            data={data}
            allowDeselect={false}
        />
    ) : (
        <SegmentedControl value={pose ?? ""} onChange={onChange} data={data} />
    );
}
