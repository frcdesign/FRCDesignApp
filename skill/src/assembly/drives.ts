import type { Units } from "./file.ts";
import type { Assembly, Part } from "./load.ts";
import { add } from "./frames.ts";
import { aroundNamed, eachFile, partsNamed } from "./names.ts";
import { type Finding, type Joint, labelOf, listed } from "./report.ts";
import { isShaft } from "./shaft-slide.ts";
import { besideAxis, length, middleOf, type World } from "./world.ts";

/** An arm that takes this much to hold level is a big one, in newton meters: about 45 in lb. */
const BIG_ARM = 5;
const GRAVITY = 9.81;
/** Shafts this wide or narrower twist, in millimeters: 1/2 in hex. */
const THIN_SHAFT = 13;
/** How far apart what a thin shaft drives can be, in millimeters: 4 in. Assumed. */
const LONG_DRIVE = 102;
/** A tube shaft at least this wide is stiff enough to turn an arm by, in millimeters: 1 in. */
const STIFF_SHAFT = 25.4;
const IN_LB = 0.112985;
/** How far a chain can be from a whole, even number of links, in links, and still go on its sprockets snugly. Assumed. */
const SNUG = 0.1;
/** A chain up to this long, in millimeters, wears too little to need a tensioner: 30 in. Assumed. */
const SHORT_CHAIN = 762;

/** Chain with nothing to take up its slack, and sprockets nobody has said the chain of. */
export function checkRuns(assembly: Assembly, findings: Finding[]): void {
    const inRun = new Set<Part>();
    for (const { file, folder } of eachFile(assembly)) {
        for (const [name, run] of Object.entries(file.runs ?? {})) {
            const around = run.around
                .flatMap((each) => aroundNamed(assembly, folder + each))
                .map(({ part }) => part);
            around.forEach((part) => inRun.add(part));
            if (run.type !== "chain" || run.tensioner) continue;
            const drawn = assembly.runs.find(({ id }) => id === folder + name);
            const links = drawn && drawn.length / drawn.band.pitch;
            const isSnug =
                links !== undefined &&
                drawn!.length <= SHORT_CHAIN &&
                Math.abs(links - 2 * Math.round(links / 2)) <= SNUG;
            findings.push({
                check: "chain-run",
                severity: isSnug ? "consideration" : "warning",
                parts: around.map(({ id }) => id),
                message: `${name} has no tensioner.`,
                fix: isSnug
                    ? `Its sprockets are spaced for ${Math.round(links)} links, so a short chain can do without. Consider a way to tighten it if slop there matters.`
                    : "Add one, or a way to slide a sprocket. Chain gets longer as it wears.",
                inFile: `Name the part that tensions it as the tensioner of the run ${folder}${name}`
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
            message: `${labelOf(id)} has no chain.`,
            inFile: "Add its chain to runs, with what tensions it"
        });
    }
}

/** Arms heavy enough that how they're driven and measured matters. */
export function checkArms(
    assembly: Assembly,
    worlds: readonly World[],
    joints: readonly Joint[],
    findings: Finding[]
): void {
    const { file, parts, assemblies } = assembly;
    const isBolted = ({ id }: Part) =>
        joints.some(
            ({ between, fasteners }) => between.includes(id) && fasteners > 1
        );
    // What turns with a stiff shaft that's clamped to the arm's plates
    const stiff = new Set(
        worlds
            .filter((shaft) => isShaft(shaft) && widthOf(shaft) >= STIFF_SHAFT)
            .map((shaft) =>
                turnedBy(
                    shaft,
                    worlds,
                    /^(sprockets|shaftHardware|rollerHardware|shaftSpacers)\//
                )
            )
            .filter((turned) => turned.some(({ part }) => isBolted(part)))
            .flatMap((turned) => turned.map(({ part }) => part))
    );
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
    const chains = eachFile(assembly).flatMap(({ file: each, folder }) =>
        Object.values(each.runs ?? {})
            .filter(({ type }) => type === "chain")
            .map(({ around }) =>
                around.flatMap((name) => partsNamed(assembly, folder + name))
            )
    );
    const { movers, linkages } = assembly.motion;
    // What's driven through another part is held up by what drives that
    const seen = new Set([
        ...movers.filter(({ follows }) => follows).map(({ id }) => id),
        ...linkages.flatMap(({ solves }) => solves.map((i) => movers[i].id))
    ]);
    const entries = [...parts.map(({ entry }) => entry), ...assemblies];
    for (const { id, entry: made } of entries) {
        if (seen.has(id) || made.moves?.type !== "turn") continue;
        seen.add(id);
        const angles = [
            0,
            ...Object.values(file.poses ?? {}).map((pose) => pose[id] || 0)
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
                message: `${labelOf(encoder.id)} reads the same in two places.`,
                fix: `Gear it to turn less than once as ${labelOf(id)} moves. It turns ${Number(turned.toFixed(2))} times.`
            });
        }

        const { moment, carried } = liftOf(assembly, id);
        // One wholly on the arm drives something else
        const driven = chains
            .filter((around) => around.some((part) => !carried.includes(part)))
            .flat()
            .filter((part) => carried.includes(part));
        const unbolted = driven.filter(
            (part) =>
                part.model.part === "sprockets/sprocket" &&
                !isBolted(part) &&
                !stiff.has(part)
        );
        if (unbolted.length) {
            const own = listed(unbolted.map((part) => part.id));
            findings.push({
                check: "arm-drive",
                severity: "warning",
                parts: [id, ...unbolted.map((part) => part.id)],
                message: `${own} isn't bolted to ${labelOf(id)}.`,
                fix: "Bolt it straight to the arm's plate, or clamp both to one large tube shaft. A thin shaft between them can bend and twist."
            });
        }
        if (moment < BIG_ARM) continue;
        const takes = `Holding it up takes up to ${torque(moment, file.units)}.`;
        if (!encoders.length) {
            findings.push({
                check: "arm-encoder",
                severity: "consideration",
                parts: [id],
                message: `${labelOf(id)} has no absolute encoder.`,
                fix: `Add one, so the robot knows where it is when it turns on. ${takes}`,
                inFile: `Add the encoder, with measures naming ${id}`
            });
        }
        if (!driven.length) {
            findings.push({
                check: "arm-drive",
                severity: "consideration",
                parts: [id],
                message: `${labelOf(id)} isn't driven by chain.`,
                fix: `Consider chain for its last stage, which shares the load over more teeth. ${takes}`,
                inFile: "If it is, add the chain to runs"
            });
        }
    }
}

