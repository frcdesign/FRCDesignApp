import { labelOf } from "../../../../skill/src/assembly/report.ts";
import type {
    AssemblyScene,
    SceneLink,
    SceneWiring
} from "../../../../skill/src/assembly/scene.ts";

/** What's wired together to do one thing, in the order they're offered. */
export const NETWORKS = ["power", "can", "ethernet", "other"] as const;
export type Network = (typeof NETWORKS)[number];

/** What each network starts from, the first there is. */
const SOURCES: Record<Network, string[]> = {
    power: ["battery", "main-breaker", "power-distribution"],
    can: ["robot-controller"],
    ethernet: ["robot-controller", "radio"],
    other: ["robot-controller"]
};
const POWERED_BY = [...SOURCES.power, "motor-controller"];

/** In pixels. */
export const BOX = { width: 160, height: 40 };
const INDENT = 130;
/** How far into a box the line to what's under it leaves. */
const INSET = 16;
const GAP = 8;
/** Between a box and the one straight under it, for what's said of the wire between. */
const LINK_GAP = 24;
const LANE = 8;
const MARGIN = 8;
const CORNER = 6;
/** Between lines that go into one side of a box. */
const SPREAD = 5;

/** A part that's wired, or a connector's two halves. */
export interface Device {
    id: string;
    parts: string[];
    name: string;
    /** The assembly it's in, below the top one. */
    folder?: string;
    /** Whether it's only the end of a wire that nothing plugs into. */
    isOpen?: boolean;
}

/** Every wire of a network between two devices. */
export interface Connection {
    id: string;
    /** `ends[1]` is reached from `ends[0]`, going out from the network's source. */
    ends: [string, string];
    links: SceneLink[];
    parts: string[];
    isRouted: boolean;
}

interface PlacedDevice extends Device {
    left: number;
    top: number;
}

interface PlacedConnection extends Connection {
    path: string;
    /** Where what's said of it goes. None where it runs down the diagram's side. */
    label?: { left: number; top: number; width: number; isBeside: boolean };
}

export interface Diagram {
    devices: PlacedDevice[];
    connections: PlacedConnection[];
    width: number;
    height: number;
}

export interface ConnectionsView {
    /** Those that anything here is in. */
    networks: Network[];
    network: Network;
    diagram: Diagram;
    shown: ReadonlySet<string>;
}

export function hasConnections({ wiring }: AssemblyScene): boolean {
    return wiring !== undefined && wiring.links.length > 0;
}

/** One network's devices and wires. `picked` is the one to show, or the first. */
export function connectionsOf(
    { wiring }: AssemblyScene,
    picked?: string
): ConnectionsView | undefined {
    if (!wiring?.links.length) return undefined;
    const inEach = Map.groupBy(wiring.links, (link) =>
        networkOf(link, wiring.roles)
    );
    const networks = NETWORKS.filter((each) => inEach.has(each));
    const network = networks.find((each) => each === picked) ?? networks[0];
    const diagram = diagramOf(wiring, inEach.get(network)!, network);
    return {
        networks,
        network,
        diagram,
        shown: new Set(
            // With the wires inside a device, which the diagram leaves out
            [...diagram.devices, ...inEach.get(network)!].flatMap(
                ({ parts }) => parts
            )
        )
    };
}

function networkOf(
    { wire, from, to }: SceneLink,
    roles: SceneWiring["roles"]
): Network {
    switch (wire) {
        case "power":
        case "battery":
            return "power";
        case "can":
            return "can";
        case "ethernet":
            return "ethernet";
        case undefined: {
            const ends = [from, to].map((end) => end && roles[end.part]);
            return ends.some((role) => role && POWERED_BY.includes(role))
                ? "power"
                : "other";
        }
    }
}

/** A terminal's name in words: `Channel 20` for `channel20`. */
export function terminalName(terminal: string): string {
    const words = terminal
        .replace(/([a-z])([A-Z0-9])/g, "$1 $2")
        .toLowerCase()
        .replace(/\bcan\b/g, "CAN");
    return words.charAt(0).toUpperCase() + words.slice(1);
}

/** Which of a device's numbered terminals a connection is on, such as `Channel 19, 20`, the source's end first. */
export function terminalsOf({ links, ends: [near] }: Connection): string {
    const sides = links.map(({ from, to }) =>
        near === from.part || !to ? [from, to] : [to, from]
    );
    for (const side of [0, 1]) {
        const numbers = new Map<string, Set<string>>();
        for (const terminal of sides.map((ends) => ends[side]?.terminal)) {
            const [, word, number] =
                /^(.*\D) (\d+)$/.exec(terminal ? terminalName(terminal) : "") ??
                [];
            if (!word) continue;
            numbers.set(word, (numbers.get(word) ?? new Set()).add(number));
        }
        if (numbers.size === 0) continue;
        return [...numbers]
            .map(([word, all]) => {
                const sorted = [...all].sort((a, b) => Number(a) - Number(b));
                return `${word} ${sorted.join(", ")}`;
            })
            .join(", ");
    }
    return "";
}

