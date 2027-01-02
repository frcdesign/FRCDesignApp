import { useLocalStorage } from "@mantine/hooks";
import type { Speed } from "./playback";

/** How fast every animation plays. */
export const useSpeed = () =>
    useLocalStorage<Speed>({
        key: "assembly-viewer-speed",
        defaultValue: 1,
        getInitialValueInEffect: false
    });
