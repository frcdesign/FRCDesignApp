import type { MessagePort, Worker } from "node:worker_threads";
import { PartsError } from "../library.ts";
import { check } from "./checks.ts";
import type { Loader } from "./load.ts";
import type { Report } from "./report.ts";

type Answer = { report: Report } | { error: string; isTheirs: boolean };

interface Waiting {
    promise: Promise<Report>;
    resolve: (report: Report) => void;
    reject: (error: Error) => void;
}

/** Checks the assembly at each path it's sent, in a thread of its own. */
export function answerChecks(loader: Loader, port: MessagePort): void {
    port.on("message", (path: string) => {
        let answer: Answer;
        try {
            answer = { report: check(loader.load(path)) };
        } catch (error) {
            const { message } = error as Error;
            answer = { error: message, isTheirs: error instanceof PartsError };
        }
        port.postMessage(answer);
    });
}

/** Has a thread running `answerChecks` check assemblies, one at a time. */
export function checkIn(worker: Worker): (path: string) => Promise<Report> {
    let running: Waiting | undefined;
    /** By path, so that saves made during a check lead to one more, not one each. */
    const waiting = new Map<string, Waiting>();
    const next = () => {
        const [first] = waiting;
        if (running || !first) return;
        const [path, wait] = first;
        waiting.delete(path);
        running = wait;
        worker.postMessage(path);
    };
    worker.on("message", (answer: Answer) => {
        if ("report" in answer) running?.resolve(answer.report);
        else {
            const { error, isTheirs } = answer;
            running?.reject(
                isTheirs ? new PartsError(error) : new Error(error)
            );
        }
        running = undefined;
        next();
    });
    worker.on("error", (error: Error) => {
        for (const each of [running, ...waiting.values()]) each?.reject(error);
        running = undefined;
        waiting.clear();
    });
    return (path) => {
        const known = waiting.get(path);
        if (known) return known.promise;
        const wait = Promise.withResolvers<Report>();
        waiting.set(path, wait);
        next();
        return wait.promise;
    };
}
