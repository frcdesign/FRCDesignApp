import { type ReactNode } from "react";
import { UsersThreeIcon } from "@phosphor-icons/react";
import { hasEditorAccess } from "@backend/features/auth/access-level";
import { SectionNotice } from "../../../components/app-notice";
import { AppIcon } from "../../../components/app-icon";
import { IconSize } from "../../../lib/style-constants";
import { TEAM_LIBRARY_COLOR, toShade } from "../../../theme";
import { useAccessData } from "../../auth/access-level";
import { AddThisDocumentButton } from "../../library/components/add-group-menu";
import { m } from "../../../paraglide/messages";

/** A new team library: editors are asked for a document, members told to wait for one. */
export function EmptyTeamLibrary(): ReactNode {
    const { currentAccessLevel } = useAccessData();
    const canEdit = hasEditorAccess(currentAccessLevel);
    return (
        <SectionNotice
            icon={
                <AppIcon
                    icon={UsersThreeIcon}
                    size={IconSize.PAGE}
                    color={toShade(TEAM_LIBRARY_COLOR)}
                />
            }
            title={m.teamLibraryEmptyTitle()}
            description={
                canEdit
                    ? m.teamLibraryEmptyEditorDescription()
                    : m.teamLibraryEmptyMemberDescription()
            }
            action={canEdit ? <AddThisDocumentButton /> : undefined}
        />
    );
}
