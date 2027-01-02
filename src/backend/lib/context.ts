import { type Context, type MiddlewareHandler, Hono } from "hono";
import type { ReloadParams } from "../features/load/jobs";
import type { RenderThumbnailParams } from "../features/thumbnails/render-workflow";
import type { ClientRelay } from "../features/push/client-relay";
import type { VersionJobParams } from "../features/version-manager/workflow";
import type { AssemblyJobParams } from "../features/auto-assembly/workflow";
import type { PushBranchParams } from "../features/featurescript-push/workflow";
import { type AccessLevel } from "../features/auth/access-level";
import type { Account } from "../features/accounts/contract";
import type { LibraryId } from "../features/library/library-id";
import { type OAuthApi } from "./onshape/client";
import type { EventLog } from "../features/analytics/event-log";
import type { PreviewWorkflowRunner } from "./preview-workflows/runner";
import type { PartRenderer } from "../features/generated-parts/renderer-container";

export interface AppBindings {
    DB: D1Database;
    KV: KVNamespace;
    ASSETS: Fetcher;
    /** Thumbnails and search indexes; prefixes keep them apart. */
    BLOB: R2Bucket;
    /** This environment's parts cache: generated parts' renders, which loads copy into `BLOB`. See `generated-parts/parts-cache.ts`. */
    PARTS: R2Bucket;
    /** Staging's `BLOB` and `PARTS`, bound in Previews, which read them for what they lack; see `staging-reads.ts`. */
    STAGING_BLOB?: R2Bucket;
    STAGING_PARTS?: R2Bucket;
    /** Where a Preview runs its Workflows' instances; see `lib/preview-workflows/`. */
    PREVIEW_WORKFLOW_RUNNER?: DurableObjectNamespace<PreviewWorkflowRunner>;
    /** One instance per group being loaded at a time; see `load/jobs.ts`. */
    RELOAD_LIBRARY_WORKFLOW: Workflow<ReloadParams>;
    /** One instance per configuration being rendered; see `requestRender`. */
    RENDER_THUMBNAIL_WORKFLOW: Workflow<RenderThumbnailParams>;
    /** Pushes and pulls, which are chains of Onshape writes; see the workflow. */
    VERSION_MANAGER_WORKFLOW: Workflow<VersionJobParams>;
    /** Auto Assembly's inserts, which are chains of Onshape writes; see the workflow. */
    AUTO_ASSEMBLY_WORKFLOW: Workflow<AssemblyJobParams>;
    /** Push FeatureScripts' build of part sets; bound only in a Preview, by `withPreviewWorkflows`. */
    PUSH_BRANCH_WORKFLOW?: Workflow<PushBranchParams>;
    /** The event log's Pipelines stream; unbound in local dev and tests. See `event-log.ts`. */
    EVENT_LOG?: EventLog;
    /** Timings, in Workers Analytics Engine; unbound in local dev and tests. See `telemetry.ts`. */
    PERFORMANCE?: AnalyticsEngineDataset;
    /** Reads the timings back; bound on staging and production. See `features/performance/timings.ts`. */
    ANALYTICS_SQL?: AnalyticsSQLBinding;
    /** A Cloudflare API token that may only read the bill; unset, no costs are read. See `features/performance/costs.ts`. */
    CLOUDFLARE_BILLING_TOKEN?: string;
    /** The webhook of the private channel cost and slowdown alerts go to; unset, they're only kept. */
    DISCORD_ALERTS_WEBHOOK_URL?: string;
    /** The frontend document FeatureScript records are taken for; unset takes none. */
    FEATURESCRIPTS_DOCUMENT_ID?: string;
    /** Relays pushes to open clients; see `features/push`. */
    CLIENT_RELAY: DurableObjectNamespace<ClientRelay>;
    /** Renders the parts cache's gaps in a Container; unbound in Previews. See `generated-parts/renderer-container.ts`. */
    PART_RENDERER?: DurableObjectNamespace<PartRenderer>;
    /** Sends sign-in codes; unbound, nobody signs in by email. See `accounts/email.ts`. */
    EMAIL?: SendEmail;
    /** Where the app is served, without a trailing slash; see `wrangler.jsonc`. */
    APP_URL: string;
    /** Which deployment this is; see `features/environments/environment.ts`. Unset in dev. */
    ENVIRONMENT?: string;
    /** A Preview's name, `pr-<number>`, which CI sets; see `features/environments/names.ts`. */
    PREVIEW_NAME?: string;
    /** On staging, the account's workers.dev subdomain the Previews are served under; unset lists none. */
    WORKERS_SUBDOMAIN?: string;
    /** On staging, a read-only GitHub token the picker lists pull requests with; unset asks GitHub without one. */
    GITHUB_TOKEN?: string;
    /** Signs render tickets (`generated-parts/render-ticket.ts`); unset, the browser can't upload renders. */
    RENDER_TICKET_SECRET?: string;
    /** What `POST /api/releases` takes a record with (`features/releases/routes.ts`); unset, it takes none. */
    RELEASE_TOKEN?: string;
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
    /** FIRST's Events API credentials the nightly team refresh reads; see `teams/first-teams.ts`. */
    FIRST_FRC_API_USERNAME?: string;
    FIRST_FRC_API_TOKEN?: string;
    FIRST_FTC_API_USERNAME?: string;
    FIRST_FTC_API_TOKEN?: string;
}

interface AppVariables {
    /** Internal cache for `getOnshapeApi` in features/auth/request-auth.ts. */
    onshapeApi?: OAuthApi;
    /** Internal cache for `isSignedIn` in features/auth/request-auth.ts. */
    signedIn?: boolean;
    /** Set with `signedIn: false` when there's a session, but its tokens couldn't be refreshed just now. */
    isSignInUnknown?: boolean;
    /** The connected agent that's asking; absent for a person. */
    agentId?: string;
    /** Whether it signed in, so its calls come through its app, which doesn't say when the agent has gone. */
    isAgentSignedIn?: boolean;
    /** Injected by {@link bindAuth}; see {@link RequestAuth}. */
    getOnshapeApi: () => Promise<OAuthApi>;
    getUserId: () => Promise<string>;
    getUserName: () => Promise<string | undefined>;
    getAccount: () => Promise<Account | undefined>;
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
    /** Their full name in Onshape, or their account's; undefined where it can't be had. */
    getUserName: () => Promise<string | undefined>;
    /** Who is signed in by email; undefined for anyone signed in to Onshape. */
    getAccount: () => Promise<Account | undefined>;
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
        c.set("getUserName", auth.getUserName);
        c.set("getAccount", auth.getAccount);
        c.set("getAccessLevel", auth.getAccessLevel);
        c.set("isAuthenticated", auth.isAuthenticated);
        await next();
    };
}

export function getApp() {
    return new Hono<AppContextEnv>();
}
