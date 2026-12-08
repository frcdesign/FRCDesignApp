import { OnshapeApi } from "../client";
import { assertInstanceType } from "../assertions";
import { ElementPath, toElementApiPath } from "../path";
import {
    OnshapeCreatedFeature,
    OnshapeFeatureListResponse,
    OnshapeFeatureScriptResponse,
    OnshapePartStudioFeature,
    OnshapeUpdatedFeature
} from "../types";

export function addPartStudioFeature(
    client: OnshapeApi,
    partStudioPath: ElementPath,
    feature: object,
    timeoutMs?: number
): Promise<OnshapeCreatedFeature> {
    assertInstanceType(partStudioPath, "w");
    return client.post(
        `/partstudios${toElementApiPath(partStudioPath)}/features`,
        { body: { feature }, timeoutMs }
    );
}

/**
 * Replaces a feature, by its `featureId`, with `feature` as changed from a
 * listing; the versions are that listing's.
 */
export function updatePartStudioFeature(
    client: OnshapeApi,
    partStudioPath: ElementPath,
    feature: OnshapePartStudioFeature,
    versions: { sourceMicroversion?: string; serializationVersion?: string }
): Promise<OnshapeUpdatedFeature> {
    assertInstanceType(partStudioPath, "w");
    return client.post(
        `/partstudios${toElementApiPath(partStudioPath)}/features/featureid/${encodeURIComponent(feature.featureId)}`,
        {
            body: {
                btType: "BTFeatureDefinitionCall-1406",
                feature,
                ...versions
            }
        }
    );
}

export function getFeatures(
    client: OnshapeApi,
    partStudioPath: ElementPath
): Promise<OnshapeFeatureListResponse> {
    return client.get(
        `/partstudios${toElementApiPath(partStudioPath)}/features`,
        {
            query: {
                includeSketches: "false",
                noSketchGeometry: "true",
                includeGeometryIds: "false"
            }
        }
    );
}

/**
 * Runs a FeatureScript lambda in a Part Studio. `elementMicroversionId` pins a
 * workspace's tab to that edit of it.
 */
export function evaluateFeatureScript(
    client: OnshapeApi,
    partStudioPath: ElementPath,
    script: string,
    options: { configuration?: string; elementMicroversionId?: string } = {}
): Promise<OnshapeFeatureScriptResponse> {
    const query: Record<string, string> = {};
    if (options.configuration) {
        query.configuration = options.configuration;
    }
    if (options.elementMicroversionId) {
        query.elementMicroversionId = options.elementMicroversionId;
    }
    return client.post(
        `/partstudios${toElementApiPath(partStudioPath)}/featurescript`,
        { query, body: { script } }
    );
}
