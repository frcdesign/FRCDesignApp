import { EnvironmentKind } from "@backend/features/environments/environment";
import { useNeedsSignIn } from "../features/auth/access-level";
import { useEnvironmentInfo } from "../features/environments/queries";
import { useHasRoom } from "../lib/layout";

/** Where the name stops fitting beside the rest of the row, measured. */
const WORDMARK_MIN_WIDTH = 620;
/** Where the row's icons stop fitting beside the longest page's name, measured. */
const CONTROLS_MIN_WIDTH = 510;

/** What each of these takes out of the row while it is showing. */
const SIGN_IN_WIDTH = 100;
const ENVIRONMENT_MENU_WIDTH = 130;
const REFRESH_WIDTH = 50;

function useExtrasWidth(): number {
    const needsSignIn = useNeedsSignIn();
    const environment = useEnvironmentInfo();
    const hasEnvironmentMenu =
        environment?.kind === EnvironmentKind.STAGING ||
        environment?.kind === EnvironmentKind.PREVIEW;
    return (
        (needsSignIn ? SIGN_IN_WIDTH : 0) +
        (hasEnvironmentMenu ? ENVIRONMENT_MENU_WIDTH : 0)
    );
}

/** Whether the app's name fits; under it the tile stands in, and the name is never shown part-way. */
export function useHasRoomForWordmark(): boolean {
    return useHasRoom(WORDMARK_MIN_WIDTH + useExtrasWidth());
}

export function useHasRoomForControls(hasRefresh: boolean): boolean {
    return useHasRoom(
        CONTROLS_MIN_WIDTH + useExtrasWidth() + (hasRefresh ? REFRESH_WIDTH : 0)
    );
}
