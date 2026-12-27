import type { AssemblyScene } from "./scene.ts";

/** How many parts are its own and what they weigh without the battery, and whether some of its parts' masses aren't known. */
export function massOf({ parts, models }: AssemblyScene): {
    count: number;
    grams: number;
    isPartial: boolean;
} {
    const own = parts.filter(({ category }) => category !== "game-piece");
    const masses = own
        .filter(({ isBattery }) => !isBattery)
        .map(({ model }) => models[model].massGrams);
    return {
        count: own.length,
        grams: masses.reduce<number>((sum, mass) => sum + (mass ?? 0), 0),
        isPartial: masses.includes(undefined)
    };
}
