/**
 * Every sprocket a kind lists (featurescripts/sprockets/lib/kinds.ts), built offline: one part, its part number and
 * published weight, its STEP file's width where it's turned, and its STEP file's volume to its kind's tolerance.
 * OpenCascade's heap doesn't last through every sprocket in one process, so each file tests a few kinds.
 */

import fs from "node:fs";
import { beforeAll, expect, it } from "vitest";
import { loadConfig, type Config } from "../../src/cli/config.ts";
import { build, configuration, partSetStudios, type StudioRef } from "../../src/cli/render.ts";
import { KINDS, kindOf } from "../../../featurescripts/sprockets/lib/kinds.ts";
import { sprocketEnds } from "../../../featurescripts/sprockets/lib/turned.ts";
import { COLUMNS, publishedMass, SPROCKETS, type MeasuredSprocket } from "../../../featurescripts/sprockets/sprocketTables.ts";
import { shapeBounds, toPlain, volumeProperties } from "../../src/eval/geometry.ts";
import { loadGeometryKernel } from "../../src/eval/geometry-node.ts";
import { Evaluator } from "../../src/eval/index.ts";
import { nodeFiles } from "../../src/util/node-files.ts";
import { join } from "../../src/util/path.ts";

/** REV's #35 billets, which take longest to build, so they have a file of their own. */
export const isRev35Billet = (part: string): boolean => part.startsWith("REV-21-37") && kindOf(part)?.id === "billet";

/** Tests the sprockets of the kinds `ids`, or those of them `only` picks. */
export function testSprocketKinds(ids: readonly string[], only: (part: string) => boolean = () => true): void {
    let config: Config;
    let evaluator: Evaluator;
    let ref: StudioRef;
    let measured: Record<string, MeasuredSprocket>;

    beforeAll(async () => {
        config = loadConfig(nodeFiles, process.cwd());
        await loadGeometryKernel();
        evaluator = new Evaluator(nodeFiles, config.root, { geometry: true });
        ref = (await partSetStudios(config, "sprockets")).find((each) => each.studio.name === "sprocket")!;
        // What sprocketTables.ts's `measureLayers` and `measure` read of the vendors' STEP files, in inches
        const read = (file: string) => (JSON.parse(fs.readFileSync(join(config.codeDir, "sprockets", "vendor", file), "utf8")) as { parts: Record<string, MeasuredSprocket> }).parts;
        measured = { ...read("wcp-sprockets.json"), ...read("measured-sprockets.json") };
    }, 60_000);

    const kinds = ids.map((id) => KINDS.find((kind) => kind.id === id)!);
    it.each(kinds.flatMap((kind) => kind.parts.filter(only).map((part) => [kind.id, part, kind.tolerance] as const)))(
        "%s sprocket %s is one part, at its published weight, its model's width and volume",
        (_kind, part, tolerance) => {
            const [key, sprocket] = SPROCKETS.items().find(([, each]) => each.sku === part)!;
            const built = build(evaluator, ref, configuration(ref.studio, Object.fromEntries(COLUMNS.map((column, i) => [column, key[i]!]))));
            expect(built.parts()).toHaveLength(1);
            const property = (name: string): unknown => {
                const value = built.parts()[0]!.properties.get(name);
                return value === undefined ? undefined : toPlain(value);
            };
            expect(property("PART_NUMBER")).toBe(part);
            const published = publishedMass(sprocket);
            if (published === undefined) expect(property("MASS_OVERRIDE")).toBeUndefined();
            else expect(property("MASS_OVERRIDE")).toBeCloseTo(published, 6);
            const model = measured[part]!;
            if (model.layers) {
                const [lo, hi] = shapeBounds(built.parts().map((body) => body.shape!));
                const [bottom, top] = sprocketEnds(model);
                expect(Math.abs((hi[2] - lo[2]) / 0.0254 - (top - bottom))).toBeLessThan(0.002);
            }
            expect(Math.abs(volumeProperties(built.parts()[0]!.shape!).volume / 0.0254 ** 3 / model.volume - 1)).toBeLessThan(tolerance);
        },
        120_000
    );
}
