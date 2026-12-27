import { HttpStatus } from "http-status-ts";
import { z } from "zod";
import { forbiddenError, handledError } from "../../lib/api-error";
import { cacheMiddleware } from "../../lib/cache";
import { getApp, type AppContext } from "../../lib/context";
import { OnshapeApiError, type OnshapeApi } from "../../lib/onshape/client";
import {
    hasPermissions,
    OnshapePermission
} from "../../lib/onshape/endpoints/permissions";
import { getDocument } from "../../lib/onshape/endpoints/documents";
import { getWorkspaceThumbnail } from "../../lib/onshape/endpoints/thumbnails";
import { getVersions } from "../../lib/onshape/endpoints/versions";
import {
    getWorkspaceLinkParam,
    workspaceLinkRoute
} from "../../lib/route-params";
import { type Db, getDb } from "../../db/client";
import { validate } from "../../lib/validate";
import { requireSignInMiddleware } from "../auth/guards";
import {
    emulatesOnshape,
    toEnvironmentKind
} from "../environments/environment";
import {
    EMULATED_CHILD,
    EMULATED_DOCUMENT,
    EMULATED_PARENT
} from "../../lib/onshape/emulated/ids";
import { ThumbnailSize } from "../thumbnails/contract";
import { getSessionId } from "../auth/session";
import {
    isSameWorkspace,
    LinkDirection,
    MAX_SUGGESTED_LINKS,
    MAX_VERSION_NAME_LENGTH,
    nextVersionName,
    PullScopeKind,
    PushScopeKind,
    toWorkspacePath,
    VersionJobKind,
    VersionJobState,
    VersionTaskAction,
    VersionTaskState,
    workspaceKey,
    type AddLinkOut,
    type LinkParentsOut,
    type LinkSuggestionsOut,
    type UpdateReferencesOut,
    type VersionJobDocument,
    type WorkspaceChangesOut,
    type WorkspaceLinksData,
    type WorkspacePath
} from "./contract";
import {
    ancestorKeys,
    childrenOf,
    descendantKeys,
    LinkCycleError,
    parentsOf,
    pullOrder,
    pushOrder,
    type WorkspaceEdge
} from "./graph";
import { getJobStatus, startJob } from "./jobs";
import {
    addLink,
    collectEdges,
    deleteLink,
    getChildLinks,
    getLink,
    getLinkedDocumentIds,
    getParentLinks,
    otherEnd,
    reverseLink,
    toEdge,
    toLinkedWorkspace
} from "./links";
import {
    canRead,
    describeWorkspace,
    findDefaultWorkspace,
    forgetChanges,
    forgetPermissions,
    forgetWorkspace,
    getElementMicroversions,
    getUnversionedChanges
} from "./workspace-cache";
import { suggestParents } from "./suggestions";
import { updateOutdatedReferences } from "./references";
import { runInBackground } from "../../lib/background";
import { trackVersionRun } from "../analytics/tracking";

export const versionManagerRoutes = getApp();

/** Fixed to a workspace: a version has no references to update. */
const workspaceSchema = z.object({
    documentId: z.string().min(1),
    instanceId: z.string().min(1)
});

const thumbnailQuery = workspaceSchema.extend({
    /** Which of Onshape's two stored sizes to serve. */
    size: z.enum(ThumbnailSize).default(ThumbnailSize.SMALL)
});

const addLinkBody = z.object({
    workspace: workspaceSchema,
    linked: workspaceSchema,
    direction: z.enum(LinkDirection)
});

const linkParentsBody = z.object({
    workspace: workspaceSchema,
    parents: z.array(workspaceSchema).min(1).max(MAX_SUGGESTED_LINKS)
});

const updateReferencesBody = z.object({
    documentId: z.string().min(1),
    /** One tab's references; omitted, every tab's. */
    elementId: z.string().min(1).optional()
});

const moveLinkBody = z.object({
    /** The end the caller is looking from, which the direction is relative to. */
    workspace: workspaceSchema,
    /** What the other end should be once the move is done. */
    direction: z.enum(LinkDirection)
});

