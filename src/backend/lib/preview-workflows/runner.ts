/**
 * The Durable Object a Preview runs each Workflow instance in, one object per
 * instance, and the binding that stands in for a Workflow's. See `engine.ts`.
 */
import { DurableObject } from "cloudflare:workers";
import type { AppBindings } from "../context";
import { queueEvent, type RunStore, runOnce } from "./engine";
import { PREVIEW_WORKFLOWS, type PreviewWorkflowName } from "./workflows";

type Status = InstanceStatus["status"];

interface Meta {
    workflow: PreviewWorkflowName;
    id: string;
    params: unknown;
    createdAt: number;
    status: Status;
    output?: unknown;
    error?: { name: string; message: string };
}

const META_KEY = "meta";

export class PreviewWorkflowRunner extends DurableObject<AppBindings> {
    private store(): RunStore {
        return {
            get: (key) => this.ctx.storage.get(key),
            put: (key, value) => this.ctx.storage.put(key, value)
        };
    }

    private meta(): Promise<Meta | undefined> {
        return this.ctx.storage.get<Meta>(META_KEY);
    }

    async start(
        workflow: PreviewWorkflowName,
        id: string,
        params: unknown
    ): Promise<void> {
        if (await this.meta()) {
            throw new Error(`instance.already_exists: ${id}`);
        }
        await this.ctx.storage.put(META_KEY, {
            workflow,
            id,
            params,
            createdAt: Date.now(),
            status: "queued"
        } satisfies Meta);
        await this.ctx.storage.setAlarm(Date.now());
    }

    async exists(): Promise<boolean> {
        return (await this.meta()) !== undefined;
    }

    async status(): Promise<InstanceStatus> {
        const meta = await this.meta();
        if (!meta) return { status: "unknown" };
        return {
            status: meta.status,
            output: meta.output,
            error: meta.error
        };
    }

    async terminate(): Promise<void> {
        await this.setStatus("terminated");
        await this.ctx.storage.deleteAlarm();
    }

    async pause(): Promise<void> {
        await this.setStatus("paused");
        await this.ctx.storage.deleteAlarm();
    }

    async resume(): Promise<void> {
        const meta = await this.meta();
        if (meta?.status !== "paused") return;
        await this.setStatus("queued");
        await this.ctx.storage.setAlarm(Date.now());
    }

    async restart(): Promise<void> {
        const meta = await this.meta();
        if (!meta) return;
        await this.ctx.storage.deleteAll();
        await this.ctx.storage.put(META_KEY, {
            ...meta,
            status: "queued",
            output: undefined,
            error: undefined
        } satisfies Meta);
        await this.ctx.storage.setAlarm(Date.now());
    }

    async sendEvent(event: { type: string; payload: unknown }): Promise<void> {
        await queueEvent(this.store(), event);
        const meta = await this.meta();
        if (meta?.status === "waiting") {
            await this.ctx.storage.setAlarm(Date.now());
        }
    }

    private async setStatus(status: Status): Promise<void> {
        const meta = await this.meta();
        if (meta) await this.ctx.storage.put(META_KEY, { ...meta, status });
    }

    override async alarm(): Promise<void> {
        const meta = await this.meta();
        if (!meta || !["queued", "running", "waiting"].includes(meta.status)) {
            return;
        }
        await this.setStatus("running");
        const Workflow = PREVIEW_WORKFLOWS[meta.workflow];
        const env = withPreviewWorkflows(this.env);
        // A WorkflowEntrypoint reads only `env` of what it's constructed with.
        const instance = new Workflow(
            this.ctx as unknown as ExecutionContext,
            env
        );
        const event = {
            payload: meta.params,
            timestamp: new Date(meta.createdAt),
            instanceId: meta.id
        };
        const outcome = await runOnce(
            (e, step) =>
                (instance.run as (e: unknown, s: unknown) => Promise<unknown>)(
                    e,
                    step
                ),
            event,
            this.store()
        );
        const current = await this.meta();
        if (current?.status !== "running") return;
        switch (outcome.kind) {
            case "complete":
                await this.ctx.storage.put(META_KEY, {
                    ...current,
                    status: "complete",
                    output: outcome.output
                } satisfies Meta);
                return;
            case "errored":
                await this.ctx.storage.put(META_KEY, {
                    ...current,
                    status: "errored",
                    error: outcome.error
                } satisfies Meta);
                return;
            case "suspended":
                await this.setStatus(outcome.waiting ? "waiting" : "running");
                await this.ctx.storage.setAlarm(outcome.wakeAt);
                return;
        }
    }
}

function instanceStub(
    namespace: DurableObjectNamespace<PreviewWorkflowRunner>,
    workflow: PreviewWorkflowName,
    id: string
) {
    return namespace.get(namespace.idFromName(`${workflow}:${id}`));
}

/** A Workflow binding whose instances run in `PreviewWorkflowRunner`. */
export function previewWorkflowBinding<P>(
    namespace: DurableObjectNamespace<PreviewWorkflowRunner>,
    workflow: PreviewWorkflowName
): Workflow<P> {
    const handle = (id: string): WorkflowInstance => {
        const stub = instanceStub(namespace, workflow, id);
        return {
            id,
            pause: () => stub.pause(),
            resume: () => stub.resume(),
            terminate: () => stub.terminate(),
            restart: () => stub.restart(),
            status: () => stub.status(),
            sendEvent: (event: { type: string; payload: unknown }) =>
                stub.sendEvent(event)
        } as unknown as WorkflowInstance;
    };
    const create = async (
        options?: WorkflowInstanceCreateOptions<P>
    ): Promise<WorkflowInstance> => {
        const id = options?.id ?? crypto.randomUUID();
        await instanceStub(namespace, workflow, id).start(
            workflow,
            id,
            options?.params
        );
        return handle(id);
    };
    return {
        create,
        createBatch: (batch: WorkflowInstanceCreateOptions<P>[]) =>
            Promise.all(batch.map(create)),
        get: async (id: string) => {
            if (!(await instanceStub(namespace, workflow, id).exists())) {
                throw new Error("instance.not_found");
            }
            return handle(id);
        }
    } as unknown as Workflow<P>;
}

/**
 * The bindings with each Workflow's run in a Durable Object, in a Preview;
 * as they are anywhere else.
 */
export function withPreviewWorkflows(env: AppBindings): AppBindings {
    const runner = env.PREVIEW_WORKFLOW_RUNNER;
    if (env.ENVIRONMENT !== "preview" || runner === undefined) return env;
    return {
        ...env,
        RELOAD_LIBRARY_WORKFLOW: previewWorkflowBinding(
            runner,
            "reload-library"
        ),
        RENDER_THUMBNAIL_WORKFLOW: previewWorkflowBinding(
            runner,
            "render-thumbnail"
        ),
        VERSION_MANAGER_WORKFLOW: previewWorkflowBinding(
            runner,
            "version-manager"
        ),
        AUTO_ASSEMBLY_WORKFLOW: previewWorkflowBinding(runner, "auto-assembly"),
        LOAD_FEATURESCRIPTS_WORKFLOW: previewWorkflowBinding(
            runner,
            "load-featurescripts"
        ),
        PUSH_BRANCH_WORKFLOW: previewWorkflowBinding(runner, "push-branch")
    };
}
