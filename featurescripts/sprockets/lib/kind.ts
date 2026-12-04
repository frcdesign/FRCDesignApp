/**
 * A kind of sprocket: the sprockets it builds and how, from dimensions measured off what's read of each one's STEP
 * file, and how near its built volume must come to the STEP file's.
 */

import type { CatalogPart, EntityJson, MeasuredSprocket, PartMeasurements } from "../sprocketTables.ts";

/** What's read of a sprocket's STEP file: its layers (`measureLayers`), or WCP's measurements (`measure`). */
export interface SprocketMeasurements {
    layered?: MeasuredSprocket;
    wcp?: PartMeasurements;
    /** WCP's pockets' outlines, by name. */
    pocketOutlines?: Record<string, EntityJson[]>;
}

export interface SprocketKind {
    id: string;
    /** The sprockets it builds, by part number. */
    parts: readonly string[];
    /** A sprocket's geometry, as FeatureScript fields, beside the fields every sprocket has. */
    fields(sprocket: CatalogPart, measured: SprocketMeasurements): Record<string, string>;
    /** How far a built sprocket's volume may stray from its STEP file's, as a fraction. */
    tolerance: number;
}