const pushScope = z.discriminatedUnion("kind", [
    z.object({ kind: z.literal(PushScopeKind.CHILDREN) }),
    z.object({ kind: z.literal(PushScopeKind.DESCENDANTS) }),
    z.object({
        kind: z.literal(PushScopeKind.ONE),
        workspace: workspaceSchema,
        /** Carries the push on through that child's own descendants. */
        recursive: z.boolean().default(false)
    })
]);

const pullScope = z.discriminatedUnion("kind", [
    z.object({ kind: z.literal(PullScopeKind.PARENTS) }),
    z.object({ kind: z.literal(PullScopeKind.ANCESTORS) }),
    z.object({ kind: z.literal(PullScopeKind.ALL) }),
    z.object({
        kind: z.literal(PullScopeKind.ONE),
        workspace: workspaceSchema,
        /** Carries the pull on up through that parent's own ancestors. */
        recursive: z.boolean().default(false)
    })
]);

/** What a push and a pull both take. */
const runBody = z.object({
    workspace: workspaceSchema,
    /** Absent while the form shows its suggestion; the workflow numbers each version from its own document's. */
    name: z.string().min(1).max(MAX_VERSION_NAME_LENGTH).optional(),
    description: z.string().max(10_000).optional(),
    /** Moves references onto versions that exist, cutting none. */
    updateOnly: z.boolean().default(false)
});

const pushBody = runBody.extend({
    scope: pushScope.default({ kind: PushScopeKind.CHILDREN })
});

const pullBody = runBody.extend({
    scope: pullScope.default({ kind: PullScopeKind.PARENTS })
});

type WorkspaceInput = z.infer<typeof workspaceSchema>;

type PushScopeInput = z.infer<typeof pushScope>;
type PullScopeInput = z.infer<typeof pullScope>;

function toWorkspace(input: WorkspaceInput): WorkspacePath {
    return toWorkspacePath(input.documentId, input.instanceId);
}

/** Onshape decides what may be done here: the library's access levels have no say over somebody's documents. */
async function requirePermissions(
    client: OnshapeApi,
    workspace: WorkspacePath,
    what: string,
    ...needed: OnshapePermission[]
): Promise<void> {
    if (!(await hasPermissions(client, workspace, ...needed))) {
        throw forbiddenError(
            `You do not have permission to ${what} in Onshape.`
        );
    }
}

/** For a route that answers from our own storage; one that asks Onshape is refused by Onshape. */
async function requireRead(
    c: AppContext,
    client: OnshapeApi,
    workspace: WorkspacePath
): Promise<void> {
    if (!(await canRead(c, client, workspace))) {
        throw forbiddenError(
            "You do not have permission to read this document in Onshape."
        );
    }
}

/** GET /api/workspace-links?documentId=&instanceId= — the links either side of a workspace. */
versionManagerRoutes.get(
    "/workspace-links",
    requireSignInMiddleware,
    cacheMiddleware(),
    validate("query", workspaceSchema),
    async (c) => {
        const workspace = toWorkspace(c.req.valid("query"));
        const client = await c.var.getOnshapeApi();

        // The document's own fetch is what refuses a caller who can't read it.
        const db = getDb(c.env.DB);
        const [parentRows, childRows, document] = await Promise.all([
            getParentLinks(db, workspace),
            getChildLinks(db, workspace),
            getDocument(client, workspace)
        ]);

        const describe = (rows: typeof parentRows) =>
            Promise.all(
                rows.map((row) =>
                    toLinkedWorkspace(
                        c,
                        client,
                        row.id,
                        otherEnd(row, workspace)
                    )
                )
            );
        const [parents, children] = await Promise.all([
            describe(parentRows),
            describe(childRows)
        ]);

        const out: WorkspaceLinksData = {
            parents,
            children,
            documentName: document.name
        };
        return c.json(out);
    }
);

/**
 * GET /api/workspace-link-suggestions?documentId=&instanceId= — the documents
 * the workspace references and has no link to, as parents. Asked beside the
 * list rather than in it, since it reads every referenced document.
 */