/** How wide a shaft is, at its narrowest. */
function widthOf({ part }: World): number {
    const { bounds } = part.model.geometry;
    return Math.min(...[0, 1].map((axis) => bounds[1][axis] - bounds[0][axis]));
}

/** The parts of some sets that turn with a shaft, and how far along it each is. */
function turnedBy(
    shaft: World,
    worlds: readonly World[],
    sets: RegExp
): { part: Part; at: number }[] {
    const { origin, z } = shaft.at;
    const long = shaft.part.model.geometry.bounds[1][2];
    return worlds.flatMap((world) => {
        const {
            model,
            entry: { entry }
        } = world.part;
        const made = "shape" in entry ? `${entry.shape}s/` : "";
        if (!sets.test(model.part ?? made)) return [];
        const at = besideAxis(
            {
                radius: 0,
                start: world.at.origin,
                end: add(world.at.origin, world.at.z)
            },
            origin,
            z
        );
        if (!at || at.offset > 0.5 || at.to < 0 || at.from > long) return [];
        // One with a round bore turns on a bearing, not with the shaft
        const isLoose = world.holes.some((hole) => {
            const beside = besideAxis(hole, origin, z);
            return beside !== undefined && beside.offset < 0.5;
        });
        return isLoose ? [] : [{ part: world.part, at: at.from }];
    });
}

/** Thin shafts that take a chain's pull a long way from what turns them. */
export function checkJackshafts(
    assembly: Assembly,
    worlds: readonly World[],
    units: Units,
    findings: Finding[]
): void {
    const chained = new Set(
        eachFile(assembly).flatMap(({ file, folder }) =>
            Object.values(file.runs ?? {})
                .filter(({ type }) => type === "chain")
                .flatMap(({ around }) =>
                    around.flatMap((name) =>
                        partsNamed(assembly, folder + name)
                    )
                )
        )
    );
    for (const shaft of worlds.filter(isShaft)) {
        if (widthOf(shaft) > THIN_SHAFT) continue;
        const turned = turnedBy(shaft, worlds, /^(gears|pulleys|sprockets)\//);
        if (!turned.some(({ part }) => chained.has(part))) continue;
        const [first, last] = [
            turned.reduce((a, b) => (b.at < a.at ? b : a)),
            turned.reduce((a, b) => (b.at > a.at ? b : a))
        ];
        if (last.at - first.at < LONG_DRIVE) continue;
        findings.push({
            check: "thin-jackshaft",
            severity: "consideration",
            parts: [shaft.part.id, first.part.id, last.part.id],
            message: `${labelOf(shaft.part.id)} is thin for how far it carries the load.`,
            fix: `Consider a larger tube shaft, or moving them closer together. It's ${length(last.at - first.at, units)} between ${listed([first.part.id, last.part.id])}.`
        });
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
            const [x, y, z] = middleOf(model.geometry.mesh);
            const at = frames[i];
            const up = at.origin[2] + at.x[2] * x + at.y[2] * y + at.z[2] * z;
            return sum + ((model.massGrams ?? 0) / 1000) * (up / 1000);
        }, 0)
    );
    const size = Math.hypot(height[0] - height[2], height[1] - height[3]) / 2;
    return { moment: size * GRAVITY, carried };
}
