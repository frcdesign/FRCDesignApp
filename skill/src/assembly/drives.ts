import { actsAs, axisOf } from "./acts.ts";
import { changeTo } from "./changes.ts";
import type { Units } from "./file.ts";
import type { Assembly, Part } from "./load.ts";
import { dot, sub } from "./frames.ts";
import { aroundNamed, eachFile, partsNamed } from "./names.ts";
import { type Driven, loadText, type Power, travelOf } from "./power.ts";
import { type Finding, type Joint, labelOf, listed } from "./report.ts";
import { pitchesIn } from "./runs.ts";
import { isShaft, turnedBy } from "./shaft-slide.ts";
import { length, type World } from "./world.ts";

/** An arm that takes this much to hold level is a big one, in newton meters: about 45 in lb. */
const BIG_ARM = 5;
/** Shafts this wide or narrower twist, in millimeters: 1/2 in hex. */
const THIN_SHAFT = 13;
/** How far apart what a thin shaft drives can be, in millimeters: 4 in. Assumed. */
const LONG_DRIVE = 102;
/** A tube shaft at least this wide is stiff enough to turn an arm by, in millimeters: 1 in. */
const STIFF_SHAFT = 25.4;
/** What a motor can take while it holds still, in amps: REV's usual limit for a NEO. Assumed for the rest. */
export const HOLDING_AMPS = 40;
/** How much of its stall torque a motor that moves something at a useful speed gives. Assumed. */
const WORKING_SHARE = 0.25;
/** Closer to its bearing than this, in millimeters, a load is as near as it can be: 1 in. Assumed. */
const LEAST_OVERHANG = 25.4;
/** What puts a sideways load on its shaft. */
const LOADED = /^(gears|pulleys|sprockets|customPulleys|wheels)\//;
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
            const links = drawn && pitchesIn(drawn);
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
            .filter((part) => isSprocket(part) && !inRun.has(part))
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

function isSprocket(part: Part): boolean {
    return (
        part.model.part === "sprockets/sprocket" ||
        actsAs(part, "sprocket") !== undefined
    );
}

