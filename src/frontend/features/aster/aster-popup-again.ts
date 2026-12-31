import { create } from "zustand";

/** Testing's **Show again**: the popup opens once more, however long ago it was seen. */
export const useAsterPopupAgain = create<{ shown: boolean }>(() => ({
    shown: false
}));

export function showAsterPopupAgain(): void {
    useAsterPopupAgain.setState({ shown: true });
}
