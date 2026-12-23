import { skipToken, useQuery } from "@tanstack/react-query";
import type {
    ConfigurationKey,
    PartialSelection
} from "@backend/features/configurations/contract";
import type { FeatureStatus } from "../../../../fs/src/eval/build-part.ts";
import { partMeshQueryKey } from "../../lib/query-keys";
import { loadMesh } from "./renderer";

/** The configuration a generated part's model is loaded for. */
export interface ModelSource {
    insertableId: string;
    /** Part of the key, so an updated part loads again. */
    microversionId: string;
    configurationKey: ConfigurationKey;
    selection: PartialSelection;
}

interface MeshQueryOptions {
    /** Keeps the previous configuration's model up while this one loads. */
    keepPrevious?: boolean;
    enabled?: boolean;
}

/** Rendered here on a miss, as the thumbnails are, and shared with their render. */
export function useMeshQuery(
    source: ModelSource | undefined,
    options: MeshQueryOptions = {}
) {
    const { keepPrevious = false, enabled = true } = options;
    return useQuery({
        queryKey: partMeshQueryKey(
            source?.insertableId ?? "",
            source?.microversionId ?? "",
            source?.configurationKey ?? ""
        ),
        queryFn: source
            ? ({ signal }) =>
                  loadMesh(source.insertableId, source.selection, signal)
            : skipToken,
        // A failed render is reported when it fails; the thumbnail stands in.
        retry: false,
        staleTime: Infinity,
        placeholderData: keepPrevious
            ? (previousData) => previousData
            : undefined,
        enabled
    });
}

export interface PartStatus {
    /** The feature's error, warning or info; the previous configuration's while this one loads. */
    status: FeatureStatus | undefined;
    /** Why the feature refuses this configuration, once it's known to. */
    refusal: string | undefined;
}

/** What a generated part's feature says of a configuration. */
export function usePartStatus(source: ModelSource | undefined): PartStatus {
    const query = useMeshQuery(source, { keepPrevious: true });
    const status = source && query.data?.status;
    return {
        status,
        refusal:
            status?.type === "ERROR" && !query.isPlaceholderData
                ? status.message
                : undefined
    };
}

/** The inputs an error is about. A warning's part builds, so none of its inputs are marked. */
export function faultyParameters(
    status: FeatureStatus | undefined
): string[] | undefined {
    return status?.type === "ERROR" ? status.parameters : undefined;
}
