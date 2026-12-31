import {
    ActionIcon,
    Input,
    Popover,
    SegmentedControl,
    Stack,
    Switch,
    Tooltip
} from "@mantine/core";
import { SlidersHorizontalIcon } from "@phosphor-icons/react";
import { type ReactNode, useState } from "react";
import { IconSize } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import { DETAILS, type DetailSetting } from "../detail";
import type { GuidesShown } from "../guides";
import { useDetail } from "../use-detail";
import { type Picks, PickSwitch } from "./pick-switch";

export interface ViewShown extends GuidesShown {
    /** Whether open comments are marked on their parts. */
    hasComments: boolean;
}

interface ViewOptionsProps {
    view: ViewShown;
    onChange: (view: ViewShown) => void;
    /** Whether the assembly says how far it may reach. */
    canShowLimits: boolean;
    /** Whether comments are kept here. */
    canShowComments: boolean;
    /** What a click picks, where there's no room for its switch outside. */
    picks?: Picks;
    onPicks: (picks: Picks) => void;
}

function detailName(detail: DetailSetting): string {
    switch (detail) {
        case "auto":
            return m.assemblyViewerDetailAuto();
        case "low":
            return m.assemblyViewerDetailLow();
        case "medium":
            return m.assemblyViewerDetailMedium();
        case "high":
            return m.assemblyViewerDetailHigh();
    }
}

/** What's drawn of the assembly, and around it. */
export function ViewOptions(props: ViewOptionsProps): ReactNode {
    const { view, onChange, canShowLimits, canShowComments } = props;
    const { picks, onPicks } = props;
    const [detail, setDetail] = useDetail();
    const [isOpen, setIsOpen] = useState(false);
    const toggle = (key: keyof ViewShown, label: string) => (
        <Switch
            label={label}
            checked={view[key]}
            onChange={(event) =>
                onChange({ ...view, [key]: event.currentTarget.checked })
            }
        />
    );
    return (
        <Popover position="top-end" shadow="md" onChange={setIsOpen}>
            <Popover.Target>
                <Tooltip
                    label={m.assemblyViewerViewOptions()}
                    disabled={isOpen}
                >
                    <ActionIcon variant="default" size="lg">
                        <SlidersHorizontalIcon size={IconSize.MEDIUM} />
                    </ActionIcon>
                </Tooltip>
            </Popover.Target>
            <Popover.Dropdown>
                <Stack gap="sm">
                    {picks && (
                        <Input.Wrapper label={m.assemblyViewerSelect()}>
                            <PickSwitch
                                picks={picks}
                                onChange={onPicks}
                                fullWidth
                            />
                        </Input.Wrapper>
                    )}
                    <Input.Wrapper label={m.assemblyViewerDetail()}>
                        <SegmentedControl
                            fullWidth
                            value={detail}
                            onChange={setDetail}
                            data={(["auto", ...DETAILS] as const).map(
                                (value) => ({ value, label: detailName(value) })
                            )}
                        />
                    </Input.Wrapper>
                    {toggle("hasOrigin", m.assemblyViewerOrigin())}
                    {canShowLimits &&
                        toggle("hasLimits", m.assemblyViewerLimits())}
                    {canShowComments &&
                        toggle("hasComments", m.assemblyViewerComments())}
                </Stack>
            </Popover.Dropdown>
        </Popover>
    );
}
