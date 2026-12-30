/** Finds energy chains that came from other CAD as one solid, stuck in the pose they were drawn in. */
import { CHAIN_STOCK, type ChainStock } from "./energy-chain-stock.ts";
import type { Units } from "./file.ts";
import {
    add,
    cross,
    dot,
    type Frame,
    inverse,
    norm,
    scale,
    unit,
    type Vec3,
    within
} from "./frames.ts";
import type { Mesh } from "./geometry.ts";
import type { Assembly } from "./load.ts";
import { PartsError } from "../library.ts";
import { MM_IN } from "./shapes.ts";
import { length } from "./world.ts";

/** How far a drawn chain can be from one that's sold, in millimeters. */
const SAME_SIZE = 1;
/** How far its bend can be from round. */
const ROUND = 1.5;
/** Shorter ones could be a bracket, or anything else bent around. */
const FEWEST_LINKS = 8;
/** How many of a part's flat directions to try. */
const DIRECTIONS = 8;

/** A loop as it's drawn, in millimeters in its part's own axes. */
export interface Loop {
    /** Across it, then its height. */
    size: [number, number];
    /** To its middle. */
    bend: number;
    /** All the way along its middle. */
    along: number;
    /** Where it ends, Z the way it leaves and X across it. The longer side's is first. */
    ends: [Frame, Frame];
}

/** The loop a part is: two straight sides with half a turn between, all of one height. */
export function loopOf({ triangles, normals }: Mesh): Loop | undefined {
    const directions = flatDirections(triangles, normals);
    for (const across of directions) {
        for (const facing of directions) {
            if (Math.abs(dot(across, facing)) > 0.01) continue;
            const on = unit(cross(across, facing));
            for (const out of [on, scale(on, -1)]) {
                const loop = loopAlong(triangles, across, facing, out);
                if (loop) return loop;
            }
        }
    }
    return undefined;
}

/** Which ways most of a part's surface faces, each one way around. */
function flatDirections(triangles: Float64Array, normals: Float64Array) {
    const areas = new Map<string, { area: number; normal: Vec3 }>();
    for (let i = 0; i < normals.length; i += 3) {
        const [x, y, z] = normals.subarray(i, i + 3);
        const sign = Math.sign(Math.round(x * 100) || y * 100 || z) || 1;
        const normal: Vec3 = [x * sign, y * sign, z * sign];
        const key = normal.map((each) => Math.round(each * 100) + 0).join();
        const t = triangles.subarray(i * 3, i * 3 + 9);
        const area = norm(
            cross(
                [t[3] - t[0], t[4] - t[1], t[5] - t[2]],
                [t[6] - t[0], t[7] - t[1], t[8] - t[2]]
            )
        );
        const known = areas.get(key);
        if (known) known.area += area;
        else areas.set(key, { area, normal });
    }
    return [...areas.values()]
        .sort((a, b) => b.area - a.area)
        .slice(0, DIRECTIONS)
        .map(({ normal }) => normal);
}

function loopAlong(
    triangles: Float64Array,
    across: Vec3,
    facing: Vec3,
    out: Vec3
): Loop | undefined {
    const count = triangles.length / 3;
    const range = (axis: Vec3): [number, number] => {
        let [least, most] = [Infinity, -Infinity];
        for (let i = 0; i < count; i++) {
            const value =
                triangles[i * 3] * axis[0] +
                triangles[i * 3 + 1] * axis[1] +
                triangles[i * 3 + 2] * axis[2];
            least = Math.min(least, value);
            most = Math.max(most, value);
        }
        return [least, most];
    };
    const [low, high] = range(facing);
    const middle = (low + high) / 2;
    const outer = (high - low) / 2;
    const [, tip] = range(out);
    const center = tip - outer;
    // How near its middle the straight sides and the bend come, and where each side ends
    const inner = { straight: Infinity, bent: Infinity };
    const sides: [number, number] = [Infinity, Infinity];
    for (let i = 0; i < count; i++) {
        const point: Vec3 = [
            triangles[i * 3],
            triangles[i * 3 + 1],
            triangles[i * 3 + 2]
        ];
        const off = dot(point, facing) - middle;
        const past = dot(point, out) - center;
        if (past <= 0) {
            const side = off < 0 ? 0 : 1;
            sides[side] = Math.min(sides[side], past);
            // Where it starts to bend is only as sure as the curve's own points
            if (past < -ROUND) {
                inner.straight = Math.min(inner.straight, Math.abs(off));
            }
            continue;
        }
        const radius = Math.hypot(off, past);
        if (radius > outer + ROUND) return undefined;
        inner.bent = Math.min(inner.bent, radius);
    }
    const isLoop =
        sides.every(Number.isFinite) &&
        Math.abs(inner.straight - inner.bent) < ROUND &&
        inner.straight > ROUND;
    if (!isLoop) return undefined;
    const bend = (outer + inner.straight) / 2;
    const [left, right] = range(across);
    const endAt = (side: 0 | 1): Frame => ({
        origin: add(
            scale(across, (left + right) / 2),
            add(
                scale(facing, middle + (side ? bend : -bend)),
                scale(out, center + sides[side])
            )
        ),
        x: across,
        y: cross(out, across),
        z: out
    });
    return {
        size: [right - left, outer - inner.straight],
        bend,
        along: Math.PI * bend - sides[0] - sides[1],
        ends: sides[0] <= sides[1] ? [endAt(0), endAt(1)] : [endAt(1), endAt(0)]
    };
}