versionManagerRoutes.get(
    "/workspace-link-suggestions",
    requireSignInMiddleware,
    cacheMiddleware(),
    validate("query", workspaceSchema),
    async (c) => {
        const workspace = toWorkspace(c.req.valid("query"));
        // Onshape refuses the references of a workspace the caller can't read.
        const suggestions = await suggestParents(
            c,
            getDb(c.env.DB),
            await c.var.getOnshapeApi(),
            workspace
        );
        return c.json({ suggestions } satisfies LinkSuggestionsOut);
    }
);

const changesQuery = z.object({
    documentId: z.string().min(1),
    /** Omitted, the document's default workspace, which a library loads from. */
    instanceId: z.string().min(1).optional(),
    /** Adds each tab's microversion, for telling which tabs were edited. */
    elements: z.stringbool().default(false)
});

/**
 * GET /api/workspace-changes?documentId=&instanceId=&elements= — how far a
 * workspace has moved since its own last version: a Version Manager parent's
 * row, or a library group and its parts. Asked on its own because counting is
 * the slowest thing either page asks Onshape.
 */
versionManagerRoutes.get(
    "/workspace-changes",
    requireSignInMiddleware,
    cacheMiddleware(),
    validate("query", changesQuery),
    async (c) => {
        const { documentId, instanceId, elements } = c.req.valid("query");
        const client = await c.var.getOnshapeApi();
        const workspace = instanceId
            ? toWorkspacePath(documentId, instanceId)
            : await findDefaultWorkspace(c, client, { documentId });
        if (!workspace) {
            return c.json({} satisfies WorkspaceChangesOut);
        }
        await requireRead(c, client, workspace);

        // A missing count or list is a missing badge, not a failure the page shows.
        const [changes, microversions] = await Promise.all([
            getUnversionedChanges(c, client, workspace).catch(
                (error: unknown) => {
                    console.warn(
                        `Failed to count changes in ${documentId}`,
                        error
                    );
                    return undefined;
                }
            ),
            elements
                ? getElementMicroversions(c, client, workspace).catch(
                      (error: unknown) => {
                          console.warn(
                              `Failed to list the tabs of ${documentId}`,
                              error
                          );
                          return undefined;
                      }
                  )
                : undefined
        ]);
        return c.json({
            changes,
            elements: microversions
        } satisfies WorkspaceChangesOut);
    }
);

const refreshBody = z.object({ workspace: workspaceSchema });

/** POST /api/workspace-links/refresh — forgets what is cached of the linked documents, for an explicit refresh. */
versionManagerRoutes.post(
    "/workspace-links/refresh",
    requireSignInMiddleware,
    validate("json", refreshBody),
    async (c) => {
        const workspace = toWorkspace(c.req.valid("json").workspace);
        await requireRead(c, await c.var.getOnshapeApi(), workspace);

        const db = getDb(c.env.DB);
        const rows = (
            await Promise.all([
                getParentLinks(db, workspace),
                getChildLinks(db, workspace)
            ])
        ).flat();
        await Promise.all([
            forgetPermissions(c.env.KV, workspace),
            ...rows.map((row) =>
                forgetWorkspace(c.env.KV, otherEnd(row, workspace))
            )
        ]);
        return c.json({ success: true });
    }
);

/** POST /api/workspace-links — a document already linked either way is refused. */
versionManagerRoutes.post(
    "/workspace-links",
    requireSignInMiddleware,
    validate("json", addLinkBody),
    async (c) => {
        const body = c.req.valid("json");
        const workspace = toWorkspace(body.workspace);
        const linked = toWorkspace(body.linked);

        if (isSameWorkspace(workspace, linked)) {
            throw handledError(
                "A workspace cannot be linked to itself.",
                HttpStatus.BAD_REQUEST
            );
        }

        const client = await c.var.getOnshapeApi();
        await Promise.all([
            requirePermissions(
                client,
                workspace,
                "edit this document",
                OnshapePermission.WRITE
            ),
            requirePermissions(
                client,
                linked,
                "read the document you linked",
                OnshapePermission.READ
            )
        ]);

        const db = getDb(c.env.DB);
        await refuseLinkedDocument(db, workspace, linked);

        // A parent provides to this workspace; a child takes from it.
        const [parent, child] =
            body.direction === LinkDirection.PARENT
                ? [linked, workspace]
                : [workspace, linked];
        await addLink(db, parent, child);

        const out: AddLinkOut = await describeWorkspace(
            c,
            client,
            linked
        ).catch((error: unknown) => {
            console.warn("Failed to name a new link", error);
            return {};
        });
        return c.json(out);
    }
);

