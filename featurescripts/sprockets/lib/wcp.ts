/**
 * WCP's plate sprockets: a plate (`STYLES`) with the pockets read off its STEP file's outlines (`measure`'s
 * `pockets`): rings of 0.196 in holes, slots where two overlap, and six windows between spokes, each clipped round the
 * 0.25 in bosses on the holes 1.118 in out where it reaches one.
 */

import type { EntityJson } from "../sprocketTables.ts";
import type { SprocketKind } from "./kind.ts";
import { groupPockets, pocketFields, readLoop, type Entity, type Placed, type Point, type Window } from "./pockets.ts";

/** WCP's bosses' radius, round the holes its windows reach. */
const BOSS = 0.25;
/** How far either side of the plate's middle its pockets are cut from: through any plate. */
const THROUGH = 0.25;

const round = (value: number): number => Math.round(value * 1e4) / 1e4;
const turn = ([x, y]: Point, degrees: number): Point => {
    const a = (degrees * Math.PI) / 180;
    return [round(x * Math.cos(a) - y * Math.sin(a)), round(x * Math.sin(a) + y * Math.cos(a))];
};
const wrap = (degrees: number): number => Math.round((((((degrees + 180) % 360) + 360) % 360) - 180) * 1000) / 1000;

export const fromJson = (entity: EntityJson): Entity => (entity[0] === "S" ? [3, ...entity[1]] : [entity[0] === "L" ? 0 : 1, ...(entity.slice(1) as number[])]);

/** A WCP plate's pockets, through it, from its pockets' outlines and the angles each is turned to. */
export function wcpPockets(pockets: [string, number[]][], outlines: Record<string, EntityJson[]>): string {
    const placed: Placed[] = [];
    const bosses: { center: Point; radius: number }[] = [];
    for (const [name, angles] of pockets) {
        const read = readLoop(outlines[name]!.map(fromJson), BOSS);
        for (const angle of angles) {
            if (read.shape.shape === "window") {
                for (const boss of read.shape.bosses ?? []) {
                    const center = turn(boss.center, angle);
                    if (!bosses.some((each) => Math.hypot(each.center[0] - center[0], each.center[1] - center[1]) < 0.005)) bosses.push({ center, radius: boss.radius });
                }
                const { bosses: _, ...window } = read.shape;
                placed.push({ shape: window, angle: wrap(read.angle + angle) });
            } else {
                placed.push({ shape: read.shape, angle: wrap(read.angle + angle) });
            }
        }
    }
    // A window clipped round a boss is otherwise the others in its ring: its inner edge and fillets are theirs
    const windows = placed.map((each) => each.shape).filter((shape): shape is Window => shape.shape === "window");
    for (const window of windows) {
        if (window.inner !== undefined) continue;
        const sibling = windows.find((other) => other.inner !== undefined && Math.abs(other.outer - window.outer) < 0.005 && Math.abs(other.spoke - window.spoke) < 0.005);
        if (!sibling) throw new Error("A window clipped round a boss needs another in its ring for its inner edge");
        Object.assign(window, { inner: sibling.inner, outer: sibling.outer, innerFillet: sibling.innerFillet, outerFillet: sibling.outerFillet });
    }
    const groups = groupPockets([{ bottom: -THROUGH, top: THROUGH, placed }]);
    for (const group of groups) {
        for (const entry of group.shapes) {
            if (entry.shape.shape === "window" && bosses.length) entry.shape = { ...entry.shape, bosses };
        }
    }
    return pocketFields(groups);
}

const PLATES = [
    "WCP-0964", "WCP-0965", "WCP-0969", "WCP-0971", "WCP-0972",
    "WCP-0980", "WCP-0984", "WCP-0985", "WCP-0986", "WCP-0987", "WCP-0988", "WCP-0989", "WCP-1377",
    ...Array.from({ length: 21 }, (_, i) => `WCP-${1990 + i}`)
];

export const WCP_PLATE: SprocketKind = {
    id: "wcpPlate",
    parts: PLATES,
    fields: (_, measured): Record<string, string> => {
        const pockets = measured.wcp?.pockets;
        return pockets?.length && measured.pocketOutlines ? { pockets: wcpPockets(pockets, measured.pocketOutlines) } : {};
    },
    tolerance: 0.005
};
