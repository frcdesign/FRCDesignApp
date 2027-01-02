import { readFileSync, writeFileSync } from "node:fs";
import { findPart, type PartLibrary, PartsError, rowsOf } from "../library.ts";
import { check } from "./checks.ts";
import type { PartEntry } from "./file.ts";
import { changed } from "./fix.ts";
import {
    add,
    dot,
    inverse,
    norm,
    pointFrom,
    scale,
    sub,
    type Vec3,
    within
} from "./frames.ts";
import { joints } from "./joints.ts";
import { type Loader, type Model, withoutPieces } from "./load.ts";
import { holds } from "./overlap.ts";
import { tidy } from "./shaft-layout.ts";
import { nameOf, type Finding } from "./report.ts";
import { MM_IN } from "./shapes.ts";
import {
    length,
    middleOf,
    near,
    PARALLEL,
    type World,
    worldOf
} from "./world.ts";

const PLUG = "tubePlugs/tubePlug";
/** What every vendor's plug is tapped for, and the hole that clears it, in millimeters. */
const THREAD = "#10-32";
const CLEARANCE = 0.201 * 25.4;
/** The most a plug is smaller than the tube's inside, in millimeters: vendors leave up to 0.015 in. */
const LOOSEST = 0.018 * 25.4;
/** Off a hole's middle by less than this, in millimeters, is on it. */
const ON_AXIS = 0.3;
/** What a tube ends at starts within this of it, in millimeters. */
const TOUCHING = 0.5;
/** How far a screw stops from one that crosses it, in millimeters. */
const SHORT_OF = 0.3;
/** Screws whose middles pass closer than this, in millimeters, cross. Vendors' 1x1 plugs have holes 3/16 in apart. */
const CROSSING = 0.18 * 25.4;
/** Steps through a tube's wall to find it, in millimeters: under half the thinnest. */
const STEP = 0.4;

const ENDS = ["start", "end"] as const;
type End = (typeof ENDS)[number];

export interface PlugOptions {
    vendor?: string;
    end?: string;
}

/** What joints returns when told how to hold. */
interface Joined {
    saved: boolean;
    added: Record<string, { choices?: object; on?: string }>;
    problems?: Finding[];
}

const ABOUT =
    "A plug squares a tube to what it ends at, and comes apart. It needs screws both ways: through the tube's side into it, and through what the tube ends at into it. Vendors' plugs differ in how many holes their ends have, and some are a printed sleeve around a plug for a thicker wall. Leave it out where a plate on each side of the joint already holds it. `articles frames#joints` compares the ways.";

/** Half a tube's inside across its Y and Z, in millimeters. */
type Inside = [number, number];

interface Plug {
    vendor: string;
    choices: Record<string, string>;
    model: Model;
    /** Its tapped holes, in its own axes: those in its end, and those in its sides. */
    end: Vec3[];
    sides: { at: Vec3; out: Vec3 }[];
}

interface TubeEnd {
    tube: World;
    end: End;
    /** Out of the tube. */
    out: Vec3;
    against: World[];
    /** What's in it already, such as a plug or a printed block. */
    filled?: World;
}

