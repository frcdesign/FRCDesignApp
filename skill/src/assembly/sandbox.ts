import variant from "@jitl/quickjs-singlefile-mjs-release-sync";
import {
    newQuickJSWASMModuleFromVariant,
    type QuickJSContext,
    type QuickJSHandle,
    type QuickJSWASMModule
} from "quickjs-emscripten-core";

/** How long a script can take, in milliseconds: by itself, and with what it asks for. */
const OWN_MS = 10_000;
const WHOLE_MS = 120_000;
const MOST_MEMORY = 128 << 20;
/** More than this overflows Node's own stack before QuickJS sees it. */
const MOST_STACK = 128 << 10;

/** What a script got wrong, and where in it. */
export class ScriptError extends Error {
    constructor(
        message: string,
        readonly line?: number
    ) {
        super(message);
    }
}

let engine: QuickJSWASMModule | undefined;

/** Has to end before anything runs in the sandbox, which can't wait for it. */
export async function loadSandbox(): Promise<void> {
    engine ??= await newQuickJSWASMModuleFromVariant(variant);
}

interface Run {
    /** What errors call it. */
    path: string;
    /** A module, which `code` reads as `module`. */
    source: string;
    /** Run once it's loaded. Its value is a string, and is the answer. */
    code: string;
    /** Strings `code` can read, by name. */
    given?: Record<string, string>;
    /** Answers `askHost(name, args)`, both in JSON. */
    ask?: (name: string, args: unknown[]) => unknown;
}

/**
 * Runs JavaScript with nothing of this computer to reach: no files, network, or Node. All it can do is compute, and ask
 * what `ask` answers.
 */
export function runInSandbox(run: Run): string {
    if (!engine) throw new Error("loadSandbox has to end first");
    const runtime = engine.newRuntime();
    runtime.setMemoryLimit(MOST_MEMORY);
    runtime.setMaxStackSize(MOST_STACK);
    const began = performance.now();
    let asking = 0;
    runtime.setInterruptHandler(() => {
        const whole = performance.now() - began;
        return whole > WHOLE_MS || whole - asking > OWN_MS;
    });
    const vm = runtime.newContext();
    try {
        const answer = evaluate(vm, run, (ms) => (asking += ms));
        vm.dispose();
        runtime.dispose();
        return answer;
    } catch (error) {
        // One that ran out of memory breaks its engine when it's disposed of, so it's left, and the next gets another
        void newQuickJSWASMModuleFromVariant(variant).then(
            (fresh) => (engine = fresh)
        );
        if (error instanceof ScriptError) throw error;
        // What a script does to the engine itself is thrown by WebAssembly
        throw new ScriptError(
            `It broke the sandbox: ${(error as Error).message}`
        );
    }
}

function evaluate(
    vm: QuickJSContext,
    { path, source, code, given = {}, ask }: Run,
    onAsked: (ms: number) => void
): string {
    const give = (name: string, value: QuickJSHandle) => {
        vm.setProp(vm.global, name, value);
        value.dispose();
    };
    for (const [name, value] of Object.entries(given)) {
        give(name, vm.newString(value));
    }
    if (ask) {
        const host = vm.newFunction("askHost", (name, args) => {
            const began = performance.now();
            let said: object;
            try {
                const asked = JSON.parse(vm.getString(args)) as unknown[];
                said = { answer: ask(vm.getString(name), asked) };
            } catch (error) {
                said = { error: (error as Error).message };
            }
            const answer = vm.newString(JSON.stringify(said));
            onAsked(performance.now() - began);
            return answer;
        });
        give("askHost", host);
    }
    const unwrap = (result: ReturnType<typeof vm.evalCode>) => {
        if (!result.error) return result.value;
        const error = vm.dump(result.error) as unknown;
        result.error.dispose();
        throw scriptError(error, path);
    };
    give("module", unwrap(vm.evalCode(source, path, { type: "module" })));
    const value = unwrap(vm.evalCode(code, "setup"));
    const answer = vm.getString(value);
    value.dispose();
    return answer;
}

function scriptError(error: unknown, path: string): ScriptError {
    if (typeof error !== "object" || error === null) {
        return new ScriptError(`It threw ${String(error)}`);
    }
    const { name, message, stack } = error as Partial<Error>;
    if (message === "interrupted") {
        return new ScriptError("It took too long, so it was stopped");
    }
    const frame = stack
        ?.split("\n")
        .find((each) => each.includes(`${path}:`))
        ?.split(`${path}:`)[1];
    const line = parseInt(frame ?? "", 10);
    return new ScriptError(
        `${name}: ${message}`,
        Number.isNaN(line) ? undefined : line
    );
}
