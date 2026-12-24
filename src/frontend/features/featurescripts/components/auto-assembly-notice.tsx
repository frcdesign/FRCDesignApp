import { Button } from "@mantine/core";
import { type ReactNode } from "react";
import { ElementType } from "@backend/lib/onshape/element-type";
import { AppIcon } from "../../../components/app-icon";
import { SectionNotice } from "../../../components/app-notice";
import { UtilityTab } from "../../../lib/app-tab";
import { useTargetElement } from "../../../lib/onshape-params";
import { IconSize, PrimaryColor } from "../../../lib/style-constants";
import { getUtilityIcon, useNavigateToTab } from "../../../lib/tabs";
import { m } from "../../../paraglide/messages";

interface AutoAssemblyNoticeProps {
    /** Before switching to Auto Assembly, as a menu closes itself. */
    onOpen: () => void;
}

/** How Auto Assembly places the parts a feature declares, with the way there from an assembly. */
export function AutoAssemblyNotice(props: AutoAssemblyNoticeProps): ReactNode {
    const { onOpen } = props;
    const target = useTargetElement();
    const navigateToTab = useNavigateToTab();
    const icon = getUtilityIcon(UtilityTab.AUTO_ASSEMBLY);

    return (
        <SectionNotice
            icon={
                <AppIcon
                    icon={icon}
                    size={IconSize.SECTION}
                    color={PrimaryColor.FILLED}
                />
            }
            title={m.featureScriptsAutoAssemblyTitle()}
            description={m.featureScriptsAutoAssemblyDescription()}
            py={12}
            action={
                target?.elementType === ElementType.ASSEMBLY && (
                    <Button
                        variant="light"
                        leftSection={<AppIcon icon={icon} />}
                        onClick={() => {
                            onOpen();
                            navigateToTab(UtilityTab.AUTO_ASSEMBLY);
                        }}
                    >
                        {m.autoAssemblyOpen()}
                    </Button>
                )
            }
        />
    );
}
