/** Separate so the component files export only components, which React Refresh needs. */
import {
    ClockCounterClockwiseIcon,
    GitBranchIcon,
    LightbulbIcon,
    PlusIcon,
    ShareNetworkIcon
} from "@phosphor-icons/react";
import type { MyTeam } from "@backend/features/teams/contract";
import { AppTitle } from "../../components/app-title";
import { openAppModal } from "../../components/open-app-modal";
import { IconSize } from "../../lib/style-constants";
import { m } from "../../paraglide/messages";
import { MethodsPanel } from "./components/methods-panel";
import { NewArticleForm } from "./components/new-article-form";
import { NewRobotForm } from "./components/new-robot-form";
import { ProposalList } from "./components/proposal-list";
import { SharePanel } from "./components/share-panel";
import { VersionList } from "./components/version-list";
import { MODAL_SIZE } from "./open-upload-key";

/** Room for two methods beside each other. */
const METHODS_SIZE = 860;

export function openNewRobot(teams: MyTeam[]): void {
    openAppModal({
        title: (
            <AppTitle
                title={m.asterNewRobot()}
                icon={<PlusIcon size={IconSize.MEDIUM} />}
            />
        ),
        size: MODAL_SIZE,
        children: <NewRobotForm teams={teams} />
    });
}

export function openNewArticle(teams: MyTeam[]): void {
    openAppModal({
        title: (
            <AppTitle
                title={m.asterArticleAdd()}
                icon={<PlusIcon size={IconSize.MEDIUM} />}
            />
        ),
        size: MODAL_SIZE,
        children: <NewArticleForm teams={teams} />
    });
}

export function openShare(designId: string, link: string | undefined): void {
    openAppModal({
        title: (
            <AppTitle
                title={m.asterShare()}
                icon={<ShareNetworkIcon size={IconSize.MEDIUM} />}
            />
        ),
        size: MODAL_SIZE,
        children: <SharePanel designId={designId} link={link} />
    });
}

export function openMethods(designId: string, link: string | undefined): void {
    openAppModal({
        title: (
            <AppTitle
                title={m.asterMethods()}
                icon={<LightbulbIcon size={IconSize.MEDIUM} />}
            />
        ),
        size: METHODS_SIZE,
        children: <MethodsPanel designId={designId} link={link} />
    });
}

export function openProposals(designId: string, canManage: boolean): void {
    openAppModal({
        title: (
            <AppTitle
                title={m.asterProposals()}
                icon={<GitBranchIcon size={IconSize.MEDIUM} />}
            />
        ),
        size: MODAL_SIZE,
        children: <ProposalList designId={designId} canManage={canManage} />
    });
}

export function openVersions(designId: string, canManage: boolean): void {
    openAppModal({
        title: (
            <AppTitle
                title={m.asterVersions()}
                icon={<ClockCounterClockwiseIcon size={IconSize.MEDIUM} />}
            />
        ),
        size: MODAL_SIZE,
        children: <VersionList designId={designId} canManage={canManage} />
    });
}
