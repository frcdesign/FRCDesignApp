import { openAppModal } from "../../components/open-app-modal";
import { AppModalBody } from "../../components/app-modal";
import { SettingsMenuContent } from "./components/settings-menu";
import { SectionId, setOpenedSections } from "../../lib/ui-state";

/** Separate so the component file exports only components, which React Refresh needs. */
export function openSettingsMenu() {
    openAppModal({
        title: "Settings",
        children: (
            // The setting rows carry their own spacing.
            <AppModalBody gap={0}>
                <SettingsMenuContent />
            </AppModalBody>
        )
    });
}

/** With Testing open, where the FeatureScript document is set. */
export function openTestingSettings() {
    setOpenedSections([SectionId.TESTING], [SectionId.TESTING]);
    openSettingsMenu();
}
