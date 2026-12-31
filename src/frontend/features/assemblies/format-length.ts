import type { AssemblyScene } from "../../../../skill/src/assembly/scene.ts";

const METERS_IN_INCH = 0.0254;

export function formatLength(
    meters: number,
    units: AssemblyScene["units"]
): string {
    return `${formatBareLength(meters, units)} ${units}`;
}

/** For beside a length that says what it's in. */
export function formatBareLength(
    meters: number,
    units: AssemblyScene["units"]
): string {
    return units === "in"
        ? (meters / METERS_IN_INCH).toFixed(3)
        : (meters * 1000).toFixed(1);
}
