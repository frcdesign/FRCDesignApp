import { type PageMesh, pageMesh } from "../../../fs/src/cli/page-mesh.ts";
import type {
    Color,
    PartMesh,
    Primitive
} from "../../../fs/src/cli/part-mesh.ts";
import { PartsError } from "../library.ts";
import {
    add,
    cross,
    dot,
    type Frame,
    frame,
    norm,
    pointFrom,
    scale,
    sub,
    unit,
    type Vec3,
    WORLD
} from "./frames.ts";
import type { Geometry } from "./geometry.ts";
import type { Assembly, Entry, Model, Part } from "./load.ts";
import type { EnergyChainPlace } from "./energy-chains.ts";
import {
    framesOf,
    type Held,
    lengthOfLine,
    loopLine,
    type LoopPath,
    loopRun,
    type Place,
    type Position
} from "./motion.ts";
import { eachFile } from "./names.ts";
import type { Operations, Wire, WireRoute } from "./operations.ts";
import { type Finding, labelOf } from "./report.ts";
import { MM_IN } from "./shapes.ts";
import { length } from "./world.ts";

/** A zip tie's width, and how far its band stands off the wire, in millimeters. */
const TIE_WIDTH = 2.5;
// Off the plate by a hair, so that touching it is not overlapping it
export const LIFT = 0.3;
const TIE_BAND = 1;
/** How far a wire runs straight through a drilled hole, in millimeters. */
const HOLE_RUN = 3;
/** Between wires side by side in a zip tie, in millimeters. */
const BUNDLE_GAP = 0.3;
const SIDES = 12;
/** What the two halves of a pair of terminals are named after it, such as `powerPositive`, a wire's first color first. */
const HALVES = [
    ["Positive", "Negative"],
    ["High", "Low"]
];
/** How far out from a pair of terminals its wires come together, for how far apart they are. */
const FAN = 0.6;
const LEAST_FAN = 6;
/** How much tighter a conductor bends to its own terminal, so that it doesn't bow out into what's beside it. */
const FAN_BEND = 0.7;
/** How far along its way each corner of a conductor is, and how many pieces it's drawn as. */
const ELBOW = 0.3;
const BENT_PIECES = 16;
/** How much longer a bent conductor may be than what it stands in for. */
const MOST_LONGER = 1.15;
/** How far a pair turns between two ties before its conductors are routed apart, in radians. */
const STRAIGHT_ENOUGH = 0.02;
/** How far it can turn before its conductors would run into each other. */
const CROSSES = (2 * Math.PI) / 3;
/** How far along a relaxed run its bends reach from each end. */
const RELAXED = 0.36;
/** The same at most, for how far the wire bends. */
export const MOST_RELAXED = 4;
/** How far wires lean in a tie through two holes, in radians, before they'd fill the space between them. */
const MOST_LEAN = 0.44;
/** How far up a face looks before it's a wall, whose ties say which way wires climb it: the cosine. */
const UPRIGHT = 0.5;
/** What turns further than this goes over an edge, so it can't cut the corner: the cosine. */
const CORNER = 0.25;
/** The same where `route-wires.ts` has made sure there's room around the corner. */
export const PLANNED = -0.3;
const RELAXED_PIECES = 32;
const NYLON: Color = [0.12, 0.12, 0.13, 1];

/** How many straight pieces a loop is drawn as, and how much each laps the next, for how long it is. */
export const LOOP_PIECES = 32;
const LAP = 0.04;
/** How far apart a loop's ends can move before something has to carry it, in millimeters. */
const STRAY = 200;

/** Where a wire is, which way it goes there, and what that moves with. */
export interface Stop extends Heading {
    joint?: number;
    /** The zip tie or hole it's at, as `Part.connector` from the robot's own file. */
    through?: string;
    isCarried?: boolean;
}

/** What of a routed wire is on one thing, drawn where that starts, in the robot's own axes. */
export interface CablePart extends Part {
    cable: CablePlace;
    /** Which of its wire's this is. The first has all that's found of the wire. */
    stretch: number;
}

/** One piece of a wire's loop between two things that move apart. */
export interface LoopPart extends Part {
    loop: string;
    index: number;
}

/** An energy chain, and what each of its links looks like. */
interface Carrier extends EnergyChainPlace {
    link: Model;
}

export interface CablePlace {
    id: string;
    /** The parts at its ends, and those its ties are on. */
    from: string;
    to: string;
    through: string[];
    wire: Wire;
    /** In millimeters. */
    length: number;
    /** What's between each pair of places it goes, first its start. */
    places: string[];
    problems: WireRoute["problems"];
    /** How much further apart its loops' ends can be than they're ever near, in millimeters. */
    strays: number;
    /** The energy chains it's first in that hold more than fit. */
    overfull: string[];
    /** Where its middle runs, in the robot's axes, in millimeters. */
    line: Vec3[];
    /** Its start, each place it goes through, and its end. */
    stops: Stop[];
    /** The holes it's drawn through that it's too wide for, by what they're in. */
    tight: { place: string; width: number; diameter: number }[];
    /** The zip ties it's first in that hold more than fit between their holes, in millimeters. */
    crowded: { place: string; width: number; across: number }[];
    /** Its half of its joint's connector, in the robot's axes. */
    housing?: {
        id: string;
        part: Housing;
        at: Frame;
        on: string;
        joint?: number;
    };
    /** Its joint: whether another wire plugs into it, or it into another's, and whether the two halves match. */
    plug?: {
        kind: JointKind;
        isPlugged: boolean;
        mate?: string;
        isMatched: boolean;
    };
}

type JointKind = "powerpole" | "molex-sl" | "ethernet" | "sb120";

/** A library part, or a model exported from FRCDesignLib, given where its own axes sit in the half's. */
export type Housing =
    | string
    | {
          model: string;
          at: Frame;
          buy: {
              name: string;
              vendor: string;
              partNumber: string;
              url: string;
          };
          massLb: number;
          color: string;
      };

/**
 * Each joint's connector: its name, and the library part each side's half is, drawn from where they meet to `half`
 * millimeters back, where its wires go in, resting `lift` above what its wire is tied to. Single wires go in
 * `spacing` apart, positive to the joint's +X. One the library hasn't is drawn as a sleeve.
 */
const JOINTS: Record<
    JointKind,
    {
        name: string;
        part?: Housing;
        half: number;
        lift: number;
        spacing: number;
        color?: Color;
    }
> = {
    powerpole: {
        name: "Anderson Powerpole",
        part: "electronics/powerpolePair",
        half: 20.6,
        lift: 3.95,
        spacing: 7.92
    },
    "molex-sl": {
        name: "Molex SL connector",
        part: "electronics/molexSl",
        half: 11.7,
        lift: 2.65,
        spacing: 2.54
    },
    ethernet: {
        name: "Ethernet coupler",
        half: 22.5,
        lift: 9,
        spacing: 0,
        color: [0.85, 0.85, 0.85, 1]
    },
    // FRCDesignLib's Battery Connector, in Control System
    sb120: {
        name: "SB120",
        part: {
            model: "sb120",
            at: frame([0, -10.31, 24.71], [0, 1, 0], [-1, 0, 0]),
            buy: {
                name: "SB120 Connector",
                vendor: "AndyMark",
                partNumber: "am-3858",
                url: "https://andymark.com/products/sb120-anderson-powerpole-4-gauge-connector-with-contacts"
            },
            // AndyMark's, with its contacts
            massLb: 0.2,
            color: "#c8102e"
        },
        half: 52.4,
        lift: 10.31,
        spacing: 24.2
    }
};

export function isCable(part: Part): part is CablePart {
    return "cable" in part;
}

export function isLoop(part: Part): part is LoopPart {
    return "loop" in part;
}

