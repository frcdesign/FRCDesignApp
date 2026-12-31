import { useLocalStorage } from "@mantine/hooks";
import type { DetailSetting } from "./detail";

/** How much of every assembly is drawn. */
export const useDetail = () =>
    useLocalStorage<DetailSetting>({
        key: "assembly-viewer-detail",
        defaultValue: "auto",
        getInitialValueInEffect: false
    });
