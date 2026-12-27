/** Separate so the component files export only components, which React Refresh needs. */
import { PlusIcon, ShareNetworkIcon } from "@phosphor-icons/react";
import type { MyTeam } from "@backend/features/teams/contract";
import { AppTitle } from "../../components/app-title";
import { openAppModal } from "../../components/open-app-modal";
import { IconSize } from "../../lib/style-constants";
import { m } from "../../paraglide/messages";
import { NewRobotForm } from "./components/new-robot-form";
import { SharePanel } from "./components/share-panel";
import { MODAL_SIZE } from "./open-upload-key";

export function openNewRobot(teams: MyTeam[], canMakeExample: boolean): void {
    openAppModal({
        title: (
            <AppTitle
                title={m.studioNewRobot()}
                icon={<PlusIcon size={IconSize.MEDIUM} />}
            />
        ),
        size: MODAL_SIZE,
        children: <NewRobotForm teams={teams} canMakeExample={canMakeExample} />
    });
}

export function openShare(studioId: string, link: string | undefined): void {
    openAppModal({
        title: (
            <AppTitle
                title={m.studioShare()}
                icon={<ShareNetworkIcon size={IconSize.MEDIUM} />}
            />
        ),
        size: MODAL_SIZE,
        children: <SharePanel studioId={studioId} link={link} />
    });
}
