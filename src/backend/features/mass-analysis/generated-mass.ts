import { and, inArray, isNotNull } from "drizzle-orm";
import { type Db } from "../../db/client";
import { chunkForInArray } from "../../db/chunk";
import { insertables } from "../../db/schema";
import { DEFAULT_CONFIGURATION_KEY } from "../configurations/contract";
import {
    normalizeSelection,
    propertySelection,
    toKey,
    toSelection
} from "../configurations/selection";
import { decodeConfiguration } from "../configurations/utils";
import {
    generatedPartOf,
    type GeneratedPart
} from "../generated-parts/generated-part";
import { cachedMetadata } from "../generated-parts/parts-cache";
import {
    type MassNode,
    MassNodeKind,
    type MassPart,
    type MassReportOut
} from "./contract";

function partsOf(nodes: MassNode[]): MassPart[] {
    return nodes.flatMap((node) =>
        node.kind === MassNodeKind.PART ? [node] : partsOf(node.children)
    );
}

/** The mass `fs render` measured, in kilograms. */
function renderedMass(
    metadata: Record<string, unknown> | undefined
): number | undefined {
    const parts = metadata?.parts;
    const mass = Array.isArray(parts)
        ? (parts[0] as { mass?: unknown } | undefined)?.mass
        : undefined;
    return typeof mass === "number" && mass > 0 ? mass : undefined;
}

/**
 * Gives each generated part in the report the mass its render measured, in
 * place of the BOM's: a generated part's facts come from its render, not
 * Onshape. One not rendered yet keeps the BOM's.
 */
export async function withGeneratedMasses(
    db: Db,
    parts: R2Bucket,
    report: MassReportOut
): Promise<MassReportOut> {
    const found = partsOf(report.children);
    // partKey: documentId|wvmId|elementId|partId|configuration
    const keys = found.map((part) => part.partKey.split("|"));
    const elementIds = [...new Set(keys.map((key) => key[2]))];
    const generated = new Map<string, string>();
    for (const chunk of chunkForInArray(elementIds)) {
        const rows = await db
            .select({
                id: insertables.id,
                elementId: insertables.elementId,
                versionId: insertables.versionId
            })
            .from(insertables)
            .where(
                and(
                    isNotNull(insertables.partSet),
                    inArray(insertables.elementId, chunk)
                )
            );
        for (const row of rows)
            generated.set(`${row.versionId}|${row.elementId}`, row.id);
    }
    if (generated.size === 0) return report;

    const studios = new Map<string, GeneratedPart | undefined>();
    await Promise.all(
        found.map(async (part, index) => {
            const [, versionId, elementId, , configuration] = keys[index];
            const insertableId = generated.get(`${versionId}|${elementId}`);
            if (insertableId === undefined) return;
            if (!studios.has(insertableId))
                studios.set(
                    insertableId,
                    await generatedPartOf(db, insertableId)
                );
            const studio = studios.get(insertableId);
            if (studio === undefined) return;
            const { parameters } = studio;
            // A color can't change the mass, and the load renders each record at the default one
            const key = configuration
                ? toKey(
                      propertySelection(
                          normalizeSelection(
                              toSelection(
                                  decodeConfiguration(configuration),
                                  parameters
                              ),
                              parameters
                          ),
                          parameters
                      ),
                      parameters
                  )
                : DEFAULT_CONFIGURATION_KEY;
            const mass = renderedMass(
                await cachedMetadata(parts, {
                    release: studio.release,
                    studio: studio.studio,
                    key
                })
            );
            if (mass !== undefined) part.mass = mass;
        })
    );
    return report;
}
