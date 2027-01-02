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
import { useCallback, useEffect, useId, useMemo, useState } from "react";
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
import {
    robotsVersion,
    wikiVersion
} from "@backend/features/cache-versions/contract";
import {
    CHECKS_TOPIC,
    type ChecksOut
} from "@backend/features/aster/checks-contract";
import { type AgentPresence, PushType } from "@backend/features/push/contract";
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
import type { UploadedRobot } from "./uploaded-robot";
import {
    applyVersionPush,
    keptQuery,
    readVersionsAgain,
    useReaderVersions
} from "../../lib/reader-versions";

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
        ...keptQuery(
            (cacheId) => apiGet<DesignsOut>("/designs", { cacheId }),
            robotsVersion
        ),
        enabled: !isPending
    });
}

export function useDesignQuery(designId: string, link: string | undefined) {
    const { isPending } = useAccessData();
    return useQuery({
        queryKey: designQueryKey(designId, link),
        ...keptQuery((cacheId) =>
            apiGet<DesignOut>(toDesignPath(designId), {
                query: linkQuery(link),
                cacheId
            })
        ),
        enabled: !isPending
    });
}

/** Counts a visit to a robot, once it has opened. */
export function useCountOpening(
    designId: string,
    link: string | undefined,
    isOpen: boolean
): void {
    useEffect(() => {
        if (!isOpen) return;
        apiPost(`${toDesignPath(designId)}/opened`, {
            query: linkQuery(link)
        }).catch((error: unknown) =>
            console.warn("An opening wasn't counted", error)
        );
    }, [designId, link, isOpen]);
}

/** Has whatever a change made here changed read again. */
function useReadAgain(): () => Promise<void> {
    const queryClient = useQueryClient();
    return () => readVersionsAgain(queryClient);
}

/** Has a robot read again as it is now, and not as the browser kept it. */
export async function readDesignAgain(
    client: QueryClient,
    designId: string
): Promise<void> {
    await readVersionsAgain(client);
    await client.invalidateQueries(
        {
            queryKey: [DESIGNS_KEY, designId],
            // A file's never changes
            predicate: ({ queryKey: [, , what] }) =>
                !FILE_KEYS.includes(what as string)
        },
        { cancelRefetch: false }
    );
}

interface AsterPage {
    /** The robot it shows. */
    robotId?: string;
    /** What comments on its articles are under. */
    articlesId?: string;
}

