import { useIsFetching, useMutation, useQuery } from "@tanstack/react-query";
import { apiGet, apiPost } from "../../lib/api-client";
import {
    type ConfigurationResult,
    type PartialSelection
} from "@backend/features/configurations/contract";
import {
    InsertableOut,
    type InsertOut
} from "@backend/features/library/contract";
import { ElementType } from "@backend/lib/onshape/element-type";
import { UseSource } from "@backend/features/analytics/usage";
import { showLoadingToast, showSuccessToast } from "../../lib/notifications";
import { queryClient } from "../../lib/query-client";
import { handleAppError } from "../../lib/errors";
import { sendOpenFeatureMessage } from "../../lib/messages";
import { useTargetElement } from "../../lib/onshape-params";
import { configurationQueryKey, renderQueryPrefix } from "../../lib/query-keys";
import { toInsertablePath } from "../../lib/api-paths";
import { useInsertLocationId } from "../insert-location/queries";
import { useLibraryId } from "../../lib/library";
import { invalidateRecents } from "../recents/queries";
import { getUiState } from "../../lib/ui-state";
import { m } from "../../paraglide/messages";
import { Hint } from "@backend/features/hints/contract";
import { markHintSeen } from "../hints/queries";
import { clearFastenPicks, useFastenPicks } from "./fasten-picks";
import { toSelectedEntities } from "../../lib/selection";
import { SelectionMode } from "@backend/features/auto-assembly/contract";
import { ClientTiming } from "@backend/features/performance/contract";
import { timed } from "../../lib/timing";
import { HoldScope, unlessHeld } from "../../lib/rate-limit-holds";

/** Most inserts answer within 10 s; a slower one shouldn't look stuck. */
const SLOW_INSERT_MS = 15_000;

interface InsertArgs {
    /** Whether the part is saved — see `source` for where the insert began. */
    isSaved: boolean;
    source: UseSource;
    isQuickInsert?: boolean;
    /** Picked from the insert menu's list. */
    fromList?: boolean;
}

/** Pinned to the microversion, so it never refetches mid-configuration. */
export function useConfigurationQuery(
    insertableId: string,
    microversionId: string,
    enabled = true
) {
    return useQuery<ConfigurationResult>({
        queryKey: configurationQueryKey(insertableId, microversionId),
        queryFn: () =>
            apiGet("/configuration" + toInsertablePath(insertableId), {
                cacheId: microversionId
            }),
        enabled,
        refetchInterval: false
    });
}

/** Whether {@link useConfigurationQuery} is in flight for this insertable. */
export function useIsFetchingConfiguration(
    insertableId: string,
    microversionId: string
): boolean {
    return (
        useIsFetching({
            queryKey: configurationQueryKey(insertableId, microversionId)
        }) > 0
    );
}

export function useInsertMutation(
    insertable: InsertableOut,
    /** Partial is fine: the server makes it whole. */
    selection: PartialSelection | undefined,
    insertArgs: InsertArgs
) {
    const target = useTargetElement();
    // The backend resolves where it is now, since it moves when dragged.
    const insertLocationId = useInsertLocationId();
    const libraryId = useLibraryId();

    const toastId = "insert-" + insertable.id;

    const toRequest = (fasten: boolean) => {
        // Insert buttons don't render without a target.
        if (!target) {
            throw new Error("Nothing to insert into.");
        }
        const { elementType, ...targetPath } = target;
        const common = {
            targetPath,
            selection,
            isSaved: insertArgs.isSaved,
            isQuickInsert: insertArgs.isQuickInsert ?? false,
            fromList: insertArgs.fromList ?? false,
            source: insertArgs.source
        };
        // Read at the click, since picks land as Onshape reports them.
        const { fastenSelectionMode } = getUiState();
        const { targets, excluded } = useFastenPicks.getState();
        const isFaces = fastenSelectionMode === SelectionMode.FACES;
        return elementType === ElementType.ASSEMBLY
            ? {
                  timing: ClientTiming.INSERT,
                  endpoint: "/add-to-assembly",
                  body: {
                      ...common,
                      fasten,
                      insertLocationId,
                      selectionMode: fastenSelectionMode,
                      targets: fasten ? toSelectedEntities(targets) : [],
                      excluded:
                          fasten && isFaces ? toSelectedEntities(excluded) : []
                  }
              }
            : {
                  timing: ClientTiming.DERIVE,
                  endpoint: "/add-to-part-studio",
                  body: common
              };
    };

    return useMutation({
        mutationKey: ["insert", insertable.id],
        mutationFn: (fasten: boolean) =>
            unlessHeld(HoldScope.INSERT, async () => {
                const { timing, endpoint, body } = toRequest(fasten);
                await queryClient.cancelQueries({
                    queryKey: renderQueryPrefix()
                });
                showLoadingToast(
                    m.insertInserting({ name: insertable.name }),
                    toastId
                );
                const slow = setTimeout(
                    () =>
                        showLoadingToast(
                            m.insertStillInserting({ name: insertable.name }),
                            toastId
                        ),
                    SLOW_INSERT_MS
                );
                try {
                    return await timed(timing, () =>
                        apiPost<InsertOut>(
                            endpoint + toInsertablePath(insertable.id),
                            { body }
                        )
                    );
                } finally {
                    clearTimeout(slow);
                }
            }),
        onError: (error) =>
            handleAppError(
                error,
                m.insertFailed({ name: insertable.name }),
                toastId,
                { part: { insertable, selection } }
            ),
        onSuccess: (result) => {
            if (target && result.featureId !== undefined) {
                sendOpenFeatureMessage(target, result.featureId);
            }
            if (result.fastenedCount !== undefined) {
                clearFastenPicks();
                markHintSeen(Hint.FASTENED_TO_CIRCULAR_EDGES);
                showSuccessToast(
                    m.fastenInsertedAndFastened({
                        name: insertable.name,
                        count: result.fastenedCount
                    }),
                    toastId
                );
                return;
            }
            // In an assembly, the only feature an insert builds is the mate.
            const fastened =
                result.featureId !== undefined &&
                target?.elementType === ElementType.ASSEMBLY;
            showSuccessToast(
                fastened
                    ? m.fastenInsertedWithMate({ name: insertable.name })
                    : m.insertSucceeded({ name: insertable.name }),
                toastId
            );
        },
        // Settled: a fasten that fails still leaves the part inserted.
        onSettled: () => invalidateRecents(libraryId)
    });
}
