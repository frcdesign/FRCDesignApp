import { actsAs } from "./acts.ts";
import { isCable } from "./cables.ts";
import type { AssemblyFile } from "./file.ts";
import type { Assembly, Part } from "./load.ts";
import { eachFile, partsNamed } from "./names.ts";
import { spanAt } from "./footprint.ts";
import type { Vec3 } from "./frames.ts";
import type { Mesh } from "./geometry.ts";
import { OWN_MOTORS } from "./motors.ts";
import { overlaps } from "./overlap.ts";
import { type Finding, type Joint, labelOf, listed } from "./report.ts";
import { near, type World, worldsIn } from "./world.ts";

type Role = NonNullable<
    Extract<AssemblyFile["parts"][string], { shape: "box" }>["electrical"]
>;

/** What every robot needs to be switched on and driven, and what each is called. */
const REQUIRED: [Role, string][] = [
    ["battery", "battery"],
    ["main-breaker", "main breaker"],
    ["power-distribution", "power distribution"],
    ["robot-controller", "robot controller"],
    ["radio", "radio"],
    ["signal-light", "robot signal light"]
];

/** What to run each motor with, by the library's names for them. Without a controller, it has its own. */
const CONTROLLERS: Record<string, string | undefined> = {
    KRAKEN_X60: undefined,
    KRAKEN_X44: undefined,
    FALCON_500_V1_V2: undefined,
    FALCON_500_V3: undefined,
    NEO: "a SPARK MAX",
    NEO_1_0: "a SPARK MAX",
    NEO_2_0: "a SPARK MAX",
    NEO_550: "a SPARK MAX",
    NEO_VORTEX: "a SPARK Flex",
    THRIFTY_PULSAR: "a brushless motor controller",
    MINION: "a Talon FXS",
    RS_775: "a brushed motor controller",
    CIM: "a brushed motor controller"
};

/**
 * How far an IMU can be from the middle, in millimeters: 8 in. It reads which way a robot faces as well anywhere, but this
 * far out, a robot spinning twice a second is 3 g to its accelerometer.
 */
const MIDDLE = 203;

/** How near straight down something points before it's upside down, as a cosine. */
const UPSIDE_DOWN = 0.7;

export function roleOf({ entry: { entry }, model }: Part): string | undefined {
    return (
        ("electrical" in entry ? entry.electrical : undefined) ??
        model.electrical?.role
    );
}

/** A battery comes out for any work, and a robot is weighed without it. */
export function isBattery(part: Part): boolean {
    return roleOf(part) === "battery";
}

