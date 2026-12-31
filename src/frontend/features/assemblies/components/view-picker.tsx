import { SegmentedControl, Select } from "@mantine/core";
import type { ReactNode } from "react";
import type { ViewId } from "../../../../../skill/src/assembly/view-ids.ts";
import { useIsPhone } from "../../../lib/layout";
import { m } from "../../../paraglide/messages";

const EVERYTHING = "";

function viewName(view: ViewId): string {
    switch (view) {
        case "rigging":
            return m.assemblyViewerRigging();
        case "plates":
            return m.assemblyViewerPlates();
        case "mechanisms":
            return m.assemblyViewerMechanisms();
    }
}

interface ViewPickerProps {
    /** Those there's something to see in. */
    views: ViewId[];
    view?: ViewId;
    onChange: (view: ViewId | undefined) => void;
}

/** What of the assembly is shown; nothing where it can only be all of it. */
export function ViewPicker(props: ViewPickerProps): ReactNode {
    const { views, view, onChange } = props;
    const isPhone = useIsPhone();
    if (views.length === 0) return null;
    const data = [
        { value: EVERYTHING, label: m.assemblyViewerEverything() },
        ...views.map((value) => ({ value, label: viewName(value) }))
    ];
    const change = (value: string | null) =>
        onChange(views.find((each) => each === value));
    return isPhone ? (
        <Select
            w="9rem"
            value={view ?? EVERYTHING}
            onChange={change}
            data={data}
            allowDeselect={false}
        />
    ) : (
        <SegmentedControl
            value={view ?? EVERYTHING}
            onChange={change}
            data={data}
        />
    );
}
