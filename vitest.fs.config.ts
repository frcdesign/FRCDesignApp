import { defineConfig } from "vitest/config";

/**
 * The FeatureScript tooling in fs/, and the FeatureScripts' own tests. They read nothing of the app, so CI runs them by
 * this file alone with the app taken away, and only for a change to what they do read; see checks.yml.
 */
export default defineConfig({
    test: {
        name: "fs",
        environment: "node",
        include: ["fs/tests/**/*.test.ts", "featurescripts/**/*.test.ts"],
        testTimeout: 60000,
        // As vitest.config.ts says
        sequence: { shuffle: { files: false, tests: true } }
    }
});
