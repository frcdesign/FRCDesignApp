import { type PartLibrary, PartsError } from "../library.ts";
import type { AssemblyFile, Units } from "./file.ts";
import {
    add,
    dot,
    type Frame,
    frame,
    inverse,
    norm,
    pointFrom,
    scale,
    sub,
    type Vec3,
    within
} from "./frames.ts";
import type { Round } from "./geometry.ts";
import {
    fits,
    footprint,
    footprintAt,
    frameOutline,
    outsideBy,
    spanAt,
    perimeter,
    type Point
} from "./footprint.ts";
import { longer, resized } from "./changes.ts";
import { emptyHoles, missedHoles } from "./missed-holes.ts";
import { heldByShafts } from "./on-shaft.ts";
import { clearanceFor, THREADED } from "./clearance.ts";
import { actsOf, axisOf } from "./acts.ts";
import { accept } from "./accept.ts";
import { clearsTurnedOver } from "./turned-over.ts";
import type { Known } from "./check-facts.ts";
import {
    checkArms,
    checkJackshafts,
    checkOverhang,
    checkRuns
} from "./drives.ts";
import {
    checkEnergyChains,
    isLaterPiece,
    isLink,
    type LinkPart
} from "./energy-chains.ts";
import { type CablePart, checkCables, isCable } from "./cables.ts";
import { checkElectronics, checkWireRoom, isBattery } from "./electronics.ts";
import {
    categoryOf,
    isMockup,
    isSpringStrip,
    modificationOf
} from "./category.ts";
import type { Fastened } from "./fastened.ts";
import {
    type Assembly,
    movedIn,
    type Part,
    startingPoseOf,
    withoutPieces
} from "./load.ts";
import {
    checkCorners,
    checkCrushBlocks,
    checkShop,
    checkStandoffs,
    checkTubes,
    checkWindows,
    checkPlateDips,
    checkSmallPockets,
    checkTubeLengths,
    checkPlateJoins,
    checkPlateSizes,
    checkPlugs,
    checkPocketed,
    checkPockets,
    checkPrintedGearboxes,
    checkPrints,
    checkTubeEnds,
    isTube,
    spanIn
} from "./made-parts.ts";
import {
    checkCollars,
    checkNutSides,
    checkStripThreads,
    checkTapped,
    isNutStrip
} from "./hardware.ts";
import { checkOutside, checkStartingConfiguration } from "./outside.ts";
import { articleFor } from "./articles.ts";
import { guideFor } from "./guides.ts";
import { isOurs, runScripts, scriptsFor } from "./scripts.ts";
import { holesOf, outlineOf } from "./outline.ts";
import { holds, overlap } from "./overlap.ts";
import {
    type CheckId,
    type CheckName,
    type Change,
    type Finding,
    type Joint,
    labelOf,
    listed,
    type Report
} from "./report.ts";
import { checkMotors, motorScrewsIn } from "./motors.ts";
import { checkPlateTubes } from "./plate-tubes.ts";
import { checkBatteryAccess } from "./battery-access.ts";
import { checkBushings } from "./bushings.ts";
import { checkAlone, checkScrewOverhang, checkSupport } from "./cantilever.ts";
import { checkFloating } from "./floating.ts";
import { depthOf } from "./depth.ts";
import { gathered } from "./gather.ts";
import { amountsBetween, liftsOf } from "./motion.ts";
import { gearOf } from "./names.ts";
import { checkGroundClearance } from "./ground-clearance.ts";
import { checkHardStops } from "./hard-stop.ts";
import { checkPiecePaths, pathReport } from "./piece-path.ts";
import { checkPieces } from "./pieces.ts";
import { checkLookalikes } from "./lookalikes.ts";
import { checkStrength, strengthReport } from "./strength.ts";
import { checkSymmetry } from "./symmetry.ts";
import { checkShaftEnds } from "./uneven-shaft.ts";
import { Power, powerReport } from "./power.ts";
import { type RatioOptions, ratiosFor } from "./ratio.ts";
import { checkRopes, checkRunFit, checkTensioners, checkWrap } from "./runs.ts";
import { checkShafts, shaftsInBearings } from "./shaft-slide.ts";
import { MM_IN } from "./shapes.ts";
import { checkSlideOverlap } from "./slide-overlap.ts";
import { amountsAlong } from "./sequences.ts";
import { inMesh, spinsOf } from "./spins.ts";
import { checkUnusedTravel } from "./unused-travel.ts";
import { Stages } from "./stage.ts";
import { checkToolAccess } from "./tool-access.ts";
import { isOnlyTurned } from "./turned.ts";
import {
    besideAxis,
    isBearing,
    length,
    near,
    PARALLEL,
    type World,
    worldOf,
    worldsIn,
    isSame
} from "./world.ts";

/** How far off its hole's or nut's axis a screw can be and still go in, in millimeters. */
const ON_AXIS = 0.3;
/** A hole this much wider than its screw lets the parts shift. A #10 screw's free fit is 1.06. */
const LOOSE_HOLE = 1.2;
/** A hole this much wider than a screw isn't that screw's: it goes through the opening. */
const NOT_ITS_HOLE = 2.5;
/** Tighter than a light press, or looser than a slip fit, across, in millimeters. */
const BEARING_TIGHT = 0.05;
const BEARING_LOOSE = 0.15;
/** How far gears can be from their ideal spacing, in millimeters. FRC adds up to 0.003 in. */
const GEAR_SPACING = 0.12;
const LB = 453.59237;
/** How far apart two axes can be and still be one, in millimeters. */
const SAME_AXIS = 0.5;
/** How far a robot can be from its origin, in millimeters: 1/16 in. */
const OFF_CENTER = 1.6;
/** The least between a bearing's hole and a screw's beside it, in millimeters: 0.03 in, as in Robot bearing retention. */
const BESIDE_BEARING = 0.76;
/** The least between a motor's screw and the edge, in millimeters: 1/16 in. The plate ends where the motor does, and is clamped to it. */
const BESIDE_MOTOR = 1.5875;
/** Less than this, an overlap is only a loose drawing, in millimeters. */
const BACKWARDS = 0.6;
/** Gears are drawn with no backlash, so meshing teeth may go this far into each other, in millimeters. */
const TOOTH_CLASH = 0.3;
/** 1/32 in: less of a difference in a plate's edge isn't seen. */
const UNEVEN = 0.8;

/** Every pair a check has settled, so it isn't an overlap as well. */
class Pairs {
    private readonly found = new Set<string>();

    add(a: World, b: World): void {
        this.found.add(pairKey(a, b));
    }

    has(a: World, b: World): boolean {
        return this.found.has(pairKey(a, b));
    }
}

function pairKey({ part: a }: World, { part: b }: World): string {
    return JSON.stringify([a.id, b.id].sort());
}

