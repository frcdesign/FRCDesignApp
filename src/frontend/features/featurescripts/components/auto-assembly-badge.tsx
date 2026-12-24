import { Tooltip } from "@mantine/core";
import { type ReactNode } from "react";
import { AppIcon } from "../../../components/app-icon";
import { UtilityTab } from "../../../lib/app-tab";
import { IconSize, StatusColor } from "../../../lib/style-constants";
import { getUtilityIcon } from "../../../lib/tabs";
import { m } from "../../../paraglide/messages";

/** Marks a feature that declares parts Auto Assembly places. */
export function AutoAssemblyBadge(): ReactNode {
    return (
        <Tooltip label={m.featureScriptsAutoAssembly()}>
            <AppIcon
                icon={getUtilityIcon(UtilityTab.AUTO_ASSEMBLY)}
                size={IconSize.SMALL}
                color={StatusColor.DIMMED}
            />
        </Tooltip>
    );
}
