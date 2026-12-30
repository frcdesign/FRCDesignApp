/** The permission tiers the app grants, and the predicates routes gate on. */
import type { Account } from "../accounts/contract";
import type { Hint } from "../hints/contract";

export enum AccessLevel {
    /** `OWNER_USER_ID`: an admin whose session the server borrows for its own work. */
    OWNER = "owner",
    ADMIN = "admin",
    EDITOR = "editor",
    USER = "user"
}

const ACCESS_LEVEL_RANK: Record<AccessLevel, number> = {
    [AccessLevel.USER]: 0,
    [AccessLevel.EDITOR]: 1,
    [AccessLevel.ADMIN]: 2,
    [AccessLevel.OWNER]: 3
};

export function hasEditorAccess(accessLevel: AccessLevel) {
    return isWithinAccessLevel(AccessLevel.EDITOR, accessLevel);
}

/** Whether `accessLevel` grants no more than `maxAccessLevel` does. */
export function isWithinAccessLevel(
    accessLevel: AccessLevel,
    maxAccessLevel: AccessLevel
): boolean {
    return ACCESS_LEVEL_RANK[accessLevel] <= ACCESS_LEVEL_RANK[maxAccessLevel];
}

/** The level currently viewed is client-side; see useAccessData. */
export interface AccessData {
    maxAccessLevel: AccessLevel;
    /** To Onshape. */
    signedIn: boolean;
    /** Who is signed in by email, while not to Onshape. */
    account?: Pick<Account, "email" | "name">;
    /** Whether signing in by email can be offered. */
    canSignInByEmail?: boolean;
    /** Empty while signed out, there being nobody to remember them for. */
    seenHints: Hint[];
}
