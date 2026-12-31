import type { AssemblyScene } from "../../../../skill/src/assembly/scene.ts";

const SQUARE_METERS_IN_SQUARE_INCH = 0.0254 ** 2;

export function formatArea(
    squareMeters: number,
    units: AssemblyScene["units"]
): string {
    return units === "in"
        ? `${(squareMeters / SQUARE_METERS_IN_SQUARE_INCH).toFixed(3)} in²`
        : `${(squareMeters * 1e6).toFixed(1)} mm²`;
}
