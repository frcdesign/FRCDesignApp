import { ActionIcon, Popover, Stack, Switch, Tooltip } from "@mantine/core";
import { SlidersHorizontalIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { IconSize } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import type { GuidesShown } from "../guides";

interface ViewOptionsProps {
    guides: GuidesShown;
    onChange: (guides: GuidesShown) => void;
    /** Whether the assembly says how far it may reach. */
    canShowLimits: boolean;
}

/** What's drawn around the assembly. */
export function ViewOptions(props: ViewOptionsProps): ReactNode {
    const { guides, onChange, canShowLimits } = props;
    return (
        <Popover position="top-end" shadow="md">
            <Popover.Target>
                <Tooltip label={m.assemblyViewerViewOptions()}>
                    <ActionIcon variant="default" size="lg">
                        <SlidersHorizontalIcon size={IconSize.MEDIUM} />
                    </ActionIcon>
                </Tooltip>
            </Popover.Target>
            <Popover.Dropdown>
                <Stack gap="sm">
                    <Switch
                        label={m.assemblyViewerOrigin()}
                        checked={guides.hasOrigin}
                        onChange={(event) =>
                            onChange({
                                ...guides,
                                hasOrigin: event.currentTarget.checked
                            })
                        }
                    />
                    {canShowLimits && (
                        <Switch
                            label={m.assemblyViewerLimits()}
                            checked={guides.hasLimits}
                            onChange={(event) =>
                                onChange({
                                    ...guides,
                                    hasLimits: event.currentTarget.checked
                                })
                            }
                        />
                    )}
                </Stack>
            </Popover.Dropdown>
        </Popover>
    );
}
