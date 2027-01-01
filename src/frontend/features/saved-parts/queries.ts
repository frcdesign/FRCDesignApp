import { queryOptions, useMutation, useQuery } from "@tanstack/react-query";
import { notifications } from "@mantine/notifications";
import { apiDelete, apiPost } from "../../lib/api-client";
import {
    partsVersion,
    ScopeKind
} from "@backend/features/cache-versions/contract";
import {
    cleanSavedPartName,
    getSavedPartsFor,
    type SavedPart,
    type SavedPartsData
} from "@backend/features/saved-parts/contract";
import { LibraryId } from "@backend/features/library/library-id";
import type { InsertableOut } from "@backend/features/library/contract";
import { getAccessDataQuery, useIsSignedIn } from "../auth/access-level";
import { useLibraryId } from "../../lib/library";
import { queryClient } from "../../lib/query-client";
import { savedPartsQueryKey } from "../../lib/query-keys";
import {
    type ConfigurationKey,
    type PartialSelection
} from "@backend/features/configurations/contract";
import { namedValues } from "@backend/features/configurations/selection";
import { toLibraryPath, toSavedPartPath } from "../../lib/api-paths";
import { appError, showReportableErrorToast } from "../../lib/errors";
import { m } from "../../paraglide/messages";
import {
    renderNotification,
    showInfoToast,
    showSuccessToast
} from "../../lib/notifications";
import { patchQuery } from "../../lib/query-cache";
import { keptLibraryQuery } from "../../lib/reader-versions";
import { useRefreshSavedParts } from "../../lib/refresh";
import { useSavedPartsEditing } from "./editing";

function getSavedPartsQuery(libraryId: LibraryId) {
    return queryOptions({
        queryKey: savedPartsQueryKey(libraryId),
        ...keptLibraryQuery<SavedPartsData>(
            libraryId,
            "/saved-parts" + toLibraryPath(libraryId),
            (versions) => partsVersion(versions, ScopeKind.SAVED)
        )
    });
}

/** Signed out has none, so this doesn't block the loader. */
export async function prefetchSavedParts(libraryId: LibraryId): Promise<void> {
    const { signedIn } = await queryClient.ensureQueryData(
        getAccessDataQuery(libraryId)
    );
    if (signedIn) {
        await queryClient.prefetchQuery(getSavedPartsQuery(libraryId));
    }
}

/** Stays pending while signed out, so callers check sign-in rather than wait. */
export function useSavedPartsQuery() {
    const libraryId = useLibraryId();
    const isSignedIn = useIsSignedIn();
    return useQuery({
        ...getSavedPartsQuery(libraryId),
        enabled: isSignedIn
    });
}

/** The caller's saves of an insertable, in the list's order; none signed out. */
export function useSavedPartsFor(insertableId: string): SavedPart[] {
    const data = useSavedPartsQuery().data;
    return data ? getSavedPartsFor(data, insertableId) : [];
}

export function useSavedPart(
    savedPartId: string | undefined
): SavedPart | undefined {
    const data = useSavedPartsQuery().data;
    return savedPartId ? data?.savedParts[savedPartId] : undefined;
}

/** The id after this one in the list, which a new save goes in front of to land beneath it. */
function nextId(data: SavedPartsData, savedPartId: string): string | undefined {
    const at = data.order.indexOf(savedPartId);
    return at === -1 ? undefined : data.order[at + 1];
}

export interface CreateSavedPartArgs {
    insertable: InsertableOut;
    name: string;
    /** Absent for the element's own defaults. */
    selection?: PartialSelection;
    /** So the new row's thumbnail is right before the refetch. */
    configurationKey?: ConfigurationKey;
    /** The saved part it goes in front of; absent puts it last. */
    before?: string;
    /** To put back one that was deleted; a new id otherwise. */
    id?: string;
}

function useCreateSavedPartMutation() {
    const libraryId = useLibraryId();
    const refresh = useRefreshSavedParts();
    const queryKey = savedPartsQueryKey(libraryId);

    return useMutation<unknown, Error, CreateSavedPartArgs & { id: string }>({
        mutationKey: ["create-saved-part"],
        mutationFn: async (args) => {
            // A replaced part's saves are listed, so one can be duplicated or put back.
            if (!args.insertable.isVisible && !args.insertable.replacedById) {
                throw appError(m.savedPartsSaveHidden());
            }
            return apiPost("/saved-parts" + toLibraryPath(libraryId), {
                body: {
                    id: args.id,
                    insertableId: args.insertable.id,
                    name: args.name,
                    selection: args.selection,
                    before: args.before
                }
            });
        },
        onMutate: (args) =>
            patchQuery<SavedPartsData>(queryKey, (data) => {
                data.savedParts[args.id] = {
                    id: args.id,
                    insertableId: args.insertable.id,
                    libraryId,
                    name: cleanSavedPartName(args.name),
                    // As saved; the refetch answers with it made whole, and its record.
                    selection: args.selection && namedValues(args.selection),
                    configurationKey: args.configurationKey
                };
                const at = args.before ? data.order.indexOf(args.before) : -1;
                if (at === -1) {
                    data.order.push(args.id);
                } else {
                    data.order.splice(at, 0, args.id);
                }
            }),
        onError: (error, args) => {
            showReportableErrorToast(
                m.savedPartsSaveFailed({ name: args.name }),
                error
            );
        },
        onSettled: refresh
    });
}

