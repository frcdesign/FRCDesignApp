import { useMatch } from "@tanstack/react-router";

export const ASTER_URL = "/aster";
export const PROVEN_URL = `${ASTER_URL}/proven`;

/** A robot's page, or an assembly inside it by itself. */
export function robotUrl(designId: string, assembly?: string): string {
    const search = assembly
        ? `?${new URLSearchParams({ assembly }).toString()}`
        : "";
    return `${ASTER_URL}/${designId}${search}`;
}

export function useIsAster(): boolean {
    return useMatch({ from: "/aster", shouldThrow: false }) !== undefined;
}
