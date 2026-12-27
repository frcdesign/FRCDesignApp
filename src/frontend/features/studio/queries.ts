import {
    keepPreviousData,
    useMutation,
    useQueries,
    useQuery,
    useQueryClient,
    type UseQueryResult
} from "@tanstack/react-query";
import type {
    CreateStudioIn,
    StudioDocument,
    StudioOut,
    StudioSettingsIn,
    StudiosOut,
    UploadKeyOut
} from "@backend/features/studio/contract";
import {
    type PackedMesh,
    unpackMeshes
} from "../../../../skill/src/assembly/mesh-pack.ts";
import type { Report } from "../../../../skill/src/assembly/report.ts";
import type { AssemblyScene } from "../../../../skill/src/assembly/scene.ts";
import {
    apiDelete,
    apiGet,
    apiGetGzipped,
    apiPost
} from "../../lib/api-client";
import { showReportableErrorToast } from "../../lib/errors";
import { takeTurns } from "../../lib/take-turns";
import { m } from "../../paraglide/messages";
import { useIsSignedIn } from "../auth/access-level";
import { withSafeLinks } from "./safe-links";

const STUDIOS_KEY = "studios";

export const studiosQueryKey = [STUDIOS_KEY];

export function studioQueryKey(studioId: string, link: string | undefined) {
    return [STUDIOS_KEY, studioId, link ?? ""];
}

function toStudioPath(studioId: string): string {
    return `/studios/${encodeURIComponent(studioId)}`;
}

/** What a request sends to be let in by a view-only link. */
function linkQuery(link: string | undefined): Record<string, string> {
    return link ? { link } : {};
}

export function pictureUrl(studioId: string, hash: string): string {
    return `/api${toStudioPath(studioId)}/picture/${hash}`;
}

export function useStudiosQuery() {
    const isSignedIn = useIsSignedIn();
    return useQuery({
        queryKey: studiosQueryKey,
        queryFn: () => apiGet<StudiosOut>("/studios"),
        enabled: isSignedIn
    });
}

/** Read once a visit, since each read is counted as an opening. */
export function useStudioQuery(studioId: string, link: string | undefined) {
    const isSignedIn = useIsSignedIn();
    return useQuery({
        queryKey: studioQueryKey(studioId, link),
        queryFn: () =>
            apiGet<StudioOut>(toStudioPath(studioId), {
                query: linkQuery(link)
            }),
        enabled: isSignedIn,
        staleTime: Infinity
    });
}

export interface ShownDocument {
    document: StudioDocument;
    scene: AssemblyScene;
}

/** The assembly shown, which stays the last one until the next has arrived. */
export function useSceneQuery(
    studioId: string,
    link: string | undefined,
    document: StudioDocument
) {
    return useQuery({
        queryKey: [
            STUDIOS_KEY,
            studioId,
            "scene",
            document.file,
            document.scene
        ],
        queryFn: async ({ signal }): Promise<ShownDocument> => {
            const scene = await apiGet<AssemblyScene>(
                `${toStudioPath(studioId)}/files/${document.scene}`,
                { query: linkQuery(link), cacheId: document.scene, signal }
            );
            return { document, scene: withSafeLinks(scene) };
        },
        placeholderData: keepPreviousData,
        staleTime: Infinity,
        // Large, and the browser keeps the file
        gcTime: 0,
        structuralSharing: false
    });
}

/** So that the largest parts, which come first, aren't slowed by the rest. */
const inTurn = takeTurns(6);

/** The scene's packs, as each one comes. */
export function usePackQueries(
    studioId: string,
    link: string | undefined,
    scene: AssemblyScene | undefined
) {
    return useQueries({
        queries: (scene?.packs ?? []).map((pack) => ({
            queryKey: [STUDIOS_KEY, studioId, "pack", pack],
            queryFn: ({ signal }: { signal: AbortSignal }) =>
                inTurn(async () =>
                    unpackMeshes(
                        await apiGetGzipped(
                            `${toStudioPath(studioId)}/packs/${pack}`,
                            { query: linkQuery(link), signal }
                        )
                    )
                ),
            staleTime: Infinity,
            // Large, and the browser keeps the file
            gcTime: 0,
            structuralSharing: false as const
        })),
        combine: combinePacks
    });
}

function combinePacks(results: UseQueryResult<PackedMesh[]>[]) {
    return {
        packs: results.map(({ data }) => data),
        isError: results.some(({ isError }) => isError),
        retry: () => {
            for (const { isError, refetch } of results) {
                if (isError) void refetch();
            }
        }
    };
}

export function useReportQuery(
    studioId: string,
    link: string | undefined,
    document: StudioDocument
) {
    return useQuery({
        queryKey: [STUDIOS_KEY, studioId, "report", document.report],
        queryFn: ({ signal }) =>
            apiGet<Report>(
                `${toStudioPath(studioId)}/files/${document.report}`,
                { query: linkQuery(link), cacheId: document.report, signal }
            ),
        staleTime: Infinity
    });
}

export function useCreateStudioMutation() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (body: CreateStudioIn) =>
            apiPost<UploadKeyOut>("/studios", { body }),
        onError: (error) =>
            showReportableErrorToast(m.studioCreateFailed(), error),
        onSettled: () =>
            queryClient.invalidateQueries({
                queryKey: studiosQueryKey,
                exact: true
            })
    });
}

export function useStudioSettingsMutation(
    studioId: string,
    link: string | undefined
) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (body: StudioSettingsIn) =>
            apiPost<StudioOut>(`${toStudioPath(studioId)}/settings`, { body }),
        onSuccess: (studio) =>
            queryClient.setQueryData(studioQueryKey(studioId, link), studio),
        onError: (error) =>
            showReportableErrorToast(m.studioSaveFailed(), error),
        onSettled: () =>
            queryClient.invalidateQueries({
                queryKey: studiosQueryKey,
                exact: true
            })
    });
}

export function useNewUploadKeyMutation(studioId: string) {
    return useMutation({
        mutationFn: () =>
            apiPost<UploadKeyOut>(`${toStudioPath(studioId)}/upload-key`),
        onError: (error) => showReportableErrorToast(m.studioKeyFailed(), error)
    });
}

export function useDeleteStudioMutation(studioId: string) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: () => apiDelete(toStudioPath(studioId)),
        onError: (error) =>
            showReportableErrorToast(m.studioDeleteFailed(), error),
        onSettled: () =>
            queryClient.invalidateQueries({
                queryKey: studiosQueryKey,
                exact: true
            })
    });
}
