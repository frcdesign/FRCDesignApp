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
import { useEffect, useId, useMemo } from "react";
import type {
    ArticleChangeOut,
    ArticleChangesOut,
    ArticleHitsOut,
    ArticleReviewsOut,
    ArticlesOut,
    MarkArticleIn,
    NewArticleIn,
    NewArticleOut,
    ReplaceArticleIn,
    SeenArticleIn,
    SinceMarkedOut,
    UndoArticleIn
} from "@backend/features/aster/articles-contract";
import {
    ARTICLES_ID,
    articlePicturePath,
    COMPONENT_PICTURES_PATH,
    type ArticlePictures,
    type DesignExample,
    EXAMPLES_PATH,
    type ComparedVersionsOut,
    type CreateDesignIn,
    type NewDesignComment,
    type DesignCommentsOut,
    type DesignDocument,
    type NewProposalIn,
    type NewProposalOut,
    type ProposalStatusIn,
    type DesignOut,
    type DesignProposalsOut,
    type DesignSettingsIn,
    type DesignsOut,
    type DesignVersionOut,
    type DesignVersionsOut,
    type NewVersionIn,
    type UploadKeyOut,
    type VersionNameIn
} from "@backend/features/aster/contract";
import { PushType } from "@backend/features/push/contract";
import { type DesignRecord } from "@backend/features/aster/records-contract";
import {
    type Article,
    FRONT_PAGE,
    type ArticleId,
    ARTICLES
} from "../../../../skill/src/assembly/articles.ts";
import type { ReviewedPiece } from "../../../../skill/src/assembly/article-marks.ts";
import {
    isArticleId,
    summarizeArticle
} from "../../../../skill/src/assembly/read-article.ts";
import { needsReply } from "../../../../skill/src/assembly/comment.ts";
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
import {
    AppError,
    handleAppError,
    showReportableErrorToast
} from "../../lib/errors";
import {
    renderNotification,
    showLoadingToast,
    showSuccessToast
} from "../../lib/notifications";
import {
    connectPushes,
    subscribePushConnection,
    subscribePushes
} from "../../lib/push-socket";
import { retryUnexpected } from "../../lib/query-client";
import { takeTurns } from "../../lib/take-turns";
import { m } from "../../paraglide/messages";
import {
    type ImportFrom,
    type ImportProgress,
    importRobot
} from "./import/import-robot";
import type { CommentReply, Unread } from "../assemblies/comments";
import { useAccessData } from "../auth/access-level";
import { withSafeLinks } from "./safe-links";

const DESIGNS_KEY = "designs";

export const designsQueryKey = [DESIGNS_KEY];

export function designQueryKey(designId: string, link: string | undefined) {
    return [DESIGNS_KEY, designId, link ?? ""];
}

/** What the keys of a robot's files' queries have after its id. */
const FILE_KEYS = ["scene", "pack", "report", "compare"];

export function toDesignPath(designId: string): string {
    return `/designs/${encodeURIComponent(designId)}`;
}

/** What a request sends to be let in by a view-only link. */
function linkQuery(link: string | undefined): Record<string, string> {
    return link ? { link } : {};
}

/** Signed out, only the examples. */
export function useDesignsQuery() {
    const { isPending } = useAccessData();
    return useQuery({
        queryKey: designsQueryKey,
        queryFn: () => apiGet<DesignsOut>("/designs"),
        enabled: !isPending
    });
}

/** Read once a visit, and again only when it changes or a file it names is gone. */
export function useDesignQuery(designId: string, link: string | undefined) {
    const { isPending } = useAccessData();
    return useQuery({
        queryKey: designQueryKey(designId, link),
        queryFn: ({ client, queryKey }) => {
            const isOpen = client.getQueryData(queryKey) !== undefined;
            return apiGet<DesignOut>(toDesignPath(designId), {
                query: {
                    ...linkQuery(link),
                    // Counted as an opening without it
                    ...(isOpen && { again: "" })
                }
            });
        },
        enabled: !isPending,
        staleTime: Infinity
    });
}

