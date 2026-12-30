/** Separate so the component file exports only components, which React Refresh needs. */
import { UsersThreeIcon } from "@phosphor-icons/react";
import { AppTitle } from "../../components/app-title";
import { openAppModal } from "../../components/open-app-modal";
import { IconSize } from "../../lib/style-constants";
import { m } from "../../paraglide/messages";
import { CreateTeamForm } from "./components/create-team-form";

export function openCreateTeam(): void {
    openAppModal({
        title: (
            <AppTitle
                title={m.teamCreate()}
                icon={<UsersThreeIcon size={IconSize.MEDIUM} />}
            />
        ),
        size: 460,
        children: <CreateTeamForm />
    });
}
