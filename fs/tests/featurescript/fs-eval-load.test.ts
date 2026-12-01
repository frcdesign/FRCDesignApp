// Every FeatureScript in the repo loads in the evaluator, and its top-level constants (lookup tables, bounds, ...)
// resolve, so any of it can be tested with the evaluator: a feature which uses something the evaluator doesn't
// support fails here, rather than when a test is first written for it
import { it } from "vitest";
import { sharedEvaluator } from "../../src/eval/testing.ts";
import { comparePaths, join, relativeTo } from "../../src/util/path.ts";

it("every file loads and its constants evaluate", () => {
    const evaluator = sharedEvaluator();
    const code = evaluator.files.resolve(join(evaluator.config.root, "featurescripts"));
    const files = evaluator.files
        .walk(code, ".fs")
        .filter((path) => !path.slice(path.lastIndexOf("/") + 1).includes(".local."))
        .sort(comparePaths);
    for (const path of files) {
        try {
            const module = evaluator.module(path);
            for (const declaration of module.program.declarations) {
                if (declaration.kind === "ConstDecl") module.resolve(declaration.name);
            }
        } catch (error) {
            throw new Error(`${relativeTo(path, code)}: ${String(error)}`, { cause: error });
        }
    }
});