/** Keeps a robot's page as the robot now is, for as long as it's open. */
export function useDesignPushes(designId: string): void {
    const queryClient = useQueryClient();
    useEffect(() => {
        // One under way when it changes could have read it from before
        const readAgain = () =>
            void queryClient.invalidateQueries({
                queryKey: [DESIGNS_KEY, designId],
                // A file's never changes
                predicate: ({ queryKey: [, , what] }) =>
                    !FILE_KEYS.includes(what as string)
            });
        const stops = [
            subscribePushes((message) => {
                if (
                    message.type === PushType.DESIGN &&
                    message.designId === designId
                ) {
                    readAgain();
                }
                if (
                    message.type === PushType.DESIGN_AGENTS &&
                    message.designId === designId
                ) {
                    void queryClient.invalidateQueries({
                        queryKey: commentsQueryKey(designId)
                    });
                }
            }),
            // It could have changed before this was listening
            subscribePushConnection((isConnected) => {
                if (isConnected) readAgain();
            }),
            connectPushes({ designId })
        ];
        return () => stops.forEach((stop) => stop());
    }, [queryClient, designId]);
}

function isGone(error: unknown): boolean {
    return (
        error instanceof AppError &&
        error.request?.status === HttpStatus.NOT_FOUND
    );
}

/** What articles draw from, which a deploy replaces under a page that's open. */
const EXAMPLES_KEY = [DESIGNS_KEY, "examples"];

