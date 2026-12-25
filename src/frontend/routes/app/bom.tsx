import { createFileRoute } from "@tanstack/react-router";
import { Button } from "@mantine/core";
import { TableIcon } from "@phosphor-icons/react";
import { type ReactNode, useEffect } from "react";
import { ElementType } from "@backend/lib/onshape/element-type";
import { PageNotice } from "../../components/app-notice";
import { AppIcon } from "../../components/app-icon";
import { UtilityTab } from "../../lib/app-tab";
import { updateUiState } from "../../lib/ui-state";
import {
    useIsConnectedToOnshape,
    useTargetElement
} from "../../lib/onshape-params";
import { IconSize, PrimaryColor } from "../../lib/style-constants";
import { useNeedsSignIn } from "../../features/auth/access-level";
import { startSignIn } from "../../features/auth/sign-in";
import { BomPanel } from "../../features/bom/components/bom-panel";
import { m } from "../../paraglide/messages";
import { useMarkHintSeen } from "../../features/hints/queries";
import { Hint } from "@backend/features/hints/contract";

export const Route = createFileRoute("/app/bom")({
    component: BomPage,
    // Where entry resumes next time, as a library would be.
    onEnter: () => {
        updateUiState({ tabId: UtilityTab.BOM });
    }
});

const PAGE_ICON = (
    <AppIcon
        icon={TableIcon}
        size={IconSize.PAGE}
        color={PrimaryColor.FILLED}
    />
);

function BomPage(): ReactNode {
    const target = useTargetElement();
    const isConnected = useIsConnectedToOnshape();
    const needsSignIn = useNeedsSignIn();
    const markOpened = useMarkHintSeen(Hint.OPENED_BOM);

    useEffect(markOpened, [markOpened]);

    if (target?.elementType !== ElementType.ASSEMBLY) {
        return (
            <PageNotice
                icon={PAGE_ICON}
                title={
                    isConnected
                        ? m.bomOpenAssemblyTitle()
                        : m.bomOnshapeOnlyTitle()
                }
                description={
                    isConnected
                        ? m.bomOpenAssemblyDescription()
                        : m.bomOnshapeOnlyDescription()
                }
            />
        );
    }
    if (needsSignIn) {
        return (
            <PageNotice
                icon={PAGE_ICON}
                title={m.bomSignInTitle()}
                description={m.bomSignInDescription()}
                action={<Button onClick={startSignIn}>{m.bomSignIn()}</Button>}
            />
        );
    }
    return <BomPanel assembly={target} />;
}
