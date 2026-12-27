import type { Db } from "../../db/client";
import { getTeamsById } from "../teams/store";
import type { StudioOut } from "./contract";
import { openedProposal } from "./proposals";
import { type StudioAccess, type StudioRow, toSummary } from "./store";
import { findVersion } from "./versions";

/** A robot's or a proposal's page, for the caller. */
export async function toStudioOut(
    db: Db,
    studio: StudioRow,
    userId: string,
    { isMember, canManage }: Omit<StudioAccess, "canView">
): Promise<StudioOut> {
    const team = (await getTeamsById(db, [studio.teamId])).get(studio.teamId);
    if (!team) throw new Error(`Studio ${studio.id} has no team`);
    return {
        ...toSummary(studio, team.first),
        documents: studio.manifest?.documents ?? [],
        canComment: isMember,
        version: isMember
            ? (await findVersion(db, studio.id))?.number
            : undefined,
        proposal: await openedProposal(db, studio, userId),
        manage: canManage
            ? { linkToken: studio.linkToken ?? undefined }
            : undefined
    };
}
