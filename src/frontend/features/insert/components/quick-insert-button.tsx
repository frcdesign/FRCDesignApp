import { PlusIcon } from "@phosphor-icons/react";
import { type ReactNode } from "react";
import { ElementType } from "@backend/lib/onshape/element-type";
import { RowActionButton } from "../../../components/row-action-button";
import { m } from "../../../paraglide/messages";
import { useTargetElementType } from "../insert-hooks";
import { type QuickInsertOptions, useQuickInsert } from "../quick-insert";

/** A row's one-click insert. Nothing standalone. */
export function QuickInsertButton(props: QuickInsertOptions): ReactNode {
    const targetElementType = useTargetElementType();
    const quickInsert = useQuickInsert(props);

    if (!quickInsert) {
        return null;
    }
    return (
        <RowActionButton
            label={
                targetElementType === ElementType.PART_STUDIO
                    ? m.insertQuickDerive()
                    : m.insertQuickInsert()
            }
            icon={<PlusIcon />}
            loading={quickInsert.isPending}
            disabledReason={quickInsert.disabledReason}
            onClick={quickInsert.insert}
        />
    );
}
