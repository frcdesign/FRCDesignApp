import type { EditorCalls, EditorReply, EditorRequest } from "./protocol";

/** A part can't be made as it was set. */
export class RefusedError extends Error {
    constructor(message: string) {
        super(message);
        this.name = "RefusedError";
        Object.setPrototypeOf(this, new.target.prototype);
    }
}

interface Waiting {
    resolve: (answer: unknown) => void;
    reject: (error: Error) => void;
}

/** One worker, asked by calling what it can do. */
export class EditorClient {
    private readonly worker = new Worker(
        new URL("./editor-worker.ts", import.meta.url),
        { type: "module" }
    );
    private readonly waiting = new Map<number, Waiting>();
    private nextId = 0;
    /** Broken, so that whoever uses it has to start another. */
    isBroken = false;

    constructor() {
        this.worker.onmessage = ({ data }: MessageEvent<EditorReply>) => {
            const waiting = this.waiting.get(data.id);
            this.waiting.delete(data.id);
            if ("answer" in data) {
                waiting?.resolve(data.answer);
                return;
            }
            if (data.isTheirs) {
                waiting?.reject(new RefusedError(data.error));
                return;
            }
            const error = new Error(data.error);
            error.stack = data.stack ?? error.stack;
            waiting?.reject(error);
            // A crash can leave brepkit's memory unusable
            this.stop(error);
        };
        this.worker.onerror = ({ message }) =>
            this.stop(new Error(message || "The robot editor failed to start"));
    }

    ask<Call extends keyof EditorCalls>(
        call: Call,
        ...given: Parameters<EditorCalls[Call]>
    ): Promise<ReturnType<EditorCalls[Call]>> {
        const id = this.nextId++;
        return new Promise((resolve, reject) => {
            this.waiting.set(id, {
                resolve: resolve as Waiting["resolve"],
                reject
            });
            this.worker.postMessage({
                id,
                call,
                given
            } satisfies EditorRequest);
        });
    }

    stop(error = new Error("The robot editor was closed")): void {
        this.isBroken = true;
        this.worker.terminate();
        for (const { reject } of this.waiting.values()) reject(error);
        this.waiting.clear();
    }
}
