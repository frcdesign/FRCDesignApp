import { OnshapeApi } from "../client";

/** As much of Onshape's `BTCompanyInfo` as anything reads; see ONSHAPE.md. */
export interface OnshapeCompanyInfo {
    id: string;
    name: string;
    /** Whether the caller administers the company. Unverified for a classroom. */
    admin?: boolean;
}

export function getCompany(
    client: OnshapeApi,
    companyId: string
): Promise<OnshapeCompanyInfo> {
    return client.get(`/companies/${encodeURIComponent(companyId)}`);
}

/** As much of Onshape's `BTCompanyUserInfo` as anything reads. */
export interface OnshapeCompanyUser {
    /** An owner or admin of the company. */
    admin: boolean;
    /** Someone from outside the company, shared into it. */
    guest?: boolean;
    user: { id: string };
}

/** Onshape pages the list, 20 at most at a time. */
const PAGE_SIZE = 20;

/** Every person in a company, or only its owners and admins. */
export async function getCompanyUsers(
    client: OnshapeApi,
    companyId: string,
    adminsOnly = false
): Promise<OnshapeCompanyUser[]> {
    const users: OnshapeCompanyUser[] = [];
    for (let offset = 0; ; offset += PAGE_SIZE) {
        const page: { items: OnshapeCompanyUser[] } = await client.get(
            `/companies/${encodeURIComponent(companyId)}/users`,
            {
                query: {
                    offset: String(offset),
                    limit: String(PAGE_SIZE),
                    // Onshape's role ordinals: 0 owner, 1 admin.
                    ...(adminsOnly ? { roleFilter: ["0", "1"] } : {})
                }
            }
        );
        // Filtered here too: how Onshape reads several `roleFilter`s is unverified.
        users.push(...page.items.filter((each) => !adminsOnly || each.admin));
        if (page.items.length < PAGE_SIZE) {
            return users;
        }
    }
}