/** Each tube's ends and what they're at; for one tube, the plugs that fit it; and with a vendor, puts its plugs in, with screws. */
export function plugs(
    loader: Loader,
    library: PartLibrary,
    path: string,
    only: string | undefined,
    { vendor, end }: PlugOptions
) {
    if (end !== undefined && !ENDS.includes(end as End)) {
        throw new PartsError(`--end is start or end, not ${end}`);
    }
    const assembly = withoutPieces(loader.load(path));
    const { units } = assembly.file;
    const at = assembly.placed("start");
    const worlds = assembly.parts.map((part, i) => worldOf(part, at[i]));
    const tubes = worlds.filter((world) => isTube(world));
    if (only === undefined) {
        if (vendor) throw new PartsError("Name the tube to put plugs in");
        const open = tubes.flatMap((tube) =>
            endsOf(tube, worlds).filter(
                ({ against, filled }) => against.length > 0 && !filled
            )
        );
        return { open: open.map(toldEnd), about: ABOUT };
    }
    const copies = tubes.filter(({ part }) => part.entry.id === only);
    if (!copies.length) {
        throw new PartsError(
            `${only} isn't a tube in this file. There are: ${[...new Set(tubes.map(({ part }) => part.entry.id))].join(", ") || "none"}`
        );
    }
    const inside = insideOf(copies[0]);
    const fitting = inside
        ? fittingPlugs(loader, library, copies[0], inside)
        : [];
    const all = copies.flatMap((tube) => endsOf(tube, worlds));
    const report = {
        tube: only,
        ends: all.map(toldEnd),
        plugs: fitting.map(({ vendor: id, model, end: holes }) => ({
            vendor: id,
            name: model.name,
            partNumber: model.partNumber,
            endHoles: holes.length
        })),
        about: ABOUT
    };
    if (vendor === undefined) return report;

    const plug = fitting.find(
        (each) => each.vendor.toLowerCase() === vendor.toLowerCase()
    );
    if (!plug) {
        const made = fitting.map((each) => each.vendor).join(", ");
        throw new PartsError(
            `${vendor} has no plug that fits ${only}. ${made ? `These do: ${made}` : "No vendor does. Use a short printed block"}`
        );
    }
    const isFilled = (which: End) =>
        all.some((each) => each.end === which && each.filled);
    const met = ENDS.filter((which) =>
        all.some((each) => each.end === which && each.against.length)
    );
    const wanted = end ? [end as End] : met.length ? met : ENDS;
    const open = wanted.filter((which) => !isFilled(which));
    if (!open.length) {
        const there = new Set(
            all.flatMap(({ filled }) => filled?.part.id ?? [])
        );
        throw new PartsError(
            `${only} is filled there already, by ${[...there].join(" and ")}`
        );
    }

    const original = readFileSync(path, "utf8");
    const known = new Set(check(loader.load(path)).findings.map(nameOf));
    const added: string[] = [];
    const notScrewed: { end: End; to: string; why: string }[] = [];
    try {
        for (const which of open) {
            const ends = all.filter((each) => each.end === which);
            const done = plugEnd(loader, library, path, plug, ends);
            added.push(...done.added);
            notScrewed.push(
                ...done.notScrewed.map((each) => ({ end: which, ...each }))
            );
        }
        const { findings } = check(loader.load(path));
        const problems = findings.filter(
            (finding) =>
                !known.has(nameOf(finding)) && finding.check !== "accept"
        );
        const isSaved = !problems.some(({ severity }) => severity === "error");
        if (!isSaved) writeFileSync(path, original);
        return {
            tube: only,
            plug: { name: plug.model.name, partNumber: plug.model.partNumber },
            saved: isSaved,
            added,
            ...(notScrewed.length && { notScrewed }),
            ...(problems.length && { problems })
        };
    } catch (error) {
        writeFileSync(path, original);
        throw error;
    }

    function toldEnd({ tube, end: which, against, filled }: TubeEnd) {
        return {
            tube: tube.part.id,
            end: which,
            against: against.map(({ part }) => part.id),
            ...(filled && { filled: filled.part.id }),
            long: length(tube.part.model.geometry.bounds[1][0], units)
        };
    }
}

function isTube({ part: { entry } }: World): boolean {
    const { folder, entry: own } = entry;
    return (
        folder === "" && "shape" in own && own.shape === "tube" && !own.mockup
    );
}

