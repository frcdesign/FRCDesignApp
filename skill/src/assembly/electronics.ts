import type { AssemblyFile } from "./file.ts";
import type { Assembly, Part } from "./load.ts";
import { eachFile, partsNamed } from "./names.ts";
import { type Finding, labelOf, listed } from "./report.ts";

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
    THRIFTY_PULSAR: "a brushless motor controller"
};

/** A robot's electronics, once the file is of a whole robot or its drivetrain: a mechanism's are elsewhere. */
export function checkElectronics(
    assembly: Assembly,
    findings: Finding[]
): void {
    const { file, parts } = assembly;
    const isDriven = parts.some(({ model }) =>
        model.part?.startsWith("blockSwerves/")
    );
    const kind = file.kind ?? (isDriven ? "drivetrain" : "mechanism");
    if (kind === "mechanism") return;
    const roleOf = ({ entry: { entry } }: Part) =>
        "electrical" in entry ? entry.electrical : undefined;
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

    const wired = new Map<Part, Set<Part>>(
        parts.map((part) => [part, new Set()])
    );
    for (const { file: each, folder } of eachFile(assembly)) {
        for (const wire of each.wires ?? []) {
            const ends = wire.map((name) =>
                partsNamed(assembly, folder + name)
            );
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
            motorsOf.get(part)?.some((motor) => !CONTROLLERS[motor]);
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
        const needed = motors.flatMap((motor) => CONTROLLERS[motor] ?? []);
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
        const run = [...wired.get(controller)!].filter((each) =>
            motorsOf.get(each)?.some((motor) => CONTROLLERS[motor])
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

/** The motors in a part, as its choices name them. */
function motorsIn({ model }: Part): string[] {
    const chosen = Object.entries(model.choices ?? {})
        .filter(
            ([input, value]) => /motor$/i.test(input) && value in CONTROLLERS
        )
        .map(([, value]) => value);
    // Which it always has, so it isn't a choice
    return model.part === "blockSwerves/revMaxSwerve"
        ? [...chosen, "NEO_550"]
        : chosen;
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