export function check(whole: Assembly): Report {
    const assembly = withoutPieces(whole);
    const { file, parts, poses } = assembly;
    const scripts = scriptsFor(assembly);
    const stages = new Stages(assembly);
    const findings = findingsWithout(scripts.without);
    checkImported(assembly, findings);
    const worlds = parts.map((part, i) =>
        worldOf(part, assembly.placed("start")[i])
    );
    const settled = new Pairs();
    const { joints, fastened, alone } = checkFasteners(
        worlds,
        file.units,
        settled,
        findings
    );
    const turning = shaftsInBearings(worlds);
    checkHeld(assembly, worlds, joints, turning, findings);
    checkAlone(assembly, worlds, alone, findings);
    checkBearings(worlds, file.units, settled, findings);
    checkRollers(worlds, file.units, findings);
    checkShafts(worlds, fastened, fixed(assembly), findings);
    checkCrushBlocks(worlds, fastened, findings);
    checkCollars(worlds, findings);
    checkNutSides(assembly, worlds, fastened, findings);
    checkTapped(worlds, fastened, findings);
    checkStripThreads(fastened, file.units, findings);
    checkToolAccess(assembly, worlds, fastened, findings);
    checkParts(assembly, worlds, findings);
    checkCorners(assembly, findings);
    checkRuns(assembly, findings);
    checkRunFit(assembly, findings);
    checkRopes(assembly, findings);
    checkWrap(assembly, findings);
    checkTensioners(assembly, worlds, findings);
    checkEnergyChains(assembly, findings);
    const power = new Power(assembly, worlds, fixed(assembly));
    checkArms(assembly, worlds, joints, power, findings);
    checkJackshafts(assembly, worlds, power, findings);
    checkOverhang(worlds, turning, file.units, findings);
    checkSupport(worlds, turning, power, findings);
    checkScrewOverhang(fastened, file.units, findings);
    checkBushings(worlds, turning, power, findings);
    checkStrength(assembly, worlds, power, turning, findings);
    checkElectronics(assembly, worlds, joints, findings);
    checkWireRoom(assembly, worlds, findings);
    checkCables(assembly, findings);
    const outside = checkOutside(assembly, worlds, fastened, findings);
    checkStartingConfiguration(assembly, worlds, findings);
    const stageSlides = checkSlideOverlap(assembly, findings);
    checkUnusedTravel(assembly, worlds, stageSlides, findings);
    checkGroundClearance(assembly, worlds, findings);
    checkBatteryAccess(assembly, worlds, findings);
    if (assembly.stage !== "block") {
        checkHardStops(assembly, worlds, stageSlides, findings);
    }
    checkMechanisms(assembly, findings);
    checkShop(assembly, findings);
    checkTubes(assembly, findings);
    checkWindows(assembly, findings);
    checkTubeEnds(worlds, fastened, fixed(assembly), findings);
    checkPlugs(worlds, fastened, fixed(assembly), findings);
    checkPlateSizes(assembly, findings);
    checkPlateDips(assembly, findings);
    checkSmallPockets(assembly, findings);
    checkTubeLengths(assembly, worlds, findings);
    checkPlateJoins(assembly, findings);
    checkPrints(assembly, fixed(assembly), findings);
    checkMotors(assembly, worlds, findings);
    checkPlateTubes(assembly, worlds, findings);
    checkPrintedGearboxes(worlds, findings);
    checkPockets(assembly, findings);
    checkSymmetry(assembly, worlds, file.units, findings);
    checkShaftEnds(worlds, file.units, findings);
    checkLookalikes(assembly, file.units, findings);
    checkPocketed(worlds, findings);
    checkStandoffs(fastened, turning, findings);
    settleOthers(assembly, worlds, turning, settled);
    settleCables(worlds, settled, findings);
    checkOverlaps(assembly, worlds, settled, findings);
    const housings = housingsIn(assembly);
    checkFloating(
        assembly,
        worlds.filter(({ part }) => !isCable(part) && !housings.has(part.id)),
        findings
    );
    checkPieces(whole, assembly, worlds, findings);
    checkPiecePaths(whole, findings);
    checkStage(assembly, stages, findings);
    if (assembly.stage === "block") checkOnTheWay(whole, findings);
    const sizeMm = checkSizes(assembly, findings);
    const { massGrams, massUnknown } = checkMass(assembly, findings);
    const scripted = runScripts(scripts, assembly, {
        assembly,
        worlds,
        fastened,
        turning,
        outside,
        welds: fixed(assembly),
        power
    });
    const answered = accept(whole, [
        ...findings,
        ...scripts.findings,
        ...scripted
    ]);
    const kept = gathered(
        whole,
        answered.kept.filter(
            (finding) => !stages.isWaiting(finding, scripts.inBlocks)
        )
    );
    const accepted = gathered(whole, answered.accepted);
    const said = new Set([...kept, ...accepted].map(({ check }) => check));
    const rank = { error: 0, warning: 1, consideration: 2 };
    const subject = (finding: Finding) => guideOf(finding) ?? finding.check;
    return {
        findings: kept
            .filter(({ severity }) => severity !== "consideration")
            .sort((a, b) => rank[a.severity] - rank[b.severity])
            .map(tidy),
        // What's about one subject together
        guidance: kept
            .filter(({ severity }) => severity === "consideration")
            .sort((a, b) => subject(a).localeCompare(subject(b)))
            .map(tidy),
        accepted: accepted.map(tidy),
        off: scripts.off,
        blockCad: stages.report,
        guides: Object.fromEntries(
            [...scripts.guides].filter(([check]) =>
                said.has(check as CheckName)
            )
        ),
        joints,
        parts: parts.filter((part) => !isLaterPiece(part)).length,
        massGrams: rounded(massGrams),
        massUnknown,
        mockups: [
            ...new Set(parts.filter(isMockup).map(({ entry }) => entry.id))
        ],
        sizeMm: Object.fromEntries(
            poses.map((pose, i) => [pose, sizeMm[i].map(rounded) as Vec3])
        )
    };
}

/** What's worked out about an assembly before anything is looked for. */
export function knownOf(whole: Assembly): Known {
    const assembly = withoutPieces(whole);
    const worlds = assembly.parts.map((part, i) =>
        worldOf(part, assembly.placed("start")[i])
    );
    const { units } = assembly.file;
    const { fastened } = checkFasteners(worlds, units, new Pairs(), []);
    const welds = fixed(assembly);
    return {
        assembly,
        worlds,
        fastened,
        turning: shaftsInBearings(worlds),
        outside: checkOutside(assembly, worlds, fastened, []),
        welds,
        power: new Power(assembly, worlds, welds)
    };
}

/** What's said of an import before anyone has cleaned it up, when every part would be loose and take minutes to check. */
export function uncheckedReport(whole: Assembly): Report {
    const assembly = withoutPieces(whole);
    const { file, parts, poses } = assembly;
    const findings: Finding[] = [
        {
            check: "imported",
            severity: "warning",
            parts: [],
            message: `${file.name} was imported, and hasn't been checked yet.`
        }
    ];
    const sizeMm = checkSizes(assembly, []);
    const { massGrams, massUnknown } = checkMass(assembly, []);
    return {
        findings,
        guidance: [],
        accepted: [],
        joints: [],
        parts: parts.length,
        massGrams: rounded(massGrams),
        massUnknown,
        mockups: [],
        sizeMm: Object.fromEntries(
            poses.map((pose, i) => [pose, sizeMm[i].map(rounded) as Vec3])
        )
    };
}

/** Settles what's meant to touch: runs and what they're around, energy chains, and shafts that turn in their bearings. */
function settleOthers(
    assembly: Assembly,
    worlds: readonly World[],
    turning: readonly [World, World][],
    settled: Pairs
): void {
    for (const { id, around, run } of assembly.runs) {
        // All of a rope's pieces
        const own = worlds.filter(({ part }) => part.id === id);
        const { folder } = own[0].part.entry;
        for (const world of worlds) {
            const isOn =
                around.some(({ part }) => part === world.part) ||
                [run.tensioner, ...(run.fixedTo ?? [])].some(
                    (each) =>
                        each !== undefined &&
                        isPartOf(world.part, folder + each)
                );
            if (!isOn) continue;
            own.forEach((each) => settled.add(each, world));
            // The coil is drawn with some of its strip, in one place
            if (run.type !== "spring") continue;
            const [coil] = worlds.filter(({ part }) => part === around[0].part);
            settled.add(coil, world);
        }
    }
    settleLinks(worlds, settled);
    // Its race turns to meet a hex shaft's flats, so only its size matters
    for (const [bearing, shaft] of turning) {
        const { origin, z } = axisOf(bearing);
        // Only one on its own Z can be turned to match
        if (axisOf(bearing) !== bearing.at) {
            settled.add(bearing, shaft);
            continue;
        }
        const turned = worldOf(bearing.part, frame(origin, z, shaft.at.x));
        if (overlap(turned.placed, shaft.placed) === undefined) {
            settled.add(bearing, shaft);
        }
    }
}

/** Two or more parts that meet on the way. */
interface Hit {
    parts: string[];
    /** The pose it's on the way from. */
    from: string;
    pose: string;
    /** How far along it is when they first do. */
    atPercent: number;
    atMm?: Vec3;
}

/** One pose to go to from another: a step of a sequence, or from the start for a pose that none goes to. */
interface Way {
    from: string;
    to: string;
    amountsAt: (share: number) => Record<string, number>;
}

/** How many places between two poses to look for what's hit on the way. */
const ON_THE_WAY = 8;

/**
 * What hits something on the way to each pose, with everything that moves going there at once, but for a continuous
 * elevator's stages. What it hits at either end is for `check`.
 */
export function sweep(whole: Assembly): {
    looked: string;
    hits: { way: string; pairs: Omit<Hit, "from" | "pose">[] }[];
    about: string;
} {
    const ways = waysIn(whole);
    return {
        looked: `At ${ON_THE_WAY - 1} places on each of ${ways.length} ways from one pose to another`,
        hits: [
            ...Map.groupBy(
                hitsOnTheWay(whole),
                ({ from, pose }) => `${from} to ${pose}`
            )
        ].map(([way, some]) => ({
            way,
            pairs: some.map(({ parts, atPercent, atMm }) => ({
                parts,
                atPercent,
                atMm
            }))
        })),
        about: "Everything is taken to move at once, at an even speed, but for a continuous elevator's stages, which go up from the inside out. Where something hits, the robot has to move one part before another, so tell whoever writes its code, or change the design. A sequence says which poses it goes through. Something thin can still be missed between two places."
    };
}

/** What a sequence's game piece goes through, by step. */
export function paths(whole: Assembly) {
    if (!whole.sequences.some(({ piece }) => piece)) {
        throw new PartsError(
            "No sequence in this file takes a game piece along. Add one under sequences, with a piece"
        );
    }
    return {
        sequences: pathReport(whole),
        about: "A squeeze is how far a wheel's edge goes into the piece, and less than 0 is how far it misses by. Real ones change as the robot flexes, so try it with the real piece."
    };
}

/** Each step of its sequences once, then from the start to each pose that no sequence goes to. */
function waysIn(whole: Assembly): Way[] {
    const { poses, file, sequences } = whole;
    const lifts = liftsOf(whole.motion, whole.places);
    const ways = new Map<string, Way>();
    for (const sequence of sequences) {
        sequence.steps.slice(1).forEach(({ pose, holds }, i) => {
            const from = sequence.steps[i].pose;
            if (from === pose) return;
            ways.set(JSON.stringify([from, pose, holds]), {
                from,
                to: pose,
                amountsAt: (share) =>
                    amountsAlong(whole, sequence, i + 1, share)
            });
        });
    }
    const reached = new Set([...ways.values()].map(({ to }) => to));
    const others = poses.filter(
        (pose) => pose !== "start" && !reached.has(pose)
    );
    return [
        ...ways.values(),
        ...others.map((to) => ({
            from: "start",
            to,
            amountsAt: (share: number) =>
                amountsBetween({}, movedIn(file, to), share, lifts)
        }))
    ];
}

