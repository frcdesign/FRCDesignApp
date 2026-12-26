import type { PartCategory } from "../../../../skill/src/assembly/scene.ts";
import { m } from "../../paraglide/messages";

/** Every category, in the order they're listed. */
export const PART_CATEGORIES: PartCategory[] = [
    "cots",
    "stock",
    "plate",
    "print",
    "other",
    "undecided"
];

export function categoryName(category: PartCategory): string {
    switch (category) {
        case "cots":
            return m.assemblyViewerCategoryCots();
        case "stock":
            return m.assemblyViewerCategoryStock();
        case "plate":
            return m.assemblyViewerCategoryPlate();
        case "print":
            return m.assemblyViewerCategoryPrint();
        case "other":
            return m.assemblyViewerCategoryOther();
        case "undecided":
            return m.assemblyViewerCategoryUndecided();
    }
}
