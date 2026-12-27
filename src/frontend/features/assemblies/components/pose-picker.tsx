import { SegmentedControl, Select } from "@mantine/core";
import type { ReactNode } from "react";
import { useIsPhone } from "../../../lib/layout";
import { m } from "../../../paraglide/messages";

interface PosePickerProps {
    poses: string[];
    /** Absent once something was dragged from it. */
    pose?: string;
    onChange: (pose: string) => void;
}

/** Which pose is drawn, in the drawing's corner; nothing where there's only one. */
export function PosePicker(props: PosePickerProps): ReactNode {
    const { poses, pose, onChange } = props;
    const isPhone = useIsPhone();
    if (poses.length < 2 && pose) return null;
    const data = poses.map((value) => ({
        value,
        label: value === "start" ? m.assemblyViewerPoseStart() : value
    }));
    return isPhone ? (
        <Select
            top={0}
            left={0}
            w="9rem"
            value={pose ?? null}
            placeholder={m.assemblyViewerMoved()}
            onChange={(value) => value && onChange(value)}
            data={data}
            allowDeselect={false}
        />
    ) : (
        <SegmentedControl
            top={0}
            left={0}
            value={pose ?? ""}
            onChange={onChange}
            data={data}
        />
    );
}
