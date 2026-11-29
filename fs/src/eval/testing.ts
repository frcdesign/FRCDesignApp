/**
 * Runs FeatureScript tests: each exported function named `test...` (taking no arguments) in a `*_test.fs` file is a
 * test, which fails if it throws (see `fs/tests/featurescript/testing.fs` for what to throw with).
 * `fs/tests/featurescript/featurescript.test.ts` runs them with Vitest.
 */

import { nodeFiles } from "../util/node-files.ts";
import { Evaluator } from "./index.ts";
import { MISSING, type Module } from "./interpreter.ts";
import type { Value } from "./values.ts";

let evaluator: Evaluator | undefined;

/** One evaluator for every test, so std's loaded once. */
export function sharedEvaluator(): Evaluator {
    evaluator ??= new Evaluator(nodeFiles, process.cwd());
    return evaluator;
}

export interface FeatureScriptTest {
    name: string;
    /** Its line, from 1. */
    line: number;
}

/** A test file's tests: its exported, parameterless functions named `test...`, in order. */
export function featureScriptTests(module: Module): FeatureScriptTest[] {
    const tests: FeatureScriptTest[] = [];
    for (const decl of module.program.declarations) {
        if (
            decl.kind === "FunctionDecl" &&
            decl.functionKind === "function" &&
            decl.exported &&
            decl.name.startsWith("test") &&
            !decl.params.length
        ) {
            tests.push({ name: decl.name, line: decl.at[1] });
        }
    }
    return tests;
}

export function interpreterFunction(module: Module, name: string): Value {
    const fn = module.resolve(name);
    if (fn === MISSING) throw new Error(`No function ${name}`);
    return fn as Value;
}

/** Runs a test; it throws (an `FSError`, usually) if it fails. */
export function runFeatureScriptTest(module: Module, name: string): void {
    module.interpreter.call(interpreterFunction(module, name), []);
}
