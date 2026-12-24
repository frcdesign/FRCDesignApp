import { type ReactNode } from "react";
import { ElementType } from "@backend/lib/onshape/element-type";
import { AppIcon } from "../../../components/app-icon";
import { Callout, CalloutButton } from "../../../components/callout";
import { UtilityTab } from "../../../lib/app-tab";
import { useTargetElement } from "../../../lib/onshape-params";
import { IconSize } from "../../../lib/style-constants";
import { getUtilityIcon, useNavigateToTab } from "../../../lib/tabs";
import { m } from "../../../paraglide/messages";

interface DeclaredPartsCalloutProps {
    /** Before switching to Auto Assembly, as a menu closes itself. */
    onOpen: () => void;
}

/** How Auto Assembly places the parts a feature declares, with the way there from an assembly. */
export function DeclaredPartsCallout(
    props: DeclaredPartsCalloutProps
): ReactNode {
    const { onOpen } = props;
    const target = useTargetElement();
    const navigateToTab = useNavigateToTab();

    return (
        <Callout
            text={m.featureScriptsAutoAssemblyCallout()}
            action={
                target?.elementType === ElementType.ASSEMBLY && (
                    <CalloutButton
                        icon={
                            <AppIcon
                                icon={getUtilityIcon(UtilityTab.AUTO_ASSEMBLY)}
                                size={IconSize.SMALL}
                            />
                        }
                        onClick={() => {
                            onOpen();
                            navigateToTab(UtilityTab.AUTO_ASSEMBLY);
                        }}
                    >
                        {m.autoAssemblyOpen()}
                    </CalloutButton>
                )
            }
        />
    );
}