/** Reads one of a robot's files. One that's gone was replaced while the page was open, so the robot is read again. */
async function readFile<Value>(
    client: QueryClient,
    designId: string,
    link: string | undefined,
    read: () => Promise<Value>
): Promise<Value> {
    try {
        return await read();
    } catch (error) {
        if (isGone(error)) {
            for (const queryKey of [
                designQueryKey(designId, link),
                EXAMPLES_KEY
            ]) {
                await client.invalidateQueries(
                    { queryKey },
                    { cancelRefetch: false }
                );
            }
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
    document: DesignDocument;
    scene: AssemblyScene;
}

/** The assembly shown, which stays the last one until the next has arrived. */
export function useSceneQuery(
    designId: string,
    link: string | undefined,
    /** Absent until it's known which. */
    document: DesignDocument | undefined
) {
    return useQuery({
        queryKey: [
            DESIGNS_KEY,
            designId,
            "scene",
            document?.file,
            document?.scene
        ],
        queryFn: document
            ? async ({ signal, client }): Promise<ShownDocument> => {
                  const scene = await readFile(client, designId, link, () =>
                      apiGet<AssemblyScene>(
                          `${toDesignPath(designId)}/files/${document.scene}`,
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

/** Of a component that articles name. */
export function useComponentPicture(id: string): string | undefined {
    const { data } = useQuery({
        queryKey: ["component-pictures"],
        queryFn: async ({ signal }): Promise<ArticlePictures> => {
            const found = await fetch(COMPONENT_PICTURES_PATH, { signal });
            if (!found.ok) throw new Error(`No pictures: ${found.status}`);
            return found.json() as Promise<ArticlePictures>;
        },
        staleTime: Infinity
    });
    const hash = data?.[id];
    return hash && articlePicturePath(hash);
}

/** An example robot's assembly, or the whole robot without a file. Not counted as opening it, as `useDesignQuery` is. */
export function useExampleDocumentQuery(robotId: string, file?: string) {
    const choose = (documents: DesignDocument[] = []) =>
        documents.find((each) => each.file === file) ?? documents.at(0);
    const examples = useQuery({
        queryKey: EXAMPLES_KEY,
        queryFn: async ({ signal }): Promise<DesignExample[]> => {
            const found = await fetch(EXAMPLES_PATH, { signal });
            if (!found.ok) throw new Error(`No examples: ${found.status}`);
            return found.json() as Promise<DesignExample[]>;
        },
        staleTime: Infinity
    });
    const example = examples.data?.find(({ id }) => id === robotId);
    // A team's article can show the team's own robot
    const hosted = useQuery({
        queryKey: [DESIGNS_KEY, robotId, "shown"],
        queryFn: () =>
            // Reading an article isn't opening its robots
            apiGet<DesignOut>(toDesignPath(robotId), { query: { again: "" } }),
        enabled: examples.isSuccess && !example
    });
    return {
        data: choose(example?.manifest.documents ?? hosted.data?.documents),
        error: examples.error ?? hosted.error
    };
}

/** Under the id comments on Aster's own are, for a push to have them all read again. */
const ARTICLES_KEY = [DESIGNS_KEY, ARTICLES_ID];
const ARTICLES_PATH = "/articles";

/** What comments on an article are under: all of Aster's own are as one, and each of a team's is by itself. */
export function commentedIdOf(topic: string): string {
    return topic === FRONT_PAGE || isArticleId(topic) ? ARTICLES_ID : topic;
}

/** The built-in ones until the rest have come. */
export function useArticlesQuery() {
    const { isPending } = useAccessData();
    return useQuery({
        queryKey: [...ARTICLES_KEY, "list"],
        queryFn: () => apiGet<ArticlesOut>(ARTICLES_PATH),
        // Whose teams' it lists isn't known before
        enabled: !isPending,
        placeholderData: {
            articles: Object.entries(ARTICLES).map(([topic, article]) => ({
                topic: topic as ArticleId,
                ...summarizeArticle(article)
            }))
        }
    });
}

export function useArticleSearch(query: string) {
    return useQuery({
        queryKey: [...ARTICLES_KEY, "search", query],
        queryFn: () =>
            apiGet<ArticleHitsOut>(`${ARTICLES_PATH}/search`, {
                query: { q: query }
            }),
        enabled: query !== "",
        placeholderData: keepPreviousData
    });
}

function toArticlePath(topic: string): string {
    return `${ARTICLES_PATH}/${encodeURIComponent(topic)}`;
}

/** The built-in one until it has come, which is nearly always the same. */
export function useArticleQuery(topic: string) {
    return useQuery({
        queryKey: articleQueryKey(topic),
        queryFn: () => apiGet<Article>(toArticlePath(topic)),
        placeholderData: isArticleId(topic) ? ARTICLES[topic] : undefined
    });
}

export function articleQueryKey(topic: string) {
    return [DESIGNS_KEY, commentedIdOf(topic), "article", topic];
}

export function useArticleChangesQuery(topic: string, isEnabled: boolean) {
    return useQuery({
        queryKey: [DESIGNS_KEY, commentedIdOf(topic), "changes", topic],
        queryFn: () =>
            apiGet<ArticleChangesOut>(`${toArticlePath(topic)}/changes`),
        enabled: isEnabled
    });
}

export function useArticleChangeQuery(topic: string, number: number) {
    return useQuery({
        queryKey: [DESIGNS_KEY, commentedIdOf(topic), "change", topic, number],
        queryFn: () =>
            apiGet<ArticleChangeOut>(
                `${toArticlePath(topic)}/changes/${number}`
            )
    });
}

/** Has an article read again, and the lists its title is in. */
function useReadArticlesAgain(topic: string) {
    const queryClient = useQueryClient();
    return () =>
        Promise.all(
            [ARTICLES_KEY, [DESIGNS_KEY, commentedIdOf(topic)]].map(
                (queryKey) => queryClient.invalidateQueries({ queryKey })
            )
        );
}

/** Puts back what a change to an article replaced. */
export function useUndoArticleMutation(topic: string) {
    const readAgain = useReadArticlesAgain(topic);
    return useMutation({
        mutationFn: (body: UndoArticleIn) =>
            apiPost<Article>(`${toArticlePath(topic)}/undo`, { body }),
        onError: (error) =>
            showReportableErrorToast(m.asterArticleUndoFailed(), error),
        onSettled: readAgain
    });
}

const reviewsQueryKey = [DESIGNS_KEY, ARTICLES_ID, "reviews"];

/** How much of each of Aster's own articles is marked, for admins. */
export function useArticleReviewsQuery(isEnabled: boolean) {
    return useQuery({
        queryKey: reviewsQueryKey,
        queryFn: () => apiGet<ArticleReviewsOut>(`${ARTICLES_PATH}/reviews`),
        enabled: isEnabled
    });
}

/** Marks some of an article, or keeps a changed piece's mark. */
export function useMarkArticleMutation(topic: string) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (body: MarkArticleIn | SeenArticleIn) =>
            apiPut<ReviewedPiece[]>(
                `${toArticlePath(topic)}/${"piece" in body ? "seen" : "mark"}`,
                { body }
            ),
        onSuccess: (pieces) =>
            queryClient.setQueryData<ArticleReviewsOut>(
                reviewsQueryKey,
                (old) => ({ reviews: { ...old?.reviews, [topic]: pieces } })
            ),
        onError: (error) => handleAppError(error, m.asterMarkFailed())
    });
}

export function useSinceMarkedQuery(topic: string, piece: string) {
    return useQuery({
        queryKey: [DESIGNS_KEY, ARTICLES_ID, "since", topic, piece],
        queryFn: () =>
            apiGet<SinceMarkedOut>(`${toArticlePath(topic)}/since`, {
                query: { piece }
            })
    });
}

interface AddArticleIn {
    teamId?: string;
    file: File;
}

/** Adds a team's own from its JSON file. The server says what's wrong with one. */
export function useAddArticleMutation() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async ({ teamId, file }: AddArticleIn) => {
            const body: NewArticleIn = { teamId, content: await file.text() };
            return apiPost<NewArticleOut>(ARTICLES_PATH, { body });
        },
        onError: (error) => handleAppError(error, m.asterArticleAddFailed()),
        onSettled: () =>
            queryClient.invalidateQueries({ queryKey: ARTICLES_KEY })
    });
}

export function useReplaceArticleMutation(topic: string, base: number) {
    const readAgain = useReadArticlesAgain(topic);
    return useMutation({
        mutationFn: async (file: File) => {
            const body: ReplaceArticleIn = { base, content: await file.text() };
            return apiPut<Article>(toArticlePath(topic), { body });
        },
        onSuccess: () => showSuccessToast(m.asterArticleUpdated()),
        onError: (error) => handleAppError(error, m.asterArticleUpdateFailed()),
        onSettled: readAgain
    });
}

export function useDeleteArticleMutation(topic: string) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: () => apiDelete(toArticlePath(topic)),
        onError: (error) => handleAppError(error, m.asterArticleDeleteFailed()),
        onSettled: () =>
            queryClient.invalidateQueries({ queryKey: ARTICLES_KEY })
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
    designId: string,
    link: string | undefined,
    scene: AssemblyScene | undefined,
    /** The parts to read the packs of. All of them, without. */
    only?: ReadonlySet<string>
) {
    const needed = new Set(
        scene?.parts.flatMap(({ id, model }) =>
            !only || only.has(id) ? (scene.models[model].packed?.[0] ?? []) : []
        )
    );
    return useQueries({
        queries: (scene?.packs ?? []).map((pack, i) => ({
            enabled: needed.has(i),
            queryKey: [DESIGNS_KEY, designId, "pack", pack],
            queryFn: async ({ signal, client }: QueryFunctionContext) => {
                const meshes = await inTurn(async () =>
                    unpackMeshes(
                        await readFile(client, designId, link, () =>
                            apiGetGzipped(
                                `${toDesignPath(designId)}/packs/${pack}`,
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
    designId: string,
    link: string | undefined,
    document: DesignDocument
) {
    return useQuery({
        queryKey: [DESIGNS_KEY, designId, "report", document.report],
        queryFn: ({ signal, client }) =>
            readFile(client, designId, link, () =>
                apiGet<Report>(
                    `${toDesignPath(designId)}/files/${document.report}`,
                    { query: linkQuery(link), cacheId: document.report, signal }
                )
            ),
        ...FILE_QUERY
    });
}

/** How often a page left open looks for what teammates and agents wrote. */
const COMMENTS_REFRESH_MS = 60_000;
/** The same, while an AI is on one or could soon be. */
const WAITING_REFRESH_MS = 15_000;

export function commentsQueryKey(designId: string) {
    return [DESIGNS_KEY, designId, "comments"];
}

export function commentPictureUrl(designId: string, commentId: string): string {
    return `/api${toDesignPath(designId)}/comments/${commentId}/picture`;
}

/** For the robot's team alone. */
export function useCommentsQuery(designId: string, isEnabled: boolean) {
    return useQuery({
        queryKey: commentsQueryKey(designId),
        queryFn: () =>
            apiGet<DesignCommentsOut>(`${toDesignPath(designId)}/comments`),
        enabled: isEnabled,
        refetchInterval: ({ state }) =>
            !state.data || state.data.comments.some(needsReply)
                ? WAITING_REFRESH_MS
                : COMMENTS_REFRESH_MS
    });
}

/** Keeps comments that weren't read from being taken for none. */
export function useUnread({
    data,
    isError,
    refetch
}: ReturnType<typeof useCommentsQuery>): Unread | undefined {
    const isRead = data !== undefined;
    return useMemo(
        () =>
            isRead
                ? undefined
                : { isFailed: isError, retry: () => void refetch() },
        [isRead, isError, refetch]
    );
}

/** Adds a comment, or a reply to the one named. Whoever sends it says that it failed. */
export function useSendCommentMutation(designId: string) {
    const queryClient = useQueryClient();
    const queryKey = commentsQueryKey(designId);
    return useMutation({
        // Each answers with every comment, so an earlier one's mustn't come last
        scope: { id: `send-comment-${designId}` },
        mutationFn: ({ to, body }: SentComment) =>
            apiPost<DesignCommentsOut>(
                `${toDesignPath(designId)}/comments${to ? `/${to}` : ""}`,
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
    | { to?: undefined; body: NewDesignComment }
    | { to: string; body: CommentReply };

export function useCreateDesignMutation() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (body: CreateDesignIn) =>
            apiPost<UploadKeyOut>("/designs", { body }),
        onError: (error) =>
            showReportableErrorToast(m.asterCreateFailed(), error),
        onSettled: () =>
            queryClient.invalidateQueries({
                queryKey: designsQueryKey,
                exact: true
            })
    });
}

interface ImportRobotIn {
    from: ImportFrom;
    robot: CreateDesignIn;
}

/** Goes on after its form closes, and says how far it is in a toast. */
export function useImportRobotMutation(onOpen: (designId: string) => void) {
    const queryClient = useQueryClient();
    const toastId = useId();
    return useMutation({
        mutationFn: async ({ from, robot }: ImportRobotIn) => {
            window.addEventListener("beforeunload", keepOpen);
            try {
                return await importRobot(from, robot, (progress) =>
                    showLoadingToast(importProgress(progress), toastId)
                );
            } finally {
                window.removeEventListener("beforeunload", keepOpen);
            }
        },
        onSuccess: (id, { robot: { name } }) =>
            showSuccessToast(
                renderNotification(m.asterImported({ name }), {
                    text: m.asterVersionOpen(),
                    onClick: () => onOpen(id)
                }),
                toastId
            ),
        onError: (error) =>
            handleAppError(error, m.asterImportFailed(), toastId),
        onSettled: () =>
            queryClient.invalidateQueries({ queryKey: designsQueryKey })
    });
}

/** Has the browser ask before the page is closed. */
function keepOpen(event: BeforeUnloadEvent): void {
    event.preventDefault();
}

function importProgress(progress: ImportProgress): string {
    switch (progress) {
        case "exporting":
            return m.asterImportExporting();
        case "receiving":
            return m.asterImportReceiving();
        case "reading":
            return m.asterImportReading();
        case "matching":
            return m.asterImportMatching();
        case "building":
            return m.asterImportBuilding();
        case "uploading":
            return m.asterImportUploading();
    }
}

export function useDesignSettingsMutation(
    designId: string,
    link: string | undefined
) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (body: DesignSettingsIn) =>
            apiPost<DesignOut>(`${toDesignPath(designId)}/settings`, { body }),
        onSuccess: (design) =>
            queryClient.setQueryData(designQueryKey(designId, link), design),
        onError: (error) =>
            showReportableErrorToast(m.asterSaveFailed(), error),
        onSettled: () =>
            queryClient.invalidateQueries({
                queryKey: designsQueryKey,
                exact: true
            })
    });
}

export function useNewUploadKeyMutation(designId: string) {
    return useMutation({
        mutationFn: () =>
            apiPost<UploadKeyOut>(`${toDesignPath(designId)}/upload-key`),
        onError: (error) => showReportableErrorToast(m.asterKeyFailed(), error)
    });
}

export function useDeleteDesignMutation(designId: string) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: () => apiDelete(toDesignPath(designId)),
        onError: (error) =>
            showReportableErrorToast(m.asterDeleteFailed(), error),
        onSettled: () =>
            queryClient.invalidateQueries({
                queryKey: designsQueryKey,
                exact: true
            })
    });
}

function versionsQueryKey(designId: string) {
    return [DESIGNS_KEY, designId, "versions"];
}

function toVersionsPath(designId: string): string {
    return `${toDesignPath(designId)}/versions`;
}

/** For the robot's team alone. */
export function useVersionsQuery(designId: string, isEnabled = true) {
    return useQuery({
        queryKey: versionsQueryKey(designId),
        queryFn: () => apiGet<DesignVersionsOut>(toVersionsPath(designId)),
        enabled: isEnabled
    });
}

/** One version, for the robot's team alone. */
export function useVersionQuery(designId: string, number: number) {
    return useQuery({
        queryKey: [...versionsQueryKey(designId), number],
        queryFn: () =>
            apiGet<DesignVersionOut>(`${toVersionsPath(designId)}/${number}`)
    });
}

/**
 * Two versions to compare, for the robot's team alone. Read once a visit, since each read is counted. Without them, all
 * that a proposal changes.
 */
export function useComparedQuery(designId: string, from?: number, to?: number) {
    return useQuery({
        queryKey: [DESIGNS_KEY, designId, "compare", from, to],
        queryFn: () =>
            apiGet<ComparedVersionsOut>(`${toDesignPath(designId)}/compare`, {
                query: {
                    ...(from !== undefined && { from: String(from) }),
                    ...(to !== undefined && { to: String(to) })
                }
            }),
        staleTime: Infinity,
        placeholderData: keepPreviousData
    });
}

export function useNameVersionMutation(designId: string) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ number, name }: { number: number } & VersionNameIn) =>
            apiPut<DesignVersionsOut>(`${toVersionsPath(designId)}/${number}`, {
                body: { name } satisfies VersionNameIn
            }),
        onError: (error) =>
            showReportableErrorToast(m.asterVersionRenameFailed(), error),
        onSettled: () =>
            queryClient.invalidateQueries({
                queryKey: versionsQueryKey(designId)
            })
    });
}

/** Makes an earlier version the robot's newest again, under the same name. */
export function useRestoreVersionMutation(designId: string) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (number: number) =>
            apiPost<DesignVersionsOut>(toVersionsPath(designId), {
                body: { from: number } satisfies NewVersionIn
            }),
        onError: (error) =>
            showReportableErrorToast(m.asterVersionRestoreFailed(), error),
        // The robot itself, its versions, and the list's picture of it
        onSettled: () =>
            queryClient.invalidateQueries({ queryKey: designsQueryKey })
    });
}

