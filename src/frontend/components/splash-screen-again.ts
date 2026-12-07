import { create } from "zustand";

/** Testing's **Show again**: the splash screen opens once more, however long ago it was seen. */
export const useShownAgain = create<{ shown: boolean }>(() => ({
    shown: false
}));

export function showSplashScreenAgain(): void {
    useShownAgain.setState({ shown: true });
}
