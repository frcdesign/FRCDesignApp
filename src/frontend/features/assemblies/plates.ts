import type {
    AssemblyScene,
    PartCategory,
    PlateShape,
    SceneModel
} from "../../../../skill/src/assembly/scene.ts";

/** What can be a plate the team cuts. An imported part doesn't say how it's made. */
const CUT: PartCategory[] = ["plate", "pocketed", "billet", "other"];

/** One of a robot's different plates. */
export interface Plate {
    model: SceneModel;
    shape: PlateShape;
    /** Every copy's part id. */
    parts: string[];
}

/** Each different plate a team cuts, the largest first. */
export function platesOf({ parts, models }: AssemblyScene): Plate[] {
    const cut = parts.filter(
        ({ category, model }) => CUT.includes(category) && models[model].plate
    );
    return [...Map.groupBy(cut, ({ model }) => model)]
        .map(([index, copies]): Plate => {
            const model = models[index];
            return {
                model,
                shape: model.plate!,
                parts: copies.map(({ id }) => id)
            };
        })
        .sort((a, b) => b.shape.area - a.shape.area);
}