/** Whether what moves has motors that can hold it up, and how an arm heavy enough to matter is driven and measured. */
export function checkArms(
    assembly: Assembly,
    worlds: readonly World[],
    joints: readonly Joint[],
    power: Power,
    findings: Finding[]
): void {
    const { units } = assembly.file;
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
    for (const driven of power.driven) {
        const { mover, carried, drives, load, unknown } = driven;
        const { id } = mover;
        checkLoad(driven, findings);
        if (mover.type !== "turn") continue;
        const [from, to] = travelOf(
            assembly,
            assembly.motion.movers.indexOf(mover)
        ) ?? [0, 0];
        const encoders = measures.filter(({ of }) => of === id);
        for (const encoder of encoders) {
            const world = worlds.find(({ part }) => part.id === encoder.id);
            const real = world && power.encoderTurns(mover, world);
            if (world && real && !isAbout(real, Math.abs(encoder.turns))) {
                const turns = Number(real.toFixed(4));
                findings.push({
                    check: "arm-encoder",
                    severity: "warning",
                    parts: [encoder.id, id],
                    message: `${labelOf(encoder.id)} turns ${turns} times as ${labelOf(id)} turns once, not ${encoder.turns}.`,
                    fix: "Count the teeth between them again, or the robot won't know where it is.",
                    changes: [
                        changeTo(world.part, ["measures", "turns"], turns)
                    ]
                });
                continue;
            }
            const turned = ((to - from) * Math.abs(encoder.turns)) / 360;
            if (turned < 1) continue;
            findings.push({
                check: "arm-encoder",
                severity: "warning",
                parts: [encoder.id, id],
                message: `${labelOf(encoder.id)} reads the same in two places.`,
                fix: `Gear it to turn less than once as ${labelOf(id)} moves. It turns ${Number(turned.toFixed(2))} times.`
            });
        }

        // One wholly on the arm drives something else
        const chained = chains
            .filter((around) => around.some((part) => !carried.includes(part)))
            .flat()
            .filter((part) => carried.includes(part));
        const unbolted = chained.filter(
            (part) => isSprocket(part) && !isBolted(part) && !stiff.has(part)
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
        if (load < BIG_ARM) continue;
        const takes = `Holding it up takes up to ${loadText(driven, units)}.`;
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
        if (!drives.length && !unknown.length && !power.isLinked(mover)) {
            findings.push({
                check: "arm-drive",
                severity: "consideration",
                parts: [id],
                message: `Nothing drives ${labelOf(id)}.`,
                fix: `Consider how a motor will turn it now, while there's room to make. ${takes}`,
                inFile: "If something does, add its motor, its gears or runs, and what each is fixedTo"
            });
        }
    }
}

/** Motors that can't lift what they move, or that get hot only holding it still. */
function checkLoad(
    { mover, drives, share, unknownSprings, springs }: Driven,
    findings: Finding[]
): void {
    if (share === undefined || unknownSprings.length) return;
    const parts = [mover.id, ...drives.map(({ motor }) => motor.part.id)];
    const own = labelOf(mover.id);
    const motors = listed(parts.slice(1));
    const isMany = drives.length > 1;
    const article =
        mover.type === "slide" ? "elevator#holding" : "arm-pivot#holding";
    if (share >= 1) {
        findings.push({
            check: "motor-load",
            severity: "error",
            parts,
            article,
            message: `${motors} can't ${springs.length ? "move" : "lift"} ${own}.`,
            fix: `Gear ${isMany ? "them" : "it"} down at least ${(share / WORKING_SHARE).toFixed(1)} times more, or ${springs.length ? "change how hard its spring pulls" : `make ${own} lighter`}.`,
            inFile: "assembly drives gives the numbers"
        });
        return;
    }
    // One that stays put by itself takes the load off the rest
    if (drives.some(({ spec }) => spec?.holdsStill)) return;
    const amps = Math.max(
        ...drives.map(({ spec }) => share * (spec?.stallAmps ?? 0))
    );
    if (amps < HOLDING_AMPS) return;
    findings.push({
        check: "motor-load",
        severity: "consideration",
        parts,
        article,
        message: `${motors} ${isMany ? "take" : "takes"} ${Math.round(amps)} A${isMany ? " each" : ""} just to hold ${own} still.`,
        fix: `Gearing it down ${(amps / HOLDING_AMPS).toFixed(1)} times more would take that to ${HOLDING_AMPS} A. A motor that pushes without turning gets hot.`,
        inFile: "assembly drives gives the numbers"
    });
}

function isAbout(a: number, b: number): boolean {
    return Math.abs(a / b - 1) < 0.02;
}

/** How wide a shaft is, at its narrowest. */
function widthOf({ part }: World): number {
    const { bounds } = part.model.geometry;
    return Math.min(...[0, 1].map((axis) => bounds[1][axis] - bounds[0][axis]));
}

/** Thin shafts that take a chain's pull a long way from what turns them. */
export function checkJackshafts(
    assembly: Assembly,
    worlds: readonly World[],
    power: Power,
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
        const { id } = shaft.part;
        const turned = turnedBy(shaft, worlds, /^(gears|pulleys|sprockets)\//);
        // What a gearbox or motor straight on its end turns
        const onEnds = power.turningOn(shaft);
        const isTurning = ({ part }: { part: Part }) =>
            !chained.has(part) || power.isDrivenThrough(part.id, id);
        const inputs = [...turned.filter(isTurning), ...onEnds];
        if (!inputs.length) continue;
        for (const output of turned.filter((each) => !isTurning(each))) {
            const nearest = inputs.reduce((a, b) =>
                Math.abs(b.at - output.at) < Math.abs(a.at - output.at) ? b : a
            );
            const apart = Math.abs(nearest.at - output.at);
            if (apart < LONG_DRIVE) continue;
            const ends = [nearest, output]
                .toSorted((a, b) => a.at - b.at)
                .map(({ part }) => part.id);
            findings.push({
                check: "thin-jackshaft",
                severity: "consideration",
                parts: [id, ...ends],
                message: `${labelOf(id)} could twist, as it's thin for how far it carries the load.`,
                fix: `It's ${length(apart, assembly.file.units)} between ${listed(ends)}.`
            });
        }
    }
}

/** Shafts whose load hangs out past their bearings further than those are apart, which bends them. */
export function checkOverhang(
    worlds: readonly World[],
    turning: readonly (readonly [World, World])[],
    units: Units,
    findings: Finding[]
): void {
    for (const shaft of worlds.filter(isShaft)) {
        const { origin, z } = shaft.at;
        const bearings = turning
            .filter(([, each]) => each === shaft)
            .map(([bearing]) => dot(sub(axisOf(bearing).origin, origin), z));
        if (bearings.length < 2) continue;
        const [first, last] = [Math.min(...bearings), Math.max(...bearings)];
        for (const { part, at } of turnedBy(shaft, worlds, LOADED)) {
            const past = Math.max(first - at, at - last);
            if (past < LEAST_OVERHANG || past <= last - first) continue;
            findings.push({
                check: "shaft-overhang",
                severity: "consideration",
                parts: [shaft.part.id, part.id],
                message: `${labelOf(part.id)} hangs out further than ${labelOf(shaft.part.id)}'s bearings are apart.`,
                fix: `Consider a bearing past it, moving it closer, or spreading the bearings. It's ${length(past, units)} past them, and they're ${length(last - first, units)} apart, so the nearest takes over twice its load.`
            });
        }
    }
}