/** What `sweep` finds, for block CAD, where how things get past each other is still to be settled. */
function checkOnTheWay(whole: Assembly, findings: Finding[]): void {
    // Once for each two mechanisms, since one that hits another hits many of its parts
    const told = new Set<string>();
    for (const { parts, from, pose, atMm } of hitsOnTheWay(whole)) {
        const names = apart(parts);
        const key = JSON.stringify([from, pose, [...names].sort()]);
        if (told.has(key)) continue;
        told.add(key);
        findings.push({
            check: "on-the-way",
            severity: "consideration",
            parts,
            message: `${listed(names)} hit on the way ${from === "start" ? "" : `from ${from} `}to ${pose}.`,
            fix: "Consider which has to move first, or how to make room.",
            atMm
        });
    }
}

/** The outermost assemblies that some parts aren't all in, or the parts themselves. */
function apart(ids: readonly string[]): string[] {
    const paths = ids.map((id) => id.split("/"));
    const [first] = paths;
    const shared = first.findIndex((name, i) =>
        paths.some((path) => path[i] !== name)
    );
    return paths.map((path) => path.slice(0, shared + 1).join("/"));
}

/** What's still marked as block CAD with nothing left to design. */
function checkStage(
    { file, parts }: Assembly,
    stages: Stages,
    findings: Finding[]
): void {
    if (file.stage !== "block" || !parts.length) return;
    const isLeft = parts.some(
        (part) => isMockup(part) && stages.of(part.id) === "block"
    );
    if (isLeft) return;
    findings.push({
        check: "stage",
        severity: "warning",
        parts: [],
        message: `${file.name} is marked as block CAD, but has no blocks left.`,
        fix: "Its detailed checks wait until that's changed.",
        inFile: 'Ask the person, then take out "stage": "block"'
    });
}

function hitsOnTheWay(whole: Assembly): Hit[] {
    const between = new Map(
        waysIn(whole).flatMap((way) =>
            Array.from({ length: ON_THE_WAY - 1 }, (_, i) => {
                const share = (i + 1) / ON_THE_WAY;
                const name = `${Math.round(share * 100)}% of the way from ${way.from} to ${way.to}`;
                return [name, { way, share }] as const;
            })
        )
    );
    const frames = new Map(
        [...between].map(([name, { way, share }]) => [
            name,
            whole.movedTo(way.amountsAt(share)) ?? whole.placed(way.to)
        ])
    );
    const along: Assembly = {
        ...whole,
        poses: [...whole.poses, ...between.keys()],
        placed: (pose) => frames.get(pose) ?? whole.placed(pose),
        isLeftOut: (part, pose) => {
            const { way } = between.get(pose) ?? {};
            return way
                ? whole.isLeftOut(part, way.to) ||
                      whole.isLeftOut(part, way.from)
                : whole.isLeftOut(part, pose);
        }
    };
    const assembly = withoutPieces(along);
    const worlds = assembly.parts.map((part, i) =>
        worldOf(part, assembly.placed("start")[i])
    );
    const settled = new Pairs();
    const ignored: Finding[] = [];
    const { units } = whole.file;
    checkFasteners(worlds, units, settled, ignored);
    checkBearings(worlds, units, settled, ignored);
    settleOthers(assembly, worlds, shaftsInBearings(worlds), settled);
    const findings: Finding[] = [];
    checkOverlaps(assembly, worlds, settled, findings);
    checkPieces(along, assembly, worlds, findings);
    const { kept } = accept(whole, findings);
    return kept.flatMap(({ parts, pose, atMm }) => {
        const at = pose === undefined ? undefined : between.get(pose);
        return at
            ? [
                  {
                      parts,
                      from: at.way.from,
                      pose: at.way.to,
                      atPercent: Math.round(at.share * 100),
                      atMm: atMm && (atMm.map(rounded) as Vec3)
                  }
              ]
            : [];
    });
}

/** How fast what moves goes at each gear ratio, and what sold gears would make a good one. */
export function ratios(
    whole: Assembly,
    library: PartLibrary,
    only: string | undefined,
    options: RatioOptions
) {
    const assembly = withoutPieces(whole);
    const worlds = worldsAtStart(assembly);
    const power = new Power(assembly, worlds, fixed(assembly));
    return ratiosFor(assembly, library, power, only, options);
}

function worldsAtStart(assembly: Assembly): World[] {
    const at = assembly.placed("start");
    return assembly.parts.map((part, i) => worldOf(part, at[i]));
}

/** How everything that moves or rolls in an assembly is driven, and what that adds up to. */
export function drives(whole: Assembly) {
    const assembly = withoutPieces(whole);
    const worlds = worldsAtStart(assembly);
    const power = new Power(assembly, worlds, fixed(assembly));
    return {
        ...powerReport(assembly, worlds, power),
        strength: strengthReport(
            assembly,
            worlds,
            power,
            shaftsInBearings(worlds)
        )
    };
}

/** A list that never takes what these checks find, so the checks that go by what's in it don't see it either. */
function findingsWithout(checks: ReadonlySet<string>): Finding[] {
    const findings: Finding[] = [];
    findings.push = (...found) =>
        Array.prototype.push.apply(
            findings,
            found.filter(({ check }) => !checks.has(check))
        );
    return findings;
}

function guideOf({ check, guide }: Finding): Finding["guide"] {
    return guide ?? (isOurs(check) ? guideFor(check) : undefined);
}

/** An energy chain's links go into each other as they bend, and its ends into what they're on. */
function settleLinks(worlds: readonly World[], settled: Pairs): void {
    const chains = Map.groupBy(
        worlds.filter(({ part }) => isLink(part)),
        ({ part }) => (part as LinkPart).chain
    );
    for (const [{ from, to }, links] of chains) {
        links.forEach((one, i) =>
            links.slice(i + 1).forEach((other) => settled.add(one, other))
        );
        for (const world of worlds) {
            if (isPartOf(world.part, from)) settled.add(links[0], world);
            if (isPartOf(world.part, to)) settled.add(links.at(-1)!, world);
        }
    }
}

/** A wire meets what it's on at its ends and ties, and lies against other wires as it crosses them. */
function settleCables(
    worlds: readonly World[],
    settled: Pairs,
    findings: Finding[]
): void {
    for (const one of worlds.filter(({ part }) => isCable(part))) {
        const { from, to, through, line } = (one.part as CablePart).cable;
        for (const world of worlds) {
            if (world === one) continue;
            const isEnd =
                isCable(world.part) ||
                [from, to].some((id) => isPartOf(world.part, id));
            const isTied = through.some((id) => isPartOf(world.part, id));
            if (!isEnd && !isTied) continue;
            settled.add(one, world);
            // A wire bends over the edge of what it's tied to, but mustn't pass through it
            const inside =
                isTied && !isEnd
                    ? alongLine(line).find((point) =>
                          holds(world.placed, point)
                      )
                    : undefined;
            if (!inside) continue;
            findings.push({
                check: "overlap",
                severity: "error",
                parts: [one.part.id, world.part.id],
                message: `${labelOf(one.part.id)} runs through ${labelOf(world.part.id)}.`,
                fix: "Move its path or its ties so that it goes around, or through a hole.",
                atMm: inside
            });
        }
    }
}

/** Points along a line no more than a millimeter apart, so that it can't step over a thin plate. */
function alongLine(line: readonly Vec3[]): Vec3[] {
    return line.flatMap((point, i) => {
        if (!i) return [point];
        const from = line[i - 1];
        const steps = Math.max(
            1,
            Math.ceil(Math.hypot(...point.map((each, k) => each - from[k])))
        );
        return Array.from(
            { length: steps },
            (_, step) =>
                point.map(
                    (each, k) =>
                        from[k] + ((each - from[k]) * (step + 1)) / steps
                ) as Vec3
        );
    });
}

function rounded(value: number): number {
    return Number(value.toFixed(2)) + 0;
}

function tidy<Each extends Finding>(finding: Each): Each {
    const { atMm } = finding;
    const guide = guideOf(finding);
    const article =
        finding.article ??
        (isOurs(finding.check) ? articleFor(finding.check) : undefined);
    return {
        ...finding,
        ...(atMm && { atMm: atMm.map(rounded) }),
        ...(guide && { guide }),
        ...(article && { article })
    };
}

interface Reached {
    world: World;
    hole: Round;
    offset: number;
    /** How deep along the screw it starts and ends. */
    from: number;
    to: number;
}

