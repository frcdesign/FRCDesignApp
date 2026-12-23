import { ActionIcon, Tooltip } from "@mantine/core";
import { ArrowCounterClockwiseIcon } from "@phosphor-icons/react";
import { type ReactNode } from "react";
import type { PartialSelection } from "@backend/features/configurations/contract";
import type { SavedPart } from "@backend/features/saved-parts/contract";
import { IconSize } from "../../../lib/style-constants";
import { isOpeningConfiguration } from "../../saved-parts/saved-configuration";
import type { SelectionReport } from "./configurations";
import { m } from "../../../paraglide/messages";

interface ResetConfigurationButtonProps {
    /** The saved part the menu is open on, whose configuration it resets to. */
    savedPart: SavedPart | undefined;
    /** Undefined until the panel settles. */
    report: SelectionReport | undefined;
    onReset: (selection: PartialSelection) => void;
}

/** Puts the panel back on the configuration it opened on. */
export function ResetConfigurationButton(
    props: ResetConfigurationButtonProps
): ReactNode {
    const { savedPart, report, onReset } = props;
    const isDefault = !report || isOpeningConfiguration(savedPart, report);
    return (
        <Tooltip
            label={
                savedPart
                    ? m.insertMenuResetToSaved()
                    : m.insertMenuResetToDefault()
            }
            disabled={isDefault}
        >
            <ActionIcon
                size="input-sm"
                disabled={isDefault}
                // A saved part with no selection opens on the defaults.
                onClick={() => onReset(savedPart?.selection ?? {})}
            >
                <ArrowCounterClockwiseIcon
                    size={IconSize.CONTROL}
                    // The library's accent, which marks it as changed.
                    color={
                        isDefault
                            ? undefined
                            : "var(--mantine-primary-color-filled)"
                    }
                />
            </ActionIcon>
        </Tooltip>
    );
}
