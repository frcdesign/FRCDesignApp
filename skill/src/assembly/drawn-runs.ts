/** Finds what an imported belt or chain goes around, so that it can be a run instead of a fixed shape. */
import type { Bought, Run } from "./file.ts";
import {
    add,
    dot,
    type Frame,
    inverse,
    pointFrom,
    scale,
    sub,
    type Vec3,
    within
} from "./frames.ts";
import type { Assembly, Part } from "./load.ts";
import { boughtBelt } from "./made-to-size.ts";
import { type Role, SIZES_AROUND } from "./roles.ts";
import { middleOfPulley, sizeOf, teethOf } from "./runs.ts";
import { MM_IN } from "./shapes.ts";

export interface DrawnRun {
    /** The imported part it takes the place of. */
    part: Part;
    /** The assembly whose file it goes in, as an entry's `folder`: the one with everything it's around. */
    folder: string;
    around: Part[];
    run: Run;
}

interface Wheel {
    part: Part;
    at: Frame;
    size: keyof typeof SIZES_AROUND;
    radius: number;
}

/** How far any of it can be from where it would run, in millimeters. A chain is thicker, and drawn with its links. */
const OFF_BELT = 4.5;
const OFF_CHAIN = 6;
/** How far a pulley can be out of line with it. */
const OUT_OF_LINE = 3;
/** Wider than this along what it turns about, it's drawn another way or isn't one. */
const WIDEST = 32;
const SAME_WAY = 0.999;
const DIRECTIONS = 180;

/** Every imported belt and chain that's drawn right around pulleys or sprockets it fits, and nothing else. */
export function drawnRuns(
    assembly: Assembly,
    /** What a part that doesn't say yet does. */
    roleFor: (part: Part) => Role | undefined
): DrawnRun[] {
    const frames = assembly.placed("start");
    const wheels: Wheel[] = [];
    const drawn: { part: Part; at: Frame }[] = [];
    assembly.parts.forEach((part, i) => {
        const wheel = wheelOf(part, frames[i], roleFor(part));
        if (wheel) wheels.push(wheel);
        else if (isDrawnRun(part)) drawn.push({ part, at: frames[i] });
    });
    return drawn.flatMap(({ part, at }) => {
        const around = aroundBy(part, at, wheels);
        if (!around) return [];
        const folder = sharedFolder([
            part.entry.folder,
            ...around.map((each) => each.part.entry.folder)
        ]);
        return [
            {
                part,
                folder,
                around: around.map((each) => each.part),
                run: runOf(part, around, folder, assembly.file.units)
            }
        ];
    });
}

function wheelOf(
    part: Part,
    at: Frame,
    role: Role | undefined
): Wheel | undefined {
    const acts = role?.acts;
    const own =
        acts?.as === "pulley"
            ? { size: acts.belt, teeth: acts.teeth }
            : acts?.as === "sprocket"
              ? { size: acts.chain, teeth: acts.teeth }
              : { size: sizeOf({ part }), teeth: teethOf({ part }) };
    const { size, teeth } = own;
    if (!size || !teeth || !(size in SIZES_AROUND)) return undefined;
    const pitch = SIZES_AROUND[size as keyof typeof SIZES_AROUND];
    return {
        part,
        at: role ? within(at, role.axis) : middleOfPulley({ part }, at),
        size: size as Wheel["size"],
        radius: isChain(size)
            ? pitch / 2 / Math.sin(Math.PI / teeth)
            : (teeth * pitch) / 2 / Math.PI
    };
}

const isChain = (size: string) => size.startsWith("#");
const nameOf = ({ id }: Part) => id.slice(id.lastIndexOf("/") + 1);

function isDrawnRun({ entry: { entry }, ...part }: Part): boolean {
    if (!("step" in entry)) return false;
    const names = [entry.step, nameOf(part as Part), entry.buy?.name ?? ""];
    return names.some((name) =>
        /\b(belt|chain|htd)\b(?!.*\b(cover|guard|clamp|tension|tab|plate|spacer|block|guide|link|idler|mount|end|roller))/i.test(
            name.replace(/[_-]+/g, " ").replace(/\benergy chain\b/i, "")
        )
    );
}

