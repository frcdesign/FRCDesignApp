import {
    ActionIcon,
    Input,
    Popover,
    Stack,
    Switch,
    Tooltip
} from "@mantine/core";
import { SlidersHorizontalIcon } from "@phosphor-icons/react";
import { type ReactNode, useState } from "react";
import { IconSize } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import type { Playing } from "../assembly-stage";
import type { GuidesShown } from "../guides";
import { DetailSwitch } from "./detail-switch";
import { type Picks, PickSwitch } from "./pick-switch";
import { SpeedSwitch } from "./speed-menu";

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
    /** What plays, where there's no room for its speed outside. */
    playing?: Pick<Playing, "real">;
}

/** What's drawn of the assembly, and around it. */
export function ViewOptions(props: ViewOptionsProps): ReactNode {
    const { view, onChange, canShowLimits, canShowComments } = props;
    const { picks, onPicks, playing } = props;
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
                    {playing && <SpeedSwitch real={playing.real} />}
                    <DetailSwitch />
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