/**
 * POST /api/workspace-links/emulated — Testing's **Add links**: links the
 * emulated document to its emulated parent and child, leaving a link already
 * there as it is. Outside production alone, where the Worker answers for them.
 */
versionManagerRoutes.post(
    "/workspace-links/emulated",
    requireSignInMiddleware,
    async (c) => {
        if (!emulatesOnshape(toEnvironmentKind(c.env.ENVIRONMENT))) {
            throw handledError("Not found", HttpStatus.NOT_FOUND);
        }
        const robot = toWorkspacePath(
            EMULATED_DOCUMENT.documentId,
            EMULATED_DOCUMENT.workspaceId
        );
        const db = getDb(c.env.DB);
        const linked = await getLinkedDocumentIds(db, robot);
        const parent = toWorkspacePath(
            EMULATED_PARENT.documentId,
            EMULATED_PARENT.workspaceId
        );
        const child = toWorkspacePath(
            EMULATED_CHILD.documentId,
            EMULATED_CHILD.workspaceId
        );
        if (!linked.has(parent.documentId)) await addLink(db, parent, robot);
        if (!linked.has(child.documentId)) await addLink(db, robot, child);
        return c.json({ success: true });
    }
);

/** Linking the same document twice, as a parent and a child or twice over, is a mistake. */
async function refuseLinkedDocument(
    db: Db,
    workspace: WorkspacePath,
    linked: WorkspacePath
): Promise<void> {
    const [parentRows, childRows] = await Promise.all([
        getParentLinks(db, workspace),
        getChildLinks(db, workspace)
    ]);
    const isLinked = (rows: typeof parentRows) =>
        rows.some(
            (row) => otherEnd(row, workspace).documentId === linked.documentId
        );
    if (isLinked(parentRows) || isLinked(childRows)) {
        throw handledError(
            `That document is already linked as a ${isLinked(parentRows) ? "parent" : "child"}.`,
            HttpStatus.CONFLICT
        );
    }
}

/**
 * POST /api/workspace-links/parents — links several parents at once, for
 * **Link all**. A document already linked, this one's own, or one the caller
 * can't read is skipped rather than refused, so the rest still land.
 */
versionManagerRoutes.post(
    "/workspace-links/parents",
    requireSignInMiddleware,
    validate("json", linkParentsBody),
    async (c) => {
        const body = c.req.valid("json");
        const workspace = toWorkspace(body.workspace);
        const client = await c.var.getOnshapeApi();
        await requirePermissions(
            client,
            workspace,
            "edit this document",
            OnshapePermission.WRITE
        );

        const db = getDb(c.env.DB);
        const taken = await getLinkedDocumentIds(db, workspace);
        taken.add(workspace.documentId);
        const candidates = body.parents.map(toWorkspace).filter((parent) => {
            if (taken.has(parent.documentId)) {
                return false;
            }
            taken.add(parent.documentId);
            return true;
        });

        const readable = await Promise.all(
            candidates.map((parent) =>
                hasPermissions(client, parent, OnshapePermission.READ)
            )
        );
        const parents = candidates.filter((_, index) => readable[index]);
        for (const parent of parents) {
            await addLink(db, parent, workspace);
        }
        return c.json({ linked: parents.length } satisfies LinkParentsOut);
    }
);

/** DELETE /api/workspace-link/:linkId — needs write on either end, a link being both workspaces'. */
versionManagerRoutes.delete(
    workspaceLinkRoute(),
    requireSignInMiddleware,
    async (c) => {
        const linkId = getWorkspaceLinkParam(c);
        const db = getDb(c.env.DB);
        const row = await getLink(db, linkId);
        if (!row) return c.json({ success: true });

        const client = await c.var.getOnshapeApi();
        const { parent, child } = toEdge(row);
        const allowed = await Promise.all([
            hasPermissions(client, parent, OnshapePermission.WRITE),
            hasPermissions(client, child, OnshapePermission.WRITE)
        ]);
        if (!allowed.some(Boolean)) {
            throw forbiddenError(
                "You do not have permission to edit either of the linked documents."
            );
        }

        await deleteLink(db, linkId);
        return c.json({ success: true });
    }
);

