import { useMatch } from "@tanstack/react-router";
import { Hint } from "@backend/features/hints/contract";
import { useHasSeenHint } from "../hints/queries";

export const ASTER_URL = "/aster";
export const TEAM_SETUP_URL = `${ASTER_URL}/team`;
export const ARTICLES_URL = `${ASTER_URL}/articles`;

export function useIsAster(): boolean {
    return useMatch({ from: "/aster", shouldThrow: false }) !== undefined;
}

/** Whether the app's page about Aster is the one showing. */
export function useIsAboutAster(): boolean {
    return useMatch({ from: "/app/aster", shouldThrow: false }) !== undefined;
}

/** Whether to point the page out: until somebody first opens it, standalone too, since it works there. */
export function useIsAboutAsterNew(): boolean {
    return !useHasSeenHint(Hint.OPENED_ASTER);
}
