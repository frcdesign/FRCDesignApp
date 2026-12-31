import type { Vec3 } from "../../../../skill/src/assembly/frames.ts";
import type {
    AssemblyScene,
    PartCategory,
    PlateShape,
    SceneModel
} from "../../../../skill/src/assembly/scene.ts";

/** What can be a plate the team cuts. An imported part doesn't say how it's made. */
const CUT: PartCategory[] = ["plate", "pocketed", "billet", "other"];

/** Bearing and motor holes alone cut away less than this of all but the smallest plates. */
const LEAST_POCKETED = 0.2;

/** One of a robot's different plates. */
export interface Plate {
    model: SceneModel;
    shape: PlateShape;
    /** Every copy's part id. */
    parts: string[];
}

/** Each different plate a team cuts, the largest first. */
export function platesOf({ parts, models }: AssemblyScene): Plate[] {
    const shapes = new Map<number, PlateShape>();
    for (const { category, model: index } of parts) {
        const model = models[index];
        const shape =
            model.plate ??
            // One published before its shape was measured still says it's a plate
            (category === "plate" || category === "pocketed"
                ? shapeOfBox(model.bounds)
                : undefined);
        if (shape && CUT.includes(category)) shapes.set(index, shape);
    }
    const cut = parts.filter(({ model }) => shapes.has(model));
    return [...Map.groupBy(cut, ({ model }) => model)]
        .map(
            ([index, copies]): Plate => ({
                model: models[index],
                shape: shapes.get(index)!,
                parts: copies.map(({ id }) => id)
            })
        )
        .sort((a, b) => b.shape.area - a.shape.area);
}

/** Whether it's been lightened, rather than only drilled and bored for what goes on it. */
export function isPocketed({ shape }: Plate): boolean {
    return shape.cutAway >= LEAST_POCKETED;
}

/** A plate that fills the box around it, as thick as its shortest side. */
function shapeOfBox([low, high]: SceneModel["bounds"]): PlateShape {
    const size = high.map((value, i) => 1000 * (value - low[i]));
    const thickness = Math.min(...size);
    const thin = size.indexOf(thickness);
    return {
        thickness,
        normal: [0, 1, 2].map((i) => (i === thin ? 1 : 0)) as Vec3,
        area: size.reduce(
            (area, side, i) => (i === thin ? area : area * side),
            1
        ),
        cutAway: 0
    };
}
