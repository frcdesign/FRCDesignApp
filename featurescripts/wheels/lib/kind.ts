/**
 * A kind of wheel: one builder in FeatureScript (`buildWheel` in wheels.fs picks it by `id`), the models it builds,
 * and the dimensions it builds each from, measured off what's read of the model's STEP file.
 */

import type { CatalogWheel, ModelMeasurements } from "../wheelTables.ts";

/** A model's overall size, in millimeters, its volume, in mm³, and its main color, as hex. */
export interface ModelSize {
    diameter: number;
    width: number;
    volume: number;
    color?: string;
}

export interface WheelKind {
    /** The model's `kind` in `WHEEL_MODELS`. */
    id: string;
    /** The models it builds, as the catalog names them (`am/am-4541`). */
    models: readonly string[];
    /** Each model's size, for a kind whose dimensions are written out rather than measured from `vendor/models`. */
    sizes?: Readonly<Record<string, ModelSize>>;
    /** A model's dimensions, as FeatureScript fields: `wheel` is one of the catalog's wheels of that model. */
    fields(measured: ModelMeasurements, wheel: CatalogWheel): Record<string, string>;
    /** How far a built wheel's volume may stray from its model's, as a fraction. */
    tolerance: number;
}

/** A kind none of whose models is built yet: its builder in wheels.fs throws. */
export function unbuilt(id: string): WheelKind {
    return {
        id,
        models: [],
        fields: () => {
            throw new Error(`${id} wheels aren't measured yet`);
        },
        tolerance: 0
    };
}
