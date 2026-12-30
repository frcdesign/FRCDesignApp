import { Script } from "node:vm";
import { expect, it } from "vitest";
import { CATEGORIES } from "../src/backend/features/featurescripts/categories.ts";
import { dialogRenderer, releasedFeatures } from "./featurescript-dialogs.ts";

const root = process.cwd();

it("draws the dialog of every feature the tab lists", async () => {
    const types = CATEGORIES.flatMap(({ featureTypes }) => featureTypes);
    expect([...releasedFeatures(root).keys()]).toEqual(
        expect.arrayContaining([...types])
    );
    const render = await dialogRenderer(root);
    for (const type of types) {
        const page = render(type);
        // What the app replaces for its own color scheme
        expect(page.split("data-os-theme='light'")).toHaveLength(2);
        expect(page).not.toContain("data-tip-hints");
        for (const [, script] of page.matchAll(/<script>(.*?)<\/script>/gs)) {
            // Compiled, not run
            expect(() => new Script(script)).not.toThrow();
        }
    }
}, 60_000);