/** The wheels whose loop everything in its shape is on. */
function aroundBy(
    part: Part,
    at: Frame,
    wheels: readonly Wheel[]
): Wheel[] | undefined {
    const { mesh, bounds } = part.model.geometry;
    const middle = pointFrom(at, scale(add(...bounds), 0.5));
    const tried: Vec3[] = [];
    for (const { at: flat } of wheels) {
        if (tried.some((each) => Math.abs(dot(each, flat.z)) > SAME_WAY)) {
            continue;
        }
        tried.push(flat.z);
        const back = within(inverse({ ...flat, origin: middle }), at);
        const points: Vec3[] = [];
        const { triangles } = mesh;
        for (let i = 0; i < triangles.length; i += 3) {
            const [x, y, z] = triangles.subarray(i, i + 3);
            points.push(pointFrom(back, [x, y, z]));
        }
        const [low, high] = points.reduce(
            ([a, b], [, , z]) => [Math.min(a, z), Math.max(b, z)],
            [Infinity, -Infinity]
        );
        if (high - low > WIDEST) continue;
        for (const size of new Set(wheels.map((each) => each.size))) {
            const near = wheels.flatMap((wheel) => {
                if (
                    wheel.size !== size ||
                    Math.abs(dot(wheel.at.z, flat.z)) < SAME_WAY
                ) {
                    return [];
                }
                const from = sub(wheel.at.origin, middle);
                const along = dot(from, flat.z);
                return along > low - OUT_OF_LINE && along < high + OUT_OF_LINE
                    ? [
                          {
                              wheel,
                              x: dot(from, flat.x),
                              y: dot(from, flat.y),
                              radius: wheel.radius
                          }
                      ]
                    : [];
            });
            const off = isChain(size) ? OFF_CHAIN : OFF_BELT;
            // One inside its loop but off its shape is another belt's
            const on = near.filter((round) =>
                points.some(
                    ([x, y]) =>
                        Math.abs(
                            Math.hypot(x - round.x, y - round.y) - round.radius
                        ) < off
                )
            );
            if (on.length > 1 && isLoop(points, on, off)) {
                return on.map(({ wheel }) => wheel);
            }
        }
    }
    return undefined;
}

interface Circle {
    x: number;
    y: number;
    radius: number;
}

/** Whether every point is along a loop pulled tight around these, and it reaches each of them. */
function isLoop(
    points: readonly Vec3[],
    circles: readonly Circle[],
    off: number
): boolean {
    const reached = new Set<number>();
    const lines = Array.from({ length: DIRECTIONS }, (_, i) => {
        const angle = (2 * Math.PI * i) / DIRECTIONS;
        const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
        const out = circles.map(
            ({ x, y, radius }) => x * cos + y * sin + radius
        );
        const most = Math.max(...out);
        reached.add(out.indexOf(most));
        return { cos, sin, most, isDrawn: false };
    });
    if (reached.size < circles.length) return false;
    for (const [x, y] of points) {
        let least = Infinity;
        for (const line of lines) {
            const inside = line.most - x * line.cos - y * line.sin;
            if (inside < least) least = inside;
            if (Math.abs(inside) < off) line.isDrawn = true;
        }
        if (Math.abs(least) > off) return false;
    }
    return lines.every(({ isDrawn }) => isDrawn);
}

function runOf(
    part: Part,
    around: readonly Wheel[],
    folder: string,
    units: keyof typeof MM_IN
): Run {
    const { entry, model } = part;
    const [{ size }] = around;
    const buy = "buy" in entry.entry ? entry.entry.buy : undefined;
    const bought = buy ?? boughtBelt(nameOf(part), model.geometry) ?? undefined;
    const run = {
        around: around.map((each) => each.part.id.slice(folder.length)),
        ...(bought && { buy: bought })
    };
    if (isChain(size)) return { type: "chain", ...run };
    const wide = widthOf(bought);
    const teeth = Number(/^(\d+)T\b/.exec(bought?.name ?? "")?.[1]);
    return {
        type: "belt",
        ...run,
        ...(wide && { width: Number((wide / MM_IN[units]).toFixed(4)) }),
        ...(teeth && { teeth })
    };
}

function widthOf(buy: Bought | undefined): number | undefined {
    const [, wide] = /\b(\d+) mm wide\b/.exec(buy?.name ?? "") ?? [];
    return wide ? Number(wide) : undefined;
}

/** The folder all of these are in. */
function sharedFolder(folders: readonly string[]): string {
    const [first, ...rest] = folders.map((each) => each.split("/"));
    let count = 0;
    while (
        count < first.length - 1 &&
        rest.every(
            (each) => each[count] === first[count] && count < each.length - 1
        )
    ) {
        count++;
    }
    return first
        .slice(0, count)
        .map((each) => `${each}/`)
        .join("");
}
