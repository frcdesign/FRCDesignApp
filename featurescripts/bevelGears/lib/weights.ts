/**
 * Each bevel gear's weight its vendor publishes, in pounds, by part number: its mass override. WCP publishes none, and
 * The Thrifty Bot only its v1 pair's (the pair set's page).
 */
export const PUBLISHED_POUNDS: Readonly<Record<string, number>> = {
    "am-4869": 0.065,
    "am-2620": 0.4,
    "am-2621": 0.3,
    "am-3776": 0.09,
    "am-3772": 0.06,
    "TTB-S-015": 0.03,
    "TTB-S-016": 0.14
};

const KILOGRAMS_PER_POUND = 0.45359237;

/** Its published weight in kilograms, if its vendor publishes one. */
export function publishedMass(partNumber: string): number | undefined {
    const pounds = PUBLISHED_POUNDS[partNumber];
    return pounds === undefined ? undefined : pounds * KILOGRAMS_PER_POUND;
}