/** POST /api/workspace-link/:linkId/move — turns a link around; already that way round is success. */
versionManagerRoutes.post(
    workspaceLinkRoute() + "/move",
    requireSignInMiddleware,
    validate("json", moveLinkBody),
    async (c) => {
        const linkId = getWorkspaceLinkParam(c);
        const body = c.req.valid("json");
        const workspace = toWorkspace(body.workspace);
        const db = getDb(c.env.DB);

        const row = await getLink(db, linkId);
        if (!row) {
            throw handledError(
                "That link no longer exists.",
                HttpStatus.NOT_FOUND
            );
        }

        const edge = toEdge(row);
        const linked = otherEnd(row, workspace);
        if (
            !isSameWorkspace(edge.parent, workspace) &&
            !isSameWorkspace(edge.child, workspace)
        ) {
            throw handledError(
                "That link does not belong to this workspace.",
                HttpStatus.BAD_REQUEST
            );
        }

        // What the other end is now, from the caller's end.
        const current = isSameWorkspace(edge.parent, workspace)
            ? LinkDirection.CHILD
            : LinkDirection.PARENT;
        if (current === body.direction) {
            return c.json({ success: true });
        }

        const client = await c.var.getOnshapeApi();
        await Promise.all([
            requirePermissions(
                client,
                workspace,
                "edit this document",
                OnshapePermission.WRITE
            ),
            requirePermissions(
                client,
                linked,
                "read the linked document",
                OnshapePermission.READ
            )
        ]);

        await reverseLink(db, row);
        return c.json({ success: true });
    }
);

/** POST /api/push-version — checks every workspace the run writes to before it starts. */
versionManagerRoutes.post(
    "/push-version",
    requireSignInMiddleware,
    validate("json", pushBody),
    async (c) => {
        const body = c.req.valid("json");
        const { name, description = "", scope, updateOnly } = body;
        const workspace = toWorkspace(body.workspace);
        const recursive = isRecursive(scope);
        const client = await c.var.getOnshapeApi();

        if (updateOnly && recursive) {
            throw handledError(
                "A recursive push has to version the documents it passes through.",
                HttpStatus.BAD_REQUEST
            );
        }
        await requireIdle(c, workspace);
        const { order, edges } = await resolvePushOrder(c, workspace, scope);
        if (recursive) {
            requireDistinctDocuments([workspace, ...order]);
        }
        // Nothing later references them, so a version of them would serve nothing.
        const leaves = recursive
            ? order.filter(
                  (each) =>
                      !childrenOf(edges, each).some((child) =>
                          order.some((step) => isSameWorkspace(step, child))
                      )
              )
            : [];

        await Promise.all([
            ...(updateOnly
                ? []
                : [
                      requirePermissions(
                          client,
                          workspace,
                          "create a version in this document",
                          OnshapePermission.WRITE,
                          OnshapePermission.LINK
                      )
                  ]),
            ...order.map((each) =>
                requirePermissions(
                    client,
                    each,
                    "update every linked document this push would write to",
                    OnshapePermission.WRITE,
                    // What the run versions is what the workspaces past it
                    // come to reference.
                    ...(recursive &&
                    !leaves.some((leaf) => isSameWorkspace(leaf, each))
                        ? [OnshapePermission.LINK]
                        : [])
                )
            )
        ]);

        const documentNames = await nameDocuments(c, client, [
            workspace,
            ...order
        ]);
        const targets = toDocuments(
            scope.kind === PushScopeKind.ONE
                ? [toWorkspace(scope.workspace)]
                : childrenOf(edges, workspace),
            documentNames
        );
        const run = await c.env.VERSION_MANAGER_WORKFLOW.create({
            params: {
                kind: VersionJobKind.PUSH,
                sessionId: getSessionId(c),
                userId: await c.var.getUserId(),
                workspace,
                scope: scope.kind,
                updateOnly,
                targets,
                documentNames,
                name,
                description,
                steps: order,
                recursive,
                leaves
            }
        });
        const status = await startJob(c.env, workspace, run.id, {
            kind: VersionJobKind.PUSH,
            updateOnly,
            targets
        });

        return c.json(status);
    }
);

