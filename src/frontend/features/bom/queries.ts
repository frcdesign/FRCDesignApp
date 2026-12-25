import { skipToken, useQuery } from "@tanstack/react-query";
import {
    type BomCutsIn,
    type BomCutsOut,
    type BomReportOut,
    MAX_STUDIOS_PER_REQUEST
} from "@backend/features/bom/contract";
import { type ElementPath } from "@backend/lib/onshape/path";
import { apiGet, apiPost } from "../../lib/api-client";
import { bomCutsQueryKey, bomReportQueryKey } from "../../lib/query-keys";
import { HoldScope, unlessHeld } from "../../lib/rate-limit-holds";
import { useIsSignedIn } from "../auth/access-level";

/** Read again only on a refresh: each read is a BOM from Onshape. */
export function useBomReportQuery(assembly: ElementPath) {
    const isSignedIn = useIsSignedIn();
    return useQuery<BomReportOut>({
        queryKey: bomReportQueryKey(assembly),
        queryFn: isSignedIn
            ? () =>
                  apiGet("/bom", {
                      query: {
                          documentId: assembly.documentId,
                          instanceType: assembly.instanceType,
                          instanceId: assembly.instanceId,
                          elementId: assembly.elementId
                      }
                  })
            : skipToken,
        staleTime: Infinity
    });
}

/** In turn, so a large robot's parts don't all reach Onshape at once. */
async function measureStudios(
    studios: BomReportOut["studios"]
): Promise<BomCutsOut["parts"]> {
    const entries = Object.entries(studios);
    const parts: BomCutsOut["parts"] = {};
    for (let i = 0; i < entries.length; i += MAX_STUDIOS_PER_REQUEST) {
        const body: BomCutsIn = {
            studios: Object.fromEntries(
                entries.slice(i, i + MAX_STUDIOS_PER_REQUEST)
            )
        };
        const measured = await unlessHeld(HoldScope.BOM, () =>
            apiPost<BomCutsOut>("/bom/cuts", { body })
        );
        Object.assign(parts, measured.parts);
    }
    return parts;
}

/** What the report's parts are cut from, once the cut list is opened: each Part Studio is a call to Onshape. */
export function useBomCutsQuery(
    assembly: ElementPath,
    report: BomReportOut | undefined,
    reportReadAt: number,
    isOpen: boolean
) {
    const isSignedIn = useIsSignedIn();
    return useQuery<BomCutsOut["parts"]>({
        queryKey: bomCutsQueryKey(assembly, reportReadAt),
        queryFn:
            report && isOpen && isSignedIn
                ? () => measureStudios(report.studios)
                : skipToken,
        staleTime: Infinity
    });
}
