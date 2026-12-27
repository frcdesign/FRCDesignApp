import { m } from "../paraglide/messages";
import { Theme, updateUiState, useUiState } from "./ui-state";

/** Changes between light and dark. */
export function useThemeToggle(): {
    isDark: boolean;
    label: string;
    onClick: () => void;
} {
    const theme = useUiState((state) => state.theme);
    const isDark = theme === Theme.DARK;
    return {
        isDark,
        label: isDark ? m.navbarLightMode() : m.navbarDarkMode(),
        onClick: () =>
            updateUiState({ theme: isDark ? Theme.LIGHT : Theme.DARK })
    };
}
