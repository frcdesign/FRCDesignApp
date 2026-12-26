/**
 * A feature's example in code: the scene in `<feature>.example.local.fs` beside its Feature Studio, which the feature is
 * run on offline (run-feature.ts) and drawn, for FRCDesignApp to show. A feature with one needs no example Part Studio
 * in the frontend. See docs/featurescripts/fs-cli.md#examples.
 */

import type { FeatureRun } from "./run-feature.ts";
import type { Config } from "./config.ts";
import { meshRun } from "./part-mesh.ts";
import { png, render } from "./raster.ts";
import { type ExampleThumbnails, THUMBNAIL_SIZES } from "./release-record.ts";
import { geometryEvaluator, RenderError } from "./render.ts";
import { THUMBNAIL_VIEW } from "./render-part.ts";
import { runFeature } from "./run-feature.ts";
import type { Evaluator } from "../eval/index.ts";
import { nodeFiles } from "../util/node-files.ts";
import { resolve } from "../util/node-io.ts";
import { join } from "../util/path.ts";
import { removeSuffix } from "../util/text.ts";

/** Local, so it's never synced with Onshape. */
export const EXAMPLE_SUFFIX = ".example.local.fs";

/** The example in code of the feature in `studio` (from the code folder), if it has one. */
export function exampleFile(config: Config, studio: string): string | undefined {
    const path = join(config.codeDir, removeSuffix(studio, ".fs") + EXAMPLE_SUFFIX);
    return nodeFiles.stat(path)?.isFile ? path : undefined;
}

/** Runs the feature in `studio` on its example's scene. */
export function runExample(config: Config, evaluator: Evaluator, studio: string, example: string): FeatureRun {
    return runFeature(config.project(nodeFiles), evaluator, join(config.codeDir, studio), {
        scene: evaluator.module(resolve(example))
    });
}

/** The thumbnails of an example that ran, as the app stores them. */
export function drawExample(run: FeatureRun): ExampleThumbnails {
    if (!run.model.parts().length) throw new RenderError(`${run.feature}'s example made no parts`);
    const mesh = meshRun(run);
    const drawn = (size: string): string => {
        const [width, height] = size.split("x").map(Number);
        return Buffer.from(png(render(mesh, THUMBNAIL_VIEW, width!, height!))).toString("base64");
    };
    return { small: drawn(THUMBNAIL_SIZES.small), large: drawn(THUMBNAIL_SIZES.large) };
}

/** Runs the feature in `studio` on its example, and draws it. */
export async function exampleThumbnails(config: Config, studio: string, example: string): Promise<ExampleThumbnails> {
    const run = runExample(config, await geometryEvaluator(config), studio, example);
    try {
        return drawExample(run);
    } finally {
        run.model.solids.dispose();
    }
}
