import {
    keepPreviousData,
    type QueryClient,
    type QueryFunctionContext,
    skipToken,
    useMutation,
    useQueries,
    useQuery,
    useQueryClient,
    type UseQueryResult
} from "@tanstack/react-query";
import { HttpStatus } from "http-status-ts";
import type {
    ComparedVersionsOut,
    CreateStudioIn,
    NewStudioComment,
    StudioCommentsOut,
    StudioDocument,
    ProposalStatusIn,
    StudioOut,
    StudioProposalsOut,
    StudioSettingsIn,
    StudiosOut,
    StudioVersionOut,
    StudioVersionsOut,
    NewVersionIn,
    UploadKeyOut,
    VersionNameIn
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
    apiPost,
    apiPut
} from "../../lib/api-client";
import { AppError, showReportableErrorToast } from "../../lib/errors";
import { retryUnexpected } from "../../lib/query-client";
import { takeTurns } from "../../lib/take-turns";
import { m } from "../../paraglide/messages";
import type { CommentReply } from "../assemblies/comments";
import { useAccessData } from "../auth/access-level";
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

/** Signed out, only the examples. */
export function useStudiosQuery() {
    const { isPending } = useAccessData();
    return useQuery({
        queryKey: studiosQueryKey,
        queryFn: () => apiGet<StudiosOut>("/studios"),
        enabled: !isPending
    });
}

/** Read once a visit, unless a file it names is gone, since each read is counted as an opening. */
export function useStudioQuery(studioId: string, link: string | undefined) {
    const { isPending } = useAccessData();
    return useQuery({
        queryKey: studioQueryKey(studioId, link),
        queryFn: () =>
            apiGet<StudioOut>(toStudioPath(studioId), {
                query: linkQuery(link)
            }),
        enabled: !isPending,
        staleTime: Infinity
    });
}

function isGone(error: unknown): boolean {
    return (
        error instanceof AppError &&
        error.request?.status === HttpStatus.NOT_FOUND
    );
}

/** Reads one of a robot's files. One that's gone was replaced while the page was open, so the robot is read again. */
async function readFile<Value>(
    client: QueryClient,
    studioId: string,
    link: string | undefined,
    read: () => Promise<Value>
): Promise<Value> {
    try {
        return await read();
    } catch (error) {
        if (isGone(error)) {
            await client.invalidateQueries(
                { queryKey: studioQueryKey(studioId, link) },
                { cancelRefetch: false }
            );
        }
        throw error;
    }
}

/** What every file's query shares: a url names its bytes, so they never change. */
const FILE_QUERY = {
    staleTime: Infinity,
    retry: (count: number, error: Error) =>
        !isGone(error) && retryUnexpected(2)(count, error)
};

export interface ShownDocument {
    document: StudioDocument;
    scene: AssemblyScene;
}

/** The assembly shown, which stays the last one until the next has arrived. */
export function useSceneQuery(
    studioId: string,
    link: string | undefined,
    /** Absent until it's known which. */
    document: StudioDocument | undefined
) {
    return useQuery({
        queryKey: [
            STUDIOS_KEY,
            studioId,
            "scene",
            document?.file,
            document?.scene
        ],
        queryFn: document
            ? async ({ signal, client }): Promise<ShownDocument> => {
                  const scene = await readFile(client, studioId, link, () =>
                      apiGet<AssemblyScene>(
                          `${toStudioPath(studioId)}/files/${document.scene}`,
                          {
                              query: linkQuery(link),
                              cacheId: document.scene,
                              signal
                          }
                      )
                  );
                  return { document, scene: withSafeLinks(scene) };
              }
            : skipToken,
        placeholderData: keepPreviousData,
        ...FILE_QUERY,
        structuralSharing: false
    });
}

/** So that the largest parts, which come first, aren't slowed by the rest. */
const inTurn = takeTurns(6);

/** How often packs that came are drawn. Each time draws the whole robot again, which takes longer than reading one. */
const BATCH_MS = 150;

let batch: Promise<void> | undefined;

/** Waits for the next time that packs are drawn. */
function nextBatch(): Promise<void> {
    batch ??= new Promise((draw) =>
        setTimeout(() => {
            batch = undefined;
            draw();
        }, BATCH_MS)
    );
    return batch;
}