function endsOf(tube: World, worlds: readonly World[]): TubeEnd[] {
    const [long, y, z] = tube.part.model.geometry.bounds[1];
    return ENDS.map((end) => {
        const way = end === "end" ? 1 : -1;
        const from = end === "end" ? long : 0;
        const pointsAt = (past: number) =>
            [-0.6, -0.3, 0, 0.3, 0.6].flatMap((a) =>
                [-0.6, -0.3, 0, 0.3, 0.6].map((b) =>
                    pointFrom(tube.at, [from + past, y * a, z * b])
                )
            );
        const [past, inside] = [pointsAt(way * TOUCHING), pointsAt(-way * 5)];
        const beside = worlds.filter(
            (each) =>
                each !== tube &&
                !each.part.model.fastener &&
                near(grown(tube), each)
        );
        const filled = beside.find(
            ({ placed }) =>
                inside.filter((point) => holds(placed, point)).length >
                inside.length / 2
        );
        const against = beside.filter(
            (each) =>
                each !== filled &&
                past.some((point) => holds(each.placed, point))
        );
        return { tube, end, out: scale(tube.at.x, way), against, filled };
    });
}

function grown({ box: [low, high] }: World): Pick<World, "box"> {
    return {
        box: [
            low.map((value) => value - 1) as Vec3,
            high.map((value) => value + 1) as Vec3
        ]
    };
}

/** Where most of each inner wall is, near the tube's start, so that the corners and grooves inside some don't count. */
function insideOf(tube: World): Inside | undefined {
    const [, y, z] = tube.part.model.geometry.bounds[1];
    const across = (axis: 1 | 2): number | undefined => {
        const [half, other] = axis === 1 ? [y, z] : [z, y];
        const found = [-0.55, -0.4, -0.25, 0.25, 0.4, 0.55].flatMap((part) => {
            const isSolid = (out: number) => {
                const point: Vec3 = [1, 0, 0];
                point[axis] = out;
                point[axis === 1 ? 2 : 1] = other * part;
                return holds(tube.placed, pointFrom(tube.at, point));
            };
            let low = half / 2;
            while (low < half && !isSolid(low + STEP)) low += STEP;
            if (low >= half) return [];
            let high = low + STEP;
            while (high - low > 0.001) {
                const middle = (low + high) / 2;
                if (isSolid(middle)) high = middle;
                else low = middle;
            }
            return [high];
        });
        return found.sort((a, b) => a - b)[Math.floor(found.length / 2)];
    };
    const [insideY, insideZ] = [across(1), across(2)];
    return insideY && insideZ ? [insideY, insideZ] : undefined;
}

/** Each vendor's plug that fits closest. */
function fittingPlugs(
    loader: Loader,
    library: PartLibrary,
    tube: World,
    inside: Inside
): Plug[] {
    const [, y, z] = tube.part.model.geometry.bounds[1];
    const size = [y, z].map((half) => (half * 2) / 25.4).sort((a, b) => b - a);
    const [wide, narrow] = [...inside].sort((a, b) => b - a);
    const found = new Map<string, { plug: Plug; gap: number }>();
    for (const choices of rowsOf(findPart(library, PLUG))) {
        // TUBE_1_5X1_5 is 1.5 x 1.5 in
        const made = choices.dimensions
            .replace("TUBE_", "")
            .split("X")
            .map((each) => Number(each.replace("_", ".")));
        if (made.some((each, i) => Math.abs(each - size[i]) > 0.01)) continue;
        const model = loader.modelOf({ part: PLUG, choices });
        if (!model) continue;
        const [, high] = model.geometry.bounds;
        const gaps = [2 * (wide - high[0]), 2 * (narrow - high[1])];
        const gap = Math.max(...gaps);
        if (Math.min(...gaps) < -0.02 || gap > LOOSEST) continue;
        const { vendor } = choices;
        const last = found.get(vendor);
        if (last && last.gap <= gap) continue;
        found.set(vendor, { plug: plugOf(vendor, choices, model), gap });
    }
    return [...found.values()].map(({ plug }) => plug);
}

