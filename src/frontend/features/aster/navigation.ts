import { useMatch } from "@tanstack/react-router";

export const ASTER_URL = "/aster";
export const PROVEN_URL = `${ASTER_URL}/proven`;

export function useIsAster(): boolean {
    return useMatch({ from: "/aster", shouldThrow: false }) !== undefined;
}