/** Each workspace's document name, by `workspaceKey`, for the run's status; one Onshape won't give is left out. */
async function nameDocuments(
    c: AppContext,
    client: OnshapeApi,
    workspaces: WorkspacePath[]
): Promise<Record<string, string>> {
    const names = await Promise.all(
        workspaces.map((each) =>
            describeWorkspace(c, client, each)
                .then((description) => description.documentName)
                .catch(() => undefined)
        )
    );
    return Object.fromEntries(
        workspaces.flatMap((each, index) => {
            const name = names[index];
            return name ? [[workspaceKey(each), name]] : [];
        })
    );
}

function toDocuments(
    workspaces: WorkspacePath[],
    documentNames: Record<string, string>
): VersionJobDocument[] {
    return workspaces.map((each) => ({
        workspace: each,
        documentName: documentNames[workspaceKey(each)]
    }));
}

/** Refuses a second run while one from this workspace is still going. */
async function requireIdle(
    c: AppContext,
    workspace: WorkspacePath
): Promise<void> {
    const current = await getJobStatus(c.env, workspace);
    if (current.state === VersionJobState.RUNNING) {
        throw handledError(
            "A push or pull from this document is still running.",
            HttpStatus.CONFLICT
        );
    }
}

/** A version is pinned per document, so versioning one twice would leave everything after it on the last. */
function requireDistinctDocuments(workspaces: WorkspacePath[]): void {
    const documentIds = workspaces.map((each) => each.documentId);
    if (new Set(documentIds).size !== documentIds.length) {
        throw handledError(
            "This would version two workspaces of the same document. Run them one at a time.",
            HttpStatus.CONFLICT
        );
    }
}

/** Whether the push carries on past the workspaces it first reaches. */
function isRecursive(scope: PushScopeInput): boolean {
    return (
        scope.kind === PushScopeKind.DESCENDANTS ||
        (scope.kind === PushScopeKind.ONE && scope.recursive)
    );
}

/** Whether the pull carries on above the parents it first reaches. */
function isRecursivePull(scope: PullScopeInput): boolean {
    return (
        scope.kind === PullScopeKind.ANCESTORS ||
        (scope.kind === PullScopeKind.ONE && scope.recursive)
    );
}

/** The run's order, or a refusal where the links loop. */
function orderOrRefuse(
    run: "push" | "pull",
    order: () => WorkspacePath[]
): WorkspacePath[] {
    try {
        return order();
    } catch (error) {
        if (error instanceof LinkCycleError) {
            throw handledError(
                `The linked workspaces form a loop, so there is no order to ${run} them in. Remove a link and try again.`,
                HttpStatus.CONFLICT
            );
        }
        throw error;
    }
}

/** The workspaces the push updates, in order, with the edges they came from. */
async function resolvePushOrder(
    c: AppContext,
    workspace: WorkspacePath,
    scope: PushScopeInput
): Promise<{ order: WorkspacePath[]; edges: WorkspaceEdge[] }> {
    const db = getDb(c.env.DB);
    const recursive = isRecursive(scope);
    const edges = recursive
        ? await collectEdges(db, workspace, LinkDirection.CHILD)
        : (await getChildLinks(db, workspace)).map(toEdge);

    let order = orderOrRefuse("push", () =>
        pushOrder(edges, workspace, recursive)
    );

    if (scope.kind === PushScopeKind.ONE) {
        // Only a linked workspace may be written to.
        const target = toWorkspace(scope.workspace);
        if (!order.some((each) => isSameWorkspace(each, target))) {
            throw handledError(
                "That workspace is no longer a child of this one.",
                HttpStatus.CONFLICT
            );
        }
        // Filtered, so a workspace fed by two of these still comes after both.
        const kept = descendantKeys(edges, target);
        order = order.filter((each) => kept.has(workspaceKey(each)));
    }
    return { order, edges };
}

