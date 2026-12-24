/**
 * `fs run`: runs one of the repo's features offline, as someone adding it in Onshape would (run-feature.ts), and writes
 * what it made as `fs render` does a part: a PNG, its metadata, and a page showing it in 3D.
 *
 * No Onshape involved: see docs/featurescripts/rendering.md.
 */

import { BuildError } from "../eval/build-part.ts";
import type { Project } from "../lsp/project.ts";
import { displayPath, mkdirs, resolve, writeText } from "../util/node-io.ts";
import { join, stem } from "../util/path.ts";
import type { Config } from "./config.ts";
import { pageMesh } from "./page-mesh.ts";
import { highlightsOf, meshPart } from "./part-mesh.ts";
import { partPage } from "./part-page.ts";
import { VIEWS } from "./raster.ts";
import { geometryEvaluator, RenderError, writeConfiguration } from "./render.ts";
import { runFeature } from "./run-feature.ts";

export interface RunArgs {
    file: string;
    feature?: string | undefined;
    /** Choices by parameter, in order */
    choices: ReadonlyMap<string, string>;
    scene?: string | undefined;
    step: boolean;
    view: string;
    size: number;
    output?: string | undefined;
}

export async function runCommand(config: Config, project: Project, args: RunArgs): Promise<number> {
    if (VIEWS[args.view] === undefined) throw new RenderError(`No view ${JSON.stringify(args.view)}: there are ${Object.keys(VIEWS).join(", ")}`);
    const evaluator = await geometryEvaluator(config);
    const name = args.feature ?? stem(args.file);
    const started = Date.now();
    let run;
    try {
        run = runFeature(project, evaluator, args.file, {
            ...(args.feature === undefined ? {} : { feature: args.feature }),
            choices: args.choices,
            ...(args.scene === undefined ? {} : { scene: evaluator.module(resolve(args.scene)) })
        });
    } catch (caught) {
        if (!(caught instanceof BuildError)) throw caught;
        console.log(`FAILED ${name}: ${caught.message}`);
        return 1;
    }
    const { model, status, logicErrors } = run;
    for (const error of logicErrors) console.log(`Its editing logic failed: ${error}`);
    if (status !== undefined) console.log(status);
    const parts = model.parts();
    const took = `${((Date.now() - started) / 1000).toFixed(1)}s`;
    if (!parts.length) {
        console.log(`${name} ran, and made no parts (${took})`);
        return 0;
    }
    const output = args.output ?? join(config.root, ".fs-render", name);
    mkdirs(output);
    const { info, mesh } = writeConfiguration(model, output, name, { view: args.view, size: args.size, step: args.step }, {
        ...meshPart(model),
        highlights: highlightsOf(model, name)
    });
    for (const part of info.parts as { name?: string; mass?: number; volume: number }[]) {
        const size = part.mass ? `${(part.mass * 1000).toFixed(2)} g` : `${(part.volume * 1e6).toFixed(3)} cm^3`;
        console.log(`${part.name ?? "Part"}: ${size}`);
    }
    const choices = [...args.choices];
    const label = choices.map(([key, value]) => `${key}=${value}`).join(", ") || "Defaults";
    const entry = { key: name, label, studio: name, target: name, configuration: Object.fromEntries(choices), choices, metadata: info, mesh: pageMesh(mesh) };
    writeText(join(output, "index.html"), partPage(name, [entry], { artifact: false }).page);
    console.log(`${name} made ${parts.length} part${parts.length === 1 ? "" : "s"} (${took}): ${displayPath(join(output, "index.html"))}`);
    return 0;
}
