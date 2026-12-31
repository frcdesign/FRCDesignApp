/** How far idlers can slide in the slots they're bolted through, for the viewer to show. */
import { actsAs, axisOf } from "./acts.ts";
import {
    directionFrom,
    dot,
    inverse,
    norm,
    pointFrom,
    scale,
    sub,
    type Vec3
} from "./frames.ts";
import type { Assembly, Part } from "./load.ts";
import type { Held, Motion, Place } from "./motion.ts";
import { partsNamed } from "./names.ts";
import { MM_IN } from "./shapes.ts";
import { isBearing, PARALLEL, type World, worldOf } from "./world.ts";

type Point = [number, number];

/** How far off a slot's middle, or one line, two things can be and still be meant to be on it, in millimeters. */
const IN_LINE = 0.75;
/** A slot is at least this many times as long as it's wide. */
const LONG = 1.15;

/** What slides a tensioner: its mover's index, and how far that goes for each of its amount, in millimeters. */
export interface TensionerSlide {
    mover: number;
    way: Vec3;
}

interface Slot {
    /** Which way it's long, and how far from here each way what's in it can go, in the assembly's axes and millimeters. */
    along: Vec3;
    range: [number, number];
}

/** Whether a part could be an idler that a belt or chain runs around. */
export function isRound(part: Part): boolean {
    const { entry } = part.entry;
    return (
        ("shape" in entry &&
            (entry.shape === "cylinder" ||
                (entry.shape === "shaft" && entry.profile === "round"))) ||
        /^(pulleys|sprockets|smallParts)\//.test(part.model.part ?? "") ||
        actsAs(part, "pulley") !== undefined ||
        actsAs(part, "sprocket") !== undefined ||
        isBearing(part)
    );
}

/** An assembly's motion, with each idler that's in a slot sliding along it. */
export function withSlides(assembly: Assembly): {
    motion: Motion;
    places: Place[];
    slides: Map<Part, TensionerSlide>;
} {
    const { runs, parts, motion } = assembly;
    const slides = new Map<Part, TensionerSlide>();
    const idlers = runs.flatMap(({ run, entry: { folder } }) =>
        run.type === "chain" || run.type === "belt"
            ? partsNamed(assembly, folder + (run.tensioner ?? ""))
                  .filter(isRound)
                  .map((part) => ({ part, units: part.entry.units }))
            : []
    );
    if (!idlers.length) return { motion, places: assembly.places, slides };
    const at = assembly.placed("start");
    const worlds = parts.map((part, i) => worldOf(part, at[i]));
    const places = [...assembly.places];
    const movers = [...motion.movers];
    const joints = [...motion.joints];
    for (const { part, units } of idlers) {
        const idler = worlds[parts.indexOf(part)];
        const held = places[parts.indexOf(part)];
        // One that moves by itself already says how
        if (slides.has(part) || !("at" in held)) continue;
        if (movers.some(({ id }) => id === part.id)) continue;
        const { origin, z } = axisOf(idler);
        const slots = worlds.flatMap((world, i) => {
            const plate = places[i];
            const isBeside = "at" in plate && plate.joint === held.joint;
            const slot = isBeside && slotAround(world, origin, z);
            return slot ? [slot] : [];
        });
        const [first] = slots;
        if (!first) continue;
        const range = slots
            .map(({ along, range: [from, to] }): Slot["range"] =>
                dot(along, first.along) < 0 ? [-to, -from] : [from, to]
            )
            .reduce(([a, b], [c, d]) => [Math.max(a, c), Math.min(b, d)]);
        const size = MM_IN[units];
        const mover = movers.length;
        movers.push({
            id: part.id,
            type: "slide",
            units,
            range: [Math.min(0, range[0] / size), Math.max(0, range[1] / size)]
        });
        const joint = joints.length;
        joints.push({ mover, parent: held.joint, origin, axis: first.along });
        slides.set(part, { mover, way: scale(first.along, size) });
        // Its screw, and what's on that
        worlds.forEach((world, i) => {
            const place = places[i];
            if (!("at" in place) || place.joint !== held.joint) return;
            if (isPlate(world.part) || !isOnLine(world, origin, z)) return;
            places[i] = { joint, at: place.at } satisfies Held;
        });
    }
    return { motion: { ...motion, movers, joints }, places, slides };
}

const isPlate = ({ entry: { entry } }: Part) =>
    "shape" in entry && entry.shape === "plate";

function isOnLine(world: World, origin: Vec3, z: Vec3): boolean {
    const at = axisOf(world);
    const away = sub(at.origin, origin);
    return (
        Math.abs(dot(at.z, z)) > PARALLEL &&
        norm(sub(away, scale(z, dot(away, z)))) < IN_LINE
    );
}

/** The slot of a plate that an axis goes through, along its middle. */
function slotAround(
    { part, at }: World,
    origin: Vec3,
    z: Vec3
): Slot | undefined {
    const { entry, units } = part.entry;
    if (!("shape" in entry) || entry.shape !== "plate") return undefined;
    if (Math.abs(dot(at.z, z)) < PARALLEL) return undefined;
    const [x, y] = pointFrom(inverse(at), origin);
    for (const { outline } of entry.cutouts ?? []) {
        const points = outline.map(
            ([x, y]): Point => [x * MM_IN[units], y * MM_IN[units]]
        );
        const slot = slotOf(points);
        if (!slot) continue;
        const { middle, along, reach, half } = slot;
        const [offX, offY] = [x - middle[0], y - middle[1]];
        const now = offX * along[0] + offY * along[1];
        const off = Math.abs(offX * along[1] - offY * along[0]);
        if (off > IN_LINE || Math.abs(now) > reach + half) continue;
        return {
            along: directionFrom(at, [...along, 0]),
            range: [-reach - now, reach - now]
        };
    }
    return undefined;
}

/** A long outline's middle, which way it's long, and how far a round as wide as it can go each way. */
function slotOf(points: readonly Point[]) {
    const boxes = points.map(([x, y], i) => {
        const [nextX, nextY] = points[(i + 1) % points.length];
        const size = Math.hypot(nextX - x, nextY - y) || 1;
        const along: Point = [(nextX - x) / size, (nextY - y) / size];
        const spans = [along, [-along[1], along[0]] as Point].map((axis) => {
            const each = points.map((p) => p[0] * axis[0] + p[1] * axis[1]);
            return { axis, from: Math.min(...each), to: Math.max(...each) };
        });
        const [long, wide] = spans.sort(
            (a, b) => b.to - b.from - (a.to - a.from)
        );
        return {
            long,
            wide,
            area: (long.to - long.from) * (wide.to - wide.from)
        };
    });
    const [{ long, wide }] = boxes.sort((a, b) => a.area - b.area);
    const [length, width] = [long, wide].map(({ from, to }) => to - from);
    if (length < LONG * width) return undefined;
    const [u, v] = [(long.from + long.to) / 2, (wide.from + wide.to) / 2];
    return {
        middle: [
            long.axis[0] * u + wide.axis[0] * v,
            long.axis[1] * u + wide.axis[1] * v
        ] as Point,
        along: long.axis,
        reach: (length - width) / 2,
        half: width / 2
    };
}
