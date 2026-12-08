import { createFileRoute } from "@tanstack/react-router";
import { Button } from "@mantine/core";
import { LayoutIcon } from "@phosphor-icons/react";
import { type ReactNode, useEffect } from "react";
import { Hint } from "@backend/features/hints/contract";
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
import { useMarkHintSeen } from "../../features/hints/queries";
import { NestingPanel } from "../../features/nesting/components/nesting-panel";
import { m } from "../../paraglide/messages";

export const Route = createFileRoute("/app/nesting")({
    component: NestingPage,
    // Where entry resumes next time, as a library would be.
    onEnter: () => {
        updateUiState({ tabId: UtilityTab.NESTING });
    }
});

const PAGE_ICON = (
    <AppIcon
        icon={LayoutIcon}
        size={IconSize.PAGE}
        color={PrimaryColor.FILLED}
    />
);

function NestingPage(): ReactNode {
    const target = useTargetElement();
    const isConnected = useIsConnectedToOnshape();
    const needsSignIn = useNeedsSignIn();
    const markOpened = useMarkHintSeen(Hint.OPENED_NESTING);

    useEffect(markOpened, [markOpened]);

    if (target?.elementType !== ElementType.PART_STUDIO) {
        return (
            <PageNotice
                icon={PAGE_ICON}
                title={
                    isConnected
                        ? m.nestingOpenPartStudioTitle()
                        : m.nestingOnshapeOnlyTitle()
                }
                description={
                    isConnected
                        ? m.nestingOpenPartStudioDescription()
                        : m.nestingOnshapeOnlyDescription()
                }
            />
        );
    }
    if (needsSignIn) {
        return (
            <PageNotice
                icon={PAGE_ICON}
                title={m.nestingSignInTitle()}
                description={m.nestingSignInDescription()}
                action={
                    <Button onClick={startSignIn}>{m.nestingSignIn()}</Button>
                }
            />
        );
    }
    return <NestingPanel partStudio={target} />;
}