/** POST /api/pull-references — checks every parent it versions before it starts. */
versionManagerRoutes.post(
    "/pull-references",
    requireSignInMiddleware,
    validate("json", pullBody),
    async (c) => {
        const body = c.req.valid("json");
        const { name, description = "", scope, updateOnly } = body;
        const workspace = toWorkspace(body.workspace);
        const recursive = isRecursivePull(scope);

        if (updateOnly && recursive) {
            throw handledError(
                "A recursive pull has to version the documents it passes through.",
                HttpStatus.BAD_REQUEST
            );
        }
        const client = await c.var.getOnshapeApi();
        await requireIdle(c, workspace);
        const { sources, edges } = await resolvePullSources(
            c,
            workspace,
            scope
        );
        if (sources && !updateOnly) {
            requireDistinctDocuments(sources);
        }

        await Promise.all([
            requirePermissions(
                client,
                workspace,
                "edit this document",
                OnshapePermission.WRITE
            ),
            ...(sources ?? []).map((source) =>
                updateOnly
                    ? requirePermissions(
                          client,
                          source,
                          "read every document this pull reads",
                          OnshapePermission.READ
                      )
                    : requirePermissions(
                          client,
                          source,
                          "create a version in every document this pull reads",
                          OnshapePermission.WRITE,
                          // The reference this workspace ends up carrying
                          // points at it.
                          OnshapePermission.LINK
                      )
            )
        ]);

        const documentNames = await nameDocuments(c, client, [
            workspace,
            ...(sources ?? [])
        ]);
        const targets = toDocuments(
            recursive
                ? scope.kind === PullScopeKind.ONE
                    ? [toWorkspace(scope.workspace)]
                    : parentsOf(edges, workspace)
                : (sources ?? []),
            documentNames
        );
        const run = await c.env.VERSION_MANAGER_WORKFLOW.create({
            params: {
                kind: VersionJobKind.PULL,
                sessionId: getSessionId(c),
                userId: await c.var.getUserId(),
                workspace,
                scope: scope.kind,
                updateOnly,
                targets,
                documentNames,
                sources,
                // Those with parents of their own in the run.
                referencing: recursive
                    ? (sources ?? []).filter(
                          (each) => parentsOf(edges, each).length > 0
                      )
                    : undefined,
                name,
                description
            }
        });
        const status = await startJob(c.env, workspace, run.id, {
            kind: VersionJobKind.PULL,
            updateOnly,
            targets
        });

        return c.json(status);
    }
);

/**
 * The parents a pull versions, in order, or undefined for every out-of-date
 * reference; with the edges they came from.
 */
async function resolvePullSources(
    c: AppContext,
    workspace: WorkspacePath,
    scope: PullScopeInput
): Promise<{ sources?: WorkspacePath[]; edges: WorkspaceEdge[] }> {
    if (scope.kind === PullScopeKind.ALL) {
        return { edges: [] };
    }

    const db = getDb(c.env.DB);
    const recursive = isRecursivePull(scope);
    const edges = recursive
        ? await collectEdges(db, workspace, LinkDirection.PARENT)
        : (await getParentLinks(db, workspace)).map(toEdge);
    const parents = parentsOf(edges, workspace);
    const order = () =>
        recursive
            ? orderOrRefuse("pull", () => pullOrder(edges, workspace))
            : parents;

    if (scope.kind === PullScopeKind.ONE) {
        const parent = toWorkspace(scope.workspace);
        if (!parents.some((each) => isSameWorkspace(each, parent))) {
            throw handledError(
                "That workspace is no longer a parent of this one.",
                HttpStatus.CONFLICT
            );
        }
        // Filtered, so a parent fed by two of these still comes after both.
        const kept = ancestorKeys(edges, parent);
        return {
            sources: order().filter((each) => kept.has(workspaceKey(each))),
            edges
        };
    }

    if (parents.length === 0) {
        throw handledError(
            "This workspace has no parents to pull from.",
            HttpStatus.CONFLICT
        );
    }
    return { sources: order(), edges };
}

