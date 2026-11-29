// Runs the FeatureScript tests (`*_test.fs`) beside this file with the evaluator: one test per test function
import { fileURLToPath } from "node:url";
import { describe, it } from "vitest";
import { FSError } from "../../src/eval/index.ts";
import { featureScriptTests, runFeatureScriptTest, sharedEvaluator } from "../../src/eval/testing.ts";
import { nodeFiles } from "../../src/util/node-files.ts";
import { basename, dirname } from "../../src/util/path.ts";

const here = dirname(nodeFiles.resolve(fileURLToPath(import.meta.url)));

for (const path of nodeFiles.walk(here, "_test.fs").sort()) {
    describe(basename(path), () => {
        let module;
        try {
            module = sharedEvaluator().module(path);
        } catch (caught) {
            it("loads", () => {
                throw caught;
            });
            return;
        }
        const loaded = module;
        for (const test of featureScriptTests(loaded)) {
            it(test.name, () => {
                try {
                    runFeatureScriptTest(loaded, test.name);
                } catch (caught) {
                    if (caught instanceof FSError) throw new Error(`${test.name} failed: ${String(caught)}`);
                    throw caught;
                }
            });
        }
    });
}
