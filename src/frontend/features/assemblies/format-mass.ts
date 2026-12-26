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

/** What an assembly weighs, and whether some of its parts' masses aren't known. */
export function massOf({ parts, models }: AssemblyScene): {
    grams: number;
    isPartial: boolean;
} {
    const masses = parts.map(({ model }) => models[model].massGrams);
    return {
        grams: masses.reduce<number>((sum, mass) => sum + (mass ?? 0), 0),
        isPartial: masses.includes(undefined)
    };
}
