import { skipToken, useQuery } from "@tanstack/react-query";
import type {
    ConfigurationKey,
    PartialSelection
} from "@backend/features/configurations/contract";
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
