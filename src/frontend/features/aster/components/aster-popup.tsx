import { Button, Text } from "@mantine/core";
import { type ReactNode } from "react";
import { Hint } from "@backend/features/hints/contract";
import {
    AppModal,
    AppModalBody,
    AppModalFooter,
    AppModalTop
} from "../../../components/app-modal";
import { AppIcon } from "../../../components/app-icon";
import { AppTitle } from "../../../components/app-title";
import { UtilityTab } from "../../../lib/app-tab";
import { useCadHost } from "../../../lib/cad-host";
import { IconSize } from "../../../lib/style-constants";
import { useNavigateToTab } from "../../../lib/tabs";
import { useUiState } from "../../../lib/ui-state";
import { m } from "../../../paraglide/messages";
import { AppColor, toShade } from "../../../theme";
import { useHasSeenScreen, useMarkHintSeen } from "../../hints/queries";
import { useAsterPopupAgain } from "../aster-popup-again";
import { useIsAboutAster } from "../navigation";
import { AsterIcon } from "./aster-icon";
import { ExamplePicture } from "./example-picture";

const PICTURE_HEIGHT = 200;

/** Points Aster out once, to somebody past the splash screen who hasn't found it. */
export function AsterPopup(): ReactNode {
    const isNewcomer = useUiState((state) => state.tabId === undefined);
    const sawSplashScreen = useHasSeenScreen(Hint.SAW_SPLASH_SCREEN);
    const sawPopup = useHasSeenScreen(Hint.SAW_ASTER_POPUP);
    const hasOpened = useHasSeenScreen(Hint.OPENED_ASTER);
    const markSeen = useMarkHintSeen(Hint.SAW_ASTER_POPUP);
    const shownAgain = useAsterPopupAgain((state) => state.shown);
    const isAboutAster = useIsAboutAster();
    const navigateToTab = useNavigateToTab();
    const cadHost = useCadHost();

    const close = () => {
        markSeen();
        useAsterPopupAgain.setState({ shown: false });
    };

    // Its page isn't in the CAD programs' page picker either.
    if (cadHost) return null;

    const isDue =
        !isNewcomer &&
        sawSplashScreen &&
        !sawPopup &&
        !hasOpened &&
        !isAboutAster;

    return (
        <AppModal
            opened={isDue || shownAgain}
            onClose={close}
            title={
                <AppTitle
                    title={m.asterPopupTitle()}
                    icon={
                        <AppIcon
                            icon={AsterIcon}
                            size={IconSize.MEDIUM}
                            color={toShade(AppColor.ASTER)}
                        />
                    }
                />
            }
        >
            <AppModalTop>
                <ExamplePicture height={PICTURE_HEIGHT} />
            </AppModalTop>
            <AppModalBody>
                <Text size="md">{m.asterPopupDescription()}</Text>
            </AppModalBody>
            <AppModalFooter>
                <Button variant="default" onClick={close}>
                    {m.asterPopupDismiss()}
                </Button>
                <Button
                    variant="filled"
                    color={AppColor.ASTER}
                    onClick={() => {
                        close();
                        navigateToTab(UtilityTab.ASTER);
                    }}
                >
                    {m.asterPopupOpen()}
                </Button>
            </AppModalFooter>
        </AppModal>
    );
}
