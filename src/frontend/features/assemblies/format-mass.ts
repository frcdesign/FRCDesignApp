import type { AssemblyScene } from "../../../../skill/src/assembly/scene.ts";

const GRAMS_IN_POUND = 453.59237;

/** A mass in pounds or kilograms, as goes with the lengths an assembly is in. */
export function formatMass(
    grams: number,
    units: AssemblyScene["units"]
): string {
    const [value, unit] =
        units === "in" ? [grams / GRAMS_IN_POUND, "lb"] : [grams / 1000, "kg"];
    const digits = value < 1 ? 3 : value < 10 ? 2 : 1;
    return `${value.toFixed(digits)} ${unit}`;
}

/** How many parts are its own and what they weigh, and whether some of its parts' masses aren't known. */
export function massOf({ parts, models }: AssemblyScene): {
    count: number;
    grams: number;
    isPartial: boolean;
} {
    const own = parts.filter(({ category }) => category !== "game-piece");
    const masses = own.map(({ model }) => models[model].massGrams);
    return {
        count: own.length,
        grams: masses.reduce<number>((sum, mass) => sum + (mass ?? 0), 0),
        isPartial: masses.includes(undefined)
    };
}
