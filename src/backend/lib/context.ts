import { type Context, type MiddlewareHandler, Hono } from "hono";
import type { ReloadParams } from "../features/load/jobs";
import type { RenderThumbnailParams } from "../features/thumbnails/render-workflow";
import type { ClientRelay } from "../features/push/client-relay";
import type { VersionJobParams } from "../features/version-manager/workflow";
import type { AssemblyJobParams } from "../features/auto-assembly/workflow";
import type { LoadFeatureScriptsParams } from "../features/featurescripts/load-claim";
import { type AccessLevel } from "../features/auth/access-level";
import type { LibraryId } from "../features/library/library-id";
import { type OAuthApi } from "./onshape/client";
import type { EventLog } from "../features/analytics/event-log";

export interface AppBindings {
    DB: D1Database;
    KV: KVNamespace;
    ASSETS: Fetcher;
    /** Thumbnails and search indexes; prefixes keep them apart. */
    BLOB: R2Bucket;
    /** robot-code's part sets' files, which loads copy into `BLOB`; only ever read. See `generated-parts/part-files.ts`. */
    PARTS: R2Bucket;
    /** The PR environments' seed archive, bound in PR and seed environments; see `environments/seed.ts`. */
    SEED?: R2Bucket;
    /** One instance per group being loaded at a time; see `load/jobs.ts`. */
    RELOAD_LIBRARY_WORKFLOW: Workflow<ReloadParams>;
    /** One instance per configuration being rendered; see `requestRender`. */
    RENDER_THUMBNAIL_WORKFLOW: Workflow<RenderThumbnailParams>;
    /** Pushes and pulls, which are chains of Onshape writes; see the workflow. */
    VERSION_MANAGER_WORKFLOW: Workflow<VersionJobParams>;
    /** Auto Assembly's inserts, which are chains of Onshape writes; see the workflow. */
    AUTO_ASSEMBLY_WORKFLOW: Workflow<AssemblyJobParams>;
    LOAD_FEATURESCRIPTS_WORKFLOW: Workflow<LoadFeatureScriptsParams>;
    /** The event log's Pipelines stream; unbound in local dev and tests. See `event-log.ts`. */
    EVENT_LOG?: EventLog;
    /** The frontend document the FeatureScripts tab loads; unset loads nothing. */
    FEATURESCRIPTS_DOCUMENT_ID?: string;
    /** Relays pushes to open clients; see `features/push`. */
    CLIENT_RELAY: DurableObjectNamespace<ClientRelay>;
    /** Where the app is served, without a trailing slash; see `wrangler.jsonc`. */
    APP_URL: string;
    /** Which deployment this is; see `features/environments/environment.ts`. Unset in dev. */
    ENVIRONMENT?: string;
    /** Shared with GitHub Actions, for `/api/ci/*`; unset where CI never calls. */
    CI_SECRET?: string;
    /** A PR environment's pull request; see `features/environments/`. */
    PR_NUMBER?: string;
    PR_URL?: string;
    /** A PR environment's backend workspace in Onshape. */
    BACKEND_WORKSPACE_URL?: string;
    /** Demo document mode's document and its tabs; see `features/environments/demo.ts`. */
    DEMO_DOCUMENT_ID?: string;
    DEMO_WORKSPACE_ID?: string;
    DEMO_PART_STUDIO_ID?: string;
    DEMO_ASSEMBLY_ID?: string;
    /** The Onshape user id granted `AccessLevel.OWNER`; unset grants nobody. */
    OWNER_USER_ID?: string;
    /** Dev-only: the access level granted, bypassing Onshape. */
    VITE_ACCESS_LEVEL_OVERRIDE?: string;
    /** Testing-only: treat requests as signed in with a fake user. Not for production. */
    FORCE_SIGNED_IN?: string;
    /** Forum-channel webhooks reports are posted to; see `features/feedback/channels.ts`. */
    DISCORD_APP_WEBHOOK_URL?: string;
    /** FRCDesignLib's and MKCad's, which share a channel. */
    DISCORD_FRC_DESIGN_LIB_WEBHOOK_URL?: string;
    DISCORD_CONFIG_LIB_WEBHOOK_URL?: string;
    DISCORD_FEATURESCRIPTS_WEBHOOK_URL?: string;
}

interface AppVariables {
    /** Internal cache for `getOnshapeApi` in features/auth/request-auth.ts. */
    onshapeApi?: OAuthApi;
    /** Internal cache for `isSignedIn` in features/auth/request-auth.ts. */
    signedIn?: boolean;
    /** Injected by {@link bindAuth}; see {@link RequestAuth}. */
    getOnshapeApi: () => Promise<OAuthApi>;
    getUserId: () => Promise<string>;
    getAccessLevel: (libraryId: LibraryId) => Promise<AccessLevel>;
    isAuthenticated: () => Promise<boolean>;
}

export interface AppContextEnv {
    Bindings: AppBindings;
    Variables: AppVariables;
}

export type AppContext = Context<AppContextEnv>;

/** Lazy, so a route that asks nothing never calls Onshape; per request, so tests can stub it. */
interface RequestAuth {
    getOnshapeApi: () => Promise<OAuthApi>;
    getUserId: () => Promise<string>;
    /** The caller's access to one library; the owner's is the same in all. */
    getAccessLevel: (libraryId: LibraryId) => Promise<AccessLevel>;
    isAuthenticated: () => Promise<boolean>;
}

/** How one request's answers are resolved; the app is built with one. */
export type AuthResolver = (c: AppContext) => RequestAuth;

/** Puts the request's own answers behind `c.var`, for routes to ask. */
export function bindAuth(
    resolveAuth: AuthResolver
): MiddlewareHandler<AppContextEnv> {
    return async (c, next) => {
        const auth = resolveAuth(c);
        c.set("getOnshapeApi", auth.getOnshapeApi);
        c.set("getUserId", auth.getUserId);
        c.set("getAccessLevel", auth.getAccessLevel);
        c.set("isAuthenticated", auth.isAuthenticated);
        await next();
    };
}

export function getApp() {
    return new Hono<AppContextEnv>();
}
