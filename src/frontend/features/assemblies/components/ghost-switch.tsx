import { ActionIcon, Checkbox, Paper, useMantineTheme } from "@mantine/core";
import { GhostIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { useIsNarrow } from "../../../lib/layout";
import { IconSize } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";

interface GhostSwitchProps {
    hasGhosts: boolean;
    onChange: (hasGhosts: boolean) => void;
}

/** Draws what's hidden as ghosts. A phone's row of buttons has no room for its name. */
export function GhostSwitch(props: GhostSwitchProps): ReactNode {
    const { hasGhosts, onChange } = props;
    const { primaryColor } = useMantineTheme();
    const isNarrow = useIsNarrow();
    if (isNarrow) {
        return (
            <ActionIcon
                size="lg"
                variant={hasGhosts ? "filled" : "default"}
                color={hasGhosts ? primaryColor : undefined}
                onClick={() => onChange(!hasGhosts)}
            >
                <GhostIcon size={IconSize.MEDIUM} />
            </ActionIcon>
        );
    }
    return (
        <Paper withBorder radius="md" px="sm" py={6} flex="none">
            <Checkbox
                label={m.assemblyViewerGhosts()}
                checked={hasGhosts}
                onChange={(event) => onChange(event.currentTarget.checked)}
            />
        </Paper>
    );
}