/** Saves a part, returning the new saved part's id. */
export function useSavePart() {
    const mutation = useCreateSavedPartMutation();
    return (args: CreateSavedPartArgs): string => {
        const id = args.id ?? crypto.randomUUID();
        mutation.mutate({ ...args, id });
        return id;
    };
}

/** A copy just beneath the original, which then starts being renamed. */
export function useDuplicateSavedPart() {
    const libraryId = useLibraryId();
    const savePart = useSavePart();
    return (savedPart: SavedPart, insertable: InsertableOut) => {
        const data = queryClient.getQueryData<SavedPartsData>(
            savedPartsQueryKey(libraryId)
        );
        const id = savePart({
            insertable,
            name: m.savedPartsCopyName({ name: savedPart.name }),
            selection: savedPart.selection,
            configurationKey: savedPart.configurationKey,
            before: data && nextId(data, savedPart.id)
        });
        useSavedPartsEditing.setState({ renamingId: id });
    };
}

interface UpdateSavedPartArgs {
    savedPartId: string;
    name?: string;
    selection?: PartialSelection;
    /** With a selection, the part it is of: a replaced part's save moves to its replacement. */
    insertableId?: string;
    /** With a selection, so the row names the right thumbnail before the refetch. */
    configurationKey?: ConfigurationKey;
}

/** Renames a saved part, or saves the configuration it opens with. */
export function useUpdateSavedPartMutation() {
    const libraryId = useLibraryId();
    const refresh = useRefreshSavedParts();
    const queryKey = savedPartsQueryKey(libraryId);
    return useMutation<unknown, Error, UpdateSavedPartArgs>({
        mutationKey: ["update-saved-part"],
        mutationFn: async ({ savedPartId, name, selection, insertableId }) =>
            apiPost(toSavedPartPath(savedPartId), {
                body: { name, selection, insertableId }
            }),
        onMutate: ({
            savedPartId,
            name,
            selection,
            insertableId,
            configurationKey
        }) =>
            patchQuery<SavedPartsData>(queryKey, (data) => {
                const saved = data.savedParts[savedPartId];
                if (!saved) return;
                if (name !== undefined) {
                    saved.name = cleanSavedPartName(name);
                }
                if (selection) {
                    saved.selection = namedValues(selection);
                    saved.configurationKey = configurationKey;
                    if (insertableId && insertableId !== saved.insertableId) {
                        saved.insertableId = insertableId;
                        // The replaced part's, which the refetch answers anew.
                        saved.record = undefined;
                    }
                }
            }),
        onError: (error, { selection }) => {
            showReportableErrorToast(
                selection
                    ? m.savedPartsUpdateFailed()
                    : m.savedPartsRenameFailed(),
                error
            );
        },
        onSuccess: (_, { selection }) => {
            if (selection) {
                showSuccessToast(m.savedPartsUpdated());
            }
        },
        onSettled: refresh
    });
}

interface DeleteSavedPartArgs {
    savedPart: SavedPart;
    insertable: InsertableOut;
}

/** Deletes a saved part, offering it back from the toast. */
export function useDeleteSavedPartMutation() {
    const libraryId = useLibraryId();
    const refresh = useRefreshSavedParts();
    const savePart = useSavePart();
    const queryKey = savedPartsQueryKey(libraryId);
    return useMutation<
        unknown,
        Error,
        DeleteSavedPartArgs,
        { before?: string }
    >({
        mutationKey: ["delete-saved-part"],
        mutationFn: async ({ savedPart }) =>
            apiDelete(toSavedPartPath(savedPart.id)),
        onMutate: async ({ savedPart }) => {
            const data = queryClient.getQueryData<SavedPartsData>(queryKey);
            const before = data && nextId(data, savedPart.id);
            await patchQuery<SavedPartsData>(queryKey, (draft) => {
                delete draft.savedParts[savedPart.id];
                draft.order = draft.order.filter((id) => id !== savedPart.id);
            });
            return { before };
        },
        onError: (error, { savedPart }) => {
            showReportableErrorToast(
                m.savedPartsDeleteFailed({ name: savedPart.name }),
                error
            );
        },
        onSuccess: (_, { savedPart, insertable }, context) => {
            const toastId = "deleted-" + savedPart.id;
            showInfoToast(
                renderNotification(
                    m.savedPartsDeleted({ name: savedPart.name }),
                    {
                        text: m.savedPartsUndo(),
                        onClick: () => {
                            savePart({
                                id: savedPart.id,
                                insertable,
                                name: savedPart.name,
                                selection: savedPart.selection,
                                configurationKey: savedPart.configurationKey,
                                before: context?.before
                            });
                            notifications.hide(toastId);
                        }
                    }
                ),
                { id: toastId }
            );
        },
        onSettled: refresh
    });
}

/** Reorders the caller's saved parts, shown before the server confirms. */
export function useSetSavedPartOrderMutation() {
    const libraryId = useLibraryId();
    const refresh = useRefreshSavedParts();
    const queryKey = savedPartsQueryKey(libraryId);

    return useMutation({
        mutationKey: ["set-saved-part-order"],
        mutationFn: async (order: string[]) =>
            apiPost("/saved-part-order" + toLibraryPath(libraryId), {
                body: { order }
            }),
        onMutate: (order: string[]) =>
            patchQuery<SavedPartsData>(queryKey, (data) => {
                data.order = order;
            }),
        onError: (error) => {
            showReportableErrorToast(m.savedPartsReorderFailed(), error);
        },
        onSettled: refresh
    });
}
