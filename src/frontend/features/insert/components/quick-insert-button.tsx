import { PlusIcon } from "@phosphor-icons/react";
import { useDemoReadOnly } from "../../../lib/onshape-params";
import { type ReactNode } from "react";
import { type PartialSelection } from "@backend/features/configurations/contract";
import { type InsertableOut } from "@backend/features/library/contract";
import { UseSource } from "@backend/features/analytics/usage";
import { ElementType } from "@backend/lib/onshape/element-type";
import { RowActionButton } from "../../../components/row-action-button";
import { m } from "../../../paraglide/messages";
import {
    useIsAssemblyInPartStudio,
    useTargetElementType
} from "../insert-hooks";
import { useInsertMutation } from "../queries";
import { useFastenCircularEdgesTip } from "../insert-tips";
import { HoldScope, useRateLimitHold } from "../../../lib/rate-limit-holds";

interface QuickInsertButtonProps {
    insertable: InsertableOut;
    /** The configuration the row shows; the element's default without one. */
    selection?: PartialSelection;
    isFavorite: boolean;
    source: UseSource;
}

/**
 * A row's one-click insert, which fastens wherever the part can be, whatever
 * the insert menu's Fasten is set to. Nothing standalone, where there is
 * nothing to insert into.
 */
export function QuickInsertButton(props: QuickInsertButtonProps): ReactNode {
    const { insertable, selection, isFavorite, source } = props;
    const targetElementType = useTargetElementType();
    const isAssemblyInPartStudio = useIsAssemblyInPartStudio(
        insertable.elementType
    );
    const insertMutation = useInsertMutation(insertable, selection, {
        isFavorite,
        isQuickInsert: true,
        source
    });
    const showFastenCircularEdgesTip = useFastenCircularEdgesTip();
    const hold = useRateLimitHold(HoldScope.INSERT);
    const readOnly = useDemoReadOnly();

    if (!targetElementType) {
        return null;
    }
    const isAssembly = targetElementType === ElementType.ASSEMBLY;
    const fasten = isAssembly && insertable.supportsFasten;
    return (
        <RowActionButton
            label={isAssembly ? m.insertQuickInsert() : m.insertQuickDerive()}
            icon={<PlusIcon />}
            loading={insertMutation.isPending}
            disabledReason={
                isAssemblyInPartStudio
                    ? m.insertCannotDeriveAssembly()
                    : (readOnly ?? hold)
            }
            onClick={() => {
                insertMutation.mutate(fasten);
                showFastenCircularEdgesTip(fasten);
            }}
        />
    );
}
