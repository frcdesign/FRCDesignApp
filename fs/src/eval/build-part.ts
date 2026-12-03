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
    evaluator.interpreter.missingBuiltin = undefined;
    try {
        evaluator.eval(`${feature}(context, makeId(${JSON.stringify(feature)}), { ${entries} })`, module, { context });
    } catch (caught) {
        if (caught instanceof FSError) {
            const errors = geometryModel(context)?.errors ?? [];
            // Its trace says which operation failed, where its message is only REGEN_ERROR
            throw new BuildError(errors.length ? `${caught.toString()} (${errors.at(-1)})` : caught.toString());
        }
        throw caught;
    }
    const model = geometryModel(context);
    if (model === undefined) throw new BuildError("It made no geometry");
    const status = model.statuses.get(JSON.stringify([feature]));
    if (status !== undefined && text(status.getStr("statusType")) === "ERROR") {
        const reason = status.getStr("statusMsg") ?? status.getStr("statusEnum");
        let message = reason === undefined ? "the feature failed" : text(reason);
        if (model.errors.length) message += ` (${model.errors.at(-1)})`;
        else if (evaluator.interpreter.missingBuiltin !== undefined) message += ` (@${evaluator.interpreter.missingBuiltin} isn't available in the evaluator)`;
        throw new BuildError(message);
    }
    return model;
}

function text(value: Value): string {
    value = untag(value);
    return value instanceof EnumValue ? value.name : toDisplay(value);
}
