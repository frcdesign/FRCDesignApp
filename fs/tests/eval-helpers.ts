// Helpers for the evaluator's tests
import { expect } from "vitest";
import { FSError } from "../src/eval/index.ts";

export interface Tolerance {
    abs?: number;
    rel?: number;
}

/** Whether `actual` is within tolerance of `expected`, as pytest.approx has it (numbers, or arrays of them). */
export function isApprox(actual: unknown, expected: unknown, tolerance: Tolerance = {}): boolean {
    if (Array.isArray(expected)) {
        return (
            Array.isArray(actual) &&
            actual.length === expected.length &&
            expected.every((item, i) => isApprox(actual[i], item, tolerance))
        );
    }
    if (typeof expected !== "number" || typeof actual !== "number") return actual === expected;
    if (actual === expected) return true;
    if (!Number.isFinite(expected) || !Number.isFinite(actual)) return false;
    const absolute = tolerance.abs ?? 1e-12;
    const allowed =
        tolerance.rel === undefined && tolerance.abs !== undefined
            ? absolute
            : Math.max((tolerance.rel ?? 1e-6) * Math.abs(expected), absolute);
    return Math.abs(actual - expected) <= allowed;
}

export function expectApprox(actual: unknown, expected: unknown, tolerance: Tolerance = {}, message?: string): void {
    if (!isApprox(actual, expected, tolerance)) {
        expect.fail(`${message ? message + ": " : ""}${JSON.stringify(actual)} != approx ${JSON.stringify(expected)}`);
    }
}

/** Expects `run` to throw an FSError whose text (with its trace, as Python's `str()`) matches `pattern`. */
export function expectFSError(run: () => unknown, pattern: RegExp | string): void {
    let caught: unknown;
    try {
        run();
    } catch (error) {
        caught = error;
    }
    if (!(caught instanceof FSError)) {
        expect.fail(`Expected an FSError matching ${String(pattern)}, but ${caught === undefined ? "nothing was thrown" : String(caught)}`);
    }
    const text = String(caught);
    const matches = typeof pattern === "string" ? new RegExp(pattern).test(text) : pattern.test(text);
    if (!matches) expect.fail(`FSError ${JSON.stringify(text)} doesn't match ${String(pattern)}`);
}
