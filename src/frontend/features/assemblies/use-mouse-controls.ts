import { useLocalStorage } from "@mantine/hooks";
import { DEFAULT_MOUSE_CONTROLS } from "./mouse-controls";

/** What the mouse does over any drawing, as someone last chose. */
export function useMouseControls() {
    return useLocalStorage({
        key: "assembly-viewer-mouse",
        defaultValue: DEFAULT_MOUSE_CONTROLS
    });
}
