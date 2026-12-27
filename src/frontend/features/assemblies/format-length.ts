import type { AssemblyScene } from "../../../../skill/src/assembly/scene.ts";

const METERS_IN_INCH = 0.0254;

export function formatLength(
    meters: number,
    units: AssemblyScene["units"]
): string {
    return units === "in"
        ? `${(meters / METERS_IN_INCH).toFixed(3)} in`
        : `${(meters * 1000).toFixed(1)} mm`;
}
