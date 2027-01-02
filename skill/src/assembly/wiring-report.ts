/** What someone needs to know to draw the paths an assembly's wires run along. */
import { isCable, isLoop } from "./cables.ts";
import { spanAt } from "./footprint.ts";
import { inverse, pointFrom, type Vec3, within } from "./frames.ts";
import { PartsError } from "../library.ts";
import type { Assembly } from "./load.ts";
import type { SceneBoard } from "./scene.ts";
import { MM_IN } from "./shapes.ts";
import { wiringOf } from "./wiring.ts";

/** How far off what it's on a path's wires can be, and how far a wire goes by itself from one, in millimeters. */
const LOW = 38;
const REACH = 152;
/** Anything smaller only takes a zip tie's room, in millimeters. */
const LEAST_ACROSS = 12;

/** For each plate or tube wires are on, or only for those named: what's on it, which wires come to it, and where. */
export function wiringReport(assembly: Assembly, on?: readonly string[]) {
    const {
        boards = [],
        paths = [],
        ties = [],
        unreached = []
    } = wiringOf(assembly) ?? {};
    for (const name of on ?? []) {
        if (boards.some(({ part }) => part === name)) continue;
        throw new PartsError(`${name} isn't a plate or a tube`);
    }
    return {
        units: assembly.file.units,
        on: boards
            .filter(({ part, isUsed }) => (on ? on.includes(part) : isUsed))
            .map((board) => reportOn(assembly, board)),
        paths: paths.map(({ id, part, face, under, wires }) => ({
            id,
            on: part,
            face,
            under,
            wires: wires.length,
            zipTies: ties.filter(
                ({ wires: own, part: on }) =>
                    own.some((wire) => wires.includes(wire)) && on === part
            ).length
        })),
        noPathReaches: unreached
    };
}

function reportOn(assembly: Assembly, { part: id, top }: SceneBoard) {
    const { parts } = assembly;
    const frames = assembly.placed("start");
    const index = parts.findIndex((part) => part.id === id);
    const part = parts[index];
    const mm = MM_IN[part.entry.units];
    const own = inverse(frames[index]);
    const [least, most] = part.model.geometry.bounds;
    const k = top
        ? top.reduce(
              (best, each, i) =>
                  Math.abs(each) > Math.abs(top[best]) ? i : best,
              0
          )
        : 0;
    const axes = [0, 1, 2].filter((i) => i !== k);
    const rounded = (value: number) => Number((value / mm).toFixed(2)) + 0;
    /** Where that is on a plate, as its paths have it, or all three numbers for a tube. */
    const here = (point: Vec3) =>
        top ? axes.map((i) => rounded(point[i])) : point.map(rounded);
    /** How far past its surface something between two heights is, and on which side. */
    const offOf = (low: number, high: number) => {
        if (!top) return {};
        const isUnder = (low + high) / 2 < (least[k] + most[k]) / 2;
        return {
            ...(isUnder && { under: true }),
            off: rounded(Math.max(isUnder ? least[k] - high : low - most[k], 0))
        };
    };
    const awayFrom = (from: Vec3, to: Vec3) =>
        Math.hypot(
            ...[0, 1, 2].map((i) =>
                Math.max(least[i] - to[i], from[i] - most[i], 0)
            )
        );
    const inTheWay = parts.flatMap((other, i) => {
        const isWire = isCable(other) || isLoop(other);
        if (i === index || isWire) return [];
        const [from, to] = spanAt(
            other.model.geometry.mesh,
            within(own, frames[i])
        );
        const across = axes.map((axis) => to[axis] - from[axis]);
        if (awayFrom(from, to) > LOW || Math.max(...across) < LEAST_ACROSS) {
            return [];
        }
        return [
            {
                part: other.id,
                from: here(from),
                to: here(to),
                ...offOf(from[k], to[k])
            }
        ];
    });
    const openings = parts.flatMap((other, i) => {
        const own = other.entry.entry.connectors ?? {};
        return Object.entries(own).flatMap(([name, { hole }]) => {
            const [at] = (hole && other.model.connectors.get(name)) ?? [];
            if (!at) return [];
            const point = pointFrom(
                within(inverse(frames[index]), frames[i]),
                at.origin
            );
            return awayFrom(point, point) > LOW
                ? []
                : [{ name: `${other.id}.${name}`, at: here(point) }];
        });
    });
    const wires = parts.filter(isCable).flatMap(({ cable, stretch }) => {
        if (stretch || cable.line.length < 2) return [];
        const ends = [cable.line[0], cable.line.at(-1)!].map((end) =>
            pointFrom(own, end)
        );
        return [cable.from, cable.to].flatMap((device, i) => {
            const end = ends[i];
            if (awayFrom(end, end) > REACH) return [];
            return [
                {
                    wire: cable.id,
                    gauge: cable.wire.gauge,
                    at: here(end),
                    by: device,
                    goesTo: i ? cable.from : cable.to,
                    ...offOf(end[k], end[k])
                }
            ];
        });
    });
    return {
        part: id,
        is: top ? "plate" : "tube",
        from: here(least),
        to: here(most),
        inTheWay,
        openings,
        wires
    };
}
