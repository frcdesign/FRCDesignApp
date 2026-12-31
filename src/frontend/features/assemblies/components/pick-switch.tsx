import { SegmentedControl } from "@mantine/core";
import type { ReactNode } from "react";
import { m } from "../../../paraglide/messages";

/** What a click in the drawing picks. */
export type Picks = "part" | "geometry";
export const DEFAULT_PICKS: Picks = "part";

interface PickSwitchProps {
    picks: Picks;
    onChange: (picks: Picks) => void;
}

export function PickSwitch(props: PickSwitchProps): ReactNode {
    const { picks, onChange } = props;
    return (
        <SegmentedControl
            size="xs"
            value={picks}
            onChange={onChange}
            data={[
                { value: "part", label: m.assemblyViewerPickParts() },
                { value: "geometry", label: m.assemblyViewerPickGeometry() }
            ]}
        />
    );
}