function plugOf(
    vendor: string,
    choices: Readonly<Record<string, string>>,
    model: Model
): Plug {
    const tapped: Plug["sides"] = [];
    const addTap = (at: Vec3, out: Vec3) => {
        const isKnown = tapped.some(
            (each) =>
                norm(sub(each.at, at)) < ON_AXIS && dot(each.out, out) > 0.5
        );
        if (!isKnown) tapped.push({ at, out });
    };
    for (const { at } of model.taps) addTap(at.origin, scale(at.z, -1));
    const sides = tapped.filter(({ out }) => Math.abs(out[2]) < 0.1);
    // A hole through the plug is marked only where it starts
    for (const { at, out } of sides) {
        addTap(add(at, scale(out, -2 * dot(at, out))), scale(out, -1));
    }
    return {
        vendor,
        choices: { ...choices },
        model,
        end: tapped.filter(({ out }) => out[2] > PARALLEL).map(({ at }) => at),
        sides: tapped.filter(({ out }) => Math.abs(out[2]) < 0.1)
    };
}

/** Puts a plug in the same end of every copy of a tube, and screws what it's at and then the tube to it. */
function plugEnd(
    loader: Loader,
    library: PartLibrary,
    path: string,
    plug: Plug,
    ends: readonly TubeEnd[]
) {
    const [{ tube, end }] = ends;
    const { entry } = tube.part;
    const read = () => readFileSync(path, "utf8");
    const { units } = loader.load(path).file;
    const write = (at: string[], to: unknown) =>
        writeFileSync(path, changed(read(), [{ at, to }]));

    // Its width goes along the tube's
    const seat = entry.connectors.get(end)![0];
    const [, y, z] = tube.part.model.geometry.bounds[1];
    const isAcross = Math.abs(seat.x[y > z + ON_AXIS ? 1 : 2]) < PARALLEL;
    const turn = Math.abs(y - z) > ON_AXIS && isAcross ? 90 : 0;
    const title = `${entry.id} ${end === "end" ? "End" : "Start"} Plug`;
    const name = free(title, loader.load(path).file.parts);
    write(["parts", name], {
        part: PLUG,
        choices: plug.choices,
        on: `${entry.id}.${end}`,
        ...(turn && { turn })
    });
    const added = [name];
    const notScrewed: { to: string; why: string }[] = [];

    const load = () => {
        const assembly = loader.load(path);
        const at = assembly.placed("start");
        return assembly.parts.map((part, i) => worldOf(part, at[i]));
    };
    /** Screws in all of `holes`, as one entry where they're alike, or why not. */
    const screw = (
        holes: readonly string[],
        called: string,
        longest?: number
    ) => {
        const made: Joined["added"] = {};
        for (const hole of holes) {
            const done = joints(loader, library, path, hole, {
                hold: "threads",
                size: THREAD,
                longest
            }) as unknown as Joined;
            if (!done.saved) return done.problems?.[0]?.message ?? "";
            Object.assign(made, done.added);
        }
        const all = Object.entries(made);
        const [[, first]] = all;
        const isAlike = all.every(
            ([, { choices }]) =>
                JSON.stringify(choices) === JSON.stringify(first.choices)
        );
        if (!isAlike) {
            added.push(...Object.keys(made));
            return undefined;
        }
        for (const [one] of all) write(["parts", one], undefined);
        const on = all.map(([, each]) => each.on);
        const screws = free(called, loader.load(path).file.parts);
        write(["parts", screws], { ...first, on: on.length > 1 ? on : on[0] });
        added.push(screws);
        return undefined;
    };
    /** Why it couldn't, having put the file back. */
    const attempt = (act: () => string | undefined): string | undefined => {
        const before = read();
        try {
            const why = act();
            if (why !== undefined) writeFileSync(path, before);
            return why;
        } catch (error) {
            writeFileSync(path, before);
            if (error instanceof PartsError) return error.message;
            throw error;
        }
    };

    const against = new Map(
        ends.flatMap((each) =>
            each.against.map(
                (world) =>
                    [
                        world.part.entry.folder + world.part.entry.id,
                        each
                    ] as const
            )
        )
    );
    for (const [id, own] of against) {
        const why = attempt(() => {
            const worlds = load();
            const plugAt = worlds
                .filter(({ part }) => part.entry.id === name)
                .find((each) => isIn(each, own.tube))!;
            const points = farthestPair(plug.end).map((point) =>
                pointFrom(plugAt.at, point)
            );
            const met = own.against.find(
                ({ part }) => part.entry.folder + part.entry.id === id
            )!;
            const holes = holesThrough(met, points, own.out);
            if (holes) return screw(holes, `${name} End Screws`);
            const made = drillPlate(
                met,
                points,
                own.out,
                `${camel(entry.id)}Plug`
            );
            if (typeof made === "string") return made;
            write(["parts", id, "holes", made.name], made.hole);
            return screw([made.reference], `${name} End Screws`);
        });
        if (why !== undefined) notScrewed.push({ to: id, why });
    }

    const whys: string[] = [];
    const faces = [
        ...Map.groupBy(plug.sides, ({ out }) =>
            out.map(Math.round).join()
        ).values()
    ].sort((a, b) => b.length - a.length);
    const isSideHeld = faces.some((face) => {
        const why = attempt(() => {
            const plugAt = load().find(({ part }) => part.entry.id === name)!;
            const inTube = within(inverse(tube.at), plugAt.at);
            const spots = farthestPair(face.map(({ at }) => at)).map((at) =>
                pointFrom(inTube, at)
            );
            const out = sub(
                pointFrom(inTube, face[0].out),
                pointFrom(inTube, [0, 0, 0])
            );
            // Short of the screws in the plug's end, which cross these
            const inPlug = Math.min(
                ...farthestPair(plug.end).flatMap((point) =>
                    face.flatMap(({ at, out: side }) => {
                        const from: Vec3 = [
                            at[0] - point[0],
                            at[1] - point[1],
                            0
                        ];
                        const along = dot(from, side);
                        const beside = norm(sub(from, scale(side, along)));
                        return beside < CROSSING ? [along] : [];
                    })
                )
            );
            const wall = Math.abs(out[1]) > 0.5 ? y : z;
            const longest =
                inPlug +
                wall -
                dot(face[0].at, face[0].out) -
                CLEARANCE / 2 -
                SHORT_OF;
            const holes = tubeHoles(tube, spots, out);
            if (holes) return screw(holes, `${name} Side Screws`, longest);
            const isClose = tube.holes.some((hole) =>
                spots.some((spot) => {
                    const away = sub(pointFrom(tube.at, spot), hole.start);
                    const axis = scale(
                        sub(hole.end, hole.start),
                        1 / norm(sub(hole.end, hole.start))
                    );
                    const along = dot(away, axis);
                    const beside = norm(sub(away, scale(axis, along)));
                    return beside < hole.radius + CLEARANCE / 2;
                })
            );
            if (isClose) {
                return `${entry.id}'s own holes would run into the plug's. Cut it so that a hole is where the plug's is, ${length(Math.abs(face[0].at[2]), units)} from its end.`;
            }
            const axis = Math.abs(out[1]) > 0.5 ? "y" : "z";
            const sign = (axis === "y" ? out[1] : out[2]) > 0 ? "+" : "-";
            const hole = free(
                end === "end" ? "plugEnd" : "plugStart",
                holesOf(entry.entry),
                ""
            );
            const mm = MM_IN[units];
            write(["parts", entry.id, "holes", hole], {
                face: sign + axis,
                at: spots.map((spot) => [
                    tidy(spot[0] / mm, units),
                    tidy(spot[axis === "y" ? 2 : 1] / mm, units)
                ]),
                diameter: tidy(CLEARANCE / mm, units),
                through: false
            });
            return screw(
                [`${entry.id}.${hole}`],
                `${name} Side Screws`,
                longest
            );
        });
        if (why !== undefined) whys.push(why);
        return why === undefined;
    });
    if (!isSideHeld) notScrewed.push({ to: entry.id, why: whys[0] ?? "" });
    return { added, notScrewed };

    function drillPlate(
        met: World,
        points: readonly Vec3[],
        out: Vec3,
        title: string
    ) {
        const { entry: plate } = met.part;
        const isPlate =
            plate.folder === "" &&
            "shape" in plate.entry &&
            plate.entry.shape === "plate";
        if (!isPlate)
            return "Only a plate in this file can be drilled for it. Give it holes that line up with the plug's.";
        const facing = dot(met.at.z, out);
        if (Math.abs(facing) < PARALLEL)
            return "It isn't flat against the tube's end.";
        const past = points.map((point) => add(point, scale(out, TOUCHING)));
        if (!past.every((point) => holds(met.placed, point))) {
            return "There's a hole or an edge where the plug's screws would go through.";
        }
        const hole = free(title, holesOf(plate.entry), "");
        const mm = MM_IN[units];
        return {
            name: hole,
            hole: {
                at: points.map((point) =>
                    pointFrom(inverse(met.at), point)
                        .slice(0, 2)
                        .map((value) => tidy(value / mm, units))
                ),
                diameter: tidy(CLEARANCE / mm, units)
            },
            reference: `${plate.id}.${hole}${facing > 0 ? "" : ".back"}`
        };
    }
}

