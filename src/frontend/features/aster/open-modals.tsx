/** Separate so the component files export only components, which React Refresh needs. */
import {
    GitBranchIcon,
    InfoIcon,
    PlusIcon,
    ShareNetworkIcon
} from "@phosphor-icons/react";
import type { MyTeam } from "@backend/features/teams/contract";
import { AppTitle } from "../../components/app-title";
import { openAppModal } from "../../components/open-app-modal";
import { IconSize } from "../../lib/style-constants";
import { m } from "../../paraglide/messages";
import { RobotAboutPanel } from "./components/robot-about-panel";
import { AddReferenceForm } from "./components/add-reference-form";
import { NewArticleForm } from "./components/new-article-form";
import {
    NewRobotForm,
    type RobotStart,
    type RobotTransfer
} from "./components/new-robot-form";
import { NewWorkspaceForm } from "./components/new-workspace-form";
import { SharePanel } from "./components/share-panel";
import { MODAL_SIZE } from "./open-upload-key";

export function openNewRobot(
    teams: MyTeam[],
    start?: RobotStart,
    transfer?: RobotTransfer
): void {
    openAppModal({
        title: (
            <AppTitle
                title={m.asterNewRobot()}
                icon={<PlusIcon size={IconSize.MEDIUM} />}
            />
        ),
        size: MODAL_SIZE,
        children: (
            <NewRobotForm
                teams={teams}
                initialStart={start}
                transfer={transfer}
            />
        )
    });
}

export function openNewWorkspace(robotId: string): void {
    openAppModal({
        title: (
            <AppTitle
                title={m.asterNewWorkspace()}
                icon={<GitBranchIcon size={IconSize.MEDIUM} />}
            />
        ),
        size: MODAL_SIZE,
        children: <NewWorkspaceForm robotId={robotId} />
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

/** For a team, or whoever's on their own. */
export function openAddReference(teamId: string | undefined): void {
    openAppModal({
        title: (
            <AppTitle
                title={m.asterReferenceAdd()}
                icon={<PlusIcon size={IconSize.MEDIUM} />}
            />
        ),
        size: MODAL_SIZE,
        children: <AddReferenceForm teamId={teamId} />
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

export function openRobotAbout(
    designId: string,
    link: string | undefined
): void {
    openAppModal({
        title: (
            <AppTitle
                title={m.asterRobotAbout()}
                icon={<InfoIcon size={IconSize.MEDIUM} />}
            />
        ),
        size: MODAL_SIZE,
        children: <RobotAboutPanel designId={designId} link={link} />
    });
}
