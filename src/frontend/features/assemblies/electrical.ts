import type {
    AssemblyScene,
    SceneTie,
    SceneWirePath
} from "../../../../skill/src/assembly/scene.ts";
import type { TaggedGeometry } from "../../../../skill/src/assembly/comment.ts";
import {
    add,
    cross,
    scale,
    type Vec3
} from "../../../../skill/src/assembly/frames.ts";
import type { Tint } from "./assembly-stage";
import {
    connectionsOf,
    type ConnectionsView,
    type Network,
    NETWORKS
} from "./connections";
import type { Stroke } from "./strokes";
import { lineOfTag, onSide, type WireDraft } from "./wire-drawing";

/** What each device is for, in the order they're listed. */
export const DEVICE_KINDS = [
    "power",
    "motors",
    "control",
    "sensors",
    "other"
] as const;
export type DeviceKind = (typeof DEVICE_KINDS)[number];

/** Mantine's name for each kind's color. Blue is what's selected, and yellow what's tagged. */
const KIND_COLORS: Record<DeviceKind, string> = {
    power: "red",
    motors: "orange",
    control: "green",
    sensors: "violet",
    other: "pink"
};
/** What wires are held by and run along. */
export const PATH_COLOR = "cyan";
const BOARD_COLOR = "gray";
const DRAWN_COLOR = "yellow";

/** In pixels. */
const WIDTH = { path: 2, tie: 5, drawn: 4 };
/** How long a zip tie is drawn across its wires, and how far off what they lie on, in meters. */
const TIE_LENGTH = 0.014;
const TIE_HEIGHT = 0.004;

export interface DeviceGroup {
    kind: DeviceKind;
    color: string;
    parts: string[];
}

export interface ElectricalView {
    networks: Network[];
    /** The one that's shown by itself. Everything is, without. */
    connections?: ConnectionsView;
    groups: DeviceGroup[];
    paths: SceneWirePath[];
    ties: SceneTie[];
    /** The wires no path takes all the way. */
    unreached: string[];
    shown: ReadonlySet<string>;
    tints?: ReadonlyMap<string, Tint>;
}

function kindOf(role: string | undefined): DeviceKind {
    switch (role) {
        case "battery":
        case "main-breaker":
        case "power-distribution":
            return "power";
        case "motor":
        case "motor-controller":
            return "motors";
        case "robot-controller":
        case "radio":
        case "signal-light":
            return "control";
        case "imu":
        case "sensor":
            return "sensors";
        default:
            return "other";
    }
}

/** Everything electrical, or one network where that's `picked`. */
export function electricalOf(
    scene: AssemblyScene,
    colorOf: (name: string) => string,
    picked?: string
): ElectricalView | undefined {
    const { wiring } = scene;
    const first = connectionsOf(scene);
    if (!wiring || !first) return undefined;
    const { links, roles, boards = [], unreached = [] } = wiring;
    const connections = NETWORKS.some((each) => each === picked)
        ? connectionsOf(scene, picked)
        : undefined;
    const wires = new Set(links.flatMap(({ parts }) => parts));
    const devices = new Set(
        links
            .flatMap(({ from, to }) => [from.part, ...(to ? [to.part] : [])])
            .filter((id) => !wires.has(id))
    );
    const used = boards.filter(({ isUsed }) => isUsed).map(({ part }) => part);
    const byKind = Map.groupBy(devices, (id) => kindOf(roles[id]));
    const groups = DEVICE_KINDS.flatMap((kind): DeviceGroup[] => {
        const parts = byKind.get(kind);
        return parts ? [{ kind, parts, color: KIND_COLORS[kind] }] : [];
    });
    const view = {
        networks: first.networks,
        groups,
        paths: wiring.paths ?? [],
        ties: wiring.ties ?? [],
        unreached
    };
    if (connections) return { ...view, connections, shown: connections.shown };
    const board = { color: colorOf(BOARD_COLOR), isFaint: true };
    return {
        ...view,
        shown: new Set([...devices, ...wires, ...used]),
        tints: new Map([
            ...used.map((id): [string, Tint] => [id, board]),
            ...groups.flatMap(({ parts, color }) =>
                parts.map((id): [string, Tint] => [
                    id,
                    { color: colorOf(color), isFaint: false }
                ])
            )
        ])
    };
}

/** The view's paths and ties, as lines over the drawing. */
export function strokesOf(
    { paths, ties, connections }: ElectricalView,
    colorOf: (name: string) => string,
    replaced?: string
): Stroke[] {
    if (connections) return [];
    const color = colorOf(PATH_COLOR);
    return [
        ...paths
            .filter(({ id }) => id !== replaced)
            .map(
                ({ id, part, line }): Stroke => ({
                    key: `path ${id}`,
                    part,
                    points: line,
                    color,
                    width: WIDTH.path
                })
            ),
        ...ties.map((tie) => tieStroke(tie, color))
    ];
}

/** What's drawn of some wires, by their names. */
export function wirePartsOf(
    { parts }: AssemblyScene,
    wires: readonly string[]
): string[] {
    const named = new Set(wires);
    return parts.flatMap(({ id }) =>
        named.has(id.replace(/#\d+$/, "")) ? [id] : []
    );
}

/** What's tagged that isn't on a part itself: zip ties, and paths someone drew. */
export function taggedStrokes(
    scene: AssemblyScene,
    tags: readonly TaggedGeometry[],
    colorOf: (name: string) => string
): Stroke[] {
    const color = colorOf(DRAWN_COLOR);
    return tags.flatMap((tag, i): Stroke[] => {
        if (tag.kind === "tie") {
            const tie = scene.wiring?.ties?.find(({ id }) => id === tag.name);
            return tie
                ? [{ ...tieStroke(tie, color), key: `tagged ${i}` }]
                : [];
        }
        const line = lineOfTag(scene, tag);
        return line ? [drawnStroke(`tagged ${i}`, tag.part, line, color)] : [];
    });
}

export function draftStrokes(
    { side, points }: WireDraft,
    colorOf: (name: string) => string
): Stroke[] {
    if (!side) return [];
    const line = points.map((point) => onSide(side, point));
    return [drawnStroke("draft", side.part, line, colorOf(DRAWN_COLOR))];
}

/** How a line looks while it's being drawn. */
export function drawnLook(colorOf: (name: string) => string) {
    return { color: colorOf(DRAWN_COLOR), width: WIDTH.drawn };
}

function drawnStroke(
    key: string,
    part: string,
    points: readonly Vec3[],
    color: string
): Stroke {
    return { key, part, points, color, width: WIDTH.drawn, hasEnds: true };
}

/** A zip tie for a comment to be about. */
export function tagOfTie({ id, part, at }: SceneTie): TaggedGeometry {
    return { part, kind: "tie", at, name: id };
}

/** Its strap, across its wires. */
function tieStroke({ id, part, at, along, out }: SceneTie, color: string) {
    const across = cross(out, along);
    const middle = add(at, scale(out, TIE_HEIGHT));
    const ends = [-0.5, 0.5].map((by) =>
        add(middle, scale(across, by * TIE_LENGTH))
    );
    return {
        key: `tie ${id}`,
        part,
        points: ends,
        color,
        width: WIDTH.tie,
        isPickable: true
    } satisfies Stroke;
}
