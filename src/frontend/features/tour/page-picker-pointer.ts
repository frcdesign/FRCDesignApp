import { Hint } from "@backend/features/hints/contract";
import { useCadHost } from "../../lib/cad-host";
import { useUiState } from "../../lib/ui-state";
import { useHasSeenScreen, useMarkHintSeen } from "../hints/queries";
import { useShownAgain } from "./splash-screen-again";

/** Points the picker out once, after the splash screen, to somebody who hasn't opened it. */
export function usePagePickerPointer(): {
    isShown: boolean;
    close: () => void;
} {
    const hasPage = useUiState((state) => state.tabId !== undefined);
    const sawSplashScreen = useHasSeenScreen(Hint.SAW_SPLASH_SCREEN);
    const hasOpened = useHasSeenScreen(Hint.OPENED_PAGE_PICKER);
    const isSplashShownAgain = useShownAgain((state) => state.shown);
    const close = useMarkHintSeen(Hint.OPENED_PAGE_PICKER);
    const cadHost = useCadHost();
    return {
        isShown:
            hasPage &&
            sawSplashScreen &&
            !hasOpened &&
            !isSplashShownAgain &&
            !cadHost,
        close
    };
}
