import { useMatch } from "@tanstack/react-router";

export const STUDIO_URL = "/studio";

export function useIsStudio(): boolean {
    return useMatch({ from: "/studio", shouldThrow: false }) !== undefined;
}