function holesOf(entry: PartEntry): object {
    return "holes" in entry ? (entry.holes ?? {}) : {};
}

/** A name nothing in `taken` has. */
function free(title: string, taken: object, space = " "): string {
    let name = title;
    for (let count = 2; name in taken; count++)
        name = `${title}${space}${count}`;
    return name;
}

function camel(name: string): string {
    return name
        .split(/[^A-Za-z\d]+/)
        .filter((word) => word !== "")
        .map((word, i) =>
            i
                ? word[0].toUpperCase() + word.slice(1)
                : word[0].toLowerCase() + word.slice(1)
        )
        .join("");
}

function isIn(plug: World, tube: World): boolean {
    const middle = pointFrom(
        inverse(tube.at),
        pointFrom(plug.at, middleOf(plug.part.model.geometry.mesh))
    );
    const [low, high] = tube.part.model.geometry.bounds;
    return middle.every((value, i) => value > low[i] && value < high[i]);
}

/** The two farthest from each other, which keep a part from turning best, or the only one. */
function farthestPair(points: readonly Vec3[]): Vec3[] {
    let best: Vec3[] = points.slice(0, 1);
    let most = 0;
    points.forEach((a, i) => {
        for (const b of points.slice(i + 1)) {
            const apart = norm(sub(a, b));
            if (apart > most + 0.01) [best, most] = [[a, b], apart];
        }
    });
    return best;
}

