import {
    WorkflowEntrypoint,
    type WorkflowEvent,
    type WorkflowStep
} from "cloudflare:workers";
import { NonRetryableError } from "cloudflare:workflows";
import type { AppBindings } from "../../lib/context";
import type { OnshapeApi } from "../../lib/onshape/client";
import { getOnshapeApiFromSessionId } from "../auth/request-auth";
import {
    createVersion,
    getVersions
} from "../../lib/onshape/endpoints/versions";
import { ONSHAPE_STEP_RETRIES } from "../load/steps";
import {
    emptyJobResult,
    isSameWorkspace,
    nextVersionName,
    VersionJobKind,
    VersionJobState,
    VersionTaskAction,
    VersionTaskState,
    type PullScopeKind,
    type PushScopeKind,
    type VersionJobDocument,
    type VersionJobResult,
    type VersionJobStatus,
    type VersionTask,
    type WorkspacePath
} from "./contract";
import {
    updateOutdatedReferences,
    type ReferenceUpdateOptions
} from "./references";
import { describeRunFailure, describeStepFailure } from "./failures";
import { isTransient } from "../../lib/onshape/failures";
import { reportJob } from "./jobs";
import { planTasks } from "./tasks";
import { trackVersionRun } from "../analytics/tracking";
import { forgetChanges } from "./workspace-cache";
import { countWorkflow, failFastOnLongLimits } from "../../lib/workflow-steps";

interface JobParamsBase {
    /** Whose Onshape session the run borrows; see the load workflow. */
    sessionId: string;
    /** Who started it, for the record the run writes when it finishes. */
    userId: string;
    /** The workspace the run was started from, which its status is keyed by. */
    workspace: WorkspacePath;
    /** How it was aimed, which only the record it writes reads back. */
    scope: PushScopeKind | PullScopeKind;
    /** Moves references onto versions that exist, cutting none. */
    updateOnly: boolean;
    targets: VersionJobDocument[];
    /** Every document the run touches, by `workspaceKey`. */
    documentNames: Record<string, string>;
    /** Absent for a quick run, which names each version as Onshape would. */
    name?: string;
    description: string;
}

export interface PushJobParams extends JobParamsBase {
    kind: VersionJobKind.PUSH;
    /** The workspaces to update, in the order they have to run; see `pushOrder`. */
    steps: WorkspacePath[];
    /** Versions each of them too, which the ones past it need to reference. */
    recursive: boolean;
    /** Steps nothing later in the run references, which a recursive push leaves un-versioned. */
    leaves?: WorkspacePath[];
}

export interface PullJobParams extends JobParamsBase {
    kind: VersionJobKind.PULL;
    /**
     * The parents to version, in the order they have to run (see `pullOrder`);
     * absent for every out-of-date reference.
     */
    sources?: WorkspacePath[];
    /**
     * Sources a recursive pull moves onto the versions cut before them, before
     * versioning them in turn.
     */
    referencing?: WorkspacePath[];
}

export type VersionJobParams = PushJobParams | PullJobParams;

/** Runs one Onshape call as its own retried step of the task. */
type StepRunner = <T extends Rpc.Serializable<T>>(
    name: string,
    callback: (client: OnshapeApi) => Promise<T>
) => Promise<T>;

/** One run, shared by the steps that report on it. */
interface RunContext {
    env: AppBindings;
    params: VersionJobParams;
    step: WorkflowStep;
    startedAt: number;
    tasks: VersionTask[];
    result: VersionJobResult;
    status: (state: VersionJobState) => VersionJobStatus;
}

/**
 * How far before the run's own start a version it finds may have been cut, for
 * Onshape's clock running behind ours.
 */
const CLOCK_SLACK_MS = 60 * 1000;

/**
 * Runs a push or a pull: the tasks `planTasks` lays out, in order. A task that
 * fails is recorded and passed; only what needed it is skipped.
 */
export class VersionManagerWorkflow extends WorkflowEntrypoint<
    AppBindings,
    VersionJobParams
> {
    run(
        event: WorkflowEvent<VersionJobParams>,
        step: WorkflowStep
    ): Promise<VersionJobResult> {
        return countWorkflow(
            this.env,
            "version-manager",
            "version-manager",
            step,
            (counted) => this.runJob(event, counted)
        );
    }

    private async runJob(
        event: WorkflowEvent<VersionJobParams>,
        step: WorkflowStep
    ): Promise<VersionJobResult> {
        const params = event.payload;
        // Both moved on as the steps come back, which a replay does again from
        // their saved results: a run that stops can then say what it had done.
        const result = emptyJobResult();
        const tasks = planTasks(params);
        const ctx: RunContext = {
            env: this.env,
            params,
            step: failFastOnLongLimits(step),
            startedAt: event.timestamp.getTime(),
            tasks,
            result,
            status: (state) => ({
                state,
                jobId: event.instanceId,
                kind: params.kind,
                updateOnly: params.updateOnly,
                targets: params.targets,
                tasks,
                result
            })
        };

        let error: unknown;
        try {
            await runTasks(ctx);
        } catch (thrown) {
            error = thrown;
        }
        const final: VersionJobStatus = {
            ...ctx.status(
                error ? VersionJobState.FAILED : VersionJobState.COMPLETE
            ),
            ...(error ? { error: describeRunFailure(error) } : {})
        };
        await step.do("finish-job", () =>
            reportJob(this.env, params.workspace, {
                ...final,
                finishedAt: Date.now()
            })
        );
        await step.do("record-run", () =>
            trackVersionRun(this.env, {
                userId: params.userId,
                documentId: params.workspace.documentId,
                kind: params.kind,
                scope: params.scope,
                status: final
            }).catch((trackError: unknown) =>
                console.error("Failed to record a version run", trackError)
            )
        );
        if (error) {
            throw error;
        }
        return result;
    }
}