function diagramOf(
    { roles, mated }: SceneWiring,
    links: SceneLink[],
    network: Network
): Diagram {
    const whole = new Map(mated.map(([first, second]) => [second, first]));
    const idOf = (part: string) => whole.get(part) ?? part;
    const devices = new Map<string, Device>();
    const addDevice = (part: string) => {
        const id = idOf(part);
        if (devices.has(id)) return id;
        const parts = [
            id,
            ...mated.flatMap(([first, second]) =>
                first === id ? [second] : []
            )
        ];
        const folder = id.split("/").at(-2);
        const name = labelOf(id);
        devices.set(id, {
            id,
            parts,
            // Its halves are numbered
            name: parts.length > 1 ? name.replace(/ (<\d+>|\d+)$/, "") : name,
            folder: folder && labelOf(folder)
        });
        return id;
    };
    const connections = new Map<string, Connection>();
    links.forEach((link, i) => {
        const near = addDevice(link.from.part);
        let far: string;
        if (link.to) far = addDevice(link.to.part);
        else {
            far = `open ${i}`;
            devices.set(far, { id: far, parts: [], name: "", isOpen: true });
        }
        // Such as from one of a swerve module's motors to its other
        if (near === far) return;
        const ends: [string, string] = near < far ? [near, far] : [far, near];
        const id = ends.join(" ");
        const known = connections.get(id);
        connections.set(id, {
            id,
            ends,
            links: [...(known?.links ?? []), link],
            parts: [...(known?.parts ?? []), ...link.parts],
            isRouted: (known?.isRouted ?? true) && link.parts.length > 0
        });
    });
    /** Whether it's only the way back to the battery, which is never what a device is reached by. */
    const isReturn = ({ ends, links }: Connection) => {
        const own = ends.map((id) => roles[id]);
        return (
            links.every(({ conductor }) => conductor === "negative") ||
            (own.includes("battery") && own.includes("power-distribution"))
        );
    };
    const around = new Map<string, Connection[]>(
        [...devices.keys()].map((id) => [id, []])
    );
    for (const connection of connections.values()) {
        for (const end of connection.ends) around.get(end)!.push(connection);
    }
    const rankOf = (id: string) => {
        const rank = SOURCES[network].indexOf(roles[id]);
        const least = around.get(id)!.length === 1 ? 0 : 1;
        // Without its source, a chain starts at one of its ends
        return rank < 0 ? SOURCES[network].length + least : rank;
    };
    const sources = [...devices.values()]
        .filter(({ isOpen }) => !isOpen)
        .sort((a, b) => rankOf(a.id) - rankOf(b.id));

    const reached = new Set<string>();
    const under = new Map<string, Connection[]>();
    const isInTree = new Set<string>();
    const walk = (source: string) => {
        reached.add(source);
        let level = [source];
        const later: { from: string; by: Connection }[] = [];
        const go = (from: string, by: Connection): string[] => {
            const to = by.ends[0] === from ? by.ends[1] : by.ends[0];
            if (reached.has(to)) return [];
            reached.add(to);
            isInTree.add(by.id);
            const outward = { ...by, ends: [from, to] as [string, string] };
            connections.set(by.id, outward);
            under.set(from, [...(under.get(from) ?? []), outward]);
            return [to];
        };
        while (level.length) {
            const out = level.flatMap((from) =>
                around.get(from)!.map((by) => ({ from, by }))
            );
            later.push(...out.filter(({ by }) => isReturn(by)));
            // The way the file has a wire go first, as power goes on from one device to the next
            const [ahead, back] = [true, false].map((isAhead) =>
                out.filter(
                    ({ from, by }) =>
                        !isReturn(by) &&
                        isAhead ===
                            by.links.some(
                                (link) => idOf(link.from.part) === from
                            )
                )
            );
            level = [...ahead, ...back].flatMap(({ from, by }) => go(from, by));
            while (!level.length && later.length) {
                const { from, by } = later.shift()!;
                level = go(from, by);
            }
        }
    };

    const placed = new Map<string, PlacedDevice>();
    const columns = new Map<string, number>();
    const drawn: PlacedConnection[] = [];
    let bottom = 0;
    const place = (id: string, column: number) => {
        const left = column * INDENT;
        const top = bottom;
        placed.set(id, { ...devices.get(id)!, left, top });
        columns.set(id, column);
        bottom += BOX.height;
        const children = (under.get(id) ?? []).toSorted((a, b) =>
            compare(a, b, devices)
        );
        const x = left + INSET;
        const from = top + BOX.height;
        if (children.length === 1) {
            const [only] = children;
            bottom += LINK_GAP;
            drawn.push({
                ...only,
                path: `M${x} ${from}V${bottom}`,
                label: {
                    left: x + GAP,
                    top: from,
                    width: BOX.width - INSET - GAP,
                    isBeside: true
                }
            });
            place(only.ends[1], column);
            return;
        }
        for (const child of children) {
            bottom += GAP;
            const middle = bottom + BOX.height / 2;
            const to = left + INDENT;
            drawn.push({
                ...child,
                path: `M${x} ${from}V${middle - CORNER}q0 ${CORNER} ${CORNER} ${CORNER}H${to}`,
                label: {
                    left: x + GAP,
                    top: bottom,
                    width: INDENT - INSET - GAP,
                    isBeside: false
                }
            });
            place(child.ends[1], column + 1);
        }
    };
    for (const { id } of sources) {
        if (reached.has(id)) continue;
        walk(id);
        if (bottom) bottom += LINK_GAP;
        place(id, 0);
    }

    // The rest join devices that already have a place, so they go down the side
    const rest = [...connections.values()]
        .filter(({ id }) => !isInTree.has(id))
        .map((connection) => {
            const [a, b] = connection.ends
                .map((id) => placed.get(id)!)
                .sort((one, other) => one.top - other.top);
            const isLeft = [a, b].every(({ id }) => columns.get(id) === 0);
            return { connection, a, b, isLeft };
        })
        .sort((one, other) => one.a.top - other.a.top);
    const right = Math.max(
        ...[...placed.values()].map(({ left }) => left + BOX.width)
    );
    const lanes = { left: [] as number[], right: [] as number[] };
    const used = new Map<string, number>();
    const heightOn = (device: PlacedDevice, isLeft: boolean) => {
        const key = `${isLeft} ${device.id}`;
        const count = used.get(key) ?? 0;
        used.set(key, count + 1);
        const off = Math.ceil(count / 2) * (count % 2 ? 1 : -1);
        return device.top + BOX.height / 2 + off * SPREAD;
    };
    for (const { connection, a, b, isLeft } of rest) {
        const [from, to] = [a, b].map((each) => heightOn(each, isLeft));
        const taken = isLeft ? lanes.left : lanes.right;
        let lane = taken.findIndex((end) => end < from);
        if (lane < 0) lane = taken.length;
        taken[lane] = to;
        const out = isLeft ? -1 : 1;
        const x = (isLeft ? 0 : right) + out * (MARGIN + lane * LANE);
        const edge = ({ left }: PlacedDevice) =>
            isLeft ? left : left + BOX.width;
        const c = CORNER;
        drawn.push({
            ...connection,
            path:
                `M${edge(a)} ${from}H${x - out * c}q${out * c} 0 ${out * c} ${c}` +
                `V${to - c}q0 ${c} ${-out * c} ${c}H${edge(b)}`
        });
    }
    const marginOf = (count: number) => (count ? MARGIN + count * LANE : 0);
    const shift = marginOf(lanes.left.length);
    return {
        devices: [...placed.values()].map((each) => ({
            ...each,
            left: each.left + shift
        })),
        connections: drawn.map(({ path, label, ...each }) => ({
            ...each,
            path: shift ? shifted(path, shift) : path,
            label: label && { ...label, left: label.left + shift }
        })),
        width: shift + right + marginOf(lanes.right.length),
        height: bottom
    };
}

/** A path moved right. Only what's absolute in it moves. */
function shifted(path: string, by: number): string {
    return path.replace(
        /([MH])(-?[\d.]+)/g,
        (_, command: string, x: string) => `${command}${Number(x) + by}`
    );
}

/** By their terminals, so that a distribution panel's are in its own order, then by name. */
function compare(
    a: Connection,
    b: Connection,
    devices: ReadonlyMap<string, Device>
): number {
    const [first, second] = [a, b].map((each) => terminalsOf(each) || "\uffff");
    return (
        first.localeCompare(second, undefined, { numeric: true }) ||
        devices
            .get(a.ends[1])!
            .name.localeCompare(devices.get(b.ends[1])!.name, undefined, {
                numeric: true
            })
    );
}