/** Connectors of holes a part has already for a screw at each point, facing away from the tube, or nothing if it lacks one. */
function holesThrough(
    { part, at }: World,
    points: readonly Vec3[],
    out: Vec3
): string[] | undefined {
    const inner = inverse(at);
    const away = sub(pointFrom(inner, out), pointFrom(inner, [0, 0, 0]));
    return named(
        part.entry.id,
        part.entry.connectors,
        points.map((point) => pointFrom(inner, point)),
        away,
        true
    );
}

function tubeHoles(
    { part }: World,
    spots: readonly Vec3[],
    out: Vec3
): string[] | undefined {
    return named(part.entry.id, part.entry.connectors, spots, out, false);
}

/** `isPast` takes only holes that open beyond the point, as the far side of a plate does. */
function named(
    id: string,
    connectors: World["part"]["entry"]["connectors"],
    points: readonly Vec3[],
    out: Vec3,
    isPast: boolean
): string[] | undefined {
    const found = points.map((point) => {
        for (const [name, frames] of connectors) {
            const index = frames.findIndex(({ origin, z }) => {
                if (dot(z, out) < PARALLEL) return false;
                const from = sub(origin, point);
                const along = dot(from, out);
                return (
                    norm(sub(from, scale(out, along))) < ON_AXIS &&
                    (!isPast || along > ON_AXIS)
                );
            });
            if (index >= 0) return `${id}.${name}#${index + 1}`;
        }
        return undefined;
    });
    return found.every((each) => each !== undefined) ? found : undefined;
}
