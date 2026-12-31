import {
    GearIcon,
    type Icon,
    MegaphoneIcon,
    MoonIcon,
    SunIcon,
    UsersThreeIcon
} from "@phosphor-icons/react";
import { useIsIdentified } from "../features/auth/access-level";
import { openFeedbackForm } from "../features/feedback/open-feedback";
import { openSettingsMenu } from "../features/settings/open-settings-menu";
import { useOpenTeam } from "../features/teams/use-open-team";
import { useThemeToggle } from "../lib/theme-toggle";
import { m } from "../paraglide/messages";

/** One of a navbar's buttons, or an item of the menu that stands in for them. */
export interface NavbarAction {
    label: string;
    icon: Icon;
    onClick: () => void;
}

/** What every navbar ends with: the theme, the team, feedback and settings. */
export function useSettingsActions(hasFeedback = true): NavbarAction[] {
    const themeToggle = useThemeToggle();
    const isIdentified = useIsIdentified();
    const openTeam = useOpenTeam();

    const actions: NavbarAction[] = [
        {
            label: themeToggle.label,
            icon: themeToggle.isDark ? SunIcon : MoonIcon,
            onClick: themeToggle.onClick
        }
    ];
    if (isIdentified) {
        actions.push({
            label: m.teamButton(),
            icon: UsersThreeIcon,
            onClick: openTeam
        });
    }
    if (hasFeedback) {
        actions.push({
            label: m.feedbackFormTitle(),
            icon: MegaphoneIcon,
            onClick: openFeedbackForm
        });
    }
    actions.push({
        label: m.navbarSettings(),
        icon: GearIcon,
        onClick: openSettingsMenu
    });
    return actions;
}