/** The scene's packs, as each one comes. */
export function usePackQueries(
    studioId: string,
    link: string | undefined,
    scene: AssemblyScene | undefined
) {
    return useQueries({
        queries: (scene?.packs ?? []).map((pack) => ({
            queryKey: [STUDIOS_KEY, studioId, "pack", pack],
            queryFn: async ({ signal, client }: QueryFunctionContext) => {
                const meshes = await inTurn(async () =>
                    unpackMeshes(
                        await readFile(client, studioId, link, () =>
                            apiGetGzipped(
                                `${toStudioPath(studioId)}/packs/${pack}`,
                                { query: linkQuery(link), signal }
                            )
                        )
                    )
                );
                await nextBatch();
                return meshes;
            },
            ...FILE_QUERY,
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
        queryFn: ({ signal, client }) =>
            readFile(client, studioId, link, () =>
                apiGet<Report>(
                    `${toStudioPath(studioId)}/files/${document.report}`,
                    { query: linkQuery(link), cacheId: document.report, signal }
                )
            ),
        ...FILE_QUERY
    });
}

/** How often a page left open looks for what teammates and agents wrote. */
const COMMENTS_REFRESH_MS = 60_000;

function commentsQueryKey(studioId: string) {
    return [STUDIOS_KEY, studioId, "comments"];
}

export function commentPictureUrl(studioId: string, commentId: string): string {
    return `/api${toStudioPath(studioId)}/comments/${commentId}/picture`;
}

/** For the robot's team alone. */
export function useCommentsQuery(studioId: string, isEnabled: boolean) {
    return useQuery({
        queryKey: commentsQueryKey(studioId),
        queryFn: () =>
            apiGet<StudioCommentsOut>(`${toStudioPath(studioId)}/comments`),
        enabled: isEnabled,
        refetchInterval: COMMENTS_REFRESH_MS
    });
}

/** Adds a comment, or a reply to the one named. Whoever sends it says that it failed. */
export function useSendCommentMutation(studioId: string) {
    const queryClient = useQueryClient();
    const queryKey = commentsQueryKey(studioId);
    return useMutation({
        mutationFn: ({ to, body }: SentComment) =>
            apiPost<StudioCommentsOut>(
                `${toStudioPath(studioId)}/comments${to ? `/${to}` : ""}`,
                { body }
            ),
        onSuccess: async (comments) => {
            // One asked for before it was saved would hide it again
            await queryClient.cancelQueries({ queryKey });
            queryClient.setQueryData(queryKey, comments);
        }
    });
}

type SentComment =
    | { to?: undefined; body: NewStudioComment }
    | { to: string; body: CommentReply };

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

function versionsQueryKey(studioId: string) {
    return [STUDIOS_KEY, studioId, "versions"];
}

function toVersionsPath(studioId: string): string {
    return `${toStudioPath(studioId)}/versions`;
}

/** For the robot's team alone. */
export function useVersionsQuery(studioId: string) {
    return useQuery({
        queryKey: versionsQueryKey(studioId),
        queryFn: () => apiGet<StudioVersionsOut>(toVersionsPath(studioId))
    });
}

/** One version, for the robot's team alone. */
export function useVersionQuery(studioId: string, number: number) {
    return useQuery({
        queryKey: [...versionsQueryKey(studioId), number],
        queryFn: () =>
            apiGet<StudioVersionOut>(`${toVersionsPath(studioId)}/${number}`)
    });
}

/**
 * Two versions to compare, for the robot's team alone. Read once a visit, since each read is counted. Without them, all
 * that a proposal changes.
 */
export function useComparedQuery(studioId: string, from?: number, to?: number) {
    return useQuery({
        queryKey: [STUDIOS_KEY, studioId, "compare", from, to],
        queryFn: () =>
            apiGet<ComparedVersionsOut>(`${toStudioPath(studioId)}/compare`, {
                query: {
                    ...(from !== undefined && { from: String(from) }),
                    ...(to !== undefined && { to: String(to) })
                }
            }),
        staleTime: Infinity,
        placeholderData: keepPreviousData
    });
}

export function useNameVersionMutation(studioId: string) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ number, name }: { number: number } & VersionNameIn) =>
            apiPut<StudioVersionsOut>(`${toVersionsPath(studioId)}/${number}`, {
                body: { name } satisfies VersionNameIn
            }),
        onError: (error) =>
            showReportableErrorToast(m.studioVersionRenameFailed(), error),
        onSettled: () =>
            queryClient.invalidateQueries({
                queryKey: versionsQueryKey(studioId)
            })
    });
}

/** Makes an earlier version the robot's newest again, under the same name. */
export function useRestoreVersionMutation(studioId: string) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (number: number) =>
            apiPost<StudioVersionsOut>(toVersionsPath(studioId), {
                body: { from: number } satisfies NewVersionIn
            }),
        onError: (error) =>
            showReportableErrorToast(m.studioVersionRestoreFailed(), error),
        // The robot itself, its versions, and the list's picture of it
        onSettled: () =>
            queryClient.invalidateQueries({ queryKey: studiosQueryKey })
    });
}

export function useDeleteVersionMutation(studioId: string) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (number: number) =>
            apiDelete(`${toVersionsPath(studioId)}/${number}`),
        onError: (error) =>
            showReportableErrorToast(m.studioVersionDeleteFailed(), error),
        onSettled: () =>
            queryClient.invalidateQueries({
                queryKey: versionsQueryKey(studioId)
            })
    });
}

/** A robot's proposals, for its team alone. */
export function useProposalsQuery(studioId: string, isEnabled = true) {
    return useQuery({
        queryKey: [STUDIOS_KEY, studioId, "proposals"],
        queryFn: () =>
            apiGet<StudioProposalsOut>(`${toStudioPath(studioId)}/proposals`),
        enabled: isEnabled,
        refetchInterval: COMMENTS_REFRESH_MS
    });
}

/** Makes a proposal its robot's newest version. */
export function useMergeProposalMutation(proposalId: string) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: () =>
            apiPost<StudioProposalsOut>(
                `${toStudioPath(proposalId)}/proposal/merge`
            ),
        onError: (error) =>
            showReportableErrorToast(m.studioProposalMergeFailed(), error),
        // Not waited for, as the robot opens on success
        onSettled: () =>
            void queryClient.invalidateQueries({ queryKey: studiosQueryKey })
    });
}

export function useProposalStatusMutation(proposalId: string) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (status: ProposalStatusIn["status"]) =>
            apiPost<StudioProposalsOut>(
                `${toStudioPath(proposalId)}/proposal/status`,
                { body: { status } satisfies ProposalStatusIn }
            ),
        onError: (error) =>
            showReportableErrorToast(m.studioSaveFailed(), error),
        onSettled: () =>
            queryClient.invalidateQueries({ queryKey: studiosQueryKey })
    });
}

export function useDeleteProposalMutation(proposalId: string) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: () => apiDelete(toStudioPath(proposalId)),
        onError: (error) =>
            showReportableErrorToast(m.studioProposalDeleteFailed(), error),
        onSettled: () =>
            queryClient.invalidateQueries({ queryKey: studiosQueryKey })
    });
}
