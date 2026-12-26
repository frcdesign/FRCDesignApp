import type { Units } from "./file.ts";
import type { Vec3 } from "./frames.ts";
import type { Assembly, Part } from "./load.ts";
import { eachFile, partsNamed } from "./names.ts";
import type { Finding } from "./report.ts";

/** An arm that takes this much to hold level is a big one, in newton meters: about 45 in lb. */
const BIG_ARM = 5;
const GRAVITY = 9.81;
const IN_LB = 0.112985;

/** Chain with nothing to take up its slack, and sprockets nobody has said the chain of. */
export function checkRuns(assembly: Assembly, findings: Finding[]): void {
    const inRun = new Set<Part>();
    for (const { file, folder } of eachFile(assembly)) {
        for (const [name, run] of Object.entries(file.runs ?? {})) {
            const around = run.around.flatMap((each) =>
                partsNamed(assembly, folder + each)
            );
            around.forEach((part) => inRun.add(part));
            if (run.type !== "chain" || run.tensioner) continue;
            findings.push({
                check: "chain-run",
                severity: "warning",
                parts: around.map(({ id }) => id),
                message: `Nothing tensions the chain ${folder}${name}, and chain gets longer as it wears. Add a tensioner, or a way to slide what one sprocket is on, and name that part as its tensioner`
            });
        }
    }
    const loose = new Set(
        assembly.parts
            .filter(
                (part) =>
                    part.model.part === "sprockets/sprocket" && !inRun.has(part)
            )
            .map(({ entry }) => entry.id)
    );
    for (const id of loose) {
        findings.push({
            check: "chain-run",
            severity: "warning",
            parts: [id],
            message: `No chain in runs goes around ${id}. Add its run, with what tensions it`
        });
    }
}

/** Arms heavy enough that how they're driven and measured matters. */
export function checkArms(assembly: Assembly, findings: Finding[]): void {
    const { file, parts } = assembly;
    const measures = eachFile(assembly).flatMap(({ file: each, folder }) =>
        Object.entries(each.parts).flatMap(([id, entry]) =>
            "measures" in entry && entry.measures
                ? [
                      {
                          id: folder + id,
                          of: folder + entry.measures.part,
                          turns: entry.measures.turns
                      }
                  ]
                : []
        )
    );
    const chained = new Set(
        eachFile(assembly).flatMap(({ file: each, folder }) =>
            Object.values(each.runs ?? {})
                .filter(({ type }) => type === "chain")
                .flatMap(({ around }) =>
                    around.flatMap((name) =>
                        partsNamed(assembly, folder + name)
                    )
                )
        )
    );
    const seen = new Set<string>();
    for (const { entry } of parts) {
        const { id, entry: made } = entry;
        if (seen.has(id) || made.moves?.type !== "turn") continue;
        seen.add(id);
        const angles = [
            0,
            ...Object.values(file.poses ?? {}).map((pose) => pose[id] ?? 0)
        ];
        const travel = Math.max(...angles) - Math.min(...angles);
        const encoders = measures.filter(({ of }) => of === id);
        for (const encoder of encoders) {
            const turned = (travel * Math.abs(encoder.turns)) / 360;
            if (turned < 1) continue;
            findings.push({
                check: "arm-encoder",
                severity: "warning",
                parts: [encoder.id, id],
                message: `${encoder.id} turns ${Number(turned.toFixed(2))} times while ${id} moves ${travel} degrees, so it reads the same in two places. Gear it to turn less than once`
            });
        }

        const { moment, carried } = liftOf(assembly, id);
        if (moment < BIG_ARM) continue;
        const takes = `Holding up ${id} takes up to ${torque(moment, file.units)}`;
        if (!encoders.length) {
            findings.push({
                check: "arm-encoder",
                severity: "consideration",
                parts: [id],
                message: `${takes}, and no absolute encoder measures it, so the robot can't tell where it is when it's turned on. Would one help? Give the encoder measures`
            });
        }
        if (!carried.some((part) => chained.has(part))) {
            findings.push({
                check: "arm-drive",
                severity: "consideration",
                parts: [id],
                message: `${takes}, and no chain in runs drives it. Is chain a better last stage than what does, since it shares the load over more teeth?`
            });
        }
    }
}

function torque(newtonMeters: number, units: Units): string {
    return units === "in"
        ? `${Math.round(newtonMeters / IN_LB)} in lb`
        : `${newtonMeters.toFixed(1)} N m`;
}

/** The most an entry's turn has to lift against, in newton meters, and all it carries. */
function liftOf(
    { parts, placedAt }: Assembly,
    id: string
): { moment: number; carried: Part[] } {
    const turned = [0, 90, 180, 270].map((angle) => placedAt({ [id]: angle }));
    const carried = parts.filter(
        (_, i) => JSON.stringify(turned[0][i]) !== JSON.stringify(turned[1][i])
    );
    // Its weight goes up and down as a sine of its angle, whose size is weight times how far out it is
    const height = turned.map((frames) =>
        parts.reduce((sum, { model }, i) => {
            const [x, y, z] = middleOf(model.geometry.mesh.triangles);
            const at = frames[i];
            const up = at.origin[2] + at.x[2] * x + at.y[2] * y + at.z[2] * z;
            return sum + ((model.massGrams ?? 0) / 1000) * (up / 1000);
        }, 0)
    );
    const size = Math.hypot(height[0] - height[2], height[1] - height[3]) / 2;
    return { moment: size * GRAVITY, carried };
}

const middles = new WeakMap<Float64Array, Vec3>();

/** A closed mesh's center of volume. */
function middleOf(t: Float64Array): Vec3 {
    const known = middles.get(t);
    if (known) return known;
    let volume = 0;
    const sum: Vec3 = [0, 0, 0];
    for (let i = 0; i < t.length; i += 9) {
        const size =
            t[i] * (t[i + 4] * t[i + 8] - t[i + 5] * t[i + 7]) +
            t[i + 1] * (t[i + 5] * t[i + 6] - t[i + 3] * t[i + 8]) +
            t[i + 2] * (t[i + 3] * t[i + 7] - t[i + 4] * t[i + 6]);
        volume += size;
        for (const axis of [0, 1, 2]) {
            sum[axis] +=
                (size * (t[i + axis] + t[i + 3 + axis] + t[i + 6 + axis])) / 4;
        }
    }
    const middle = sum.map((value) => (volume ? value / volume : 0)) as Vec3;
    middles.set(t, middle);
    return middle;
}
