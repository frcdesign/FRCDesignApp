import { apiPost } from "../../lib/api-client";
import { type Theme } from "../../lib/ui-state";

const FRCSHAPER_ORIGIN = "https://www.frcshaper.org";

/** FRCShaper's homepage made to be framed here, in the app's theme. */
export function frcShaperPageUrl(theme: Theme): string {
    return `${FRCSHAPER_ORIGIN}/frcdesign?theme=${theme}`;
}

/** What the FRCShaper page posts to the app when a store button is clicked. */
export const FRCSHAPER_CLICK_MESSAGE = "frcshaper-store-click";

/** Tracking only, so a failure is dropped: the store opened either way. */
export function recordFrcShaperClick(): void {
    apiPost("/frcshaper/click").catch(() => undefined);
}
