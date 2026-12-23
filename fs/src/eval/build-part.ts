/**
 * Building a feature in a new Part Studio, as Onshape would: `buildFeature` runs it in a context with the default
 * geometry (the origin and the Top, Front, and Right planes), and returns what it made, or why it failed. Needs an
 * evaluator with geometry (`new Evaluator(files, root, { geometry: true })`, after `loadGeometryKernel()`).
 */

import { geometryModel, type GeometryModel } from "./geometry.ts";
import { FSError, toDisplay, type Evaluator } from "./index.ts";
import { EnumValue, untag, type Value } from "./values.ts";

export class BuildError extends Error {}

/**
 * Runs `feature` (exported by `module`, a path in the code folder) with `definition`'s parameters, each a FeatureScript
 * expression (like `"FastenerSize.NO_10_32"`, `"true"`, or `"1 * inch"`), returning its Part Studio's model.
 */
export function buildFeature(evaluator: Evaluator, module: string, feature: string, definition: Readonly<Record<string, string>>): GeometryModel {
    const entries = Object.entries(definition)
        .map(([key, value]) => `${JSON.stringify(key)} : ${value}`)
        .join(", ");
    const context = evaluator.eval("newContextWithDefaults()");
    try {
        evaluator.eval(`${feature}(context, makeId(${JSON.stringify(feature)}), { ${entries} })`, module, { context });
    } catch (caught) {
        if (caught instanceof FSError) throw new BuildError(caught.message);
        throw caught;
    }
    const model = geometryModel(context);
    if (model === undefined) throw new BuildError("It made no geometry");
    const failed = failure(evaluator, model, feature);
    if (failed !== undefined) throw new BuildError(failed);
    return model;
}

/** Why a top level feature, by the name its id is made of, failed; or undefined if it didn't. */
export function failure(evaluator: Evaluator, model: GeometryModel, feature: string): string | undefined {
    const status = model.statuses.get(JSON.stringify([feature]));
    if (status === undefined || text(status.getStr("statusType")) !== "ERROR") return undefined;
    const reason = status.getStr("statusMsg") ?? status.getStr("statusEnum");
    const message = reason === undefined ? "the feature failed" : text(reason);
    // The feature's status doesn't say what an error of the language's own was, or where
    const error = evaluator.interpreter.caught;
    const detail = error?.internal ? [error.message, ...error.calls.slice(0, 4)].join(", in ") : model.errors.at(-1);
    if (detail === undefined || detail === message) return message;
    return detail.startsWith(message) ? detail : `${message} (${detail})`;
}

function text(value: Value): string {
    value = untag(value);
    return value instanceof EnumValue ? value.name : toDisplay(value);
}