export function useDeleteVersionMutation(designId: string) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (number: number) =>
            apiDelete(`${toVersionsPath(designId)}/${number}`),
        onError: (error) =>
            showReportableErrorToast(m.asterVersionDeleteFailed(), error),
        onSettled: () =>
            queryClient.invalidateQueries({
                queryKey: versionsQueryKey(designId)
            })
    });
}

/** A robot's workspaces, for its team alone. */
export function useProposalsQuery(designId: string, isEnabled = true) {
    return useQuery({
        queryKey: [DESIGNS_KEY, designId, "proposals"],
        queryFn: () =>
            apiGet<DesignProposalsOut>(`${toDesignPath(designId)}/proposals`),
        enabled: isEnabled,
        refetchInterval: COMMENTS_REFRESH_MS
    });
}

/** Copies a robot as it is now into a workspace of its own. */
export function useCreateWorkspaceMutation(robotId: string) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (body: NewProposalIn) =>
            apiPost<NewProposalOut>(`${toDesignPath(robotId)}/proposals`, {
                body
            }),
        onError: (error) =>
            showReportableErrorToast(m.asterWorkspaceCreateFailed(), error),
        // Not waited for, as the workspace opens on success
        onSettled: () =>
            void queryClient.invalidateQueries({ queryKey: designsQueryKey })
    });
}

