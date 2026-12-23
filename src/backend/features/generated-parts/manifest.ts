/**
 * A released studio's records, as a part set's release record holds them:
 * each configuration's part, checked as placement reads them.
 */
import { z } from "zod";

/** The most a Workflow step returns, which a placed studio's release has to fit in. */
export const MAX_STEP_RESULT_BYTES = 1024 * 1024;

const recordSchema = z.object({
    values: z.record(z.string(), z.string()),
    locked: z.record(z.string(), z.string()).optional(),
    common: z.boolean().optional(),
    name: z.string(),
    vendor: z.string().optional(),
    partNumber: z.string().optional(),
    url: z.string().optional(),
    material: z.string()
});

export type GeneratedRecord = z.infer<typeof recordSchema>;

/** A release record's studio's records, which its parser takes as any JSON. */
export function parseRecords(
    records: unknown,
    studio: string
): GeneratedRecord[] {
    const parsed = z.array(recordSchema).safeParse(records);
    if (!parsed.success) {
        throw new GeneratedManifestError(
            `Invalid records: ${studio}
${z.prettifyError(parsed.error)}`
        );
    }
    return parsed.data;
}

/**
 * A generated studio's tab, its feature type, and the id the feature gives the
 * mate connector it makes: a fasten mate names that
 * `<featureId>.<mateConnector>`, and Onshape's API shows no mate connector a
 * feature makes.
 */
export interface GeneratedFeature {
    elementId: string;
    type: string;
    mateConnector?: string;
    /** A second connector, on its top, where another part sits on it, as a screw on a washer. */
    topMateConnector?: string;
}

export class GeneratedManifestError extends Error {}
