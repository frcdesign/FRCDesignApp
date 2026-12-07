import { useMatch } from "@tanstack/react-router";

/** Whether the Get FRCShaper page is the one showing. */
export function useIsFrcShaper(): boolean {
    return (
        useMatch({ from: "/app/frcshaper", shouldThrow: false }) !== undefined
    );
}
