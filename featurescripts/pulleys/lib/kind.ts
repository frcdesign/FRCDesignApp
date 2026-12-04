/**
 * A kind of pulley: one builder in FeatureScript (`buildPulley` in pulleys.fs picks it by `id`), the pulleys it builds,
 * and the dimensions it builds each from, measured off what was read of its vendor's STEP file.
 */

import type { SectionLayer } from "../../core/lib/sections.ts";

/** What a kind measures a pulley from, in mm. */
export interface PulleyModel {
    partNumber: string;
    belt: string;
    bore: string;
    teeth: number;
    /** Its vendor's model, in layers: what `measurePulley` or `measureSections` wrote. */
    layers: SectionLayer[];
    /** Where its teeth end. */
    teethSpan: [number, number];
    /** Where its teeth's roots are, from its axis. */
    rootRadius: number;
    /** Its cones about its axis (countersinks), each the sliver of (radius, height) to cut away. */
    cones?: [number, number][][];
    /** A molded one's flanges, each beyond its teeth to its face: as big across, as thick, and its rim's chamfer and round. */
    flange?: { diameter: number; thickness: number; chamfer: number; round: number };
}

export interface PulleyKind {
    /** The pulley's `kind` in `PULLEYS`. */
    id: string;
    /** The pulleys it builds, by part number. */
    models: readonly string[];
    /** A pulley's dimensions, as FeatureScript fields. */
    fields(model: PulleyModel): Record<string, string>;
    /** How far a built pulley's volume may stray from its model's, as a fraction. */
    tolerance: number;
    /** A pulley's own tolerance, where it's looser than its kind's. */
    tolerances?: Record<string, number>;
}
