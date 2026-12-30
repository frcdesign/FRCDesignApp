/** How much bigger than a screw its hole usually is: 0.201 in for a 10-32. */
const CLEARANCE = 1.055;

/** A hole a screw threads into, tapped or not, by how wide it is beside the screw. */
export const THREADED: [number, number] = [0.7, 0.97];

/** The hole a screw this wide usually goes through. */
export function clearanceFor(diameterMm: number): number {
    return Math.ceil(diameterMm * CLEARANCE * 100) / 100;
}

/** Across a screw, in millimeters, from its thread's name: `#10-32`, `1/4-20` or `M3x0.5`. */
export function acrossThread(thread: string): number {
    const [, metric] = /^M([\d.]+)/.exec(thread) ?? [];
    if (metric) return Number(metric);
    const [, number] = /^#(\d+)/.exec(thread) ?? [];
    if (number) return (0.06 + 0.013 * Number(number)) * 25.4;
    const [, over, under] = /^(\d+)\/(\d+)/.exec(thread) ?? [];
    return (Number(over) / Number(under)) * 25.4;
}