/** The one that's sold in its size, whose bend is nearest what's drawn. */
function soldAs({ size, bend }: Loop): ChainStock | undefined {
    const off = (chain: ChainStock) =>
        Math.max(...chain.size.map((side, i) => Math.abs(side - size[i])));
    const [best] = CHAIN_STOCK.filter((chain) => off(chain) < SAME_SIZE).sort(
        (a, b) =>
            off(a) - off(b) || Math.abs(a.bend - bend) - Math.abs(b.bend - bend)
    );
    return best;
}

/** Every imported part that's an energy chain drawn as one solid, and what to put in its place. */
export function findEnergyChains(assembly: Assembly, on?: string): object {
    const { parts, file } = assembly;
    const start = assembly.placed("start");
    const mm = MM_IN[file.units];
    const holders = on?.split(",").map((name) => {
        const i = parts.findIndex(({ id }) => id === name.trim());
        if (i < 0) throw new PartsError(`No part ${name.trim()}`);
        return i;
    });
    if (holders && holders.length !== 2) {
        throw new PartsError(
            "--on takes the parts its two ends are on, as PART,PART"
        );
    }
    const found = parts.flatMap(({ id, entry, model }, i) => {
        if (!("step" in entry.entry)) return [];
        const loop = loopOf(model.geometry.mesh);
        const sold = loop && soldAs(loop);
        if (!sold) return [];
        // Its ends are round, about its first pin and its last
        const links = Math.round((loop.along - sold.size[1]) / sold.pitch);
        if (links < FEWEST_LINKS) return [];
        const ends = loop.ends.map((end) => within(start[i], end));
        return [
            {
                part: id,
                name: sold.name,
                vendor: sold.vendor,
                partNumber: sold.partNumber,
                links,
                bend: round(loop.bend / mm, 3),
                ...(loop.bend < sold.bend - ROUND && {
                    warning: `It's drawn bending tighter than it's sold to: ${length(loop.bend, file.units)}, not ${length(sold.bend, file.units)}.`
                }),
                ends: ends.map((end, side) =>
                    holders
                        ? {
                              part: parts[holders[side]].id,
                              connector: connectorOf(
                                  within(inverse(start[holders[side]]), end),
                                  parts[holders[side]].entry.units
                              )
                          }
                        : connectorOf(end, file.units)
                )
            }
        ];
    });
    return {
        units: file.units,
        energyChains: found,
        ...(found.length && {
            next: holders
                ? "Add each connector to its part, put the chain in energyChains, and take the imported part out"
                : "Give the parts each end is on with --on PART,PART, for the connectors to put on them"
        })
    };
}

function connectorOf({ origin, x, z }: Frame, units: Units) {
    const rounded = (each: Vec3, places: number) =>
        each.map((value) => round(value, places));
    return {
        at: rounded(scale(origin, 1 / MM_IN[units]), 4),
        zAxis: rounded(z, 6),
        xAxis: rounded(x, 6)
    };
}

function round(value: number, places: number): number {
    return Number(value.toFixed(places)) + 0;
}
