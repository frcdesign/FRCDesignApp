import { MM_IN } from "./shapes.ts";

/** How long an option such as `IN_0_625` or `MM_12` is. */
export function millimeters(option: string): number | undefined {
    const [, unit, whole, part] =
        /^(IN|MM)_(\d+)(?:_(\d+))?$/.exec(option) ?? [];
    if (!unit) return undefined;
    const value = Number(`${whole}.${part ?? 0}`);
    return value * (unit === "IN" ? MM_IN.in : 1);
}