/** Every routed wire, as a part for each thing it's on, with its route's problems. What's in an energy chain is drawn in its links. */
export function cableParts(
    assembly: Pick<Assembly, "file" | "assemblies">,
    heldAt: (from: string, folder: string, reference: string) => Held[],
    /** Everywhere it goes that a loop has to reach, first where it starts. */
    positions: readonly Position[],
    carriers: readonly Carrier[],
    operations: Operations,
    modelOf: (key: string, make: () => Model) => Model,
    isDrawn: boolean
): { part: CablePart | LoopPart; place: Place }[] {
    const [start] = positions;
    const files = eachFile(assembly);
    /** What a reference names: its part as its file has it, and the connector's name. */
    const named = (reference: string) => {
        const [path, connector = ""] = reference.split(".");
        const slash = path.lastIndexOf("/");
        const inside = files.find(
            ({ folder }) => folder === path.slice(0, slash + 1)
        );
        return {
            entry: inside?.file.parts[path.slice(slash + 1)],
            word: connector.split("#")[0],
            mm: inside ? MM_IN[inside.file.units] : 1
        };
    };
    /** How wide the opening a reference names is, where it isn't a zip tie, in millimeters. */
    const openingOf = (reference: string): number | undefined => {
        const { entry, word, mm } = named(reference);
        const opening = entry?.connectors?.[word]?.hole;
        if (opening) return opening.diameter * mm;
        if (!entry || !("shape" in entry)) return undefined;
        if (
            (entry.shape === "plate" || entry.shape === "tube") &&
            entry.ties?.[word]
        )
            return undefined;
        const holes = ("holes" in entry ? entry.holes : undefined) as
            | Record<string, { diameter: number }>
            | undefined;
        return holes?.[word] && holes[word].diameter * mm;
    };
    /** A zip tie's `across`, in millimeters. */
    const acrossOf = (reference: string): number | undefined => {
        const { entry, word, mm } = named(reference);
        if (!entry || !("shape" in entry)) return undefined;
        if (entry.shape !== "plate" && entry.shape !== "tube") return undefined;
        const tie = entry.ties?.[word];
        return tie && tie.across * mm;
    };
    /** What a zip tie at a part's own connector goes around. */
    const ribOf = (reference: string): Band["rib"] => {
        const { entry, word, mm } = named(reference);
        const rib = entry?.connectors?.[word]?.tie;
        return (
            rib && {
                across: rib.across * mm,
                thickness: rib.thickness * mm,
                turn: ((rib.turn ?? 0) * Math.PI) / 180,
                holds: rib.holds
            }
        );
    };
    const laid = files.flatMap(({ file, folder }) =>
        Object.entries(file.cables ?? {}).map(([name, cable]) => {
            const id = folder + name;
            const one = (reference: string): Held => {
                const held = heldAt(id, folder, reference);
                if (held.length === 1) return held[0];
                throw new PartsError(
                    `${id} goes to ${reference}, which is ${held.length} places. Name one, like ${reference}#1`
                );
            };
            /** Where a wire's end is, and where its conductors come from where they're two terminals. */
            const endAt = (reference: string): End => {
                const { entry, word } = named(folder + reference);
                const joins = entry?.connectors?.[word]?.joins;
                const [path] = reference.split(".");
                const pair = halvesOf(
                    joins ? `${path}.${joins}` : reference,
                    one
                );
                if (!pair) {
                    const held = one(reference);
                    return { held: [held], at: framesOf(held, start)[0] };
                }
                const [first, second] = pair.map(
                    (held) => framesOf(held, start)[0]
                );
                if (cable.conductor) {
                    return {
                        held: pair,
                        at: cable.conductor === "positive" ? first : second
                    };
                }
                const apart = sub(first.origin, second.origin);
                if (joins) {
                    const { origin, z } = framesOf(one(reference), start)[0];
                    return {
                        held: pair,
                        at: frame(origin, z, apart),
                        fan: [first, second]
                    };
                }
                const out = unit(add(first.z, second.z));
                const middle = add(second.origin, scale(apart, 0.5));
                const reach = Math.max(norm(apart) * FAN, LEAST_FAN);
                return {
                    held: pair,
                    at: frame(add(middle, scale(out, reach)), out, apart),
                    fan: [first, second]
                };
            };
            const plugsInto =
                cable.to?.endsWith(".joint") &&
                folder + cable.to.slice(0, -".joint".length);
            const fromEnd = endAt(cable.from);
            const toEnd = cable.to && !plugsInto ? endAt(cable.to) : undefined;
            const from = fromEnd.at;
            const mounts: Mount[] = [];
            for (const reference of cable.through ?? []) {
                const carrier = carriers.find(
                    (each) => each.id === folder + reference
                );
                if (carrier) {
                    const last = mounts.at(-1) ?? {
                        at: from,
                        held: fromEnd.held[0]
                    };
                    mounts.push(...inCarrier(carrier, start, last));
                    continue;
                }
                const held = one(reference);
                mounts.push({
                    through: folder + reference,
                    held,
                    at: framesOf(held, start)[0],
                    hole: openingOf(folder + reference)
                });
            }
            const ties = mounts.map(({ at }) => at);
            if (!cable.to) {
                if (!cable.joint) {
                    throw new PartsError(
                        `${id} needs a to, or a joint to end in`
                    );
                }
            }
            const pair = operations.wire(cable.wire, cable.gauge);
            const wire = cable.conductor
                ? {
                      ...pair,
                      colors: [
                          pair.colors[cable.conductor === "positive" ? 0 : 1]
                      ],
                      gramsPerMm: pair.gramsPerMm / pair.colors.length
                  }
                : pair;
            return {
                id,
                file,
                folder,
                cable,
                movers: [
                    fromEnd.held[0],
                    ...mounts.map(({ held }) => held)
                ].map(({ joint }) => joint),
                toMover: toEnd?.held[0].joint,
                carried: mounts.map(({ carrier }) => carrier),
                from,
                ties,
                own: toEnd?.at,
                fans: [fromEnd.fan, toEnd?.fan],
                plugsInto: plugsInto || undefined,
                wire,
                through: mounts.map(({ through }) => through),
                holes: mounts.map(({ hole }) => hole)
            };
        })
    );
    // A joint is `slack` past the last tie, the way the wire leaves it: its Z, out of the joint, that way
    const jointOf = ({
        cable,
        file,
        from,
        ties,
        holes,
        wire
    }: (typeof laid)[number]) => {
        const last = ties.at(-1);
        if (!last) {
            const slack = (cable.slack ?? 2) * MM_IN[file.units];
            return frame(
                add(from.origin, scale(from.z, slack)),
                from.z,
                cross([0, 0, 1], from.z)
            );
        }
        const isHole = Boolean(holes.at(-1));
        const before = ties.at(-2) ?? from;
        const run = isHole ? last.z : last.x;
        const way = scale(
            run,
            Math.sign(dot(run, sub(last.origin, before.origin))) || 1
        );
        const at = isHole
            ? last.origin
            : add(last.origin, scale(last.z, wire.conductor / 2 + LIFT));
        const slack = (cable.slack ?? 2) * MM_IN[file.units];
        const up = isHole ? ([0, 0, 1] as Vec3) : last.z;
        return frame(add(at, scale(way, slack)), way, cross(up, way));
    };
    // Where a conductor's contact sits across its connector
    const sign = (conductor?: string) =>
        conductor === "positive" ? 1 : conductor === "negative" ? -1 : 0;
    const joints = new Map(
        laid
            .filter(({ cable }) => !cable.to)
            .map((each) => [each.id, jointOf(each)])
    );
    // Which wire's joint each goes into, and whether from that wire's own side: a wire may name any other in the joint
    const sideOf = (
        id: string,
        seen: string[] = []
    ): { root: string; near: boolean } => {
        const each = laid.find((other) => other.id === id);
        if (!each?.cable.joint || seen.includes(id))
            return { root: id, near: true };
        if (!each.plugsInto) return { root: id, near: true };
        const named = sideOf(each.plugsInto, [...seen, id]);
        return {
            root: named.root,
            near: each.cable.beside ? named.near : !named.near
        };
    };
    const plugged = new Set(
        laid.flatMap(({ id }) => {
            const { root, near } = sideOf(id);
            return near ? [] : [root];
        })
    );
    const resolved = laid.map((each) => {
        const { id, cable, own, plugsInto } = each;
        let to: Frame;
        const { root, near: isNear } = sideOf(id);
        const joint = joints.get(root);
        if (own) to = own;
        else if (!joint) {
            throw new PartsError(
                `${id} plugs into ${cable.to}, but ${plugsInto} is no wire that ends in a joint`
            );
        } else {
            // Its wire goes in the back of its half, the other half's from the far side
            const { half, spacing } = JOINTS[cable.joint!];
            // Its contact, beside the wire that placed the joint
            const placer = laid.find((other) => other.id === root)!;
            const side =
                ((sign(cable.conductor) - sign(placer.cable.conductor)) *
                    spacing) /
                2;
            const near = isNear ? -1 : 1;
            to = frame(
                add(
                    add(joint.origin, scale(joint.z, near * half)),
                    scale(joint.x, side)
                ),
                scale(joint.z, near),
                joint.x
            );
        }
        const mate =
            plugsInto && laid.find(({ id: other }) => other === plugsInto);
        const isMatched =
            !mate ||
            (mate.cable.joint === cable.joint &&
                mate.cable.wire === cable.wire &&
                mate.wire.gauge === each.wire.gauge);
        // Its end rests where the joint does, on what the other half is tied to last
        const restsOn = mate ? mate.through.slice(-1) : [];
        return {
            ...each,
            to,
            root,
            isNear,
            restsOn,
            plug: cable.joint && {
                kind: cable.joint,
                isPlugged: plugged.has(root),
                mate: plugsInto,
                isMatched
            }
        };
    });
    const isHeld = (reference: string) => Boolean(ribOf(reference)?.holds);

    const keyOf = (tie: Frame) =>
        tie.origin.map((each) => each.toFixed(1)).join();
    const keys = resolved.map(({ ties }) => ties.map(keyOf));
    const turned = settle(
        resolved,
        keys,
        (reference) => acrossOf(reference) !== undefined,
        isHeld
    );
    const chained = chainedIn(resolved, keys);
    /** A tie stays square to its rib or its holes, whichever way its wires run. */
    const skewOf = (reference: string, key: string): number => {
        const rib = ribOf(reference);
        if (!rib && acrossOf(reference) === undefined) return 0;
        const skew = (rib?.turn ?? 0) - (turned.get(key) ?? 0);
        // Where they cross a rib squarely, it goes around both on a diagonal
        const most = Math.PI / 4;
        return Math.max(-most, Math.min(most, Math.atan(Math.tan(skew))));
    };
    const trunk = trunksOf(resolved, keys, chained.nodes);
    const strays = resolved.map(() => 0);

    // Wires through one zip tie or hole lie side by side in it, each on the side it comes from and goes to
    const bundles = new Map<string, { at: number; tie: number }[]>();
    resolved.forEach(({ ties }, at) =>
        ties.forEach((_, i) => {
            const key = keys[at][i];
            if (trunk.nodes.has(key)) return;
            bundles.set(key, [...(bundles.get(key) ?? []), { at, tie: i }]);
        })
    );
    const offsets = resolved.map(({ ties }) => ties.map(() => 0));
    const bands = resolved.map(() => [] as Band[]);
    const crowded = resolved.map(
        () => [] as { place: string; width: number; across: number }[]
    );
    const tight = resolved.map(
        () => [] as { place: string; width: number; diameter: number }[]
    );
    for (const members of bundles.values()) {
        const [{ at: owner, tie: i }] = members;
        const first = resolved[owner];
        const tie = first.ties[i];
        const hole = first.holes[i];
        const side = canonical(hole ? tie.x : cross(tie.z, tie.x));
        const along = ({ at, tie: k }: { at: number; tie: number }) => {
            const points = [
                resolved[at].from,
                ...resolved[at].ties,
                resolved[at].to
            ].map(({ origin }) => dot(sub(origin, tie.origin), side));
            const ends = points[0] + points[points.length - 1];
            return points[k] + points[k + 2] + ends / 100;
        };
        const sorted = [...members].sort(
            (a, b) => along(a) - along(b) || a.at - b.at
        );
        const widths = sorted.map(({ at }) => widthOf(resolved[at].wire));
        const width =
            widths.reduce((a, b) => a + b, 0) +
            BUNDLE_GAP * (widths.length - 1);
        let past = -width / 2;
        sorted.forEach(({ at, tie: k }, n) => {
            offsets[at][k] = dot(
                scale(side, past + widths[n] / 2),
                hole ? tie.x : cross(tie.z, tie.x)
            );
            past += widths[n] + BUNDLE_GAP;
        });
        const place = labelOf(first.through[i].replace(/[.#].*$/, ""));
        if (hole) {
            // A hole through both walls is named at each
            const isBack =
                i > 0 &&
                first.holes[i - 1] &&
                first.through[i - 1].replace(/[.#].*$/, "") ===
                    first.through[i].replace(/[.#].*$/, "");
            const diameter = hole;
            if (!isBack && width > diameter) {
                tight[owner].push({ place, width, diameter });
            }
            continue;
        }
        const height = Math.max(
            ...sorted.map(({ at }) => resolved[at].wire.conductor)
        );
        const skew = skewOf(first.through[i], keys[owner][i]);
        bands[owner].push({
            tie,
            at: i + 1,
            width,
            height,
            rib: ribOf(first.through[i]),
            skew
        });
        const across = acrossOf(first.through[i]);
        if (across !== undefined && width > across + 0.01) {
            crowded[owner].push({ place, width, across });
        }
    }

    // A joint sits beside the others from its tie, as its wire does in it
    const shifts = new Map(
        resolved.flatMap(({ id, cable, ties, holes }, at) => {
            const i = ties.length - 1;
            if (cable.to || i < 0) return [];
            const tie = ties[i];
            const side = holes[i] ? tie.x : cross(tie.z, tie.x);
            return [[id, scale(side, offsets[at][i])] as const];
        })
    );
    resolved.forEach((each) => {
        const shift = shifts.get(each.root);
        if (shift) each.to = { ...each.to, origin: add(each.to.origin, shift) };
    });
    // Each side's half of a joint's connector, resting on what its wire is tied to
    const housings = new Map(
        resolved.flatMap(({ id, cable, ties, holes, wire }) => {
            if (cable.to || !cable.joint) return [];
            const { part, lift, spacing } = JOINTS[cable.joint];
            const joint = joints.get(id)!;
            const last = ties.at(-1);
            const rest =
                last && !holes.at(-1)
                    ? scale(last.z, lift - wire.conductor / 2)
                    : ([0, 0, 0] as Vec3);
            const at = add(
                add(joint.origin, shifts.get(id) ?? [0, 0, 0]),
                add(
                    rest,
                    scale(joint.x, (-sign(cable.conductor) * spacing) / 2)
                )
            );
            return part
                ? [[id, { part, at: frame(at, joint.z, joint.x) }] as const]
                : [];
        })
    );

    for (const node of trunk.nodes.values()) {
        const [owner, i] = node.first;
        const first = resolved[owner];
        const place = labelOf(first.through[i].replace(/[.#].*$/, ""));
        if (node.outward) continue;
        if (node.isHole) {
            const hole = first.holes[i]!;
            const isBack =
                i > 0 &&
                first.holes[i - 1] &&
                first.through[i - 1].replace(/[.#].*$/, "") ===
                    first.through[i].replace(/[.#].*$/, "");
            const diameter = hole;
            const width = Math.max(node.width, node.height);
            if (!isBack && width > diameter) {
                tight[owner].push({ place, width, diameter });
            }
            continue;
        }
        const skew = skewOf(first.through[i], keys[owner][i]);
        bands[owner].push({
            tie: first.ties[i],
            at: i + 1,
            width: node.width,
            height: node.height,
            rib: ribOf(first.through[i]),
            skew
        });
        const across = acrossOf(first.through[i]);
        if (across !== undefined && node.width > across + 0.01) {
            crowded[owner].push({ place, width: node.width, across });
        }
    }

    const inside = new Map<Carrier, { width: Wire; slot: Slot }[]>();
    const made = resolved.flatMap(
        (
            {
                id,
                file,
                folder,
                cable,
                movers: own,
                toMover,
                carried,
                through,
                from,
                ties,
                to,
                fans,
                wire,
                holes,
                plug,
                restsOn,
                plugsInto,
                root,
                isNear
            },
            at
        ): { part: CablePart | LoopPart; place: Place }[] => {
            // A joint goes with what its wire is tied to last
            const movers = [
                ...own,
                plugsInto || !cable.to
                    ? resolved.find((each) => each.id === root)!.movers.at(-1)
                    : toMover
            ];
            const housed = cable.joint ? housings.get(root) : undefined;
            const housing =
                housed && !cable.beside
                    ? {
                          id: `${id} ${JOINTS[cable.joint!].name}`,
                          part: housed.part,
                          joint: movers.at(-1),
                          // Each half's body runs back from where they meet, toward its own wires
                          at: frame(
                              housed.at.origin,
                              scale(housed.at.z, isNear ? -1 : 1),
                              housed.at.x
                          ),
                          // What holds its wire last
                          on: (cable.through?.at(-1) ?? cable.from).replace(
                              /[.#].*$/,
                              ""
                          )
                      }
                    : undefined;
            const reaches =
                housed &&
                (housing?.id ?? `${plugsInto} ${JOINTS[cable.joint!].name}`);
            const mounts = ties.map((tie, i) =>
                holes[i]
                    ? {
                          at: add(tie.origin, scale(tie.x, offsets[at][i])),
                          run: tie.z,
                          halfWidth: HOLE_RUN / 2
                      }
                    : {
                          at: add(
                              add(
                                  tie.origin,
                                  scale(tie.z, wire.conductor / 2 + LIFT)
                              ),
                              scale(cross(tie.z, tie.x), offsets[at][i])
                          ),
                          run: tie.x,
                          halfWidth: TIE_WIDTH / 2
                      }
            );
            const isCarried = (leg: number) =>
                leg > 0 &&
                carried[leg - 1] &&
                carried[leg - 1] === carried[leg];
            /** Each leg that isn't routed: where it runs, given its ends. */
            const given = new Map<number, Given>();
            const loops: {
                leg: number;
                ends: [Frame, Frame];
                path: LoopPath;
            }[] = [];
            for (let leg = 0; leg <= ties.length; leg++) {
                if (isCarried(leg)) {
                    const slot = chained.slots.get(`${at}:${leg - 1}`)!;
                    const carrier = carried[leg]!;
                    inside.set(carrier, [
                        ...(inside.get(carrier) ?? []),
                        { width: wire, slot }
                    ]);
                    given.set(leg, () => {
                        const line = carriedLine(carrier, start, slot);
                        return through[leg - 1].endsWith(".from")
                            ? line
                            : line.toReversed();
                    });
                } else if (movers[leg] !== movers[leg + 1]) {
                    given.set(leg, (a, b) => {
                        const sides = [leg, leg + 1].map((k) =>
                            k === 0
                                ? from.x
                                : k > ties.length
                                  ? to.x
                                  : holes[k - 1]
                                    ? ties[k - 1].x
                                    : cross(ties[k - 1].z, ties[k - 1].x)
                        );
                        const ends = [a, b].map((end, k) =>
                            frame(end.at, end.along, flat(sides[k], end.along))
                        ) as [Frame, Frame];
                        const held = ends.map((each, k) => ({
                            joint: movers[leg + k],
                            at: each
                        }));
                        const shape = {
                            pieces: LOOP_PIECES,
                            bend: MOST_RELAXED * wire.bend
                        };
                        const far = positions.map((position) => {
                            const [first, last] = held.map(
                                (each) => framesOf(each, position)[0]
                            );
                            const apart = norm(sub(last.origin, first.origin));
                            const reach = Math.max(
                                apart * 0.3,
                                1.5 * wire.bend
                            );
                            const line = loopLine(first, last, reach, shape);
                            return { apart, length: lengthOfLine(line) };
                        });
                        const aparts = far.map(({ apart }) => apart);
                        strays[at] = Math.max(
                            strays[at],
                            Math.max(...aparts) - Math.min(...aparts)
                        );
                        const path = {
                            ...shape,
                            length: Math.max(...far.map(({ length }) => length))
                        };
                        loops.push({ leg, ends, path });
                        return loopRun(...ends, path);
                    });
                }
            }
            const route = routeOf(
                operations,
                trunk,
                at,
                keys[at],
                wire,
                { at: from.origin, along: from.z },
                mounts,
                { at: to.origin, along: scale(to.z, -1) },
                given,
                [...through, undefined].map(
                    (_, leg) =>
                        (leg > 0 && isHeld(through[leg - 1])) ||
                        (leg < through.length && isHeld(through[leg])) ||
                        // Each hole sets which way a wire goes through it
                        Boolean(holes[leg - 1] && holes[leg])
                )
            );
            const strands = alongside(
                route.legs,
                route.ways,
                from,
                ties,
                holes.map(Boolean),
                keys[at].map((key) => trunk.nodes.has(key)),
                to,
                wire
            );
            const [startFan, endFan] = fans.map((fan, end) =>
                strands.map(({ legs }, k) => {
                    if (!fan) return [];
                    const [at, along] = end
                        ? [legs.at(-1)!.at(-1)!, to.z]
                        : [legs[0][0], from.z];
                    const line = fanned(fan[k], at, along, wire);
                    return end ? line.toReversed() : line;
                })
            );
            const total = Math.max(
                ...strands.map(({ legs }, k) =>
                    lengthOfLine([
                        ...startFan[k],
                        ...joined(legs),
                        ...endFan[k]
                    ])
                )
            );
            // Where each place it goes is along its line
            const points = [0];
            for (const leg of route.legs) {
                points.push(points.at(-1)! + leg.length - 1);
            }
            const stretches: { first: number; last: number }[] = [
                { first: 0, last: 0 }
            ];
            for (let leg = 0; leg <= ties.length; leg++) {
                if (given.has(leg)) {
                    stretches.push({ first: leg + 1, last: leg + 1 });
                } else stretches.at(-1)!.last = leg + 1;
            }
            const gauge = wire.gauge ? `${wire.gauge} ` : "";
            const name = `${gauge}${wire.name} wire, ${length(total, file.units)}`;
            const entryOf = (model: Model): Entry => ({
                id,
                folder,
                entry: cable,
                units: file.units,
                model,
                connectors: new Map()
            });
            const partOf = (reference: string) =>
                folder + reference.replace(/[.#].*$/, "");
            const middle = joined(route.legs);
            const place: CablePlace = {
                id,
                from: partOf(cable.from),
                to: reaches ?? (cable.to ? partOf(cable.to) : id),
                through: [
                    ...(cable.through ?? []).map(partOf),
                    ...restsOn.map((reference) =>
                        reference.replace(/[.#].*$/, "")
                    )
                ],
                wire,
                length: total,
                places: [
                    labelOf(partOf(cable.from)),
                    ...through.map((each) =>
                        labelOf(each.replace(/[.#].*$/, ""))
                    ),
                    cable.to
                        ? labelOf(partOf(cable.to))
                        : `its ${JOINTS[cable.joint!].name}`
                ],
                problems: route.problems,
                strays: strays[at],
                overfull: chained.overfull[at],
                line: middle,
                stops: [
                    { at: from.origin, along: from.z, joint: movers[0] },
                    ...mounts.map(({ at: origin, run }, i) => ({
                        at: origin,
                        along: run,
                        joint: movers[i + 1],
                        through: through[i],
                        isCarried: Boolean(carried[i])
                    })),
                    {
                        at: to.origin,
                        along: scale(to.z, -1),
                        joint: movers.at(-1)
                    }
                ],
                tight: tight[at],
                crowded: crowded[at],
                plug,
                housing
            };
            // What's in an energy chain or a loop weighs on its first stretch
            const drawnLength = (first: number, last: number) =>
                lengthOfLine(middle.slice(points[first], points[last] + 1));
            const elsewhere =
                total -
                stretches
                    .slice(1)
                    .reduce(
                        (sum, { first, last }) =>
                            sum + drawnLength(first, last),
                        0
                    );
            const parts = stretches.map(({ first, last }, stretch) => {
                const isLast = last > ties.length;
                const lines = strands.map(({ legs, color }, k) => ({
                    color,
                    line: [
                        ...(first === 0 ? startFan[k] : []),
                        ...joined(legs.slice(first, last)),
                        ...(isLast ? endFan[k] : [])
                    ]
                }));
                const own = bands[at].filter(
                    (each) => each.at >= first && each.at <= last
                );
                const sleeve =
                    isLast && plug && !plug.mate && !JOINTS[plug.kind].part
                        ? sleeveOf(
                              plug.kind,
                              middle.at(-1)!,
                              to,
                              wire,
                              ties.at(-1),
                              Boolean(holes.at(-1))
                          )
                        : undefined;
                const mass = stretch ? drawnLength(first, last) : elsewhere;
                const key = `cable ${name} ${hashOf(
                    JSON.stringify(
                        [lines, own, sleeve, mass],
                        (_, v: unknown) =>
                            typeof v === "number" ? Math.round(v * 100) : v
                    )
                )}`;
                const model = modelOf(key, () =>
                    cableModel(
                        key,
                        name,
                        wire.gramsPerMm * mass,
                        lines
                            .filter(({ line }) => line.length > 1)
                            .map(({ line, color }) =>
                                tube(line, wire.conductor / 2, color)
                            ),
                        [...own.map(band), ...(sleeve ? [sleeve] : [])],
                        isDrawn
                    )
                );
                const joint = movers[first];
                const part: CablePart = {
                    id: stretch ? `${id}#${stretch + 1}` : id,
                    entry: entryOf(model),
                    model,
                    stretch,
                    cable: stretch
                        ? {
                              ...place,
                              line: middle.slice(
                                  points[first],
                                  points[last] + 1
                              ),
                              housing: undefined
                          }
                        : {
                              ...place,
                              line: middle.slice(0, points[last] + 1)
                          }
                };
                return { part, place: { joint, at: WORLD } };
            });
            const hanging = loops.flatMap(({ leg, ends, path }, n) => {
                const key = `loop ${cable.wire} ${wire.gauge} ${cable.conductor ?? ""}`;
                const model = modelOf(key, () =>
                    cableModel(
                        key,
                        `${gauge}${wire.name} wire's loop`,
                        undefined,
                        sideBySide(wire).map(({ off, color }) =>
                            tube(
                                [
                                    [-LAP, off, 0],
                                    [1 + LAP, off, 0]
                                ],
                                wire.conductor / 2,
                                color
                            )
                        ),
                        [],
                        isDrawn
                    )
                );
                const place: Place = {
                    loop: [
                        { joint: movers[leg], at: ends[0] },
                        { joint: movers[leg + 1], at: ends[1] }
                    ],
                    path
                };
                return Array.from({ length: LOOP_PIECES }, (_, index) => ({
                    part: {
                        id: `${id} loop${n ? ` ${n + 1}` : ""}`,
                        entry: entryOf(model),
                        model,
                        loop: id,
                        index
                    },
                    place
                }));
            });
            return [...parts, ...hanging];
        }
    );
    if (isDrawn) {
        for (const [carrier, wires] of inside) fillLinks(carrier, wires);
    }
    return made;
}

/** Something a wire goes through: a zip tie, a hole, or an energy chain's end. */
interface Mount {
    through: string;
    held: Held;
    at: Frame;
    hole?: number;
    carrier?: Carrier;
}

/** Across and up from the middle of an energy chain's links. */
type Slot = [number, number];
type Given = (from: Heading, to: Heading) => Vec3[];

const roundOf = ({ path: { link, pitch } }: Carrier) => (link - pitch) / 2;

/** Along an energy chain from its first pin to its last: each one, and the link it's in. */
function pinsOf(carrier: Carrier, start: Position): { pin: Vec3; at: Frame }[] {
    const { ends, path } = carrier;
    const links = framesOf({ chain: ends, path }, start);
    const back = roundOf(carrier);
    const last = links.at(-1)!;
    return [
        ...links.map((at) => ({ pin: pointFrom(at, [back, 0, 0]), at })),
        { pin: pointFrom(last, [back + path.pitch, 0, 0]), at: last }
    ];
}

function carriedLine(carrier: Carrier, start: Position, [u, v]: Slot): Vec3[] {
    return pinsOf(carrier, start).map(({ pin, at }) =>
        add(pin, add(scale(at.y, u), scale(at.z, v)))
    );
}

/** An energy chain's two ends, first the one a wire comes to: on what it was last on, or else the nearer. */
function inCarrier(
    carrier: Carrier,
    start: Position,
    last: Pick<Mount, "at" | "held">
): Mount[] {
    const pins = pinsOf(carrier, start);
    const ends = [pins[0], pins.at(-1)!].map(
        ({ pin, at }, i): Mount => ({
            through: `${carrier.id}.${i ? "to" : "from"}`,
            held: { joint: carrier.ends[i].joint, at: at },
            at: frame(pin, at.x, at.y),
            hole: carrier.inside[1],
            carrier
        })
    );
    const [first, second] = ends.map(({ at, held }) =>
        held.joint === last.held.joint
            ? 0
            : norm(sub(at.origin, last.at.origin))
    );
    return first <= second ? ends : ends.toReversed();
}

/**
 * Turns each tie to the way its wires would lie there, halfway between where they come from and where they go, and says
 * how far. Holes, and ties between moving parts, keep the way they're given.
 */
function settle(
    laid: (Laid & {
        own?: Frame;
        movers: (number | undefined)[];
        toMover?: number;
        carried: unknown[];
        through: string[];
    })[],
    keys: string[][],
    isDrilled: (reference: string) => boolean,
    isHeld: (reference: string) => boolean
): Map<string, number> {
    const counts = new Map<string, number>();
    for (const each of keys) {
        each.slice(1).forEach((key, i) => {
            const edge = edgeOf(each[i], key);
            counts.set(edge, (counts.get(edge) ?? 0) + 1);
        });
    }
    const isKept = (a?: string, b?: string) =>
        a !== undefined &&
        b !== undefined &&
        (counts.get(edgeOf(a, b)) ?? 0) > 1;
    const sides = new Map<string, { way: Vec3; isKept: boolean }[][]>();
    const isStuck = new Set<string>();
    laid.forEach(
        (
            {
                from,
                ties,
                to,
                holes,
                own,
                movers,
                toMover,
                carried,
                through,
                wire
            },
            at
        ) => {
            // Where it's headed by the time it has turned out of each end
            const [start, end] = [from, to].map(({ origin, z }, i) => {
                const next = ties.at(-i)?.origin ?? origin;
                const room = norm(sub(next, origin)) / 2;
                return add(origin, scale(z, Math.min(room, 1.5 * wire.bend)));
            });
            const points = [start, ...ties.map(({ origin }) => origin), end];
            const on = [...movers, own ? toMover : NaN];
            const nodes = [from, ...ties, to].map(({ origin }) => origin);
            const isNear = (i: number) =>
                norm(sub(nodes[i + 1], nodes[i])) < wire.bend;
            ties.forEach((tie, i) => {
                const key = keys[at][i];
                if (
                    holes[i] ||
                    carried[i] ||
                    isHeld(through[i]) ||
                    isNear(i) ||
                    isNear(i + 1) ||
                    Math.abs(tie.z[2]) < UPRIGHT ||
                    on[i] !== on[i + 1] ||
                    on[i + 1] !== on[i + 2]
                ) {
                    isStuck.add(key);
                    return;
                }
                const [before, after] = [
                    unit(sub(points[i + 1], points[i])),
                    unit(sub(points[i + 2], points[i + 1]))
                ];
                const sign = Math.sign(dot(tie.x, add(before, after))) || 1;
                const found = sides.get(key) ?? [[], []];
                const kept = [
                    isKept(keys[at][i - 1], key),
                    isKept(key, keys[at][i + 1])
                ];
                [before, after].forEach((way, k) =>
                    found[sign > 0 ? k : 1 - k].push({
                        way: scale(way, sign),
                        isKept: kept[k]
                    })
                );
                sides.set(key, found);
            });
        }
    );
    const turned = new Map<string, number>();
    laid.forEach((each, at) => {
        each.ties = each.ties.map((tie, i) => {
            const key = keys[at][i];
            const found = sides.get(key);
            if (!found || isStuck.has(key)) return tie;
            const [a, b] = found.map((list) => {
                const kept = list.filter((one) => one.isKept);
                const ways = (kept.length ? kept : list).map(({ way }) => way);
                return unit(ways.reduce((sum, way) => add(sum, way)));
            });
            const sum = add(a, b);
            const way = sub(sum, scale(tie.z, dot(sum, tie.z)));
            // Doubling back there
            if (!(norm(way) > 0.1)) return tie;
            const side = dot(cross(tie.x, way), tie.z);
            const free = Math.atan2(side, dot(tie.x, way));
            const most = isDrilled(each.through[i]) ? MOST_LEAN : Math.PI;
            const turn = Math.max(-most, Math.min(most, free));
            turned.set(key, turn);
            return frame(tie.origin, tie.z, turnedAbout(tie.x, tie.z, turn));
        });
    });
    return turned;
}

/** Where each wire lies in the energy chains it goes through: flat, in rows as wide as fit. */
function chainedIn(
    laid: (Laid & { carried: (Carrier | undefined)[]; through: string[] })[],
    keys: string[][]
) {
    const inside = new Map<Carrier, { at: number; ties: number[] }[]>();
    laid.forEach(({ carried }, at) => {
        for (const carrier of new Set(carried)) {
            if (!carrier) continue;
            const ties = carried.flatMap((each, i) =>
                each === carrier ? [i] : []
            );
            inside.set(carrier, [...(inside.get(carrier) ?? []), { at, ties }]);
        }
    });
    const nodes: Trunks["nodes"] = new Map();
    const slots = new Map<string, Slot>();
    const overfull = laid.map(() => [] as string[]);
    for (const [carrier, wires] of inside) {
        const [across, high] = carrier.inside;
        const rows: { width: number; height: number; at: number[] }[] = [];
        const widest = wires.toSorted(
            (a, b) => widthOf(laid[b.at].wire) - widthOf(laid[a.at].wire)
        );
        for (const { at } of widest) {
            const { wire } = laid[at];
            const width = widthOf(wire) + BUNDLE_GAP;
            let row = rows.find((each) => each.width + width <= across);
            if (!row) rows.push((row = { width: 0, height: 0, at: [] }));
            row.at.push(at);
            row.width += width;
            row.height = Math.max(row.height, wire.conductor + BUNDLE_GAP);
        }
        const height = rows.reduce((sum, row) => sum + row.height, 0);
        const width = Math.max(...rows.map((row) => row.width));
        if (height > high || width > across) {
            overfull[wires[0].at].push(labelOf(carrier.id));
        }
        const placed = new Map<number, Slot>();
        let up = -height / 2;
        for (const row of rows) {
            let past = -row.width / 2;
            for (const at of row.at) {
                const own = widthOf(laid[at].wire) + BUNDLE_GAP;
                placed.set(at, [past + own / 2, up + row.height / 2]);
                past += own;
            }
            up += row.height;
        }
        for (const { at, ties } of wires) {
            for (const i of ties) {
                const { origin, x, z } = laid[at].ties[i];
                const node: TrunkNode = nodes.get(keys[at][i]) ?? {
                    center: origin,
                    run: z,
                    side: x,
                    up: cross(z, x),
                    isHole: true,
                    slots: new Map(),
                    width,
                    height,
                    first: [at, i],
                    outward: laid[at].through[i].endsWith(".from") ? -1 : 1
                };
                node.slots.set(`${at}:${i}`, placed.get(at)!);
                nodes.set(keys[at][i], node);
                slots.set(`${at}:${i}`, placed.get(at)!);
            }
        }
    }
    return { nodes, slots, overfull };
}

/** Draws the wires in an energy chain in its links, which they bend with. */
function fillLinks(carrier: Carrier, wires: { width: Wire; slot: Slot }[]) {
    const { link, path } = carrier;
    const back = roundOf(carrier);
    const drawn = drawnOf(
        wires.flatMap(({ width: wire, slot: [u, v] }) =>
            sideBySide(wire).map(({ off, color }) =>
                tube(
                    [
                        [back - LAP * path.pitch, u + off, v],
                        [back + (1 + LAP) * path.pitch, u + off, v]
                    ],
                    wire.conductor / 2,
                    color
                )
            )
        )
    );
    const { mesh } = link.drawn!;
    const filled: PartMesh = {
        ...mesh,
        primitives: [...mesh.primitives, ...drawn.mesh.primitives]
    };
    link.key += ` ${hashOf(JSON.stringify(wires))}`;
    link.drawn = { mesh: filled, page: pageMesh(filled) };
}

/** Each conductor's color, and how far across its wire it lies. */
function sideBySide(wire: Wire): { off: number; color: Color }[] {
    const offs =
        wire.colors.length === 2 ? [wire.spacing / 2, -wire.spacing / 2] : [0];
    return wire.colors.map((rgb, k) => ({ off: offs[k], color: [...rgb, 1] }));
}

interface Laid {
    from: Frame;
    ties: Frame[];
    to: Frame;
    wire: Wire;
    holes: unknown[];
}

/** Where a wire is, and which way it goes. */
export interface Heading {
    at: Vec3;
    along: Vec3;
}

/** Where wires that run together between two ties are tied: they're one round bundle there. */
interface TrunkNode {
    center: Vec3;
    run: Vec3;
    side: Vec3;
    up: Vec3;
    isHole: boolean;
    /** Each wire's middle, across and up from `center`, by `cable:tie`. */
    slots: Map<string, [number, number]>;
    width: number;
    height: number;
    /** The first wire in it, and which of its ties this is. */
    first: [number, number];
    /** Which way along its run is out of the energy chain it's an end of. */
    outward?: 1 | -1;
}

interface Trunks {
    nodes: Map<string, TrunkNode>;
    /** Between two nodes that two or more wires run between, by `edgeOf`. */
    edges: Map<string, { a: string; b: string; bend: number }>;
}

const edgeOf = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);

/** The stretches that two or more wires run along together, from tie to tie, and where each wire lies in them. */
function trunksOf(
    laid: Laid[],
    keys: string[][],
    known: Trunks["nodes"]
): Trunks {
    const counts = new Map<string, { a: string; b: string; at: Set<number> }>();
    keys.forEach((each, at) =>
        each.forEach((key, i) => {
            const next = each[i + 1];
            if (next === undefined || next === key) return;
            const edge = edgeOf(key, next);
            const [a, b] = key < next ? [key, next] : [next, key];
            const counted = counts.get(edge) ?? { a, b, at: new Set() };
            counted.at.add(at);
            counts.set(edge, counted);
        })
    );
    const edges: Trunks["edges"] = new Map();
    for (const [edge, { a, b, at }] of counts) {
        if (at.size < 2) continue;
        const bend = Math.max(...[...at].map((k) => laid[k].wire.bend));
        edges.set(edge, { a, b, bend });
    }
    const isKept = (a: string, b: string) => edges.has(edgeOf(a, b));
    const members = new Map<string, [number, number][]>();
    for (const { a, b } of edges.values()) {
        members.set(a, []);
        members.set(b, []);
    }
    keys.forEach((each, at) =>
        each.forEach((key, i) => members.get(key)?.push([at, i]))
    );

    const nodes: Trunks["nodes"] = new Map(known);
    const order = [...members.entries()].sort(
        ([, a], [, b]) => b.length - a.length
    );
    for (const [key, list] of order) {
        if (nodes.has(key)) continue;
        const [owner, i] = list[0];
        const tie = laid[owner].ties[i];
        const isHole = Boolean(laid[owner].holes[i]);
        const run = isHole ? tie.z : tie.x;
        const flat: Vec3 = sub([0, 0, 1], scale(run, run[2]));
        const up = isHole ? (norm(flat) > 0.1 ? unit(flat) : tie.x) : tie.z;
        const side = cross(up, run);
        const circles = list.map(([at, k]) => {
            const { from, ties, to, wire } = laid[at];
            const points = [from, ...ties, to].map(({ origin }) => origin);
            let back = k;
            while (back > 0 && isKept(keys[at][back - 1], keys[at][back]))
                back--;
            let ahead = k;
            while (
                ahead < ties.length - 1 &&
                isKept(keys[at][ahead], keys[at][ahead + 1])
            )
                ahead++;
            const lean = [points[back], points[ahead + 2]]
                .map((point) => dot(unit(sub(point, tie.origin)), side))
                .reduce((x, y) => x + y, 0);
            const known = [k - 1, k + 1]
                .map((j) => {
                    const near = nodes.get(keys[at][j]);
                    const slot = near?.slots.get(`${at}:${j}`);
                    return (
                        near &&
                        slot && [
                            slot[0] * Math.sign(dot(near.side, side) || 1),
                            slot[1]
                        ]
                    );
                })
                .find(Boolean);
            return {
                id: `${at}:${k}`,
                lean,
                radius: (widthOf(wire) + BUNDLE_GAP) / 2,
                at: known ?? [0, 0]
            };
        });
        const area = circles.reduce((sum, { radius }) => sum + radius ** 2, 0);
        // Pulled to the side each wire goes to, less where a hole holds them together
        const reach = Math.sqrt(area / 0.8) * (isHole ? 0.1 : 0.35);
        circles.forEach((circle, n) => {
            if (circle.at[0] || circle.at[1]) return;
            const angle = n * 2.4;
            circle.at = [
                circle.lean * reach + Math.cos(angle) * 0.01,
                Math.sin(angle) * 0.01
            ];
        });
        for (let pass = 0; pass < 400; pass++) {
            if (pass < 300) {
                for (const circle of circles) {
                    const goal = [circle.lean * reach, 0];
                    circle.at = [
                        circle.at[0] + (goal[0] - circle.at[0]) * 0.05,
                        circle.at[1] + (goal[1] - circle.at[1]) * 0.15
                    ];
                }
            }
            for (let m = 0; m < circles.length; m++) {
                for (let n = m + 1; n < circles.length; n++) {
                    const [p, q] = [circles[m], circles[n]];
                    const du = q.at[0] - p.at[0];
                    const dv = q.at[1] - p.at[1];
                    const apart = Math.hypot(du, dv) || 1e-6;
                    const overlap = p.radius + q.radius - apart;
                    if (overlap <= 0) continue;
                    const [eu, ev] = [du / apart, dv / apart];
                    p.at = [
                        p.at[0] - (eu * overlap) / 2,
                        p.at[1] - (ev * overlap) / 2
                    ];
                    q.at = [
                        q.at[0] + (eu * overlap) / 2,
                        q.at[1] + (ev * overlap) / 2
                    ];
                }
            }
        }
        const lows = circles.map(({ at, radius }) => [
            at[0] - radius,
            at[1] - radius
        ]);
        const highs = circles.map(({ at, radius }) => [
            at[0] + radius,
            at[1] + radius
        ]);
        const [u0, v0] = [0, 1].map((d) => Math.min(...lows.map((l) => l[d])));
        const [u1, v1] = [0, 1].map((d) => Math.max(...highs.map((h) => h[d])));
        const [width, height] = [u1 - u0, v1 - v0];
        const [mu, mv] = [(u0 + u1) / 2, (v0 + v1) / 2];
        nodes.set(key, {
            center: isHole
                ? tie.origin
                : add(tie.origin, scale(up, height / 2 + LIFT)),
            run,
            side,
            up,
            isHole,
            slots: new Map(
                circles.map(({ id, at }) => [id, [at[0] - mu, at[1] - mv]])
            ),
            width: width - BUNDLE_GAP,
            height: height - BUNDLE_GAP,
            first: [owner, i]
        });
    }
    return { nodes, edges };
}

const routes = new Map<string, WireRoute>();

function routeOnce(
    operations: Operations,
    start: { at: Vec3; along: Vec3 },
    mounts: { at: Vec3; run: Vec3; halfWidth: number }[],
    end: { at: Vec3; along: Vec3 },
    bend: number
): WireRoute {
    const key = JSON.stringify([start, mounts, end, bend], (_, v: unknown) =>
        typeof v === "number" ? Math.round(v * 1000) : v
    );
    let route = routes.get(key);
    if (!route) {
        route = operations.wireRoute(start, mounts, end, bend);
        routes.set(key, route);
    }
    return route;
}

/** A wire's route: on its own between its ends and the bundles it joins, and in its place in each bundle. */
function routeOf(
    operations: Operations,
    trunk: Trunks,
    at: number,
    keys: string[],
    wire: Wire,
    start: { at: Vec3; along: Vec3 },
    mounts: { at: Vec3; run: Vec3; halfWidth: number; outward?: undefined }[],
    end: { at: Vec3; along: Vec3 },
    given: ReadonlyMap<number, Given>,
    /** Each leg that can turn as far as its ends say. */
    isPlanned: readonly boolean[]
): WireRoute & { ways: Vec3[] } {
    const n = mounts.length;
    const points = [start.at, ...mounts.map(({ at }) => at), end.at];
    const nodeAt = (i: number) => trunk.nodes.get(keys[i]);
    const slotAt = (i: number): Vec3 => {
        const node = nodeAt(i);
        if (!node) return mounts[i].at;
        const [u, v] = node.slots.get(`${at}:${i}`)!;
        return add(add(node.center, scale(node.side, u)), scale(node.up, v));
    };
    const travelAt = (i: number): Vec3 => {
        const { run, outward } = nodeAt(i) ?? mounts[i];
        if (outward) {
            const isIn = given.has(i + 1) && nodeAt(i + 1)?.outward;
            return scale(run, isIn ? -outward : outward);
        }
        return scale(
            run,
            Math.sign(dot(run, sub(points[i + 2], points[i]))) || 1
        );
    };
    const isTrunk = (s: number) =>
        s >= 1 && s <= n - 1 && trunk.edges.has(edgeOf(keys[s - 1], keys[s]));
    const legs: Vec3[][] = [];
    const problems: WireRoute["problems"] = [];
    let s = 0;
    while (s <= n) {
        const leaves =
            s === 0 ? start : { at: slotAt(s - 1), along: travelAt(s - 1) };
        const own = given.get(s);
        if (own) {
            legs[s] = own(
                leaves,
                s === n ? end : { at: slotAt(s), along: travelAt(s) }
            );
            s++;
            continue;
        }
        if (isTrunk(s)) {
            const edge = trunk.edges.get(edgeOf(keys[s - 1], keys[s]))!;
            const [a, b] = [trunk.nodes.get(edge.a)!, trunk.nodes.get(edge.b)!];
            const way = sub(b.center, a.center);
            const [signA, signB] = [a, b].map(({ run, outward }, k) =>
                outward ? outward * (k ? -1 : 1) : Math.sign(dot(run, way)) || 1
            );
            const route = routeOnce(
                operations,
                { at: a.center, along: scale(a.run, signA) },
                [],
                { at: b.center, along: scale(b.run, signB) },
                edge.bend
            );
            const isForward = keys[s - 1] === edge.a;
            const [ia, ib] = isForward ? [s - 1, s] : [s, s - 1];
            const [ua, va] = a.slots.get(`${at}:${ia}`)!;
            const [ub, vb] = b.slots.get(`${at}:${ib}`)!;
            // An energy chain's end leaves no room to spare
            const isTight = Boolean(a.outward ?? b.outward);
            const line =
                (isTight
                    ? undefined
                    : relaxed(
                          { at: a.center, along: scale(a.run, signA) },
                          { at: b.center, along: scale(b.run, signB) },
                          edge.bend,
                          isPlanned[s] ? PLANNED : CORNER
                      )) ?? joined(route.legs);
            const runs = line.map((_, j) =>
                j ? norm(sub(line[j], line[j - 1])) : 0
            );
            const total = runs.reduce((x, y) => x + y, 0) || 1;
            let gone = 0;
            const placed = line.map((point, j) => {
                gone += runs[j];
                const t = gone / total;
                const tangent = unit(
                    sub(
                        line[Math.min(j + 1, line.length - 1)],
                        line[Math.max(j - 1, 0)]
                    )
                );
                const up = unit(add(scale(a.up, 1 - t), scale(b.up, t)));
                const side = unit(cross(up, tangent));
                const lifted = cross(tangent, side);
                const u = ua * signA * (1 - t) + ub * signB * t;
                const v = va * (1 - t) + vb * t;
                return add(add(point, scale(side, u)), scale(lifted, v));
            });
            legs[s] = isForward ? placed : placed.reverse();
            if (route.problems.length) {
                problems.push({ leg: s, reason: route.problems[0].reason });
            }
            s++;
            continue;
        }
        let e = s;
        while (e + 1 <= n && !nodeAt(e) && !given.has(e + 1)) e++;
        const route = routeOnce(
            operations,
            leaves,
            mounts.slice(s, e),
            e === n ? end : { at: slotAt(e), along: travelAt(e) },
            wire.bend
        );
        route.legs.forEach((leg, i) => (legs[s + i] = leg));
        problems.push(
            ...route.problems.map((problem) => ({
                ...problem,
                leg: problem.leg + s
            }))
        );
        s = e + 1;
    }
    const ways = [
        start.along,
        ...mounts.map(({ run }, i) => {
            const own = nodeAt(i) ? travelAt(i) : run;
            const leg = legs[i];
            const last = sub(leg.at(-1)!, leg.at(-2) ?? leg[0]);
            return nodeAt(i) || dot(last, own) >= 0 ? own : scale(own, -1);
        }),
        end.along
    ];
    legs.forEach((leg, i) => {
        if (isTrunk(i) || leg.length < 2) return;
        // Beside a run between moving parts, where there's no room to spare
        if (!isPlanned[i] && [i - 1, i, i + 1].some((near) => given.has(near)))
            return;
        const from = { at: leg[0], along: ways[i] };
        const to = { at: leg.at(-1)!, along: ways[i + 1] };
        legs[i] =
            relaxed(from, to, wire.bend, isPlanned[i] ? PLANNED : CORNER) ??
            leg;
    });
    const length = legs.reduce((sum, leg) => sum + lengthOfLine(leg), 0);
    return { length, legs, problems, ways };
}

function hashOf(text: string): string {
    let hash = 0x811c9dc5;
    for (let i = 0; i < text.length; i++) {
        hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193);
    }
    return (hash >>> 0).toString(16);
}

/** The way along a line whose largest part is positive, so that two frames on one line agree. */
function canonical(side: Vec3): Vec3 {
    const largest = side.reduce((a, b) => (Math.abs(b) > Math.abs(a) ? b : a));
    return largest < 0 ? scale(side, -1) : side;
}

/** How wide a wire is, lying flat. */
export function widthOf(wire: Wire): number {
    return wire.conductor + (wire.colors.length === 2 ? wire.spacing : 0);
}

/** A zip tie's band around the wires in it: `width` across them, `height` the thickest. */
interface Band {
    tie: Frame;
    /** Which of the places its wire goes it's at, its start being the first. */
    at: number;
    width: number;
    height: number;
    /** What it goes around with them, where it isn't through a plate's holes. */
    rib?: { across: number; thickness: number; turn: number; holds?: true };
    /** How far it's turned from square across its wires, in radians. */
    skew: number;
}

/** Where a wire's end is, and its two terminals where it has them: its first conductor's, then its second's. */
interface End {
    held: Held[];
    at: Frame;
    fan?: Fan;
}

type Fan = [Frame, Frame];

/** The two terminals a reference is to, where its part has it in two halves. */
function halvesOf(
    reference: string,
    one: (reference: string) => Held
): [Held, Held] | undefined {
    for (const [first, second] of HALVES) {
        try {
            return [one(reference + first), one(reference + second)];
        } catch (error) {
            if (!(error instanceof PartsError)) throw error;
        }
    }
    return undefined;
}

/** Up to where a conductor joins the other at `end`, from its own terminal, the way it leaves that. */
function fanned(
    terminal: Frame,
    end: Vec3,
    along: Vec3,
    { bend }: Wire
): Vec3[] {
    const from = { at: terminal.origin, along: terminal.z };
    return bent(from, { at: end, along }, bend * FAN_BEND).slice(0, -1);
}

function joined(legs: readonly Vec3[][]): Vec3[] {
    return legs.flatMap((leg, i) => (i ? leg.slice(1) : leg));
}

/**
 * Straight, with a rounded corner near each end. It bends as wide as fits, up to `bend`, since conductors that part or
 * cross over in a bundle have less room than their wire does.
 */
function bent(from: Heading, to: Heading, bend: number): Vec3[] {
    const reach = Math.min(bend, norm(sub(to.at, from.at)) * ELBOW);
    const [first, last] = [from, to].map(({ at, along }) =>
        frame(at, along, perpendicularTo(along))
    );
    return loopLine(first, last, reach, { pieces: BENT_PIECES, bend });
}

/** An arc, a straight and an arc, as wide as there's room for, or none where that's tighter than the wire bends. */
export function relaxed(
    from: Heading,
    to: Heading,
    bend: number,
    corner: number
): Vec3[] | undefined {
    if (dot(from.along, to.along) < corner) return undefined;
    const size = norm(sub(to.at, from.at));
    const reach = Math.min(size * RELAXED, bend * MOST_RELAXED);
    const [b, c] = [
        add(from.at, scale(from.along, reach)),
        sub(to.at, scale(to.along, reach))
    ];
    const middle = unit(sub(c, b));
    const turn = Math.max(
        ...[from.along, to.along].map((along) =>
            Math.acos(Math.max(-1, Math.min(1, dot(along, middle))))
        )
    );
    if (reach / Math.tan(turn / 2) < bend * 0.8) return undefined;
    const [first, last] = [from, to].map(({ at, along }) =>
        frame(at, along, perpendicularTo(along))
    );
    return loopLine(first, last, reach, {
        pieces: RELAXED_PIECES,
        bend: Infinity
    });
}

/** `bent`, where that goes about as near as `guide` does. */
function bentAlong(
    guide: Vec3[],
    from: Heading,
    to: Heading,
    bend: number
): Vec3[] {
    const line = bent(from, to, bend);
    return lengthOfLine(line) <= lengthOfLine(guide) * MOST_LONGER
        ? line
        : guide;
}

/** A joint's sleeve from its wire's end through the far half, resting on what its wire is tied to. */
function sleeveOf(
    joint: JointKind,
    end: Vec3,
    to: Frame,
    wire: Wire,
    last: Frame | undefined,
    isHole: boolean
): Tube {
    const { half, lift, color } = JOINTS[joint];
    const from =
        last && !isHole
            ? add(end, scale(last.z, lift - wire.conductor / 2))
            : end;
    return tube([from, add(from, scale(to.z, -2 * half))], lift, color!);
}

function cableModel(
    key: string,
    name: string,
    massGrams: number | undefined,
    tubes: Tube[],
    bands: Tube[],
    isDrawn: boolean
): Model {
    return {
        key,
        name,
        isStandIn: false,
        massGrams,
        geometry: geometryOfTubes(tubes),
        connectors: new Map(),
        taps: [],
        ...(isDrawn && { drawn: drawnOf([...tubes, ...bands]) })
    };
}

interface Tube {
    color: Color;
    /** Rings of points, and each point's way out, in millimeters. */
    rings: Vec3[][];
    normals: Vec3[][];
}

/** Each conductor's centerline, leg by leg: side by side, flat in each zip tie. */
function alongside(
    legs: Vec3[][],
    /** Which way it goes at its start, at each place it goes through, and at its end. */
    ways: Vec3[],
    from: Frame,
    ties: Frame[],
    isHole: boolean[],
    /** Whether it's in a round bundle there, which it lies any way up in. */
    isBundled: boolean[],
    to: Frame,
    wire: Wire
): { legs: Vec3[][]; color: Color }[] {
    const anchors = [
        from.x,
        ...ties.map(({ x, z }, i) => (isHole[i] ? x : cross(z, x))),
        to.x
    ];
    const sides = legs.map((leg, i) => {
        const tangents = leg.map((_, j) => {
            if (j === 0) return ways[i];
            if (j === leg.length - 1) return ways[i + 1];
            return unit(sub(leg[j + 1], leg[j - 1]));
        });
        let across = flat(anchors[i], tangents[0]);
        const moved = tangents.map((tangent, j) => {
            if (j) across = transported(across, tangents[j - 1], tangent);
            return across;
        });
        const last = tangents[tangents.length - 1];
        let target = flat(anchors[i + 1], last);
        const isTie = i + 1 < anchors.length - 1;
        if (isTie && dot(target, across) < 0) target = scale(target, -1);
        if (isBundled[i]) target = across;
        const twist = Math.atan2(
            dot(cross(across, target), last),
            dot(across, target)
        );
        const lengths = leg.map((_, j) =>
            j ? norm(sub(leg[j], leg[j - 1])) : 0
        );
        const total = lengths.reduce((a, b) => a + b, 0) || 1;
        let run = 0;
        const turned = moved.map((side, j) => {
            run += lengths[j];
            return turnedAbout(side, tangents[j], (twist * run) / total);
        });
        if (isTie) anchors[i + 1] = target;
        return { turned, tangents, twist: Math.abs(twist) };
    });
    return sideBySide(wire).map(({ off, color }) => ({
        color,
        legs: legs.map((leg, i) => {
            const { turned, tangents, twist } = sides[i];
            const guide = leg.map((point, j) =>
                add(point, scale(turned[j], off))
            );
            if (!off) return guide;
            const [from, to] = [0, leg.length - 1].map((j) => ({
                at: guide[j],
                along: tangents[j]
            }));
            if (twist < STRAIGHT_ENOUGH || twist > CROSSES) return guide;
            return bentAlong(guide, from, to, wire.bend);
        })
    }));
}

/** `side` square to `tangent`. */
function flat(side: Vec3, tangent: Vec3): Vec3 {
    const across = unit(sub(side, scale(tangent, dot(side, tangent))));
    return Number.isFinite(across[0]) ? across : perpendicularTo(tangent);
}

function turnedAbout(v: Vec3, axis: Vec3, angle: number): Vec3 {
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    return add(
        add(scale(v, cos), scale(cross(axis, v), sin)),
        scale(axis, dot(axis, v) * (1 - cos))
    );
}

/** `v` turned the least that takes direction `from` to `to`. */
function transported(v: Vec3, from: Vec3, to: Vec3): Vec3 {
    const axis = cross(from, to);
    const sin = norm(axis);
    if (sin < 1e-9) return v;
    const k = scale(axis, 1 / sin);
    const cos = dot(from, to);
    const turned = add(
        add(scale(v, cos), scale(cross(k, v), sin)),
        scale(k, dot(k, v) * (1 - cos))
    );
    return unit(sub(turned, scale(to, dot(turned, to))));
}

function perpendicularTo(v: Vec3): Vec3 {
    return unit(cross(v, Math.abs(v[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]));
}

function tube(line: Vec3[], radius: number, color: Color): Tube {
    const tangents = line.map((_, i) =>
        unit(
            sub(
                line[Math.min(i + 1, line.length - 1)],
                line[Math.max(i - 1, 0)]
            )
        )
    );
    let u = perpendicularTo(tangents[0]);
    const rings: Vec3[][] = [];
    const normals: Vec3[][] = [];
    line.forEach((point, i) => {
        if (i) u = transported(u, tangents[i - 1], tangents[i]);
        const v = cross(tangents[i], u);
        const around = Array.from({ length: SIDES }, (_, s) => {
            const angle = (2 * Math.PI * s) / SIDES;
            return add(scale(u, Math.cos(angle)), scale(v, Math.sin(angle)));
        });
        normals.push(around);
        rings.push(around.map((normal) => add(point, scale(normal, radius))));
    });
    return { color, rings, normals };
}

/** A zip tie's flat band around its wires, `TIE_WIDTH` wide along them. */
function band({ tie, width, height, rib, skew }: Band): Tube {
    const along = turnedAbout(tie.x, tie.z, skew);
    const side = cross(tie.z, along);
    const under = rib ? rib.thickness + LIFT : 0;
    const middle = add(tie.origin, scale(tie.z, (height - under) / 2 + LIFT));
    const [a, b] = [
        Math.max(width / Math.cos(skew), rib?.across ?? 0) / 2 + TIE_BAND,
        (height + under) / 2 + TIE_BAND
    ];
    const around = Array.from({ length: SIDES }, (_, s) => {
        const angle = (2 * Math.PI * (s + (rib ? 0.5 : 0))) / SIDES;
        const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
        if (!rib) return [cos, sin] as const;
        // Around a rib it's pulled square to its corners
        const isSide = Math.abs(cos) > Math.abs(sin);
        return [
            Math.sign(cos) * (isSide ? 1 : 1 - TIE_BAND / a),
            Math.sign(sin) * (isSide ? 1 - TIE_BAND / b : 1)
        ] as const;
    });
    const normals = around.map(([cos, sin]) =>
        unit(add(scale(side, cos * b), scale(tie.z, sin * a)))
    );
    const rings = [-1, 1].map((end) =>
        around.map(([cos, sin]) =>
            add(
                add(middle, scale(along, (end * TIE_WIDTH) / 2)),
                add(scale(side, cos * a), scale(tie.z, sin * b))
            )
        )
    );
    return { color: NYLON, rings, normals: [normals, normals] };
}

/** Each quad between two rings, as two triangles: corner indices of ring `i - 1` and `i`. */
function quads(count: number): [number, number][][] {
    const out: [number, number][][] = [];
    for (let i = 1; i < count; i++) {
        for (let s = 0; s < SIDES; s++) {
            const t = (s + 1) % SIDES;
            out.push(
                [
                    [i - 1, s],
                    [i - 1, t],
                    [i, s]
                ],
                [
                    [i - 1, t],
                    [i, t],
                    [i, s]
                ]
            );
        }
    }
    return out;
}

function geometryOfTubes(tubes: Tube[]): Geometry {
    const triangles: number[] = [];
    const normals: number[] = [];
    const least: Vec3 = [Infinity, Infinity, Infinity];
    const most: Vec3 = [-Infinity, -Infinity, -Infinity];
    for (const { rings } of tubes) {
        for (const triangle of quads(rings.length)) {
            const [a, b, c] = triangle.map(([i, s]) => rings[i][s]);
            const normal = cross(sub(b, a), sub(c, a));
            // A wire not tied yet can turn back on itself
            if (norm(normal) < 1e-9) continue;
            triangles.push(...a, ...b, ...c);
            normals.push(...unit(normal));
            for (const point of [a, b, c]) {
                for (let axis = 0; axis < 3; axis++) {
                    least[axis] = Math.min(least[axis], point[axis]);
                    most[axis] = Math.max(most[axis], point[axis]);
                }
            }
        }
    }
    return {
        mesh: {
            triangles: new Float64Array(triangles),
            normals: new Float64Array(normals)
        },
        holes: [],
        shanks: [],
        bounds: [least, most]
    };
}

function drawnOf(tubes: Tube[]): { mesh: PartMesh; page: PageMesh } {
    const primitives: Primitive[] = tubes.map(({ color, rings, normals }) => ({
        color,
        positions: rings
            .flat()
            .flatMap((point) => point.map((value) => value / 1000)),
        normals: normals.flat().flat(),
        indices: quads(rings.length).flatMap((triangle) =>
            triangle.map(([i, s]) => i * SIDES + s)
        )
    }));
    const all = primitives.flatMap(({ positions }) => positions);
    const bounds = [0, 1, 2].map((axis) => {
        const values = all.filter((_, k) => k % 3 === axis);
        return [
            values.reduce((a, b) => Math.min(a, b), Infinity),
            values.reduce((a, b) => Math.max(a, b), -Infinity)
        ];
    });
    const mesh: PartMesh = {
        primitives,
        edges: [],
        mateConnectors: [],
        bounds: [
            bounds.map(([low]) => low) as Vec3,
            bounds.map(([, high]) => high) as Vec3
        ],
        metallic: 0
    };
    return { mesh, page: pageMesh(mesh) };
}

/** Each wire that doesn't fit where it's routed, or doesn't follow what it's on as that moves. */
export function checkCables(
    { parts, file }: Pick<Assembly, "parts" | "file">,
    findings: Finding[]
): void {
    for (const { cable, stretch } of parts.filter(isCable)) {
        if (stretch) continue;
        const own = labelOf(cable.id);
        for (const { place, width, diameter } of cable.tight) {
            findings.push({
                check: "wire-route",
                severity: "error",
                parts: [cable.id],
                message: `${own} doesn't fit through its hole in ${place}.`,
                fix: `Make the hole ${length(width, file.units)} or more across. It's ${length(diameter, file.units)}.`,
                inFile: "Change that hole's diameter"
            });
        }
        for (const { place, width, across } of cable.crowded) {
            findings.push({
                check: "wire-route",
                severity: "error",
                parts: [cable.id],
                message: `A zip tie on ${place} holds more wires than fit between its holes.`,
                fix: `Space its holes ${length(width, file.units)} or more apart. They're ${length(across, file.units)}.`,
                inFile: "Change that tie's across, or move a wire to a tie of its own"
            });
        }
        for (const { leg, reason } of cable.problems) {
            const between = `between ${cable.places[leg]} and ${cable.places[leg + 1]}`;
            findings.push({
                check: "wire-route",
                severity: "error",
                parts: [cable.id],
                message:
                    reason === "OVERLAP"
                        ? `${own} has no room to bend ${between}.`
                        : reason === "LOOPS"
                          ? `${own} has to loop around ${between}.`
                          : `${own} can't be routed ${between}.`,
                fix: `Move or turn a zip tie ${between}, or leave ${length(2 * cable.wire.bend, file.units)} to bend in.`,
                inFile: "Change its through, or where those ties are"
            });
        }
        const { plug } = cable;
        if (plug && !plug.isMatched) {
            findings.push({
                check: "wire-route",
                severity: "error",
                parts: [cable.id, plug.mate!],
                message: `${own} and ${labelOf(plug.mate!)} don't match where they join.`,
                fix: "Give both the same joint, wire and gauge.",
                inFile: "Change its joint, wire or gauge"
            });
        }
        if (plug && !plug.isPlugged && file.kind === "robot") {
            findings.push({
                check: "wire-route",
                severity: "warning",
                parts: [cable.id],
                message: `Nothing plugs into ${own}'s ${JOINTS[plug.kind].name}.`,
                fix: `Run a wire to ${cable.id}.joint, or leave it for what's added later.`,
                inFile: "Add a cable whose to is its joint"
            });
        }
        for (const place of cable.overfull) {
            findings.push({
                check: "wire-route",
                severity: "error",
                parts: [cable.id],
                message: `${place} holds more wires than fit.`,
                fix: "Use a wider chain, or thinner wires.",
                inFile: "Change that chain's partNumber or size"
            });
        }
        if (cable.strays > STRAY) {
            findings.push({
                check: "wire-route",
                severity: "warning",
                parts: [cable.id],
                message: `${own} has to stretch ${length(cable.strays, file.units)} as the robot moves.`,
                fix: "Run it through an energy chain, or tie it nearer the middle of the travel.",
                inFile: "Add the chain to its through, or move its last tie"
            });
        }
    }
}
