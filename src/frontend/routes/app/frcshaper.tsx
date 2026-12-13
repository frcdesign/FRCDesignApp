import { createFileRoute } from "@tanstack/react-router";
import { type ReactNode, useEffect, useRef } from "react";
import { UtilityTab } from "../../lib/app-tab";
import { updateUiState, useUiState } from "../../lib/ui-state";
import { Hint } from "@backend/features/hints/contract";
import { useIsSignedIn } from "../../features/auth/access-level";
import { useMarkHintSeen } from "../../features/hints/queries";
import {
    FRCSHAPER_CLICK_MESSAGE,
    recordFrcShaperClick
} from "../../features/frcshaper/queries";
import { m } from "../../paraglide/messages";

export const Route = createFileRoute("/app/frcshaper")({
    component: FrcShaperPage,
    onEnter: () => {
        updateUiState({ tabId: UtilityTab.FRCSHAPER });
    }
});

/** FRCShaper's own hero and parts, a page of their own so their window-wide code stays as the site has it. */
function FrcShaperPage(): ReactNode {
    const theme = useUiState((state) => state.theme);
    const isSignedIn = useIsSignedIn();
    const frame = useRef<HTMLIFrameElement>(null);
    const markOpened = useMarkHintSeen(Hint.OPENED_FRCSHAPER);

    useEffect(markOpened, [markOpened]);

    useEffect(() => {
        if (!isSignedIn) return;
        const onMessage = (event: MessageEvent) => {
            if (
                event.source === frame.current?.contentWindow &&
                event.data === FRCSHAPER_CLICK_MESSAGE
            ) {
                recordFrcShaperClick();
            }
        };
        window.addEventListener("message", onMessage);
        return () => window.removeEventListener("message", onMessage);
    }, [isSignedIn]);

    return (
        <iframe
            ref={frame}
            key={theme}
            src={`/frcshaper/index.html?theme=${theme}`}
            title={m.frcShaperTabName()}
            style={{
                flex: 1,
                width: "100%",
                minHeight: 0,
                border: 0,
                display: "block"
            }}
        />
    );
}
