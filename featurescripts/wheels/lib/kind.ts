/**
 * A kind of wheel: one builder in FeatureScript (`buildWheel` in wheels.fs picks it by `id`), the models it builds,
 * and the dimensions it builds each from.
 */

import type { CatalogWheel } from "../wheelTables.ts";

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
    /** Each model's size. */
    sizes: Readonly<Record<string, ModelSize>>;
    /** A model's dimensions, as FeatureScript fields: `wheel` is one of the catalog's wheels of that model. */
    fields(wheel: CatalogWheel): Record<string, string>;
    /** How far a built wheel's volume may stray from its model's, as a fraction. */
    tolerance: number;
}