async function runTasks(ctx: RunContext): Promise<void> {
    // Every version this run has cut, by document, which is what the
    // references after it are moved onto. The route refuses a run that
    // would version one document twice.
    const pinned: Record<string, string> = {};

    for (const [index, task] of ctx.tasks.entries()) {
        if (task.action === VersionTaskAction.VERSION) {
            if (needsFailedUpdate(ctx, task)) {
                task.state = VersionTaskState.SKIPPED;
                continue;
            }
            const versionId = await cutVersion(ctx, index);
            if (versionId) {
                pinned[task.workspace.documentId] = versionId;
            }
            continue;
        }
        const options = referenceOptions(ctx.params, pinned);
        if (!options) {
            task.state = VersionTaskState.SKIPPED;
            continue;
        }
        await moveReferences(ctx, index, options);
    }
}

/**
 * Whether this version would hold references that failed to move: a
 * recursive push versions a workspace only once they have.
 */
function needsFailedUpdate(ctx: RunContext, task: VersionTask): boolean {
    const update = ctx.tasks.find(
        (each) =>
            each.action === VersionTaskAction.REFERENCES &&
            isSameWorkspace(each.workspace, task.workspace)
    );
    return update !== undefined && update.state !== VersionTaskState.DONE;
}

/** Which references to move, or undefined when there is nothing to move onto. */
function referenceOptions(
    params: VersionJobParams,
    pinned: Record<string, string>
): ReferenceUpdateOptions | undefined {
    if (params.kind === VersionJobKind.PULL && !params.sources) {
        return {};
    }
    if (params.updateOnly) {
        // Onto each document's newest version, which is what Onshape
        // reports a reference out of date against.
        return {
            onlyDocumentIds:
                params.kind === VersionJobKind.PUSH
                    ? [params.workspace.documentId]
                    : (params.sources ?? []).map((each) => each.documentId)
        };
    }
    const documentIds = Object.keys(pinned);
    return documentIds.length > 0
        ? { onlyDocumentIds: documentIds, pinnedVersions: { ...pinned } }
        : undefined;
}

/**
 * Runs one task: reports it started, then does its work, one retried step
 * per Onshape call. Only a failure that could go differently is retried;
 * any other leaves at once in our own words, and is recorded against the
 * task. Undefined when the task failed.
 */
async function runTask<T>(
    ctx: RunContext,
    index: number,
    work: (run: StepRunner) => Promise<T>
): Promise<T | undefined> {
    const task = ctx.tasks[index];
    task.state = VersionTaskState.RUNNING;
    await ctx.step.do(`report-${index}`, () =>
        reportJob(
            ctx.env,
            ctx.params.workspace,
            ctx.status(VersionJobState.RUNNING)
        )
    );

    const run: StepRunner = (name, callback) =>
        ctx.step.do(
            `${name}-${index}`,
            { retries: ONSHAPE_STEP_RETRIES },
            async () => {
                try {
                    return await callback(
                        await getOnshapeApiFromSessionId(
                            ctx.env.KV,
                            ctx.params.sessionId
                        )
                    );
                } catch (error) {
                    if (isTransient(error)) {
                        throw error;
                    }
                    throw new NonRetryableError(
                        describeStepFailure(error, task.action)
                    );
                }
            }
        );

    let value: T | undefined;
    try {
        value = await work(run);
        task.state = VersionTaskState.DONE;
    } catch (error) {
        task.state = VersionTaskState.FAILED;
        task.reason = describeRunFailure(error);
    }
    // Even a failed task can have moved some references.
    await ctx.step.do(`forget-changes-${index}`, () =>
        forgetChanges(ctx.env.KV, task.workspace)
    );
    return value;
}

/**
 * A new version of the task's workspace, under the name given or the one
 * Onshape's own dialog would offer, numbered from that document's history.
 */
async function cutVersion(
    ctx: RunContext,
    index: number
): Promise<string | undefined> {
    const { workspace } = ctx.tasks[index];
    const { name, description } = ctx.params;
    const versionId = await runTask(ctx, index, async (run) => {
        // Its own step, so a retried create looks for the same name.
        const versionName =
            name ??
            (await run("name", async (client) =>
                nextVersionName(
                    (await getVersions(client, workspace)).map(
                        (each) => each.name
                    )
                )
            ));
        return run("version", async (client) => {
            // One an earlier attempt cut before its answer was lost.
            const cut = (await getVersions(client, workspace)).find(
                (each) =>
                    each.name === versionName &&
                    Date.parse(each.createdAt) >= ctx.startedAt - CLOCK_SLACK_MS
            );
            return (
                cut ??
                (await createVersion(
                    client,
                    workspace,
                    versionName,
                    description
                ))
            ).id;
        });
    });
    if (versionId !== undefined) {
        ctx.result.createdVersions++;
    }
    return versionId;
}

async function moveReferences(
    ctx: RunContext,
    index: number,
    options: ReferenceUpdateOptions
): Promise<void> {
    const task = ctx.tasks[index];
    const outcome = await runTask(ctx, index, (run) =>
        run("references", (client) =>
            updateOutdatedReferences(client, task.workspace, options)
        )
    );
    if (!outcome) {
        return;
    }
    task.updatedElements = outcome.updatedElements;
    ctx.result.updatedElements += outcome.updatedElements;
}
