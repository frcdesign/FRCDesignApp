import type { PartCategory } from "../../../../skill/src/assembly/scene.ts";
import { m } from "../../paraglide/messages";

/** Every category, in the order they're listed. */
export const PART_CATEGORIES: PartCategory[] = [
    "cots",
    "stock",
    "plate",
    "pocketed",
    "print",
    "billet",
    "lathe",
    "other",
    "mockup",
    "game-piece"
];

export function categoryName(category: PartCategory): string {
    switch (category) {
        case "cots":
            return m.assemblyViewerCategoryCots();
        case "stock":
            return m.assemblyViewerCategoryStock();
        case "plate":
            return m.assemblyViewerCategoryPlate();
        case "pocketed":
            return m.assemblyViewerCategoryPocketed();
        case "print":
            return m.assemblyViewerCategoryPrint();
        case "billet":
            return m.assemblyViewerCategoryBillet();
        case "lathe":
            return m.assemblyViewerCategoryLathe();
        case "other":
            return m.assemblyViewerCategoryOther();
        case "mockup":
            return m.assemblyViewerCategoryMockup();
        case "game-piece":
            return m.assemblyViewerCategoryGamePiece();
    }
}
