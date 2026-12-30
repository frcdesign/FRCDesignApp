import type { LibraryOut } from "@backend/features/library/contract";

/** The library with only its FeatureScript parts: Onshape alone can open the rest. */
export function onlyGenerated(library: LibraryOut): LibraryOut {
    const insertables = Object.fromEntries(
        Object.entries(library.insertables).filter(
            ([, insertable]) => insertable.isGenerated && insertable.isVisible
        )
    );
    const groups = Object.fromEntries(
        Object.entries(library.groups)
            .map(([id, group]) => {
                const insertableOrder = group.insertableOrder.filter(
                    (insertableId) => insertableId in insertables
                );
                return [id, { ...group, insertableOrder }] as const;
            })
            .filter(([, group]) => group.insertableOrder.length > 0)
    );
    return {
        insertables,
        groups,
        groupOrder: library.groupOrder.filter((id) => id in groups)
    };
}
