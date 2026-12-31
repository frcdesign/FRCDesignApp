import { useMatch } from "@tanstack/react-router";

export const ASTER_URL = "/aster";
export const ARTICLES_URL = `${ASTER_URL}/articles`;
export const PROVEN_URL = `${ASTER_URL}/proven`;

export function useIsAster(): boolean {
    return useMatch({ from: "/aster", shouldThrow: false }) !== undefined;
}
