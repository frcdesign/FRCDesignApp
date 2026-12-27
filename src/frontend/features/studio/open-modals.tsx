/** Separate so the component files export only components, which React Refresh needs. */
import {
    ClockCounterClockwiseIcon,
    GitBranchIcon,
    PlusIcon,
    ShareNetworkIcon
} from "@phosphor-icons/react";
import type { MyTeam } from "@backend/features/teams/contract";
import { AppTitle } from "../../components/app-title";
import { openAppModal } from "../../components/open-app-modal";
import { IconSize } from "../../lib/style-constants";
import { m } from "../../paraglide/messages";
import { NewRobotForm } from "./components/new-robot-form";
import { ProposalList } from "./components/proposal-list";
import { SharePanel } from "./components/share-panel";
import { VersionList } from "./components/version-list";
import { MODAL_SIZE } from "./open-upload-key";

export function openNewRobot(teams: MyTeam[]): void {
    openAppModal({
        title: (
            <AppTitle
                title={m.studioNewRobot()}
                icon={<PlusIcon size={IconSize.MEDIUM} />}
            />
        ),
        size: MODAL_SIZE,
        children: <NewRobotForm teams={teams} />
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

export function openProposals(studioId: string, canManage: boolean): void {
    openAppModal({
        title: (
            <AppTitle
                title={m.studioProposals()}
                icon={<GitBranchIcon size={IconSize.MEDIUM} />}
            />
        ),
        size: MODAL_SIZE,
        children: <ProposalList studioId={studioId} canManage={canManage} />
    });
}

export function openVersions(studioId: string, canManage: boolean): void {
    openAppModal({
        title: (
            <AppTitle
                title={m.studioVersions()}
                icon={<ClockCounterClockwiseIcon size={IconSize.MEDIUM} />}
            />
        ),
        size: MODAL_SIZE,
        children: <VersionList studioId={studioId} canManage={canManage} />
    });
}
