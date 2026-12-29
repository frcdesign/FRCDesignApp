import { useMatch } from "@tanstack/react-router";

export const ASTER_URL = "/aster";

export function useIsAster(): boolean {
    return useMatch({ from: "/aster", shouldThrow: false }) !== undefined;
}
