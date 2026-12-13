import { apiPost } from "../../lib/api-client";

/** What the FRCShaper page posts to the app when a store button is clicked. */
export const FRCSHAPER_CLICK_MESSAGE = "frcshaper-store-click";

/** Tracking only, so a failure is dropped: the store opened either way. */
export function recordFrcShaperClick(): void {
    apiPost("/frcshaper/click").catch(() => undefined);
}
