import type { MiddlewareHandler } from "hono";
import { HttpStatus } from "http-status-ts";
import {
    forbiddenError,
    internalError,
    signInRequiredError
} from "../../lib/api-error";
import type { AppContext, AppContextEnv } from "../../lib/context";
import { getLibraryParam } from "../../lib/route-params";
import { DEFAULT_LIBRARY } from "../library/library-id";
import { AccessLevel, isWithinAccessLevel } from "./access-level";
import { isIdentified, isSessionless, isSignedIn } from "./request-auth";

/** Fails what signed out would answer wrongly, when a session is there but couldn't be refreshed: the app asks again, or keeps the answer it has. */
export async function requireKnownSignIn(c: AppContext): Promise<void> {
    if (!(await isSignedIn(c)) && c.get("isSignInUnknown")) {
        throw internalError(
            "Failed to refresh the session",
            HttpStatus.SERVICE_UNAVAILABLE
        );
    }
}

export async function requireSignIn(c: AppContext): Promise<void> {
    await requireKnownSignIn(c);
    if (!(await isSignedIn(c))) {
        throw signInRequiredError(
            "You must be signed in to Onshape to use this functionality."
        );
    }
}

export const requireSignInMiddleware: MiddlewareHandler<AppContextEnv> = async (
    c,
    next
) => {
    await requireSignIn(c);
    await next();
};

/** For a route that needs to know who is calling, but not Onshape: an account signed in by email will do. */
export async function requireIdentified(c: AppContext): Promise<void> {
    await requireKnownSignIn(c);
    if (!(await isIdentified(c))) {
        throw signInRequiredError(
            "You must be signed in to use this functionality."
        );
    }
}

export const requireIdentifiedMiddleware: MiddlewareHandler<
    AppContextEnv
> = async (c, next) => {
    await requireIdentified(c);
    await next();
};

/** For a route that acts in Onshape as the caller, which a sessionless caller can't. */
export const requireOnshapeSessionMiddleware: MiddlewareHandler<
    AppContextEnv
> = async (c, next) => {
    await requireSignIn(c);
    if (await isSessionless(c)) {
        throw signInRequiredError("Sign in to Onshape");
    }
    await next();
};

/**
 * For a route under `libraryRoute()`. Requires a session, or a dev override
 * would let a signed-out caller through. A route acting on a group or
 * insertable scopes its query to this library, so it can't reach another's.
 */
function requireLibraryAccess(
    level: AccessLevel.EDITOR | AccessLevel.ADMIN
): MiddlewareHandler<AppContextEnv> {
    return async (c, next) => {
        await requireSignIn(c);
        const accessLevel = await c.var.getAccessLevel(getLibraryParam(c));
        if (!isWithinAccessLevel(level, accessLevel)) {
            throw forbiddenError(
                level === AccessLevel.ADMIN
                    ? "You must be an admin of the library's admin team to use this functionality."
                    : "You must be on the library's admin team to use this functionality."
            );
        }
        await next();
    };
}

export const requireEditorMiddleware = requireLibraryAccess(AccessLevel.EDITOR);

export const requireAdminMiddleware = requireLibraryAccess(AccessLevel.ADMIN);

/** The owner and the main library's admins, who keep what belongs to no library. */
export async function isAppAdmin(c: AppContext): Promise<boolean> {
    const level = await c.var.getAccessLevel(DEFAULT_LIBRARY);
    return isWithinAccessLevel(AccessLevel.ADMIN, level);
}

export async function requireAppAdmin(c: AppContext): Promise<void> {
    if (!(await isAppAdmin(c))) {
        throw forbiddenError("Only an admin of the app can use this.");
    }
}

/** The owner's access is the same everywhere, so any library answers. */
export async function requireOwner(c: AppContext): Promise<void> {
    await requireSignIn(c);
    const level = await c.var.getAccessLevel(DEFAULT_LIBRARY);
    if (level !== AccessLevel.OWNER) {
        throw forbiddenError("Only the owner can use this functionality.");
    }
}

export const requireOwnerMiddleware: MiddlewareHandler<AppContextEnv> = async (
    c,
    next
) => {
    await requireOwner(c);
    await next();
};
