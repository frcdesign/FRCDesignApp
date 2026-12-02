/** Why `/init` sent a launch to `/document-access`. A leaf, so the page can read it. */
export enum AccessProblem {
    /** The grant is for another account than the document's, which only the caller can choose again. */
    OTHER_ACCOUNT = "other-account",
    /** The same, straight after the caller was sent to choose their personal account. */
    OTHER_ACCOUNT_AGAIN = "other-account-again",
    /** The grant is the document's own account's, and still can't edit: the caller can only view it. */
    VIEW_ONLY = "view-only",
    /** A classroom's document, whose grant sign-in can't ask for: the caller gives it on Onshape's Applications page. */
    CLASSROOM = "classroom"
}

/** The search param it travels in. */
export const ACCESS_PROBLEM_PARAM = "problem";

/** Marks the `/init` a sign-in returns to, so it never signs the caller in twice. */
export const SIGN_IN_ATTEMPTED_PARAM = "signInAttempted";

/** Marks the `/init` that the access page's personal sign-in returns to. */
export const PERSONAL_SIGN_IN_PARAM = "personalSignIn";
