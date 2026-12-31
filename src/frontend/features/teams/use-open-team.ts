import { TeamContextSource } from "@backend/features/teams/contract";
import { useOnshapeLaunch } from "../../lib/onshape-params";
import { openRegisterTeam } from "./open-register";
import { openTeamPanel } from "./open-team-panel";
import { useTeamContextQuery } from "./queries";

/**
 * Opens the caller's teams. In an organization's document no team of the
 * caller's holds, an admin of it goes straight to registering.
 */
export function useOpenTeam(): () => void {
    const context = useTeamContextQuery().data;
    const documentId = useOnshapeLaunch((state) => state.documentId);

    const organization = context?.organization;
    const shouldRegister =
        documentId !== undefined &&
        organization?.isAdmin === true &&
        context?.current?.source !== TeamContextSource.DOCUMENT;

    return () => {
        if (shouldRegister && context) {
            openRegisterTeam(documentId, organization, context.teams);
        } else {
            openTeamPanel();
        }
    };
}
