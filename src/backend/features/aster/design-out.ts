import type { Db } from "../../db/client";
import { getTeamsById, shownTeam } from "../teams/store";
import type { DesignOut } from "./contract";
import { getRecords } from "./records";
import { isProtected, openedProposal } from "./proposals";
import { type DesignAccess, type DesignRow, toSummary } from "./store";
import { findVersion } from "./versions";

/** A robot's or a proposal's page, for the caller. */
export async function toDesignOut(
    db: Db,
    design: DesignRow,
    userId: string,
    { isMember, canManage }: Omit<DesignAccess, "canView">
): Promise<DesignOut> {
    const team = (await getTeamsById(db, [design.teamId])).get(design.teamId);
    if (!team) throw new Error(`Design ${design.id} has no team`);
    return {
        ...toSummary(design, shownTeam(team)),
        record: (await getRecords(db, [design.id])).get(design.id),
        documents: design.manifest?.documents ?? [],
        canComment: isMember,
        version: isMember
            ? (await findVersion(db, design.id))?.number
            : undefined,
        isProtected: (isMember && (await isProtected(db, design))) || undefined,
        proposal: await openedProposal(db, design, userId),
        manage: canManage
            ? { linkToken: design.linkToken ?? undefined }
            : undefined
    };
}