/** Keeps every page of Aster's as what it shows now is, for as long as it's open. */
export function useAsterPushes({ robotId, articlesId }: AsterPage): void {
    const queryClient = useQueryClient();
    useReaderVersions();
    const designId = robotId ?? articlesId;
    useEffect(() => {
        const readAgentsAgain = () =>
            designId !== undefined &&
            void queryClient.invalidateQueries({
                queryKey: agentPresenceQueryKey(designId)
            });
        // Whoever is on its team is told of its versions. Anyone else is only told that it changed.
        const isVisited = () =>
            robotId !== undefined &&
            !queryClient
                .getQueriesData<Partial<DesignOut>>({
                    queryKey: [DESIGNS_KEY, robotId]
                })
                .some(([, data]) => data?.canComment);
        const readAgain = () =>
            void (robotId !== undefined && isVisited()
                ? readDesignAgain(queryClient, robotId)
                : readVersionsAgain(queryClient));
        const stops = [
            subscribePushes((message) => {
                switch (message.type) {
                    case PushType.CACHE_VERSION:
                        applyVersionPush(queryClient, message);
                        break;
                    case PushType.DESIGN:
                        if (message.designId === robotId && isVisited()) {
                            readAgain();
                        }
                        break;
                    case PushType.DESIGN_AGENTS:
                        if (message.designId === designId) readAgentsAgain();
                        break;
                }
            }),
            // It could have changed before this was listening
            subscribePushConnection((isConnected) => {
                if (!isConnected) return;
                readAgain();
                readAgentsAgain();
            }),
            connectPushes({ designId, isReader: true })
        ];
        return () => stops.forEach((stop) => stop());
    }, [queryClient, robotId, designId]);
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
    read: () => Promise<Value>
): Promise<Value> {
    try {
        return await read();
    } catch (error) {
        if (isGone(error)) {
            await readDesignAgain(client, designId);
            await client.invalidateQueries(
                { queryKey: EXAMPLES_KEY },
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
                  const scene = await readFile(client, designId, () =>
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

/** The server doesn't have these, so one let go of can't be read again. */
const BUILT_KEPT_MS = 60 * 60 * 1000;

/** Puts a robot built in this tab where its queries look, by the hashes that name its files, and answers with its report. */
export async function keepBuilt(
    client: QueryClient,
    designId: string,
    { manifest, files }: UploadedRobot
): Promise<Report> {
    const unzipped = (hash: string) =>
        new Response(
            new Response(files.get(hash)).body!.pipeThrough(
                new DecompressionStream("gzip")
            )
        );
    const keep = async <Value>(
        key: unknown[],
        read: () => Promise<Value>
    ): Promise<Value> => {
        return client.fetchQuery({
            queryKey: [DESIGNS_KEY, designId, ...key],
            queryFn: read,
            staleTime: Infinity,
            gcTime: BUILT_KEPT_MS,
            structuralSharing: false
        });
    };
    await Promise.all(
        (manifest.packs ?? []).map((pack) =>
            keep(["pack", pack], async () =>
                unpackMeshes(await unzipped(pack).arrayBuffer())
            )
        )
    );
    const [report] = await Promise.all(
        manifest.documents.map(async (document) => {
            await keep(
                ["scene", document.file, document.scene],
                async (): Promise<ShownDocument> => {
                    const scene = (await unzipped(
                        document.scene
                    ).json()) as AssemblyScene;
                    return { document, scene: withSafeLinks(scene) };
                }
            );
            return keep(
                ["report", document.report],
                () => unzipped(document.report).json() as Promise<Report>
            );
        })
    );
    return report;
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

/** An example robot's assembly, or the whole robot without a file. */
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
        ...keptQuery((cacheId) =>
            apiGet<DesignOut>(toDesignPath(robotId), { cacheId })
        ),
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
    return [FRONT_PAGE, CHECKS_TOPIC].includes(topic) || isArticleId(topic)
        ? ARTICLES_ID
        : topic;
}

/** The built-in ones until the rest have come. */
export function useArticlesQuery() {
    const { isPending } = useAccessData();
    return useQuery({
        queryKey: [...ARTICLES_KEY, "list"],
        ...keptQuery((cacheId) =>
            apiGet<ArticlesOut>(ARTICLES_PATH, { cacheId })
        ),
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
        ...keptQuery((cacheId) =>
            apiGet<ArticleHitsOut>(`${ARTICLES_PATH}/search`, {
                query: { q: query },
                cacheId
            })
        ),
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
        ...keptQuery(
            (cacheId) => apiGet<Article>(toArticlePath(topic), { cacheId }),
            isArticleId(topic) ? wikiVersion : undefined
        ),
        placeholderData: isArticleId(topic) ? ARTICLES[topic] : undefined
    });
}

export function articleQueryKey(topic: string) {
    return [DESIGNS_KEY, commentedIdOf(topic), "article", topic];
}

export function useArticleChangesQuery(topic: string, isEnabled: boolean) {
    return useQuery({
        queryKey: [DESIGNS_KEY, commentedIdOf(topic), "changes", topic],
        ...keptQuery((cacheId) =>
            apiGet<ArticleChangesOut>(`${toArticlePath(topic)}/changes`, {
                cacheId
            })
        ),
        enabled: isEnabled
    });
}

export function useArticleChangeQuery(topic: string, number: number) {
    return useQuery({
        queryKey: [DESIGNS_KEY, commentedIdOf(topic), "change", topic, number],
        ...keptQuery((cacheId) =>
            apiGet<ArticleChangeOut>(
                `${toArticlePath(topic)}/changes/${number}`,
                { cacheId }
            )
        )
    });
}

/** Puts back what a change to an article replaced. */
export function useUndoArticleMutation(topic: string) {
    const readAgain = useReadAgain();
    return useMutation({
        mutationFn: (body: UndoArticleIn) =>
            apiPost<Article>(`${toArticlePath(topic)}/undo`, { body }),
        onError: (error) =>
            showReportableErrorToast(m.asterArticleUndoFailed(), error),
        onSettled: readAgain
    });
}

/** What every check says, for admins. */
export function useChecksQuery(isEnabled: boolean) {
    return useQuery({
        queryKey: [...ARTICLES_KEY, CHECKS_TOPIC],
        ...keptQuery((cacheId) =>
            apiGet<ChecksOut>(toArticlePath(CHECKS_TOPIC), { cacheId })
        ),
        enabled: isEnabled
    });
}

const reviewsQueryKey = [DESIGNS_KEY, ARTICLES_ID, "reviews"];

/** How much of each of Aster's own articles is marked, for admins. */
export function useArticleReviewsQuery(isEnabled: boolean) {
    return useQuery({
        queryKey: reviewsQueryKey,
        ...keptQuery((cacheId) =>
            apiGet<ArticleReviewsOut>(`${ARTICLES_PATH}/reviews`, { cacheId })
        ),
        enabled: isEnabled
    });
}

/** Marks some of an article, or keeps a changed piece's mark. Whoever does says that it failed. */
export function useMarkArticleMutation(topic: string) {
    const queryClient = useQueryClient();
    const readAgain = useReadAgain();
    return useMutation({
        mutationFn: (body: MarkArticleIn | SeenArticleIn) =>
            apiPut<ReviewedPiece[]>(
                `${toArticlePath(topic)}/${"piece" in body ? "seen" : "mark"}`,
                { body }
            ),
        onSuccess: async (pieces) => {
            // One asked for before it was saved would put the old mark back
            await queryClient.cancelQueries({ queryKey: reviewsQueryKey });
            queryClient.setQueryData<ArticleReviewsOut>(
                reviewsQueryKey,
                (old) => ({ reviews: { ...old?.reviews, [topic]: pieces } })
            );
        },
        onError: (error) => console.error(error),
        onSettled: readAgain
    });
}

export function useSinceMarkedQuery(topic: string, piece: string) {
    return useQuery({
        queryKey: [DESIGNS_KEY, ARTICLES_ID, "since", topic, piece],
        ...keptQuery((cacheId) =>
            apiGet<SinceMarkedOut>(`${toArticlePath(topic)}/since`, {
                query: { piece },
                cacheId
            })
        )
    });
}

interface AddArticleIn {
    teamId?: string;
    file: File;
}

/** Adds a team's own from its JSON file. The server says what's wrong with one. */
export function useAddArticleMutation() {
    const readAgain = useReadAgain();
    return useMutation({
        mutationFn: async ({ teamId, file }: AddArticleIn) => {
            const body: NewArticleIn = { teamId, content: await file.text() };
            return apiPost<NewArticleOut>(ARTICLES_PATH, { body });
        },
        onError: (error) => handleAppError(error, m.asterArticleAddFailed()),
        onSettled: readAgain
    });
}

export function useReplaceArticleMutation(topic: string, base: number) {
    const readAgain = useReadAgain();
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
    const readAgain = useReadAgain();
    return useMutation({
        mutationFn: () => apiDelete(toArticlePath(topic)),
        onError: (error) => handleAppError(error, m.asterArticleDeleteFailed()),
        onSettled: readAgain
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
                        await readFile(client, designId, () =>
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
            readFile(client, designId, () =>
                apiGet<Report>(
                    `${toDesignPath(designId)}/files/${document.report}`,
                    { query: linkQuery(link), cacheId: document.report, signal }
                )
            ),
        ...FILE_QUERY
    });
}

/** How soon comments that couldn't be read are asked for again. */
const COMMENTS_RETRY_MS = 15_000;

export function commentsQueryKey(designId: string) {
    return [DESIGNS_KEY, designId, "comments"];
}

export function commentPictureUrl(designId: string, commentId: string): string {
    return `/api${toDesignPath(designId)}/comments/${commentId}/picture`;
}

/** For the robot's team alone. */
export function useCommentsQuery(designId: string, isEnabled: boolean) {
    const [now, setNow] = useState(Date.now);
    const query = useQuery({
        queryKey: commentsQueryKey(designId),
        ...keptQuery((cacheId) =>
            apiGet<DesignCommentsOut>(`${toDesignPath(designId)}/comments`, {
                cacheId
            })
        ),
        enabled: isEnabled,
        refetchInterval: ({ state }) => !state.data && COMMENTS_RETRY_MS,
        select: useCallback(
            ({ comments }: DesignCommentsOut) => ({
                comments: comments.map((comment) => ({
                    ...comment,
                    isWorking: (comment.workingUntil ?? 0) > now || undefined
                }))
            }),
            [now]
        )
    });
    // An AI that stops says nothing, so nothing is pushed either
    const workingUntil = query.data?.comments.flatMap((comment) =>
        comment.isWorking && comment.workingUntil ? comment.workingUntil : []
    );
    const next = workingUntil?.length ? Math.min(...workingUntil) : undefined;
    useEffect(() => {
        if (next === undefined) return;
        const timer = setTimeout(
            () => setNow(Date.now()),
            next - Date.now() + 1
        );
        return () => clearTimeout(timer);
    }, [next]);
    return query;
}

export function agentPresenceQueryKey(designId: string) {
    return [DESIGNS_KEY, designId, "agents"];
}

/** What agents are doing about a robot's comments, for its team alone. Pushed as it changes. */
export function useAgentPresenceQuery(designId: string, isEnabled: boolean) {
    return useQuery({
        queryKey: agentPresenceQueryKey(designId),
        queryFn: () =>
            apiGet<AgentPresence>(`${toDesignPath(designId)}/comments/agents`),
        enabled: isEnabled
    });
}

/** Keeps what wasn't read from being taken for nothing. */
export function useUnread({
    data,
    isError,
    refetch
}: Pick<UseQueryResult, "data" | "isError" | "refetch">): Unread | undefined {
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
    const readAgain = useReadAgain();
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
        },
        onSettled: readAgain
    });
}

type SentComment =
    | { to?: undefined; body: NewDesignComment }
    | { to: string; body: CommentReply };

export function useCreateDesignMutation() {
    const readAgain = useReadAgain();
    return useMutation({
        mutationFn: (body: CreateDesignIn) =>
            apiPost<UploadKeyOut>("/designs", { body }),
        onError: (error) =>
            showReportableErrorToast(m.asterCreateFailed(), error),
        onSettled: readAgain
    });
}

interface ImportRobotIn {
    from: ImportFrom;
    robot: CreateDesignIn;
}

/** Goes on after its form closes, and says how far it is in a toast. */
export function useImportRobotMutation(onOpen: (designId: string) => void) {
    const readAgain = useReadAgain();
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
        onSettled: readAgain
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
    const readAgain = useReadAgain();
    return useMutation({
        mutationFn: (body: DesignSettingsIn) =>
            apiPost<DesignOut>(`${toDesignPath(designId)}/settings`, { body }),
        onSuccess: (design) =>
            queryClient.setQueryData(designQueryKey(designId, link), design),
        onError: (error) =>
            showReportableErrorToast(m.asterSaveFailed(), error),
        onSettled: readAgain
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
    const readAgain = useReadAgain();
    return useMutation({
        mutationFn: () => apiDelete(toDesignPath(designId)),
        onError: (error) =>
            showReportableErrorToast(m.asterDeleteFailed(), error),
        onSettled: readAgain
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
        ...keptQuery((cacheId) =>
            apiGet<DesignVersionsOut>(toVersionsPath(designId), { cacheId })
        ),
        enabled: isEnabled
    });
}

/** One version, for the robot's team alone. */
export function useVersionQuery(designId: string, number: number) {
    return useQuery({
        queryKey: [...versionsQueryKey(designId), number],
        ...keptQuery((cacheId) =>
            apiGet<DesignVersionOut>(`${toVersionsPath(designId)}/${number}`, {
                cacheId
            })
        )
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
    const readAgain = useReadAgain();
    return useMutation({
        mutationFn: ({ number, name }: { number: number } & VersionNameIn) =>
            apiPut<DesignVersionsOut>(`${toVersionsPath(designId)}/${number}`, {
                body: { name } satisfies VersionNameIn
            }),
        onError: (error) =>
            showReportableErrorToast(m.asterVersionRenameFailed(), error),
        onSettled: readAgain
    });
}

/** Makes an earlier version the robot's newest again, under the same name. */
export function useRestoreVersionMutation(designId: string) {
    const readAgain = useReadAgain();
    return useMutation({
        mutationFn: (number: number) =>
            apiPost<DesignVersionsOut>(toVersionsPath(designId), {
                body: { from: number } satisfies NewVersionIn
            }),
        onError: (error) =>
            showReportableErrorToast(m.asterVersionRestoreFailed(), error),
        // The robot itself, its versions, and the list's picture of it
        onSettled: readAgain
    });
}

export function useDeleteVersionMutation(designId: string) {
    const readAgain = useReadAgain();
    return useMutation({
        mutationFn: (number: number) =>
            apiDelete(`${toVersionsPath(designId)}/${number}`),
        onError: (error) =>
            showReportableErrorToast(m.asterVersionDeleteFailed(), error),
        onSettled: readAgain
    });
}

/** A robot's workspaces, for its team alone. */
export function useProposalsQuery(designId: string, isEnabled = true) {
    return useQuery({
        queryKey: [DESIGNS_KEY, designId, "proposals"],
        ...keptQuery((cacheId) =>
            apiGet<DesignProposalsOut>(`${toDesignPath(designId)}/proposals`, {
                cacheId
            })
        ),
        enabled: isEnabled
    });
}

/** Copies a robot as it is now into a workspace of its own. */
export function useCreateWorkspaceMutation(robotId: string) {
    const readAgain = useReadAgain();
    return useMutation({
        mutationFn: (body: NewProposalIn) =>
            apiPost<NewProposalOut>(`${toDesignPath(robotId)}/proposals`, {
                body
            }),
        onError: (error) =>
            showReportableErrorToast(m.asterWorkspaceCreateFailed(), error),
        // Not waited for, as the workspace opens on success
        onSettled: () => void readAgain()
    });
}

/** Brings main's newest into a workspace nobody has changed. */
export function useUpdateProposalMutation(proposalId: string) {
    const readAgain = useReadAgain();
    return useMutation({
        mutationFn: () =>
            apiPost(`${toDesignPath(proposalId)}/proposal/update`),
        onError: (error) =>
            showReportableErrorToast(m.asterWorkspaceUpdateFailed(), error),
        onSettled: readAgain
    });
}

/** Makes a workspace its robot's newest version. */
export function useMergeProposalMutation(proposalId: string) {
    const readAgain = useReadAgain();
    return useMutation({
        mutationFn: () =>
            apiPost<DesignProposalsOut>(
                `${toDesignPath(proposalId)}/proposal/merge`
            ),
        onError: (error) =>
            showReportableErrorToast(m.asterWorkspaceMergeFailed(), error),
        // Not waited for, as the robot opens on success
        onSettled: () => void readAgain()
    });
}

export function useProposalStatusMutation(proposalId: string) {
    const readAgain = useReadAgain();
    return useMutation({
        mutationFn: (status: ProposalStatusIn["status"]) =>
            apiPost(`${toDesignPath(proposalId)}/proposal/status`, {
                body: { status } satisfies ProposalStatusIn
            }),
        onError: (error) =>
            showReportableErrorToast(m.asterSaveFailed(), error),
        onSettled: readAgain
    });
}

export function useDeleteProposalMutation(proposalId: string) {
    const readAgain = useReadAgain();
    return useMutation({
        mutationFn: () => apiDelete(toDesignPath(proposalId)),
        onError: (error) =>
            showReportableErrorToast(m.asterWorkspaceDeleteFailed(), error),
        onSettled: readAgain
    });
}

/** Says when a robot played, which makes it a past one. */
export function useSaveRecordMutation(
    designId: string,
    link: string | undefined
) {
    const queryClient = useQueryClient();
    const readAgain = useReadAgain();
    return useMutation({
        mutationFn: (body: DesignRecord) =>
            apiPut<DesignOut>(`${toDesignPath(designId)}/record`, { body }),
        onSuccess: (design) =>
            queryClient.setQueryData(designQueryKey(designId, link), design),
        onError: (error) =>
            showReportableErrorToast(m.asterSaveFailed(), error),
        onSettled: readAgain
    });
}