/** What each screw and rivet goes through and holds, and what's wrong with its holes. */
function checkFasteners(
    worlds: readonly World[],
    units: Units,
    settled: Pairs,
    findings: Finding[]
): {
    joints: Joint[];
    fastened: Fastened[];
    alone: Pick<Fastened, "screw" | "nuts" | "held">[];
} {
    const fastened: Fastened[] = [];
    const alone: Pick<Fastened, "screw" | "nuts" | "held">[] = [];
    const mm = (value: number) => length(value, units);
    const joined = new Map<string, Joint>();
    const usedNuts = new Set<World>();
    const nuts = worlds.filter(({ part }) => part.model.fastener === "nut");
    for (const screw of worlds) {
        const { fastener, thread, geometry } = screw.part.model;
        if (fastener !== "screw" && fastener !== "rivet") continue;
        const axis = scale(screw.at.z, -1);
        const origin = screw.at.origin;
        const id = screw.part.id;
        const depthOfTip = -geometry.bounds[0][2];
        const shanks = screw.shanks.flatMap((round) => {
            const beside = besideAxis(round, origin, axis);
            // A head is above its seat
            return beside && beside.from > -0.1 && beside.offset < 0.01
                ? [{ ...beside, radius: round.radius }]
                : [];
        });
        if (!shanks.length) continue;
        const shank = shanks.reduce((a, b) => (b.to > a.to ? b : a));
        const major = shank.radius * 2;
        const report = (
            check: CheckId,
            severity: Finding["severity"],
            others: World[],
            message: string,
            fix?: string,
            changes?: Change[]
        ) =>
            findings.push({
                check,
                severity,
                parts: [id, ...others.map(({ part }) => part.id)],
                message: `${labelOf(id)} ${message}`,
                fix,
                changes,
                atMm: origin
            });

        const reached: Reached[] = [];
        for (const world of worlds) {
            const { model } = world.part;
            // A block's holes are real where it has them
            const isBlock = model.isStandIn && model.part !== undefined;
            if (
                world === screw ||
                (model.isStandIn && !isBlock) ||
                model.fastener === "nut" ||
                model.fastener === "screw" ||
                !near(screw, world)
            ) {
                continue;
            }
            for (const hole of world.holes) {
                const beside = besideAxis(hole, origin, axis);
                if (beside === undefined) continue;
                const { offset, from, to } = beside;
                const isIn =
                    offset < (isBlock ? ON_AXIS : hole.radius + shank.radius) &&
                    Math.min(to, depthOfTip) - Math.max(from, 0) > 0.1;
                if (isIn && hole.radius < shank.radius * NOT_ITS_HOLE) {
                    reached.push({ world, hole, offset, from, to });
                }
            }
        }

        const held = new Set<World>();
        const ownNuts: World[] = [];
        const shortIn: Fastened["shortIn"] = [];
        let isCaught = fastener === "rivet";
        for (const { world, hole, offset, from, to } of reached) {
            const { part } = world;
            const across = hole.radius * 2;
            // The part of it that's in this hole, wider at a shoulder
            const widest = Math.max(
                0,
                ...shanks
                    .filter(
                        (each) => each.to > from + 0.1 && each.from < to - 0.1
                    )
                    .map((each) => each.radius * 2)
            );
            const room = across - widest;
            const isSleeved = reached.some(
                (each) =>
                    each.world !== world &&
                    each.hole.radius * 2 <= widest * LOOSE_HOLE &&
                    each.from < from + 0.1 &&
                    each.to > to - 0.1 &&
                    holds(
                        each.world.placed,
                        add(
                            add(origin, scale(axis, (from + to) / 2)),
                            scale(frame(origin, axis).x, hole.radius * 0.9)
                        )
                    )
            );
            // The tube's own holes place the screw, so a print in it is better too loose than printed again
            const isCrushBlock =
                categoryOf(part) === "print" &&
                reached.some(
                    (each) =>
                        isTube(each.world.part) &&
                        each.hole.radius * 2 <= widest * LOOSE_HOLE &&
                        spanIn(each.world, world) !== undefined
                );
            // The chamfer or counterbore at a threaded hole's end isn't threaded
            const isMouth = world.holes.some((other) => {
                const beside = besideAxis(other, origin, axis);
                return (
                    beside !== undefined &&
                    Math.abs(beside.offset - offset) < ON_AXIS &&
                    other.radius < hole.radius - 0.05 &&
                    other.radius * 2 >= major * THREADED[0] &&
                    (Math.abs(beside.from - to) < 0.1 ||
                        Math.abs(beside.to - from) < 0.1)
                );
            });
            const tap = part.model.taps.find(({ at }) => {
                const spot = within(world.at, at);
                const away = sub(spot.origin, origin);
                const depth = dot(away, axis);
                return (
                    !isMouth &&
                    // Another in line with it may not be threaded
                    depth > from - 0.1 &&
                    depth < to + 0.1 &&
                    Math.abs(dot(spot.z, axis)) > PARALLEL &&
                    norm(sub(away, scale(axis, depth))) < offset + 0.05
                );
            });
            const isThreaded =
                fastener === "screw" &&
                offset < ON_AXIS &&
                (tap !== undefined ||
                    (across >= major * THREADED[0] &&
                        across <= major * THREADED[1]));
            if (!part.model.fastener) held.add(world);
            if (isThreaded) {
                settled.add(screw, world);
                if (tap && thread && tap.thread !== thread) {
                    report(
                        "thread",
                        "error",
                        [world],
                        `is ${thread}, but ${labelOf(part.id)} is tapped ${tap.thread}.`
                    );
                    continue;
                }
                isCaught = true;
                const engaged = Math.min(to, depthOfTip) - Math.max(from, 0);
                if (engaged < major * 0.95) {
                    report(
                        "screw-length",
                        "warning",
                        [world],
                        `is only ${mm(engaged)} into the threads in ${labelOf(part.id)}.`,
                        `Use one that goes ${mm(major)} deep or more.`,
                        [longer(screw.part, major - engaged)]
                    );
                } else if (isNutStrip(world) && depthOfTip < to) {
                    const isBlocked = [0.5, 1].some((part) =>
                        worlds.some(
                            (each) =>
                                each !== world &&
                                each !== screw &&
                                near(world, each) &&
                                holds(
                                    each.placed,
                                    add(
                                        origin,
                                        scale(
                                            axis,
                                            depthOfTip +
                                                (to - depthOfTip) * part
                                        )
                                    )
                                )
                        )
                    );
                    if (!isBlocked) {
                        shortIn.push({
                            strip: world,
                            engaged,
                            depth: to - from
                        });
                    }
                }
                continue;
            }
            if (room < -0.02) {
                settled.add(screw, world);
                report(
                    "hole-size",
                    "error",
                    [world],
                    `is too big for its hole in ${labelOf(part.id)}.`,
                    `Make the hole larger than ${mm(widest)}. It's ${mm(across)}.`,
                    resized(world, origin, clearanceFor(widest))
                );
            } else if (offset > room / 2 + 0.05) {
                settled.add(screw, world);
                report(
                    "hole-size",
                    "error",
                    [world],
                    `misses its hole in ${labelOf(part.id)}.`,
                    `Move it ${mm(offset)}, to the center of the hole.`
                );
            } else if (
                across > widest * LOOSE_HOLE &&
                !isSleeved &&
                !isOnBearings(part) &&
                part.model.fastener === undefined &&
                part.model.part === undefined &&
                !isCrushBlock
            ) {
                report(
                    "hole-size",
                    "warning",
                    [world],
                    `is loose in its hole in ${labelOf(part.id)}.`,
                    `Make the hole closer to ${mm(widest)}. It's ${mm(across)}.`,
                    resized(world, origin, clearanceFor(widest))
                );
            }
        }

        for (const nut of nuts) {
            const away = sub(nut.at.origin, origin);
            const depth = dot(away, axis);
            const offset = norm(sub(away, scale(axis, depth)));
            const along = dot(nut.at.z, axis);
            if (offset > ON_AXIS || Math.abs(along) < PARALLEL) continue;
            const ends = nut.part.model.geometry.bounds.map(
                (corner) => depth + corner[2] * Math.sign(along)
            );
            const [start, end] = [Math.min(...ends), Math.max(...ends)];
            // Further along than any screw it could be meant for
            if (start < -0.5 || start > depthOfTip + major * 2) continue;
            usedNuts.add(nut);
            ownNuts.push(nut);
            settled.add(screw, nut);
            isCaught = true;
            const nutThread = nut.part.model.thread;
            if (thread && nutThread && nutThread !== thread) {
                report(
                    "thread",
                    "error",
                    [nut],
                    `is ${thread}, but ${labelOf(nut.part.id)} is ${nutThread}.`
                );
            } else if (depthOfTip < end - 0.05) {
                report(
                    "screw-length",
                    "error",
                    [nut],
                    `is too short to reach through ${labelOf(nut.part.id)}.`,
                    `Use one ${mm(end - depthOfTip)} longer or more.`,
                    [longer(screw.part, end - depthOfTip)]
                );
            } else if (depthOfTip > end + Math.max(major * 2, 6)) {
                report(
                    "screw-length",
                    "warning",
                    [nut],
                    `sticks out ${mm(depthOfTip - end)} past ${labelOf(nut.part.id)}.`,
                    "Use a shorter one.",
                    [longer(screw.part, end - depthOfTip)]
                );
            }
        }

        // Into a solid stand-in, whose real holes aren't modeled
        for (const world of worlds) {
            const { model } = world.part;
            // One with holes for this screw is only held in those
            const hasHoles = world.holes.some(({ radius }) => {
                const across = (radius * 2) / major;
                return across >= THREADED[0] && across <= THREADED[1];
            });
            if (!model.isStandIn || hasHoles || !near(screw, world)) continue;
            const isInside = [0.25, 0.5, 0.75, 0.98].some((part) =>
                holds(world.placed, add(origin, scale(axis, depthOfTip * part)))
            );
            if (!isInside) continue;
            settled.add(screw, world);
            held.add(world);
            isCaught = true;
        }

        if (screw.part.unfit) {
            report(
                "screw-length",
                "error",
                [],
                "has no length that fits.",
                screw.part.unfit
            );
        } else if (!isCaught) {
            report(
                "screw-hold",
                "error",
                [],
                reached.length
                    ? "has nothing to thread into."
                    : "goes through nothing.",
                reached.length
                    ? "Add a nut, or tap the last hole it goes through."
                    : undefined
            );
        }
        if (fastener === "screw") {
            fastened.push({
                screw,
                nuts: ownNuts,
                held: [...held],
                tip: depthOfTip,
                radius: shank.radius,
                shortIn: ownNuts.length ? [] : shortIn
            });
        }
        if (isCaught && held.size === 1) {
            alone.push({ screw, nuts: ownNuts, held: [...held] });
        }
        const between = [...held].map(({ part }) => part.id).sort();
        between.forEach((a, i) => {
            for (const b of between.slice(i + 1)) {
                const key = JSON.stringify([a, b]);
                const joint = joined.get(key) ?? {
                    between: [a, b],
                    fasteners: 0
                };
                joint.fasteners++;
                joined.set(key, joint);
            }
        });
    }
    for (const nut of nuts) {
        if (usedNuts.has(nut)) continue;
        findings.push({
            check: "loose-nut",
            severity: "warning",
            parts: [nut.part.id],
            message: `${labelOf(nut.part.id)} isn't on a screw.`,
            atMm: nut.at.origin
        });
    }
    return { joints: [...joined.values()], fastened, alone };
}

