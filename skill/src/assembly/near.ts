import { PartsError } from "../library.ts";
import { categoryOf } from "./category.ts";
import { roleIn } from "./check-facts.ts";
import { knownOf } from "./checks.ts";
import { pointFrom, type Vec3 } from "./frames.ts";
import type { Assembly, Part } from "./load.ts";
import { partsNamed } from "./names.ts";
import { closeTo } from "./close.ts";
import { length, middleOf, type World } from "./world.ts";

/** How far apart two parts can be and still touch, in millimeters. */
const TOUCHING = 0.05;
/** Gears that mesh, and what a part barely clears, are this close, in millimeters. */
const CLOSE = 1.5;
/** The most of one list, so that a belly pan's neighbors can be read. */
const MOST = 60;

interface Neighbor {
    part: string;
    is: string;
}

export interface Nearby {
    part: string;
    /** How many of its entry there are, where it's one of several. */
    copies?: number;
    is: string;
    library?: string;
    choices?: Record<string, string>;
    vendor?: string;
    partNumber?: string;
    material?: string;
    massGrams?: number;
    size: string[];
    middle: string[];
    /** The screws and rivets through it, by what else they go through. */
    fastened?: {
        to: string[];
        by: string[];
        partNumbers: string[];
        nuts?: string[];
    }[];
    /** What a fastener goes through itself. */
    holds?: string[];
    nuts?: string[];
    touches: Neighbor[];
    /** Within 1.5 mm, but not touching. */
    close?: Neighbor[];
    meshes?: { with: string; teeth: [number, number] }[];
    runs?: { run: string; around: string[] }[];
    /** Each thing that turns or slides that takes it along. */
    movesWith?: string[];
    notShown?: Record<string, number>;
}

/** The parts someone could mean, where no part has just that name. */
export interface Called {
    called: string[];
    notShown?: number;
}

/** What a part is, what holds it, and what it's against, meshes with and moves with, at the start. */
export function nearPart(whole: Assembly, name: string): Nearby | Called {
    const { assembly, worlds, fastened, power } = knownOf(whole);
    const found = partNamed(worlds, name);
    if ("called" in found) return found;
    const { world, copies } = found;
    const { part, at } = world;
    const { model } = part;
    const { units } = assembly.file;
    const lengths = (some: Vec3) => some.map((each) => length(each, units));
    const [least, most] = model.geometry.bounds;

    const by = new Map<string, NonNullable<Nearby["fastened"]>[number]>();
    const settled = new Set([world]);
    for (const { screw, nuts, held } of fastened) {
        if (screw === world || ![...held, ...nuts].includes(world)) continue;
        [screw, ...nuts, ...held].forEach((each) => settled.add(each));
        const to = idsOf(held.filter((each) => each !== world));
        const key = JSON.stringify(to);
        const joint = by.get(key) ?? { to, by: [], partNumbers: [] };
        joint.by.push(screw.part.id);
        const { partNumber } = screw.part.model;
        if (partNumber && !joint.partNumbers.includes(partNumber)) {
            joint.partNumbers.push(partNumber);
        }
        if (nuts.length) (joint.nuts ??= []).push(...idsOf(nuts));
        by.set(key, joint);
    }
    const own = fastened.find(({ screw }) => screw === world);
    [...(own?.held ?? []), ...(own?.nuts ?? [])].forEach((each) =>
        settled.add(each)
    );
    const against = new Set(closeTo(world, worlds, TOUCHING));
    const close = closeTo(world, worlds, CLOSE).filter(
        (each) => !against.has(each) && !settled.has(each)
    );
    const meshes = power.links.flatMap(({ parts, teeth }) => {
        const i = parts.indexOf(part.id);
        if (!teeth || i < 0) return [];
        const other = 1 - i;
        return [
            {
                with: parts[other],
                teeth: [teeth[i], teeth[other]] as [number, number]
            }
        ];
    });
    const runs = assembly.runs
        .filter(
            ({ id, entry, run, around }) =>
                id === part.id ||
                around.some((each) => each.part.id === part.id) ||
                [run.tensioner ?? [], run.fixedTo ?? []]
                    .flat()
                    .some((each) =>
                        partsNamed(assembly, entry.folder + each).some(
                            ({ id }) => id === part.id
                        )
                    )
        )
        .map(({ id, around }) => ({
            run: id,
            around: around.map((each) => each.part.id)
        }));

    const notShown: Record<string, number> = {};
    const first = <T>(list: string, all: T[]): T[] | undefined => {
        if (all.length > MOST) notShown[list] = all.length - MOST;
        return all.length ? all.slice(0, MOST) : undefined;
    };
    const answer: Nearby = {
        part: part.id,
        copies: copies > 1 ? copies : undefined,
        is: kindOf(world),
        library: model.part,
        choices: model.choices,
        vendor: model.vendor,
        partNumber: model.partNumber,
        material: model.material,
        massGrams: model.massGrams && Number(model.massGrams.toFixed(1)),
        size: lengths(most.map((value, i) => value - least[i]) as Vec3),
        middle: lengths(pointFrom(at, middleOf(model.geometry.mesh))),
        fastened: first("fastened", [...by.values()]),
        holds: first("holds", idsOf(own?.held ?? [])),
        nuts: first("nuts", idsOf(own?.nuts ?? [])),
        touches:
            first(
                "touches",
                [...against].filter((each) => !settled.has(each)).map(neighbor)
            ) ?? [],
        close: first("close", close.map(neighbor)),
        meshes: first("meshes", meshes),
        runs: first("runs", runs),
        movesWith: first(
            "movesWith",
            power.driven
                .filter(({ carried }) => carried.includes(part))
                .map(({ mover }) => mover.id)
        )
    };
    return Object.keys(notShown).length ? { ...answer, notShown } : answer;
}

/** A part by its id, its entry's, or its own name where only one entry has it. */
function partNamed(
    worlds: readonly World[],
    name: string
): { world: World; copies: number } | Called {
    const wanted = name.toLowerCase();
    const having = (test: (part: Part) => boolean) =>
        worlds.filter(({ part }) => test(part));
    const exact = having(({ id }) => id === name);
    const entry = exact.length ? exact[0].part.entry.id : name;
    const copies = having((part) => part.entry.id === entry);
    if (copies.length)
        return { world: exact[0] ?? copies[0], copies: copies.length };
    const called = having(({ entry }) =>
        entry.id.toLowerCase().endsWith(`/${wanted}`)
    );
    if (new Set(called.map(({ part }) => part.entry.id)).size === 1) {
        return { world: called[0], copies: called.length };
    }
    const some = called.length
        ? called
        : having(({ id }) => id.toLowerCase().includes(wanted));
    if (!some.length) throw new PartsError(`There's no part named ${name}`);
    const ids = [...new Set(some.map(({ part }) => part.entry.id))];
    return {
        called: ids.slice(0, MOST),
        ...(ids.length > MOST && { notShown: ids.length - MOST })
    };
}

function neighbor(world: World): Neighbor {
    return { part: world.part.id, is: kindOf(world) };
}

function kindOf(world: World): string {
    const { entry } = world.part.entry;
    const shape = "shape" in entry ? entry.shape : undefined;
    return (
        roleIn(world) ??
        world.part.model.fastener ??
        shape ??
        categoryOf(world.part)
    );
}

function idsOf(worlds: readonly World[]): string[] {
    return worlds.map(({ part }) => part.id);
}