/**
 * POST /api/update-references — moves a document's out-of-date references, or
 * one tab's, onto the newest versions, in its default workspace: the admin
 * card's **Update references**. In the request, not a workflow: it cuts no
 * version, so clicking again picks up where a failure stopped.
 */
versionManagerRoutes.post(
    "/update-references",
    requireSignInMiddleware,
    validate("json", updateReferencesBody),
    async (c) => {
        const { documentId, elementId } = c.req.valid("json");
        const client = await c.var.getOnshapeApi();
        const workspace = await findDefaultWorkspace(c, client, {
            documentId
        });
        if (!workspace) {
            throw handledError(
                "Onshape names no default workspace for this document.",
                HttpStatus.CONFLICT
            );
        }
        await requirePermissions(
            client,
            workspace,
            "edit this document",
            OnshapePermission.WRITE
        );

        const { updatedElements } = await updateOutdatedReferences(
            client,
            workspace,
            { onlyElementIds: elementId ? [elementId] : undefined }
        );
        await forgetChanges(c.env.KV, workspace);

        const userId = await c.var.getUserId();
        await runInBackground(c, "record a reference update", () =>
            trackVersionRun(c.env, {
                userId,
                documentId: workspace.documentId,
                kind: VersionJobKind.PULL,
                scope: PullScopeKind.ALL,
                status: {
                    state: VersionJobState.COMPLETE,
                    updateOnly: true,
                    tasks: [
                        {
                            workspace,
                            action: VersionTaskAction.REFERENCES,
                            state: VersionTaskState.DONE,
                            updatedElements
                        }
                    ],
                    result: { updatedElements, createdVersions: 0 }
                }
            })
        );
        return c.json({ updatedElements } satisfies UpdateReferencesOut);
    }
);

/** GET /api/version-job?documentId=&instanceId= */
versionManagerRoutes.get(
    "/version-job",
    requireSignInMiddleware,
    cacheMiddleware(),
    validate("query", workspaceSchema),
    async (c) => {
        const workspace = toWorkspace(c.req.valid("query"));
        await requireRead(c, await c.var.getOnshapeApi(), workspace);
        return c.json(await getJobStatus(c.env, workspace));
    }
);

/** GET /api/next-version-name?documentId=&instanceId= — what an unnamed run would call a version here. */
versionManagerRoutes.get(
    "/next-version-name",
    requireSignInMiddleware,
    cacheMiddleware(),
    validate("query", workspaceSchema),
    async (c) => {
        const workspace = toWorkspace(c.req.valid("query"));
        const versions = await getVersions(
            await c.var.getOnshapeApi(),
            workspace
        );
        return c.json({
            name: nextVersionName(versions.map((version) => version.name))
        });
    }
);

/** Neither immutable nor unstorable, so none of `CachePolicy`'s: a row and its hover share one fetch. */
const WORKSPACE_THUMBNAIL_CACHE = "private, max-age=300";

/** GET /api/workspace-thumbnail?documentId=&instanceId=&size= — proxied, Onshape serving it only to an OAuth caller. */
versionManagerRoutes.get(
    "/workspace-thumbnail",
    requireSignInMiddleware,
    validate("query", thumbnailQuery),
    async (c) => {
        const query = c.req.valid("query");
        const workspace = toWorkspace(query);
        const client = await c.var.getOnshapeApi();

        let bytes: ArrayBuffer;
        try {
            bytes = await getWorkspaceThumbnail(client, workspace, query.size);
        } catch (error) {
            // No picture, or no access to it: the client shows its placeholder.
            if (
                error instanceof OnshapeApiError &&
                (error.status === HttpStatus.NOT_FOUND ||
                    error.status === HttpStatus.FORBIDDEN)
            ) {
                return c.body(null, HttpStatus.NOT_FOUND);
            }
            throw error;
        }

        return new Response(bytes, {
            headers: {
                "Content-Type": "image/png",
                "Cache-Control": WORKSPACE_THUMBNAIL_CACHE
            }
        });
    }
);