/** A robot's electronics, once the file is of a whole robot or its drivetrain: a mechanism's are elsewhere. */
export function checkElectronics(
    assembly: Assembly,
    worlds: readonly World[],
    joints: readonly Joint[],
    findings: Finding[]
): void {
    const { file, parts } = assembly;
    const isDriven = parts.some(({ model }) =>
        /^(blockSwerves|swerves)\//.test(model.part ?? "")
    );
    const kind = file.kind ?? (isDriven ? "drivetrain" : "mechanism");
    if (kind === "mechanism" || kind === "bumpers") return;
    const having = (role: Role) =>
        parts.filter((part) => roleOf(part) === role);

    const missing = REQUIRED.filter(([role]) => !having(role).length);
    if (missing.length) {
        findings.push({
            check: "electronics",
            severity: "warning",
            parts: [],
            message: `The ${kind} has no ${orList(missing.map(([, name]) => name))}.`,
            inFile: `Add a part for each, with electrical: ${missing.map(([role]) => role).join(", ")}`
        });
    }

    checkMounting(kind, worlds, joints, findings);

    const wired = new Map<Part, Set<Part>>(
        parts.map((part) => [part, new Set()])
    );
    const partOf = (reference: string) => reference.replace(/[.#].*$/, "");
    // A lug only carries a wire to what it's bolted on
    const reached = (name: string) =>
        partsNamed(assembly, name).flatMap((part) => {
            const mount = isLug(part) && boltedTo(part);
            return mount ? partsNamed(assembly, mount) : [part];
        });
    // A wire that plugs into another's joint reaches what that one comes from
    const jointFrom = new Map(
        eachFile(assembly).flatMap(({ file: each, folder }) =>
            Object.entries(each.cables ?? {})
                .filter(([, { to }]) => !to)
                .map(([name, { from }]) => [
                    folder + name,
                    folder + partOf(from)
                ])
        )
    );
    for (const { file: each, folder } of eachFile(assembly)) {
        const cables = Object.values(each.cables ?? {}).map(({ from, to }) => [
            folder + partOf(from),
            ...(to === undefined
                ? []
                : to.endsWith(".joint")
                  ? [
                        jointFrom.get(folder + to.slice(0, -".joint".length)) ??
                            folder + partOf(to)
                    ]
                  : [folder + partOf(to)])
        ]);
        const named = (each.wires ?? []).map((wire) =>
            wire.map((name) => folder + name)
        );
        for (const wire of [...named, ...cables]) {
            const ends = wire.map(reached);
            ends.slice(1).forEach((to, i) => {
                for (const a of ends[i]) {
                    for (const b of to) {
                        wired.get(a)!.add(b);
                        wired.get(b)!.add(a);
                    }
                }
            });
        }
    }

    const breakers = having("main-breaker");
    const power = having("power-distribution");
    for (const [from, to] of [
        [having("battery"), breakers],
        [breakers, power]
    ]) {
        const isWired = from.some((each) =>
            to.some((one) => wired.get(each)!.has(one))
        );
        if (!from.length || !to.length || isWired) continue;
        findings.push({
            check: "wiring",
            severity: "warning",
            parts: [from[0].id, to[0].id],
            message: `${labelOf(from[0].id)} isn't wired to ${labelOf(to[0].id)}.`,
            inFile: "Add it to wires"
        });
    }

    const isPowered = reachedFrom(power, wired);
    const motorsOf = new Map(
        parts.flatMap((part) => {
            const motors = motorsIn(part);
            return motors.length ? [[part, motors] as const] : [];
        })
    );
    const dark = parts.filter((part) => {
        const role = roleOf(part);
        const isPart =
            role === "robot-controller" ||
            role === "radio" ||
            role === "motor-controller" ||
            // Its controller is checked by itself
            motorsOf.get(part)?.some((controller) => !controller);
        return isPart && !isPowered.has(part);
    });
    if (power.length && dark.length) {
        findings.push({
            check: "wiring",
            severity: "warning",
            parts: dark.map(({ id }) => id),
            message: `${listed(dark.map(({ id }) => id))} ${dark.length > 1 ? "have" : "has"} no power.`,
            fix: `Wire ${dark.length > 1 ? "them" : "it"} to ${labelOf(power[0].id)}.`,
            inFile: "Add it to wires"
        });
    }

    for (const [part, motors] of motorsOf) {
        const needed = motors.flatMap((controller) => controller ?? []);
        const own = [...wired.get(part)!].filter(
            (each) => roleOf(each) === "motor-controller"
        );
        if (own.length >= needed.length) continue;
        findings.push({
            check: "motor-controller",
            severity: "warning",
            parts: [part.id],
            message: `${labelOf(part.id)} has no motor controller${own.length ? " for one of its motors" : ""}.`,
            fix: `It needs ${needed.join(" and ")}.`,
            inFile: "Add the controller, and wires from it to the motor"
        });
    }
    for (const controller of having("motor-controller")) {
        // A team's own can be brushed, and two of those can share one
        const run = [...wired.get(controller)!].filter(
            (each) =>
                !actsAs(each, "motor") && motorsOf.get(each)?.some(Boolean)
        );
        if (run.length < 2) continue;
        findings.push({
            check: "motor-controller",
            severity: "error",
            parts: [controller.id, ...run.map(({ id }) => id)],
            message: `${labelOf(controller.id)} is wired to more than one motor.`,
            fix: "Give each brushless motor a controller of its own."
        });
    }
}

/** How the battery, the boards and the IMU sit. */
function checkMounting(
    kind: string,
    worlds: readonly World[],
    joints: readonly Joint[],
    findings: Finding[]
): void {
    const having = (role: Role) =>
        worlds.filter(({ part }) => roleOf(part) === role);
    const consider = (
        check: Finding["check"],
        { part }: World,
        message: string,
        fix: string
    ) =>
        findings.push({
            check,
            severity: "consideration",
            parts: [part.id],
            message: `${labelOf(part.id)} ${message}`,
            fix
        });
    for (const battery of having("battery")) {
        const { id, entry } = battery.part;
        if (!liesFlat(battery)) {
            consider(
                "battery",
                battery,
                "stands upright.",
                "Consider laying it flat, on its biggest side. It's the heaviest part, so it should be low."
            );
        }
        const isHeld =
            entry.entry.fixedTo?.length ||
            joints.some(({ between }) => between.includes(id)) ||
            worlds.some(({ part }) =>
                part.entry.entry.fixedTo?.some(
                    (other) => part.entry.folder + other === entry.id
                )
            );
        if (isHeld) continue;
        findings.push({
            check: "battery",
            severity: "warning",
            parts: [id],
            message: `Nothing straps ${labelOf(id)} down.`,
            fix: "Add a strap or bracket. A loose one can fly out, or pull its wires off.",
            inFile: "List it in the strap's fixedTo"
        });
    }
    for (const role of ["power-distribution", "robot-controller"] as const) {
        for (const board of having(role)) {
            if (liesFlat(board)) continue;
            consider(
                "upright-electronics",
                board,
                "stands upright.",
                "Consider laying it flat. If there's no room, put it on standoffs over something low."
            );
        }
    }
    for (const light of having("signal-light")) {
        if (light.at.z[2] > -UPSIDE_DOWN) continue;
        consider(
            "signal-light",
            light,
            "is upside down.",
            "Turn it over, with its dome up."
        );
    }
    if (kind !== "robot") return;
    const imus = having("imu");
    if (!imus.length) {
        findings.push({
            check: "imu",
            severity: "consideration",
            parts: [],
            message: "The robot has no IMU.",
            fix: "Consider one in the middle, so the robot knows which way it faces.",
            inFile: 'Add it, with electrical: "imu"'
        });
    }
    for (const imu of imus) {
        const [[x0, y0], [x1, y1]] = imu.box;
        if (Math.hypot((x0 + x1) / 2, (y0 + y1) / 2) <= MIDDLE) continue;
        consider(
            "imu",
            imu,
            "is far from the middle of the robot.",
            "Consider moving it closer. It knows which way the robot faces from anywhere, but spinning throws off the acceleration it measures."
        );
    }
}

/** Whether a part's thinnest way is up. */
function liesFlat({ part, at }: World): boolean {
    const [low, high] = part.model.geometry.bounds;
    const sizes = high.map((value, i) => value - low[i]);
    const thinnest = sizes.indexOf(Math.min(...sizes));
    return Math.abs([at.x, at.y, at.z][thinnest][2]) > 0.7;
}

export function isLug({ model }: Part): boolean {
    return /^electronics\/lbf?\d+$/.test(model.part ?? "");
}

/** The part a lug is `on`. */
export function boltedTo({ entry }: Part): string | undefined {
    const { on } = entry.entry as { on?: string | string[] };
    const mount = Array.isArray(on) ? on[0] : on;
    return mount && entry.folder + mount.replace(/[.#].*$/, "");
}

/** Parts where a device's wires have to go, in any pose, unless they're routed. */
export function checkWireRoom(
    assembly: Assembly,
    start: readonly World[],
    findings: Finding[]
): void {
    const inWay = new Map<string, { finding: Finding; ids: Set<string> }>();
    const mounts = new Map(
        assembly.parts.filter(isLug).map((lug) => [lug.id, boltedTo(lug)])
    );
    const routed = new Set(
        assembly.parts
            .filter(isCable)
            .flatMap(({ cable, entry }) =>
                [cable.from, cable.to].map(
                    (end) =>
                        `${mounts.get(end) ?? end} ${(entry.entry as { wire?: string }).wire}`
                )
            )
    );
    for (const pose of assembly.poses) {
        const worlds = worldsIn(assembly, start, pose);
        for (const { part, at } of worlds) {
            for (const [i, room] of (
                part.model.electrical?.wireRoom ?? []
            ).entries()) {
                if (routed.has(`${part.id} ${room.name}`)) continue;
                const body = { mesh: roomMesh(room), at };
                const area = { box: spanAt(body.mesh, at) };
                const blocking = worlds.filter(
                    (each) =>
                        each.part !== part &&
                        !each.part.model.fastener &&
                        !isCable(each.part) &&
                        near(area, each) &&
                        overlaps(body, each.placed)
                );
                if (!blocking.length) continue;
                const key = `${part.id} ${i}`;
                const known = inWay.get(key) ?? {
                    ids: new Set<string>(),
                    finding: {
                        check: "wire-room",
                        severity: "warning",
                        parts: [],
                        message: "",
                        fix: `Leave room for its ${room.name} wires to bend.`,
                        ...(pose === "start" ? {} : { pose })
                    } satisfies Finding
                };
                blocking.forEach((each) => known.ids.add(each.part.id));
                const ids = [...known.ids];
                known.finding.parts = [part.id, ...ids];
                known.finding.message = `${listed(ids)} ${ids.length > 1 ? "are" : "is"} in the way of ${labelOf(part.id)}'s wires.`;
                inWay.set(key, known);
            }
        }
    }
    findings.push(...[...inWay.values()].map(({ finding }) => finding));
}

const rooms = new WeakMap<object, Mesh>();

/** Kept, so that what's near it is only compared once. */
function roomMesh(room: { from: Vec3; to: Vec3 }): Mesh {
    const mesh = rooms.get(room) ?? boxMesh(room.from, room.to);
    rooms.set(room, mesh);
    return mesh;
}

function boxMesh(from: Vec3, to: Vec3): Mesh {
    const triangles: number[] = [];
    const normals: number[] = [];
    for (const axis of [0, 1, 2]) {
        const [u, v] = [(axis + 1) % 3, (axis + 2) % 3];
        for (const isFar of [false, true]) {
            const corner = (a: number, b: number) => {
                const point = [0, 0, 0];
                point[axis] = isFar ? to[axis] : from[axis];
                point[u] = a ? to[u] : from[u];
                point[v] = b ? to[v] : from[v];
                return point;
            };
            const around = [
                corner(0, 0),
                corner(1, 0),
                corner(1, 1),
                corner(0, 1)
            ];
            if (!isFar) around.reverse();
            const normal = [0, 0, 0];
            normal[axis] = isFar ? 1 : -1;
            for (const [b, c] of [
                [1, 2],
                [2, 3]
            ]) {
                triangles.push(...around[0], ...around[b], ...around[c]);
                normals.push(...normal);
            }
        }
    }
    return {
        triangles: new Float64Array(triangles),
        normals: new Float64Array(normals)
    };
}

/** What each motor in a part needs to run it: nothing for one with its own controller. */
function motorsIn(part: Part): (string | undefined)[] {
    const acts = actsAs(part, "motor");
    if (acts) return [acts.ownController ? undefined : "a motor controller"];
    const { model } = part;
    const chosen = Object.entries(model.choices ?? {})
        .filter(
            ([input, value]) => /motor$/i.test(input) && value in CONTROLLERS
        )
        .map(([, value]) => value);
    const own = OWN_MOTORS[model.part ?? ""];
    return (own ? [...chosen, own] : chosen).map((motor) => CONTROLLERS[motor]);
}

function reachedFrom(
    from: readonly Part[],
    wired: ReadonlyMap<Part, ReadonlySet<Part>>
): Set<Part> {
    const reached = new Set(from);
    for (const each of reached) {
        for (const next of wired.get(each)!) reached.add(next);
    }
    return reached;
}

function orList(names: readonly string[]): string {
    return names.length > 1
        ? `${names.slice(0, -1).join(", ")} or ${names.at(-1)}`
        : names.join("");
}
