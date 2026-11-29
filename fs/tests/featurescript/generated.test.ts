/**
 * Checks of what `fs gen` generates from the TypeScript definitions in featurescripts/ (lookup tables, sketch
 * profiles, and icons): it's checked in up to date, and its profiles are closed.
 */

import { describe, expect, it } from "vitest";
import { loadDefinition, modulePath } from "../../src/cli/definitions.ts";
import { generate, isDefinition } from "../../src/cli/gen.ts";
import { Arc, FitSpline, Line, type Point, type Profile, Sketch, SketchMap } from "../../src/cli/sketches.ts";
import { nodeFiles } from "../../src/util/node-files.ts";
import { comparePaths } from "../../src/util/path.ts";
import { pyRound } from "../../src/util/pyformat.ts";

const CODE = modulePath(new URL("../../../featurescripts", import.meta.url).href);

describe("generated files", () => {
    it("checked in files are up to date", async () => {
        // Also checks generated imports resolve without the sync state, from their annotations
        const results = await generate(nodeFiles, CODE, null);
        expect(results.length).toBeGreaterThan(10);
        for (const result of results) {
            expect(result.changed, `${result.output} is stale; run \`fs gen\``).toBe(false);
        }
    });

    it("checked in profiles are closed", async () => {
        // Every endpoint of a profile meets exactly one other (apart from MAXSpline's legacy stub line)
        const key = (point: Point): string => `${pyRound(point.x, 9)},${pyRound(point.y, 9)}`;
        const sources = nodeFiles.walk(CODE, ".ts").filter(isDefinition).sort(comparePaths);
        for (const source of sources) {
            const contents = ((await loadDefinition(source)).CONTENTS ?? []) as unknown[];
            for (const item of contents) {
                const profiles: Profile[] =
                    item instanceof SketchMap ? [...item.profiles.values()] : item instanceof Sketch ? [item.profile] : [];
                for (const profile of profiles) {
                    const ends = new Map<string, number>();
                    for (const entity of profile.entities) {
                        if (entity instanceof Line || entity instanceof Arc || entity instanceof FitSpline) {
                            for (const point of [entity.start, entity.end]) ends.set(key(point), (ends.get(key(point)) ?? 0) + 1);
                        }
                    }
                    const dangling = profile.entities.filter(
                        (e): e is Line => e instanceof Line && ends.get(key(e.start)) === 1 && ends.get(key(e.end)) === 1
                    );
                    const loose = new Set(dangling.flatMap((e) => [key(e.start), key(e.end)]));
                    const unmatched = [...ends].filter(([point, count]) => count !== 2 && !loose.has(point));
                    const name = (item as Sketch | SketchMap).name;
                    expect(unmatched, `${source} ${name}`).toEqual([]);
                    expect(!dangling.length || name === "MAX_SPLINE", `${source} ${name}`).toBe(true);
                }
            }
        }
    });
});
