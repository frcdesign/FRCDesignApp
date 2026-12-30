import {
    cloudflareTest,
    readD1Migrations
} from "@cloudflare/vitest-pool-workers";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { type Plugin } from "vite";
import { defineConfig } from "vitest/config";
import { alias } from "./vite.config";
import { featureScriptDialogs } from "./scripts/featurescript-dialogs";
import { featureScriptsBundle } from "./scripts/featurescripts-bundle";

// `.env` is for driving the app locally (see docs/RUNNING.md); letting it reach the
// test Worker would make FORCE_SIGNED_IN rewrite what the auth tests assert.
process.env.CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV = "false";

/**
 * Only tests that need bindings pay for a Workers runtime and a migrated D1,
 * which cost far more than the tests themselves; they say so by their name.
 * Everything else runs in Node.
 */
const WORKER_TESTS = "src/backend/**/*.worker.test.ts";

const PHOSPHOR_IMPORT =
    /import\s*\{([^}]*)\}\s*from\s*"@phosphor-icons\/react";?/g;

/**
 * Imports each icon from its own module. The package's index loads all of its
 * icons, which costs over a second in every test file that renders one. Line
 * count is kept, so stack traces still point at the right line.
 */
function phosphorIconPerModule(): Plugin {
    return {
        name: "phosphor-icon-per-module",
        enforce: "pre",
        transform(code, id) {
            if (!/\.tsx?$/.test(id) || id.includes("/node_modules/")) return;
            return code.replace(PHOSPHOR_IMPORT, (whole, names: string) => {
                const imports = names
                    .split(",")
                    .map((name) => name.trim())
                    .filter((name) => name && !name.startsWith("type "))
                    .map((name) => {
                        const icon = /^(\w+)Icon\b/.exec(name)?.[1];
                        const from = icon
                            ? `@phosphor-icons/react/dist/csr/${icon}`
                            : "@phosphor-icons/react";
                        return `import { ${name} } from "${from}";`;
                    });
                return (
                    imports.join(" ") +
                    "\n".repeat(whole.split("\n").length - 1)
                );
            });
        }
    };
}

/**
 * Resolves an import of a file in `public/` by its absolute path (`/part-studio.svg`) to that path, as Vite's build
 * does. Left to Vitest, Windows reads it as `file:///part-studio.svg`, a url with no drive, and fails the file.
 */
function publicAssets(): Plugin {
    const PREFIX = "\0public-asset:";
    return {
        name: "public-assets",
        enforce: "pre",
        resolveId(id) {
            if (/^\/[^/]/.test(id) && existsSync(join("public", id)))
                return PREFIX + id;
        },
        load(id) {
            if (id.startsWith(PREFIX))
                return `export default ${JSON.stringify(id.slice(PREFIX.length))};`;
        }
    };
}

export default defineConfig({
    test: {
        // Tests must pass in any order; a run prints the seed that reproduces it.
        // Shuffling files too nearly doubles a run, so it is left to `--sequence.shuffle.files`.
        sequence: { shuffle: { files: false, tests: true } },
        projects: [
            {
                resolve: { alias },
                plugins: [phosphorIconPerModule(), publicAssets()],
                test: {
                    name: "node",
                    environment: "node",
                    include: ["src/**/*.test.ts", "scripts/**/*.test.ts"],
                    exclude: [WORKER_TESTS]
                }
            },
            {
                // Components, rendered into a DOM the way the app renders them.
                resolve: { alias },
                plugins: [
                    phosphorIconPerModule(),
                    publicAssets(),
                    featureScriptDialogs({ empty: true })
                ],
                test: {
                    name: "dom",
                    environment: "jsdom",
                    include: ["src/frontend/**/*.test.tsx"],
                    setupFiles: ["./src/__test_utils__/dom-setup.ts"]
                }
            },
            {
                // The FeatureScript tooling in fs/, and the FeatureScripts' own tests.
                test: {
                    name: "fs",
                    environment: "node",
                    include: [
                        "fs/tests/**/*.test.ts",
                        "featurescripts/**/*.test.ts"
                    ],
                    testTimeout: 60000
                }
            },
            {
                // The agents' plugin, whose tests build parts as the FeatureScripts' do. Vitest
                // runs projects by name, and this has the longest file, so it goes first.
                resolve: { alias },
                test: {
                    name: "agent-plugin",
                    environment: "node",
                    include: ["skill/**/*.test.ts"],
                    testTimeout: 60000
                }
            },
            {
                // Real, per-test isolated D1/R2/KV bindings from wrangler.jsonc.
                resolve: { alias },
                plugins: [
                    // The branch's would make what's tested depend on its diff, and can outgrow
                    // the test runtime's module messages.
                    featureScriptsBundle({ empty: true }),
                    cloudflareTest(async () => {
                        const migrations = await readD1Migrations("./drizzle");
                        return {
                            wrangler: { configPath: "./wrangler.jsonc" },
                            miniflare: {
                                // Test-only binding consumed by apply-migrations.ts.
                                bindings: {
                                    TEST_MIGRATIONS: migrations,
                                    RENDER_TICKET_SECRET:
                                        "test-render-ticket-secret",
                                    RELEASE_TOKEN: "test-release-token"
                                },
                                // Bound in Previews alone, which wrangler.jsonc doesn't declare.
                                r2Buckets: ["STAGING_BLOB", "STAGING_PARTS"]
                            }
                        };
                    })
                ],
                test: {
                    name: "backend",
                    include: [WORKER_TESTS],
                    // One runtime per worker rather than per file, which costs seconds
                    // a file; the setup file gives each file empty storage instead.
                    isolate: false,
                    setupFiles: ["./src/__test_utils__/apply-migrations.ts"]
                }
            }
        ]
    }
});
