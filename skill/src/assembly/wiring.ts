import { isCable, isLoop } from "./cables.ts";
import { boltedTo, isLug, roleOf } from "./electronics.ts";
import type { Cable } from "./file.ts";
import type { Vec3 } from "./frames.ts";
import type { Assembly, Part } from "./load.ts";
import { eachFile, partsNamed } from "./names.ts";
import type { SceneLink, SceneTerminal, SceneWiring } from "./scene.ts";
import { isDriven, wireLayoutOf } from "./wire-layout.ts";
import { near, type World, worldOf } from "./world.ts";

/** How close two halves of a connector are once they're together, in millimeters. */
const MATED = 1;

interface Run {
    id: string;
    cable: Cable;
    folder: string;
}

/** What's wired to what: each routed wire, then each that `wires` says is there and no route does. */
export function wiringOf(assembly: Assembly): SceneWiring | undefined {
    const { parts } = assembly;
    const files = eachFile(assembly);
    const runs = files.flatMap(({ file, folder }) =>
        Object.entries(file.cables ?? {}).map(
            ([name, cable]): Run => ({ id: folder + name, cable, folder })
        )
    );
    const links = routedLinks(assembly, runs);
    const known = new Set(
        links.flatMap(({ from, to }) =>
            to ? [pairOf(from.part, to.part), pairOf(to.part, from.part)] : []
        )
    );
    for (const { file, folder } of files) {
        for (const wire of file.wires ?? []) {
            const named = wire.map((name) =>
                partsNamed(assembly, folder + name)
            );
            for (const [i, to] of named.slice(1).entries()) {
                for (const a of named[i]) {
                    for (const b of to) {
                        if (known.has(pairOf(a.id, b.id))) continue;
                        known.add(pairOf(a.id, b.id));
                        known.add(pairOf(b.id, a.id));
                        links.push({
                            from: { part: a.id },
                            to: { part: b.id },
                            parts: []
                        });
                    }
                }
            }
        }
    }
    if (links.length === 0) return undefined;
    const wired = new Set(
        links.flatMap(({ from, to }) => [from.part, ...(to ? [to.part] : [])])
    );
    const devices = parts.filter(({ id }) => wired.has(id));
    return {
        links,
        mated: matedIn(assembly, devices),
        roles: Object.fromEntries(
            devices.flatMap((part) => {
                const role =
                    roleOf(part) ?? (isDriven(part) ? "motor" : undefined);
                return role ? [[part.id, role]] : [];
            })
        ),
        ...wireLayoutOf(assembly, devices)
    };
}

function pairOf(a: string, b: string): string {
    return JSON.stringify([a, b]);
}

/** Two wires that meet in a joint are one link, from the first's device to the second's. */
function routedLinks(assembly: Assembly, runs: readonly Run[]): SceneLink[] {
    const byId = new Map(runs.map((run) => [run.id, run]));
    /** The wire that placed the joint a wire ends in, and whether it goes in from that one's side. */
    const sideOf = (run: Run): { root: string; isNear: boolean } => {
        const into = intoOf(run);
        const other = into && byId.get(into);
        if (!other) return { root: run.id, isNear: true };
        const { root, isNear } = sideOf(other);
        return { root, isNear: run.cable.beside ? isNear : !isNear };
    };
    const ends = runs.map((run) => ({ run, ...sideOf(run) }));
    const drawn = drawnFor(assembly);
    const terminalOf = ({ folder }: Run, reference: string) =>
        terminalAt(assembly, folder + reference);
    const linkOf = (run: Run, mate?: Run): SceneLink => {
        const { cable } = run;
        const to = mate
            ? terminalOf(mate, mate.cable.from)
            : cable.to && !intoOf(run)
              ? terminalOf(run, cable.to)
              : undefined;
        return {
            wire: cable.wire,
            gauge: cable.gauge,
            conductor: cable.conductor,
            joint: cable.joint,
            from: terminalOf(run, cable.from),
            to,
            parts: [run, ...(mate ? [mate] : [])].flatMap(
                ({ id }) => drawn.get(id) ?? []
            )
        };
    };
    const taken = new Set<Run>();
    return ends
        .flatMap(({ run, root, isNear }) => {
            if (!run.cable.joint) return [linkOf(run)];
            if (!isNear) return [];
            const mate = ends.find(
                (each) =>
                    each.root === root &&
                    !each.isNear &&
                    !taken.has(each.run) &&
                    each.run.cable.conductor === run.cable.conductor
            )?.run;
            if (mate) taken.add(mate);
            return [linkOf(run, mate)];
        })
        .concat(
            ends
                .filter(({ isNear, run }) => !isNear && !taken.has(run))
                .map(({ run }) => linkOf(run))
        );
}

/** The wire whose joint a wire plugs into. */
function intoOf({ cable: { to }, folder }: Run): string | undefined {
    return to?.endsWith(".joint")
        ? folder + to.slice(0, -".joint".length)
        : undefined;
}

/** A device's terminal. A lug only carries its wire to what it's bolted on. */
function terminalAt(assembly: Assembly, reference: string): SceneTerminal {
    const [name, connector] = reference.split(".");
    const [part] = partsNamed(assembly, name);
    const mount = isLug(part) ? boltedTo(part) : undefined;
    if (!mount) {
        return { part: part.id, terminal: connector?.replace(/#.*$/, "") };
    }
    return { part: partsNamed(assembly, mount)[0].id };
}

/** What's drawn of each wire, by its name: its stretches, its loops and its half of a joint. */
function drawnFor({ parts }: Assembly): Map<string, string[]> {
    const drawn = new Map<string, Set<string>>();
    const add = (wire: string, id: string) =>
        drawn.set(wire, (drawn.get(wire) ?? new Set()).add(id));
    for (const part of parts) {
        if (isLoop(part)) add(part.loop, part.id);
        if (!isCable(part)) continue;
        add(part.cable.id, part.id);
        if (part.cable.housing) add(part.cable.id, part.cable.housing.id);
    }
    return new Map([...drawn].map(([wire, ids]) => [wire, [...ids]]));
}

/** Two halves of a connector that are modeled as parts, and are together where the robot starts. */
function matedIn(
    { parts, placed }: Assembly,
    devices: readonly Part[]
): [string, string][] {
    const at = placed("start");
    const halves = devices
        .filter(
            (part) =>
                /connector/i.test(`${part.id} ${part.model.name}`) &&
                roleOf(part) === undefined
        )
        .map((part) => worldOf(part, at[parts.indexOf(part)]));
    return halves.flatMap((a, i) =>
        halves
            .slice(i + 1)
            .filter(
                (b) =>
                    a.part.model.key === b.part.model.key && near(grown(a), b)
            )
            .map((b): [string, string] => [a.part.id, b.part.id])
    );
}

function grown({ box: [least, most] }: World): Pick<World, "box"> {
    return {
        box: [
            least.map((value) => value - MATED) as Vec3,
            most.map((value) => value + MATED) as Vec3
        ]
    };
}