/** The parts each is fixed to, as the file says. */
export function fixed(assembly: Assembly): [string, string][] {
    return assembly.parts.flatMap(({ id, entry }) =>
        (entry.entry.fixedTo ?? [])
            .flatMap((other) => partsOf(assembly, entry.folder + other))
            .map((other): [string, string] => [id, other])
    );
}

/** The parts of an entry: its copies, or all that's in an assembly. */
function partsOf(assembly: Assembly, entry: string): string[] {
    return assembly.parts
        .filter((part) => isPartOf(part, entry))
        .map(({ id }) => id);
}

function isPartOf({ entry }: Part, id: string): boolean {
    return entry.id === id || entry.id.startsWith(`${id}/`);
}

/** Parts joined to each other, but to nothing else. */
function checkGroups(
    assembly: Assembly,
    joined: readonly (readonly string[])[],
    isStructure: (id: string) => boolean,
    findings: Finding[]
): void {
    const { parts, assemblies, file } = assembly;
    const groupOf = new Map(parts.map(({ id }) => [id, new Set([id])]));
    const join = (ids: readonly string[]) => {
        const [first, ...others] = ids.map((id) => groupOf.get(id)!);
        for (const other of others) {
            if (other === first) continue;
            for (const id of other) {
                first.add(id);
                groupOf.set(id, first);
            }
        }
    };
    joined.forEach(join);
    for (const { id, entry } of parts) {
        // A bearing or shaft sits in what it's on, but a plate only touches it
        if (isStructure(id)) continue;
        for (const on of [entry.entry.on ?? []].flat()) {
            const [name] = on.split(/[.#]/);
            const [other] = partsOf(assembly, entry.folder + name);
            if (other) join([id, other]);
        }
    }
    for (const { id, folder, entry } of assemblies) {
        const [inside] = partsOf(assembly, id);
        for (const other of entry.fixedTo ?? []) {
            const [outside] = partsOf(assembly, folder + other);
            if (inside && outside) join([inside, outside]);
        }
    }

    const groups = [...new Set(groupOf.values())]
        .filter((group) => group.size > 1 && [...group].some(isStructure))
        .sort((a, b) => b.size - a.size);
    const [frame] = file.limits?.frame ?? [];
    const base =
        groups.find((group) =>
            parts.some((part) => isPartOf(part, frame) && group.has(part.id))
        ) ?? groups[0];
    for (const group of groups) {
        if (group === base) continue;
        const whole = assemblies.find(({ id }) => {
            const inside = partsOf(assembly, id);
            return (
                inside.length === group.size &&
                inside.every((each) => group.has(each))
            );
        });
        const names = whole
            ? [whole.id]
            : parts
                  .map(({ id }) => id)
                  .filter((id) => group.has(id) && isStructure(id));
        findings.push({
            check: "loose-part",
            severity: "warning",
            parts: names,
            message: `Nothing holds ${listed(names)} to the rest.`,
            inFile: "Fasten it, or list what it's welded or glued to in fixedTo"
        });
    }
}

/** The connectors that routed wires end in, which nothing but their wires holds. */
function housingsIn({ parts }: Pick<Assembly, "parts">) {
    return new Set(parts.filter(isCable).map(({ cable }) => cable.housing?.id));
}

/** That everything on a robot is in one of its mechanisms. */
function checkMechanisms({ file, parts }: Assembly, findings: Finding[]): void {
    if (file.kind !== "robot") return;
    const connectors = housingsIn({ parts });
    const own = parts.filter(
        (part) =>
            !part.entry.folder &&
            !connectors.has(part.id) &&
            !isMockup(part) &&
            !isLaterPiece(part) &&
            !isCable(part)
    );
    if (!own.length) return;
    findings.push({
        check: "no-mechanism",
        severity: "consideration",
        parts: own.map(({ id }) => id),
        message:
            own.length > 1
                ? `${own.length} parts aren't in a mechanism.`
                : `${labelOf(own[0].id)} isn't in a mechanism.`,
        fix: "Put each with what it's part of, such as the drivetrain, intake or arm.",
        inFile: "Move it to that mechanism's assembly file"
    });
}

/** The library's parts that are often held some other way: electronics on tape, and plugs by a check of their own. */
const HELD_OTHERWISE = /^(electronics|sensors|tubePlugs)\//;

/** The team's own parts, held by nothing, or by one screw they can turn on, and bought ones with no screws in them. */
function checkHeld(
    assembly: Assembly,
    worlds: readonly World[],
    joints: readonly Joint[],
    turning: readonly [World, World][],
    findings: Finding[]
): void {
    const welds = fixed(assembly);
    const byId = new Map(assembly.parts.map((part) => [part.id, part]));
    const isStructure = (id: string) => {
        const part = byId.get(id)!;
        const { entry: made } = part.entry;
        const isShaft = "shape" in made && made.shape === "shaft";
        const isRun = "around" in made || "links" in made || "wire" in made;
        return (
            !part.model.part &&
            !actsOf(part.entry) &&
            !isShaft &&
            !isRun &&
            !isMockup(part)
        );
    };
    const isOnShaft = heldByShafts(worlds);
    if (assembly.parts.length > 1) {
        for (const { id, model } of assembly.parts) {
            const isBought =
                model.part &&
                !model.fastener &&
                !HELD_OTHERWISE.test(model.part);
            if (!isStructure(id) && !isBought) continue;
            const isHeld =
                joints.some(({ between }) => between.includes(id)) ||
                welds.some((pair) => pair.includes(id));
            if (isHeld) continue;
            const world = worlds.find(({ part }) => part.id === id)!;
            if (isBought) {
                const on = emptyHoles(world, worlds);
                if (!on || isOnShaft(world)) continue;
                findings.push({
                    check: "loose-part",
                    severity: "warning",
                    parts: [id],
                    message: `Nothing holds ${labelOf(id)}. Its holes line up with ${labelOf(on.part.id)}'s, but there are no screws in them.`,
                    inFile: "Fasten it, or list what it's welded or glued to in fixedTo"
                });
                continue;
            }
            if (isOnShaft(world)) continue;
            const off = missedHoles(world, worlds);
            findings.push({
                check: "loose-part",
                severity: "warning",
                parts: [id],
                message: `Nothing holds ${labelOf(id)}.${off ? ` Its holes are ${length(off.by, assembly.file.units)} off ${labelOf(off.from.part.id)}'s.` : ""}`,
                inFile: "Fasten it, or list what it's welded or glued to in fixedTo"
            });
        }
    }
    checkGroups(
        assembly,
        [
            ...joints.map(({ between }) => between),
            ...welds,
            ...turning.map((pair) => pair.map(({ part }) => part.id))
        ],
        isStructure,
        findings
    );
    const links = new Map<string, number>();
    for (const { between, fasteners } of joints) {
        for (const id of between) {
            links.set(id, (links.get(id) ?? 0) + fasteners);
        }
    }
    for (const { between, fasteners } of joints) {
        const [a, b] = between;
        if (fasteners > 1 || !isStructure(a) || !isStructure(b)) continue;
        const isWelded = welds.some(
            (pair) => pair.includes(a) && pair.includes(b)
        );
        // One held elsewhere as well can't turn on this screw
        const isHeldElsewhere = Math.min(links.get(a)!, links.get(b)!) > 1;
        if (isWelded || isHeldElsewhere) continue;
        findings.push({
            check: "single-screw",
            severity: "warning",
            parts: [a, b],
            message: `${labelOf(a)} can turn on the one screw holding it to ${labelOf(b)}.`,
            fix: "Add a second screw."
        });
    }
}

function checkBearings(
    worlds: readonly World[],
    units: Units,
    settled: Pairs,
    findings: Finding[]
): void {
    const fits: Finding[] = [];
    for (const bearing of worlds) {
        if (!isBearing(bearing.part)) continue;
        const { origin, z } = axisOf(bearing);
        const { id } = bearing.part;
        for (const world of worlds) {
            const { part } = world;
            if (part.model.part || part.model.isStandIn) continue;
            if (!near(bearing, world)) continue;
            for (const hole of world.holes) {
                const place = besideAxis(hole, origin, z);
                if (place === undefined || place.offset > hole.radius) continue;
                const inside = bearing.shanks.flatMap((round) => {
                    const beside = besideAxis(round, origin, z)!;
                    const shared =
                        Math.min(beside.to, place.to) -
                        Math.max(beside.from, place.from);
                    return beside && shared > 0.1 ? [round.radius * 2] : [];
                });
                if (!inside.length) continue;
                const across = Math.max(...inside);
                const room = hole.radius * 2 - across;
                // A shaft's own hole, or one the bearing only passes over
                if (room < -across / 4 || room > across / 4) continue;
                const holeIn = `its hole in ${labelOf(part.id)}`;
                const fix = `Make the hole ${length(across, units)}. It's ${length(hole.radius * 2, units)}.`;
                const finding: Pick<Finding, "check" | "parts" | "atMm"> = {
                    check: "bearing-fit",
                    parts: [id, part.id],
                    atMm: origin
                };
                if (room < -BEARING_TIGHT) {
                    settled.add(bearing, world);
                    fits.push({
                        ...finding,
                        severity: "error",
                        message: `${labelOf(id)} is too big for ${holeIn}.`,
                        fix
                    });
                } else if (room > BEARING_LOOSE) {
                    fits.push({
                        ...finding,
                        severity: "warning",
                        message: `${labelOf(id)} is loose in ${holeIn}.`,
                        fix
                    });
                }
            }
        }
    }
    const byFit = Map.groupBy(fits, ({ severity, fix }) => severity + fix);
    for (const same of byFit.values()) {
        if (same.length < MANY_ALIKE) {
            findings.push(...same);
            continue;
        }
        const [first] = same;
        const ids = [...new Set(same.map(({ parts: [id] }) => id))];
        const isTight = first.severity === "error";
        findings.push({
            ...first,
            parts: ids,
            message: `${ids.length} bearings are ${isTight ? "too big for" : "loose in"} their holes.`,
            fix: first
                .fix!.replace("the hole", "each hole")
                .replace("It's", "They're")
        });
    }
}

/** This many of one bearing in one size of hole is one thing to change. */
const MANY_ALIKE = 5;

/** What's wrong with a part wherever it is. */
function checkParts(
    { file, parts }: Assembly,
    worlds: readonly World[],
    findings: Finding[]
): void {
    const { units } = file;
    const seen = new Set<string>();
    for (const { entry, model, unfit } of parts) {
        if (seen.has(entry.id)) continue;
        seen.add(entry.id);
        if (unfit && model.fastener !== "screw") {
            findings.push({
                check: "sold-length",
                severity: "warning",
                parts: [entry.id],
                message: `${labelOf(entry.id)} isn't sold as long as its room.`,
                fix: `${unfit} Move what's at its ends, or fill the rest with washers or shims.`
            });
        }
        if (model.partNumber?.includes("(Discontinued)")) {
            findings.push({
                check: "discontinued",
                severity: "warning",
                parts: [entry.id],
                message: `${labelOf(entry.id)} is discontinued.`,
                inFile: `It's ${model.vendor ?? ""} ${model.partNumber.replace(" (Discontinued)", "")}`
            });
        }
        if (model.defaulted?.length) {
            const chose = model.defaulted.map(
                (input) => `${input}=${model.choices![input]}`
            );
            findings.push({
                check: "defaults",
                severity: "warning",
                parts: [entry.id],
                message: `${labelOf(entry.id)} has options nobody chose.`,
                inFile: `Add these to its choices if they're right: ${chose.join(" ")}`
            });
        }
        checkEdges(entry, motorScrewsIn(entry, worlds), units, findings);
    }
}

/** Another CAD program's assembly, until someone has gone through it. */
function checkImported({ file }: Assembly, findings: Finding[]): void {
    if (!file.imported) return;
    findings.push({
        check: "imported",
        severity: "warning",
        parts: [],
        message: `${file.name} was imported, and still needs cleaning up.`,
        fix: "Swap its parts for the library's, and name what's left.",
        inFile: "`assembly swaps` lists what to swap. Then take out `imported`"
    });
}

/** Each hole of a plate, in its own units. */
function isRoller({ entry: { entry }, model }: Part): boolean {
    if (model.part) return model.part === "wheels/wheel";
    return "shape" in entry && entry.shape === "cylinder";
}

/** Plates whose edge isn't as far from a roller's hole all the way around its end. */
function checkRollers(
    worlds: readonly World[],
    units: Units,
    findings: Finding[]
): void {
    const rollers = worlds.filter(({ part }) => isRoller(part));
    for (const { part, at: frame } of worlds) {
        const { entry, units: own } = part.entry;
        if (!("shape" in entry) || entry.shape !== "plate") continue;
        const mm = MM_IN[own];
        for (const { name, at, radius } of holesOf(entry)) {
            const start = pointFrom(frame, [at[0] * mm, at[1] * mm, 0]);
            const end = add(start, scale(frame.z, entry.thickness * mm));
            const round: Round = { radius: radius * mm, start, end };
            const roller = rollers.find((each) => {
                const place = besideAxis(round, each.at.origin, each.at.z);
                return place !== undefined && place.offset < SAME_AXIS;
            });
            if (roller === undefined) continue;
            // Further than the hole is wide, it's the rest of the plate, not its end
            const walls = edgesAround(at, outlineOf(entry).outline)
                .map((away) => (away - radius) * mm)
                .filter((wall) => wall > 0 && wall <= radius * mm * 2);
            const [least, most] = [Math.min(...walls), Math.max(...walls)];
            if (walls.length < 2 || least > radius * mm) continue;
            if (most - least <= Math.max(UNEVEN, least / 10)) continue;
            findings.push({
                check: "uneven-edge",
                severity: "warning",
                parts: [part.id, roller.part.id],
                message: `${labelOf(part.id)} has uneven material around ${labelOf(roller.part.id)}.`,
                fix: `Leave the same on every side. It's ${length(least, units)} on one and ${length(most, units)} on another.`,
                inFile: `Its hole ${name}`,
                atMm: start
            });
        }
    }
}

/** How far each edge that faces a point squarely, with no other between, is from it. */
function edgesAround(from: Point, outline: readonly Point[]): number[] {
    const edges = outline.map((a, i): [Point, Point] => [
        a,
        outline[(i + 1) % outline.length]
    ]);
    return edges.flatMap(([a, b], i) => {
        const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
        const t =
            ((from[0] - a[0]) * dx + (from[1] - a[1]) * dy) /
            (dx * dx + dy * dy);
        if (!(t >= 0 && t <= 1)) return [];
        const foot: Point = [a[0] + dx * t, a[1] + dy * t];
        const isHidden = edges.some(
            ([c, d], k) => k !== i && crosses(from, foot, c, d)
        );
        return isHidden
            ? []
            : [Math.hypot(foot[0] - from[0], foot[1] - from[1])];
    });
}

/** Whether two segments cross, not counting where they only touch. */
function crosses(a: Point, b: Point, c: Point, d: Point): boolean {
    const side = (p: Point, q: Point, r: Point) =>
        (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
    const parts = [
        side(a, b, c) * side(a, b, d),
        side(c, d, a) * side(c, d, b)
    ];
    return parts.every((each) => each < -1e-9);
}

/** Holes too near a plate's edge or each other to be strong. */
function checkEdges(
    { id, entry, units: own }: Part["entry"],
    motorScrews: ReadonlySet<string>,
    units: Units,
    findings: Finding[]
): void {
    if (!("shape" in entry) || entry.shape !== "plate") return;
    const mm = MM_IN[own];
    const { outline, windows } = outlineOf(entry);
    const loops = [
        outline,
        ...windows,
        ...(entry.cutouts ?? []).map((each) => each.outline)
    ];
    const holes = holesOf(entry);
    holes.forEach((hole, i) => {
        const toEdge = Math.min(
            ...loops.flatMap((loop) =>
                loop.map((from, k) =>
                    toSegment(hole.at, from, loop[(k + 1) % loop.length])
                )
            )
        );
        const enough = Math.min(hole.radius * mm, 4) / mm;
        const others = holes.flatMap((other, k) => {
            if (k === i) return [];
            const apart = Math.hypot(
                other.at[0] - hole.at[0],
                other.at[1] - hole.at[1]
            );
            const [small, big] = [hole.radius, other.radius].sort(
                (a, b) => a - b
            );
            // A screw whose head holds a bearing in has to be right beside it
            const isBeside = small * 3 < big;
            return [
                {
                    wall: apart - small - big,
                    enough: isBeside ? BESIDE_BEARING / mm : enough
                }
            ];
        });
        const isOnMotor = motorScrews.has(hole.name);
        const beside = isOnMotor ? Math.min(enough, BESIDE_MOTOR / mm) : enough;
        const walls = [
            { wall: toEdge - hole.radius, enough: beside },
            ...others
        ];
        const worst = walls.reduce((a, b) =>
            b.wall - b.enough < a.wall - a.enough ? b : a
        );
        const { wall, enough: least } = worst;
        if (wall > least - 1e-6) return;
        const what = worst === walls[0] ? "its edge" : "another hole";
        findings.push({
            check: "hole-edge",
            severity: wall < 0 ? "error" : "warning",
            parts: [id],
            message:
                wall < 0
                    ? `${labelOf(id)} has a hole that runs into ${what}.`
                    : `${labelOf(id)} has a hole too close to ${what}.`,
            fix:
                wall < 0
                    ? undefined
                    : `Leave ${length(least * mm, units)} or more between them. There's ${length(wall * mm, units)}.`,
            inFile: `Its hole ${hole.name}`
        });
    });
}

function toSegment([x, y]: Point, [ax, ay]: Point, [bx, by]: Point): number {
    const [dx, dy] = [bx - ax, by - ay];
    const t = ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy);
    const near = Math.max(0, Math.min(1, t));
    return Math.hypot(x - ax - dx * near, y - ay - dy * near);
}

/** Whether its bearings turn on a screw, so that its own hole is clear of the screw. */
function isOnBearings({ entry: { entry } }: Part): boolean {
    return "seats" in entry && entry.seats !== undefined;
}

/** Whether one is the end of the other's cable, drawn apart from it. */
function isOneCable(...pair: [Part, Part]): boolean {
    const runs = pair.map(({ entry: { entry } }) =>
        "around" in entry && (entry.type === "cable" || entry.ends)
            ? entry
            : undefined
    );
    return runs.every(Boolean) && runs.some((run) => run?.ends);
}

/** Whether two parts mesh, so their teeth overlapping means nothing, and what's wrong with how far apart they are. */
function meshing(
    a: World,
    b: World,
    units: Units
): { finding?: Finding } | undefined {
    const [one, other] = [gearOf(a.part), gearOf(b.part)];
    if (one && other) {
        const [from, to] = [axisOf(a), axisOf(b)];
        const away = sub(to.origin, from.origin);
        if (Math.abs(dot(from.z, to.z)) < PARALLEL) return undefined;
        const apart = norm(sub(away, scale(from.z, dot(away, from.z))));
        // Two on one shaft
        if (apart < 1) return undefined;
        const parts = [a.part.id, b.part.id];
        if (one.pitch !== other.pitch) {
            return {
                finding: {
                    check: "gear-spacing",
                    severity: "error",
                    parts,
                    message: `${listed(parts)} have different pitches.`,
                    fix: `One is ${one.pitch} DP and the other ${other.pitch} DP.`
                }
            };
        }
        if (one.helix !== -other.helix) {
            return {
                finding: {
                    check: "gear-spacing",
                    severity: "error",
                    parts,
                    message: `${listed(parts)} have teeth that don't line up.`,
                    fix: `Give one the opposite helix of the other. They're ${one.helix} and ${other.helix} degrees.`
                }
            };
        }
        const ideal = ((one.spaced + other.spaced) / (2 * one.pitch)) * 25.4;
        const off = apart - ideal;
        if (Math.abs(off) <= GEAR_SPACING) return {};
        // Twice as far as their teeth reach, they were never meant to
        if (off > (4 / one.pitch) * 25.4) return {};
        return {
            finding: {
                check: "gear-spacing",
                severity: "error",
                parts,
                message: `${listed(parts)} are too ${off < 0 ? "close together" : "far apart"} to mesh.`,
                fix: `Space their centers ${length(ideal, units)} apart. They're ${length(apart, units)} apart.`
            }
        };
    }
    const kinds = [a, b].map(({ part }) => part.model.part ?? "");
    const isBelt = (kind: string) => /belts\//i.test(kind);
    const isPulley = (kind: string) => /pulleys?\//i.test(kind);
    const isDriven = kinds.some(isBelt) && kinds.some(isPulley);
    return isDriven ? {} : undefined;
}

function checkOverlaps(
    assembly: Assembly,
    start: readonly World[],
    settled: Pairs,
    findings: Finding[]
): void {
    const { file, poses } = assembly;
    const welded = new Set(
        fixed(assembly).map((pair) => JSON.stringify(pair.sort()))
    );
    const reported = new Set<string>();
    let spins: ReturnType<typeof spinsOf>["spins"] | undefined;
    /** Where two gears' teeth run into each other, as the viewer draws them. */
    const clashOf = (a: World, b: World) => {
        spins ??= spinsOf(assembly).spins;
        const [one, other] = [a, b].map(({ part, at, placed }) => ({
            ...placed,
            at: inMesh(at, spins!.get(part))
        }));
        const at = overlap(one, other);
        return at && depthOf(one, other) > TOOTH_CLASH ? at : undefined;
    };
    for (const pose of poses) {
        const frames = assembly.placed(pose);
        const worlds = worldsIn(assembly, start, pose);
        const stale = chainsMovedAlong(assembly, frames);
        for (let i = 0; i < worlds.length; i++) {
            for (let k = i + 1; k < worlds.length; k++) {
                const [a, b] = [worlds[i], worlds[k]];
                if (!near(a, b) || settled.has(a, b)) continue;
                if (isOneCable(a.part, b.part)) continue;
                if (stale.has(a.part) || stale.has(b.part)) continue;
                const key = pairKey(a, b);
                if (welded.has(key) || reported.has(key)) continue;
                if (pose !== "start") {
                    if (isStill(start, frames, i, k)) continue;
                    // Its inner race turns with the shaft, but isn't modeled apart
                    if (isBearing(a.part) && isTurning(start, frames, i, k)) {
                        continue;
                    }
                    if (isBearing(b.part) && isTurning(start, frames, k, i)) {
                        continue;
                    }
                }
                const mesh = meshing(a, b, file.units);
                if (mesh) {
                    if (mesh.finding) {
                        reported.add(key);
                        findings.push(mesh.finding);
                        continue;
                    }
                    // They keep their ratio, so they mesh in every pose if they do in one
                    const isMeshing = pose === "start" && gearOf(a.part);
                    const clash = isMeshing ? clashOf(a, b) : undefined;
                    if (!clash) continue;
                    reported.add(key);
                    const parts = [a.part.id, b.part.id];
                    findings.push({
                        check: "overlap",
                        severity: "error",
                        parts,
                        message: `The teeth of ${listed(parts)} run into each other.`,
                        fix: "Fix each gear to its shaft, and check that no loop of gears keeps them from lining up.",
                        atMm: clash
                    });
                    continue;
                }
                const at = overlap(a.placed, b.placed);
                if (at === undefined) continue;
                reported.add(key);
                if (isOnlyTurned(a, b)) continue;
                const names = [a, b].map(({ part }) =>
                    isLink(part) ? part.entry.id : part.id
                );
                // Once for all of an energy chain's links
                const both = JSON.stringify([...names].sort());
                if (names.some((name, n) => name !== [a, b][n].part.id)) {
                    if (reported.has(both)) continue;
                    reported.add(both);
                }
                const change = changeTo(a.part) ?? changeTo(b.part);
                const deep = depthOf(a.placed, b.placed);
                const depth = length(deep, file.units);
                const by = depth.startsWith("0 ") ? "" : ` by ${depth}`;
                const backwards =
                    deep > BACKWARDS
                        ? [a, b].find((each) => clearsTurnedOver(each, worlds))
                        : undefined;
                const fix = change
                    ? `Check that "${change}" makes the room.`
                    : backwards &&
                      `${labelOf(backwards.part.id)} may be on backwards. Turned over, it clears everything.`;
                findings.push({
                    check: "overlap",
                    severity: change ? "consideration" : "error",
                    parts: names,
                    message: `${listed(names)} overlap${by}${pose === "start" ? "" : ` in ${pose}`}.`,
                    ...(fix && { fix }),
                    atMm: at,
                    byMm: Math.round(deep * 100) / 100,
                    ...(pose === "start" ? {} : { pose })
                });
            }
        }
    }
}

/** Chains whose ends, at a clamp or tab, have moved along them: they're only drawn with their gaps where those start. */
function chainsMovedAlong(
    assembly: Assembly,
    now: readonly Frame[]
): Set<Part> {
    const { parts, runs, placed } = assembly;
    const start = placed("start");
    const from = (frames: readonly Frame[], run: number, end: number) =>
        pointFrom(inverse(frames[run]), frames[end].origin);
    return new Set(
        runs.filter((run) => {
            const own = parts.indexOf(run);
            const ends = (run.run.breaks ?? [])
                .flat()
                .flatMap((end) =>
                    partsOf(assembly, run.entry.folder + end.split(".")[0])
                )
                .map((id) => parts.findIndex((part) => part.id === id));
            return ends.some((end) => {
                const [then, later] = [
                    from(start, own, end),
                    from(now, own, end)
                ];
                return norm(sub(then, later)) > SAME_PLACE;
            });
        })
    );
}

/** How far an end is from where it was and still in the same place, in millimeters. */
const SAME_PLACE = 0.1;

/** What the team does to a bought part whose shape is as it's sold, before that. */
function changeTo(part: Part): string | undefined {
    return "shape" in part.entry.entry ? undefined : modificationOf(part);
}

/** Whether all that's changed between a bearing and another part is a turn around the bearing's axis. */
function isTurning(
    start: readonly World[],
    now: readonly Frame[],
    bearing: number,
    other: number
): boolean {
    const seen = (at: Frame, from: Frame) => {
        const own = within(inverse(from), at);
        return [...own.origin, ...own.z];
    };
    const before = seen(start[bearing].at, start[other].at);
    return seen(now[bearing], now[other]).every(
        (value, i) => Math.abs(value - before[i]) < 1e-6
    );
}

/** Whether two parts are as they were to each other at the start, moved together or not at all. */
function isStill(
    start: readonly World[],
    now: readonly Frame[],
    i: number,
    k: number
): boolean {
    const seen = (from: Frame, to: Frame) => {
        const away = sub(to.origin, from.origin);
        return [
            ...[from.x, from.y, from.z].map((axis) => dot(away, axis)),
            ...[from.x, from.y, from.z].flatMap((axis) => [
                dot(to.x, axis) * 100,
                dot(to.z, axis) * 100
            ])
        ];
    };
    const before = seen(start[i].at, start[k].at);
    return seen(now[i], now[k]).every(
        (value, at) => Math.abs(value - before[at]) < 1e-6
    );
}

function checkSizes(assembly: Assembly, findings: Finding[]): Vec3[] {
    const { file, parts, poses, placed: placedIn } = assembly;
    const { limits = {}, units } = file;
    const startingPose = startingPoseOf(file);
    const mm = MM_IN[units];
    const say = (value: number) => length(value, units);
    const atStart = placedIn("start");
    const start = parts.map(({ model }, i) =>
        spanAt(model.geometry.mesh, atStart[i])
    );
    const boxesIn = (pose: string) =>
        placedIn(pose).map((at, i) =>
            isSame(at, atStart[i])
                ? start[i]
                : spanAt(parts[i].model.geometry.mesh, at)
        );
    const footprintOf = (i: number, pose: string) =>
        footprintAt(parts[i].model.geometry.mesh, placedIn(pose)[i]);
    const over = (is: number, most: number) =>
        `It's ${say(is)}, and the most allowed is ${say(most)}.`;
    const add = (
        check: CheckId,
        message: string,
        fix: string,
        pose: string,
        blamed: string[] = []
    ) =>
        findings.push({
            check,
            severity: "error",
            parts: blamed,
            message,
            fix,
            ...(pose === "start" ? {} : { pose })
        });
    if (!parts.length) return poses.map(() => [0, 0, 0]);
    const unknown = limits.frame?.filter(
        (name) =>
            !parts.some(({ id, entry }) => name === id || name === entry.id)
    );
    if (unknown?.length) {
        findings.push({
            check: "size",
            severity: "error",
            parts: [],
            message: "The frame perimeter names a part that isn't there.",
            inFile: `limits.frame has ${unknown.join(", ")}`
        });
    }
    const hull = frameOutline(assembly);
    /** No part is further past the frame than its box is. */
    const boxPast = ([[x0, y0], [x1, y1]]: [Vec3, Vec3]) =>
        Math.max(
            ...[x0, x1].flatMap((x) =>
                [y0, y1].map((y) => outsideBy(hull, [x, y]))
            )
        );
    const [floor] = spanOf(start.flat(), 2);
    checkOrigin(file, hull, floor, findings);
    const around = perimeter(hull);
    if (limits.perimeter && around > limits.perimeter * mm + 0.05) {
        add(
            "size",
            "The frame perimeter is too long.",
            over(around, limits.perimeter * mm),
            "start"
        );
    }
    return poses.map((pose) => {
        const boxes = pose === "start" ? start : boxesIn(pose);
        const where = pose === "start" ? "" : ` in ${pose}`;
        const tops = boxes.map(([, most]) => most[2]);
        const height = Math.max(...tops) - floor;
        const tallest = parts[tops.indexOf(Math.max(...tops))].id;
        const all = boxes.flat();
        const size = [0, 1, 2].map((axis) => {
            const values = spanOf(all, axis);
            return values[1] - values[0];
        }) as Vec3;
        const highest =
            pose === startingPose
                ? Math.min(
                      limits.startHeight ?? Infinity,
                      limits.height ?? Infinity
                  )
                : (limits.height ?? Infinity);
        if (height > highest * mm + 0.05) {
            add(
                "size",
                `${labelOf(tallest)} is too high${where}.`,
                over(height, highest * mm),
                pose,
                [tallest]
            );
        }
        if (pose === startingPose && limits.startSize) {
            const [x, y, z] = limits.startSize.map((side) => side * mm);
            const around = footprint(
                [
                    hull,
                    ...boxes.flatMap((box, i) =>
                        boxPast(box) > 0 ? [footprintOf(i, pose)] : []
                    )
                ].flatMap((each) => each.map(([x, y]): Vec3 => [x, y, 0]))
            );
            if (!fits(around, x, y) || size[2] > z + 0.05) {
                add(
                    "size",
                    `${file.name} doesn't fit in its starting size.`,
                    `It's ${size.map(say).join(" x ")}, and the most allowed is ${[x, y, z].map(say).join(" x ")}.`,
                    pose
                );
            }
        }
        if (limits.reach) {
            const most = limits.reach * mm;
            const past = boxes.map((box, i) =>
                boxPast(box) > most + 0.05
                    ? Math.max(
                          ...footprintOf(i, pose).map((point) =>
                              outsideBy(hull, point)
                          )
                      )
                    : 0
            );
            const furthest = Math.max(...past);
            if (furthest > most + 0.05) {
                const id = parts[past.indexOf(furthest)].id;
                add(
                    "reach",
                    `${labelOf(id)} reaches too far past the frame${where}.`,
                    over(furthest, most),
                    pose,
                    [id]
                );
            }
        }
        return size;
    });
}

/** A robot's origin has to be where its drivetrain's is, for one to go in the other: under the middle of its frame. */
function checkOrigin(
    { kind, limits, units }: AssemblyFile,
    frame: readonly Point[],
    floor: number,
    findings: Finding[]
): void {
    if (kind !== "robot" && kind !== "drivetrain") return;
    if (!limits?.frame) return;
    const middle = [0, 1].map((axis) => {
        const values = frame.map((point) => point[axis]);
        return (Math.min(...values) + Math.max(...values)) / 2;
    });
    const off = [...middle, floor];
    if (off.every((value) => Math.abs(value) < OFF_CENTER)) return;
    findings.push({
        check: "origin",
        severity: "warning",
        parts: [],
        message: `The ${kind} isn't centered on the origin.`,
        fix: "Center its frame there, with its wheels on the ground.",
        inFile: `Move it all by ${off.map((value) => length(-value, units).split(" ")[0]).join(", ")}`
    });
}

/** The least and most of an axis, without spreading a million numbers. */
function spanOf(points: readonly Vec3[], axis: number): [number, number] {
    let least = Infinity;
    let most = -Infinity;
    for (const point of points) {
        least = Math.min(least, point[axis]);
        most = Math.max(most, point[axis]);
    }
    return [least, most];
}

function checkMass(
    { file, parts }: Assembly,
    findings: Finding[]
): Pick<Report, "massGrams" | "massUnknown"> {
    const massUnknown = [
        ...new Set(
            parts
                .filter(({ model }) => model.massGrams === undefined)
                .map(({ entry }) => entry.id)
        )
    ];
    const massGrams = parts
        .filter((part) => !isBattery(part))
        .reduce((sum, { model }) => sum + (model.massGrams ?? 0), 0);
    const { massLb, massKg } = file.limits ?? {};
    const most = massKg !== undefined ? massKg * 1000 : massLb && massLb * LB;
    const say = (grams: number) =>
        massKg !== undefined
            ? `${(grams / 1000).toFixed(1)} kg`
            : `${(grams / LB).toFixed(1)} lb`;
    if (most !== undefined && massGrams > most + 0.5) {
        findings.push({
            check: "mass",
            severity: "error",
            parts: [],
            message: `${file.name} is too heavy.`,
            fix: `It weighs ${say(massGrams)}, and the most allowed is ${say(most)}.`
        });
    }
    const unsaid = parts
        .filter(
            (part) =>
                !part.model.massGrams && !isMockup(part) && !isSpringStrip(part)
        )
        .map(({ entry }) => entry.id);
    if (unsaid.length) {
        findings.push({
            check: "mass",
            severity: "warning",
            parts: [...new Set(unsaid)],
            message: `${listed(unsaid)} ${new Set(unsaid).size > 1 ? "have" : "has"} no known weight.`,
            fix: `The total leaves ${new Set(unsaid).size > 1 ? "them" : "it"} out.`,
            inFile: "Give each a material, massLb or massKg"
        });
    }
    return { massGrams, massUnknown };
}
