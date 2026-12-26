/**
 * `fs run`: runs one of the repo's features offline, as someone adding it in Onshape would (run-feature.ts), and writes
 * what it made as `fs render` does a part: a PNG, its metadata, and a page showing it in 3D, with its manipulators.
 *
 * No Onshape involved: see docs/featurescripts/rendering.md.
 */

import { once } from "node:events";

import { BuildError } from "../eval/build-part.ts";
import { toDisplay } from "../eval/index.ts";
import { EnumValue, FSMap, untag, type Value } from "../eval/values.ts";
import type { Project } from "../lsp/project.ts";
import { displayPath, mkdirs, resolve, writeText } from "../util/node-io.ts";
import { join, stem } from "../util/path.ts";
import type { Config } from "./config.ts";
import type { Manipulator } from "./manipulators.ts";
import { pageMesh } from "./page-mesh.ts";
import { meshRun, metadata } from "./part-mesh.ts";
import { type PageEntry, partPage } from "./part-page.ts";
import { VIEWS } from "./raster.ts";
import { geometryEvaluator, RenderError, writeConfiguration } from "./render.ts";
import { FeatureRunner, shownManipulators } from "./run-feature.ts";
import { servePage } from "./run-live.ts";

export interface RunArgs {
    file: string;
    feature?: string | undefined;
    /** Choices by parameter, in order */
    choices: ReadonlyMap<string, string>;
    scene?: string | undefined;
    step: boolean;
    view: string;
    size: number;
    /** Serves its page, and runs it again as its manipulators are dragged there */
    live: boolean;
    port?: number | undefined;
    output?: string | undefined;
}

export async function runCommand(config: Config, project: Project, args: RunArgs): Promise<number> {
    if (VIEWS[args.view] === undefined) throw new RenderError(`No view ${JSON.stringify(args.view)}: there are ${Object.keys(VIEWS).join(", ")}`);
    const evaluator = await geometryEvaluator(config);
    const name = args.feature ?? stem(args.file);
    const started = Date.now();
    let run;
    let runner;
    try {
        runner = new FeatureRunner(project, evaluator, args.file, {
            ...(args.feature === undefined ? {} : { feature: args.feature }),
            choices: args.choices,
            ...(args.scene === undefined ? {} : { scene: evaluator.module(resolve(args.scene)) })
        });
        run = runner.run();
    } catch (caught) {
        if (!(caught instanceof BuildError)) throw caught;
        console.log(`FAILED ${name}: ${caught.message}`);
        return 1;
    }
    const { model, status, logicErrors } = run;
    for (const error of logicErrors) console.log(`Its editing logic failed: ${error}`);
    if (status !== undefined) console.log(status);
    const { manipulators, undrawn } = shownManipulators(model, runner.name);
    if (undrawn.length) console.log(`Its triad manipulators aren't drawn: ${undrawn.join(", ")}`);
    const parts = model.parts();
    const took = `${((Date.now() - started) / 1000).toFixed(1)}s`;
    if (!parts.length) {
        console.log(`${name} ran, and made no parts (${took})`);
        return 0;
    }
    const output = args.output ?? join(config.root, ".fs-render", name);
    mkdirs(output);
    const picture = { view: args.view, size: args.size, step: args.step, manipulators };
    const { info, mesh } = writeConfiguration(model, output, name, picture, meshRun(run));
    for (const part of info.parts as { name?: string; mass?: number; volume: number }[]) {
        const size = part.mass ? `${(part.mass * 1000).toFixed(2)} g` : `${(part.volume * 1e6).toFixed(3)} cm^3`;
        console.log(`${part.name ?? "Part"}: ${size}`);
    }
    const choices = [...args.choices];
    const label = choices.map(([key, value]) => `${key}=${value}`).join(", ") || "Defaults";
    const heading = { key: name, label, studio: name, target: name, configuration: Object.fromEntries(choices) };
    const entry: PageEntry = { ...heading, choices, metadata: info, mesh: pageMesh(mesh), manipulators };
    writeText(join(output, "index.html"), partPage(name, [entry], { artifact: false }).page);
    console.log(`${name} made ${parts.length} part${parts.length === 1 ? "" : "s"} (${took}): ${displayPath(join(output, "index.html"))}`);
    if (!args.live) return 0;

    const { definition } = run;
    let [latest, shown] = [run, entry];
    const change = (changed: Manipulator): PageEntry => {
        const next = runner.change(latest, changed);
        if (next === latest) return shown;
        const made: PageEntry = {
            ...heading,
            choices: [...choices.filter(([key]) => same(definition, next.definition, key)), ...changesTo(definition, next.definition)],
            metadata: metadata(next.model),
            mesh: pageMesh(meshRun(next)),
            manipulators: shownManipulators(next.model, runner.name).manipulators
        };
        latest.model.solids.dispose();
        [latest, shown] = [next, made];
        return made;
    };
    const { server, url } = await servePage({ page: () => partPage(name, [shown], { live: true }).page, change }, args.port);
    console.log(`Drag its manipulators at ${url} (Ctrl+C to stop)`);
    await once(server, "close");
    return 0;
}

/** Whether a parameter is as it was, or is one of those `described` can't. */
function same(before: FSMap, after: FSMap, key: string): boolean {
    return described(before.getStr(key)) === described(after.getStr(key));
}

/** The parameters whose values differ, and what they are now. */
function changesTo(before: FSMap, after: FSMap): [string, string][] {
    return after.sortedItems().flatMap(([key, value]): [string, string][] => {
        const text = described(value);
        return text === undefined || same(before, after, String(key)) ? [] : [[String(key), text]];
    });
}

/** A parameter's value as its dialog would show it, if it's one value. */
function described(value: Value): string | undefined {
    value = untag(value);
    const rounded = (measure: number) => String(Number(measure.toFixed(4)));
    if (typeof value === "number") return rounded(value);
    if (typeof value === "string" || typeof value === "boolean" || value instanceof EnumValue) return toDisplay(value);
    if (!(value instanceof FSMap)) return undefined;
    const measure = untag(value.getStr("value"));
    const unit = untag(value.getStr("unit"));
    if (typeof measure !== "number" || !(unit instanceof FSMap) || unit.size !== 1) return undefined;
    if (unit.getStr("meter") === 1) return `${rounded(measure / 0.0254)} in`;
    return unit.getStr("radian") === 1 ? `${rounded((measure * 180) / Math.PI)} deg` : undefined;
}
