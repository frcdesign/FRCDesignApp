import { guessedCategory } from "./guessed.ts";
import { isGamePiece, type Part } from "./load.ts";
import type { PartCategory } from "./scene.ts";

/** What teams only ever print. Nylon and polycarbonate come as sheets too. */
const FILAMENTS = ["abs", "asa", "onyx", "petg", "pla", "tpu"];
/** The vendor of a library part the team makes itself. */
const OWN = "Custom";

/** Whether it only holds the place of a part still to be designed. */
export function isMockup(part: Part): boolean {
    return categoryOf(part) === "mockup";
}

/** Whether it's a constant force spring's strip, which its coil is bought and weighed with. */
export function isSpringStrip({ entry: { entry } }: Part): boolean {
    return "around" in entry && entry.type === "spring";
}

export function categoryOf(part: Part): PartCategory {
    if (isGamePiece(part)) return "game-piece";
    const {
        entry: { entry },
        model
    } = part;
    if ("around" in entry || "links" in entry || "wire" in entry) return "cots";
    if ("mockup" in entry && entry.mockup) return "mockup";
    if (model.part) return model.vendor === OWN ? "print" : "cots";
    if ("buy" in entry && entry.buy) return "cots";
    if ("grooves" in entry && entry.grooves) return "lathe";
    if ("category" in entry && entry.category) return entry.category;
    if (FILAMENTS.includes(model.material?.toLowerCase() ?? "")) return "print";
    switch ("shape" in entry ? entry.shape : undefined) {
        case "tube":
        case "nutStrip":
        case "shaft":
            return "stock";
        case "plate":
        case "gear":
            return "plate";
        case "pulley":
        case "hub":
            return "print";
        case "printAdapter":
            return "cots";
        case "box":
        case "cylinder":
            return "mockup";
        case undefined:
            return guessedCategory(part) ?? "other";
    }
}

/** Whether its category is a guess from its shape, as its file doesn't say how it's made. */
export function isGuess(part: Part): boolean {
    const { entry } = part.entry;
    return (
        "step" in entry &&
        !entry.buy &&
        !entry.category &&
        ["stock", "plate", "print"].includes(categoryOf(part))
    );
}

export function modificationOf({ entry: { entry } }: Part): string | undefined {
    return "modified" in entry ? entry.modified : undefined;
}
