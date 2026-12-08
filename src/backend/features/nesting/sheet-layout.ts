import { HttpStatus } from "http-status-ts";
import { z } from "zod";
import { internalError } from "../../lib/api-error";
import { type OnshapeApi } from "../../lib/onshape/client";
import {
    evaluateFeatureScript,
    getFeatures,
    updatePartStudioFeature
} from "../../lib/onshape/endpoints/part-studios";
import { type ElementPath } from "../../lib/onshape/path";
import {
    type OnshapeFeatureState,
    type OnshapePartStudioFeature
} from "../../lib/onshape/types";
import { decodeFeatureScriptValue } from "../auto-assembly/scan";

/** The attribute Sheet layout puts on each part it lays out; the first part's carries the export. */
export const SHEET_LAYOUT_ATTRIBUTE = "nestSheetLayout";

/** The parameter Sheet layout reads the layout from. */
export const LAYOUT_PARAMETER = "layout";

export const SHEET_LAYOUT_SCRIPT = `function(context is Context, queries is map)
{
    var found = [];
    for (var a in getAttributes(context, { "entities" : qHasAttribute("${SHEET_LAYOUT_ATTRIBUTE}"), "name" : "${SHEET_LAYOUT_ATTRIBUTE}" }))
        if (a is map && a.export is string)
            found = append(found, { "feature" : a.feature, "export" : a.export });
    return found;
}`;

/** One Sheet layout feature's export, the text nest-pack reads. */
export interface SheetLayoutExport {
    featureId: string;
    exportText: string;
}

const exportsSchema = z.array(
    z.object({ feature: z.string(), export: z.string() })
);

export function toSheetLayoutExports(value: unknown): SheetLayoutExport[] {
    return exportsSchema.parse(value ?? []).map((found) => ({
        featureId: found.feature,
        exportText: found.export
    }));
}

/** Every Sheet layout feature's export in the Part Studio, in one FeatureScript call. */
export async function readSheetLayoutExports(
    client: OnshapeApi,
    partStudioPath: ElementPath
): Promise<SheetLayoutExport[]> {
    const response = await evaluateFeatureScript(
        client,
        partStudioPath,
        SHEET_LAYOUT_SCRIPT
    );
    if (!response.result) {
        const notices = (response.notices ?? [])
            .map((notice) => notice.message?.message)
            .filter(Boolean)
            .join("; ");
        throw internalError(
            `Reading Sheet layout's export failed: ${notices}`,
            HttpStatus.BAD_GATEWAY
        );
    }
    return toSheetLayoutExports(decodeFeatureScriptValue(response.result));
}

/** The feature with its layout parameter set to `layout`; undefined when it has none. */
export function withLayout(
    feature: OnshapePartStudioFeature,
    layout: string
): OnshapePartStudioFeature | undefined {
    const parameters = feature.parameters ?? [];
    if (!parameters.some((p) => p.parameterId === LAYOUT_PARAMETER)) {
        return undefined;
    }
    return {
        ...feature,
        parameters: parameters.map((p) =>
            p.parameterId === LAYOUT_PARAMETER ? { ...p, value: layout } : p
        )
    };
}

/**
 * Writes a layout into a Sheet layout feature. Gives the feature's state after
 * the rebuild: Sheet layout reports a layout it can't use as a warning.
 */
export async function writeSheetLayout(
    client: OnshapeApi,
    partStudioPath: ElementPath,
    featureId: string,
    layout: string
): Promise<OnshapeFeatureState | undefined> {
    const listing = await getFeatures(client, partStudioPath);
    const feature = listing.features.find((f) => f.featureId === featureId);
    const changed = feature && withLayout(feature, layout);
    if (!changed) {
        throw internalError(
            `No Sheet layout feature ${featureId} in the Part Studio`,
            HttpStatus.NOT_FOUND
        );
    }
    const response = await updatePartStudioFeature(
        client,
        partStudioPath,
        changed,
        {
            sourceMicroversion: listing.sourceMicroversion,
            serializationVersion: listing.serializationVersion
        }
    );
    return response.featureState;
}
