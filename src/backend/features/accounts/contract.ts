/** What the frontend shares with accounts: a leaf, so it lands in the client bundle alone. */

export const SIGN_IN_CODE_LENGTH = 6;
export const MAX_ACCOUNT_NAME_LENGTH = 60;
/** The longest address mail can be sent to. */
export const MAX_EMAIL_LENGTH = 254;

/** Who is signed in with an email address instead of Onshape. */
export interface Account {
    id: string;
    email: string;
    /** Empty until they give one. */
    name: string;
}

/** `POST /api/account/sign-in-code`. */
export interface SendCodeIn {
    email: string;
}

/** `POST /api/account/sign-in`. */
export interface EmailSignInIn {
    email: string;
    code: string;
}

/** `PUT /api/account`. */
export interface AccountIn {
    name: string;
}
