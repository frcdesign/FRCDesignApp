import type { PartialSelection } from "@backend/features/configurations/contract";
import type { InsertableOut } from "@backend/features/library/contract";
import type { UseSource } from "@backend/features/analytics/usage";
import { ElementType } from "@backend/lib/onshape/element-type";
import { HoldScope, useRateLimitHold } from "../../lib/rate-limit-holds";
import { m } from "../../paraglide/messages";
import {
    useIsAssemblyInPartStudio,
    useTargetElementType
} from "./insert-hooks";
import { useFastenCircularEdgesTip } from "./insert-tips";
import { useInsertMutation } from "./queries";
import { useCadHost } from "../../lib/cad-host";
import { useCadInsertMutation } from "../cad/queries";

export interface QuickInsertOptions {
    insertable: InsertableOut;
    /** The configuration the row shows; the element's default without one. */
    selection?: PartialSelection;
    isSaved: boolean;
    source: UseSource;
}

export interface QuickInsert {
    insert: () => void;
    isPending: boolean;
    /** Why it can't insert now. */
    disabledReason?: string;
}

/**
 * Inserting a row's part without its menu, which fastens wherever the part can
 * be, whatever the insert menu's Fasten is set to. In another CAD program it
 * only inserts. Undefined standalone, where there is nothing to insert into.
 */
export function useQuickInsert(
    options: QuickInsertOptions
): QuickInsert | undefined {
    const { insertable, selection, isSaved, source } = options;
    const targetElementType = useTargetElementType();
    const isAssemblyInPartStudio = useIsAssemblyInPartStudio(
        insertable.elementType
    );
    const insertMutation = useInsertMutation(insertable, selection, {
        isSaved,
        isQuickInsert: true,
        source
    });
    const showFastenCircularEdgesTip = useFastenCircularEdgesTip();
    const hold = useRateLimitHold(HoldScope.INSERT);

    const cadHost = useCadHost();
    const cadInsert = useCadInsertMutation(insertable, selection, { source });

    if (cadHost) {
        return {
            insert: () => cadInsert.mutate(),
            isPending: cadInsert.isPending
        };
    }
    if (!targetElementType) {
        return undefined;
    }
    const fasten =
        targetElementType === ElementType.ASSEMBLY && insertable.supportsFasten;
    return {
        insert: () => {
            insertMutation.mutate(fasten);
            showFastenCircularEdgesTip(fasten);
        },
        isPending: insertMutation.isPending,
        disabledReason: isAssemblyInPartStudio
            ? m.insertCannotDeriveAssembly()
            : hold
    };
}
