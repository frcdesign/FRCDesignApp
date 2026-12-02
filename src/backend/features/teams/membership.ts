/** What a launch records: the document's owner, and a company admin's daily sync of its teams. */
import { and, eq, inArray } from "drizzle-orm";
import { getDb } from "../../db/client";
import { teamMembers } from "../../db/schema";
import { getCompany } from "../../lib/onshape/endpoints/companies";
import { syncTeam } from "./roster";
import { type AppContext } from "../../lib/context";
import { describeError } from "../../lib/error-text";
import {
    OnshapeOwnerType,
    type OnshapeDocumentInfo
} from "../../lib/onshape/types";
import { PERSONAL_COMPANY_ID } from "../auth/personal-company";
import { ONSHAPE_RECHECK_HOURS, OrganizationKind } from "./contract";
import {
    companyAdminStore,
    documentOwnerStore,
    getOrganizationRegistrations,
    type DocumentOwner
} from "./store";

export function toDocumentOwner(
    document: OnshapeDocumentInfo
): DocumentOwner | undefined {
    switch (document.owner?.type) {
        case OnshapeOwnerType.USER:
            return { companyId: PERSONAL_COMPANY_ID };
        case OnshapeOwnerType.COMPANY:
            return {
                companyId: document.owner.id,
                kind: document.owner.isEnterpriseOwnedResource
                    ? OrganizationKind.ENTERPRISE
                    : OrganizationKind.CLASSROOM
            };
        default:
            return undefined;
    }
}

/**
 * At `/init`, from the document it already read. Never throws: a launch
 * opens the app whatever happens to its record.
 */
export async function recordLaunch(
    c: AppContext,
    document: OnshapeDocumentInfo
): Promise<void> {
    try {
        const owner = toDocumentOwner(document);
        if (!owner) return;
        await documentOwnerStore.put(c.env.KV, document.id, owner);
        if (owner.kind === undefined) return;
        const db = getDb(c.env.DB);
        const registrations = await getOrganizationRegistrations(
            db,
            owner.companyId
        );
        if (registrations.length === 0) return;
        const userId = await c.var.getUserId();
        const now = new Date();
        const teamIds = [
            ...new Set(registrations.map((registration) => registration.teamId))
        ];
        await db
            .update(teamMembers)
            .set({ lastSeenAt: now })
            .where(
                and(
                    eq(teamMembers.userId, userId),
                    inArray(teamMembers.teamId, teamIds)
                )
            );

        const stale = registrations.filter((registration) =>
            isStale(registration.syncedAt, now)
        );
        if (stale.length === 0) return;
        if (!(await isCompanyAdmin(c, owner.companyId, userId))) return;
        const api = await c.var.getOnshapeApi();
        for (const teamId of new Set(stale.map((each) => each.teamId))) {
            await syncTeam(db, api, teamId, now);
        }
    } catch (error) {
        console.error(`Failed to record a launch: ${describeError(error)}`);
    }
}

function isStale(syncedAt: Date, now: Date): boolean {
    return (
        now.getTime() - syncedAt.getTime() >
        ONSHAPE_RECHECK_HOURS * 60 * 60 * 1000
    );
}

/** Whether the caller administers the company, cached a day; undefined when Onshape won't say. */
export async function isCompanyAdmin(
    c: AppContext,
    companyId: string,
    userId: string
): Promise<boolean | undefined> {
    const key = `${companyId}:${userId}`;
    const cached = await companyAdminStore.get(c.env.KV, key);
    if (cached !== undefined) return cached;
    try {
        const admin =
            (await getCompany(await c.var.getOnshapeApi(), companyId)).admin ===
            true;
        await companyAdminStore.put(c.env.KV, key, admin);
        return admin;
    } catch (error) {
        console.warn(
            `Failed to read a company's admins: ${describeError(error)}`
        );
        return undefined;
    }
}
