import type { Part } from "./load.ts";
import type { PartCategory } from "./scene.ts";

/** What teams only ever print. Nylon and polycarbonate come as sheets too. */
const FILAMENTS = ["abs", "asa", "onyx", "petg", "pla", "tpu"];
/** The vendor of a library part the team makes itself. */
const OWN = "Custom";

export function categoryOf({ entry: { entry }, model }: Part): PartCategory {
    if (model.part) return model.vendor === OWN ? "print" : "cots";
    if ("buy" in entry && entry.buy) return "cots";
    if ("grooves" in entry && entry.grooves) return "lathe";
    if ("category" in entry && entry.category) return entry.category;
    if (FILAMENTS.includes(model.material?.toLowerCase() ?? "")) return "print";
    switch ("shape" in entry ? entry.shape : undefined) {
        case "tube":
        case "shaft":
            return "stock";
        case "plate":
            return "plate";
        case "box":
        case "cylinder":
            return "undecided";
        case undefined:
            return "other";
    }
}

export function modificationOf({ entry: { entry } }: Part): string | undefined {
    return "modified" in entry ? entry.modified : undefined;
}