/** Brings main's newest into a workspace nobody has changed. */
export function useUpdateProposalMutation(proposalId: string) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: () =>
            apiPost(`${toDesignPath(proposalId)}/proposal/update`),
        onError: (error) =>
            showReportableErrorToast(m.asterWorkspaceUpdateFailed(), error),
        onSettled: () =>
            queryClient.invalidateQueries({ queryKey: designsQueryKey })
    });
}

/** Makes a workspace its robot's newest version. */
export function useMergeProposalMutation(proposalId: string) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: () =>
            apiPost<DesignProposalsOut>(
                `${toDesignPath(proposalId)}/proposal/merge`
            ),
        onError: (error) =>
            showReportableErrorToast(m.asterWorkspaceMergeFailed(), error),
        // Not waited for, as the robot opens on success
        onSettled: () =>
            void queryClient.invalidateQueries({ queryKey: designsQueryKey })
    });
}

export function useProposalStatusMutation(proposalId: string) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (status: ProposalStatusIn["status"]) =>
            apiPost(`${toDesignPath(proposalId)}/proposal/status`, {
                body: { status } satisfies ProposalStatusIn
            }),
        onError: (error) =>
            showReportableErrorToast(m.asterSaveFailed(), error),
        onSettled: () =>
            queryClient.invalidateQueries({ queryKey: designsQueryKey })
    });
}

export function useDeleteProposalMutation(proposalId: string) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: () => apiDelete(toDesignPath(proposalId)),
        onError: (error) =>
            showReportableErrorToast(m.asterWorkspaceDeleteFailed(), error),
        onSettled: () =>
            queryClient.invalidateQueries({ queryKey: designsQueryKey })
    });
}

/** Says when a robot played, which makes it a past one. */
export function useSaveRecordMutation(
    designId: string,
    link: string | undefined
) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (body: DesignRecord) =>
            apiPut<DesignOut>(`${toDesignPath(designId)}/record`, { body }),
        onSuccess: (design) =>
            queryClient.setQueryData(designQueryKey(designId, link), design),
        onError: (error) =>
            showReportableErrorToast(m.asterSaveFailed(), error),
        onSettled: () =>
            queryClient.invalidateQueries({
                queryKey: designsQueryKey,
                exact: true
            })
    });
}
