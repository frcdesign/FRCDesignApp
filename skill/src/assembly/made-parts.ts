import { bumperFolders, gearOf, layersOf } from "./names.ts";
import { categoryOf } from "./category.ts";
import type { Fastened } from "./fastened.ts";
import type { PartEntry, Units } from "./file.ts";
import { footprint, type Point, spanAt } from "./footprint.ts";
import {
    add,
    dot,
    type Frame,
    inverse,
    norm,
    pointFrom,
    scale,
    sub,
    within
} from "./frames.ts";
import type { Assembly, Part } from "./load.ts";
import { holds } from "./overlap.ts";
import {
    areaOf,
    cornersOf,
    flatsAround,
    pocketedAs,
    ribbedOf,
    trussPockets,
    NEARLY_ROUND,
    rounded,
    edgeOf,
    holesOf,
    isInside,
    isWorthCutting,
    KINK,
    joinedArea,
    outlineOf,
    shortJoins
} from "./outline.ts";
import { changeTo } from "./changes.ts";
import { type Change, type Finding, labelOf, listed } from "./report.ts";
import type { Process } from "./settings.ts";
import { MM_IN } from "./shapes.ts";
import {
    byEntry,
    length,
    middleOf,
    near,
    PARALLEL,
    type World
} from "./world.ts";

type Plate = Extract<PartEntry, { shape: "plate" }>;
type TubeWindow = NonNullable<
    Extract<PartEntry, { shape: "tube" }>["windows"]
>[number];

/** How far off a hole's axis still is on it, in millimeters. */
const ON_HOLE = 0.02;

/** How far past its last screw a block in a tube can go before it's longer than it has to be, in millimeters: 1 in. */
const PAST_SCREW = 25.4;
/** How far past a block, or the last screw it's asked to reach, another is worth reaching, in millimeters: 2 in. */
const MORE_BLOCK = 51;
/** How far into a tube a screw is still worth a block's weight, in millimeters: 6 in. Assumed. */
const FARTHEST_SCREW = 153;
/** How far apart to look along a tube for what's in the way of a longer block, in millimeters. */
const CLEAR_STEP = 2.5;
/** How far apart to look along a block for where a slot ends, in millimeters. */
const SLOT_STEP = 1;
/** How near a tube's outside a block comes to have a lip, in millimeters. */
const AT_LIP = 0.05;
/** How far into a tube a block is still easy to put, in millimeters: 1/2 in. Assumed. */
const DEEPEST_BLOCK = 13;
/** How far past a tube's end, or in from what's beside it, to look for something, in millimeters. */
const PAST_END = 0.8;
/** The radius a 1/8 in router bit leaves, in millimeters. */
const BIT_RADIUS = 1.58;
/** Turns smaller than this, in degrees, are a curve drawn as straight lines. */
const SHARP_TURN = 30;
/** A smaller turn is still a corner, and no curve, where a curve would be this far from it, in millimeters: 0.01 in. */
const OFF_CURVE = 0.25;
/** What to round an inside corner to, in millimeters, and the most of each side that can take: 1/4 in. */
const FILLETS = [50.8, 25.4, 12.7, 6.35, 3.175, 1.5875];
const FILLET_BACK = 6.35;
/** How far from a plate its gears can be, in millimeters: 3 in. */
const BESIDE_PLATE = 76;
/** Metal this thick or more is worth pocketing, in millimeters. */
const THICK_PLATE = 4.7;
/** How much of a plate pockets have to take out to be worth it, and how many grams. */
const WORTH_POCKETS = 0.15;
const WORTH_GRAMS = 40;
/** Grams in a cubic millimeter. */
const ALUMINUM = 0.0027;
/** Printed gear teeth finer than this, in teeth for each inch across, break off. */
const PRINTED_PITCH = 10;
/** How many times its corner to try to blend a plate's links with, and how much of its size that can add. */
const BLENDS = [1.5, 2, 3, 4, 6];
const BLEND_ADDS = 0.05;
/** Holes bigger than this, in millimeters, are for a shaft, bearing or motor, which a plate goes around: 1/2 in. */
const ROUND_HOLE = 12.7;
/** Corners to round a plate to, in millimeters: 1/8 in, or as much as a 1/8 in router bit leaves. */
const CORNERS = [3.175, 1.5875];
/** Straight pieces between two curves shorter than this, in millimeters, look like a mistake: 1/4 in. */
const SHORT_JOIN = 6.35;
const PLASTIC = /poly|acetal|delrin|acrylic|nylon|hdpe|pvc|\babs\b/i;
/** How many places around a hole to look for what holds it, and how many ribs wide one with its corners is. */
const AROUND_HOLE = 72;
const ONE_RIB = 2.5;
/** Points of plate narrower than this, in degrees, cut hands. */
const SHARP_POINT = 60;

/** What a plate leaves around a small hole, in millimeters: 1/4 in. */
const HOLE_WALL = 6.35;
/** How many times what its holes need a plate can cover. */
const SPARE = 1.08;
/** What trimming a plate has to take off to be worth it, in square millimeters: 1 sq in. Assumed. */
const WORTH_TRIMMING = 645;
/** A bump on an edge that turns less than this, in degrees, could be straight. */
const BUMP_TURN = 30;
/** How far a bump sticks out to be seen, in millimeters. */
const BUMP = 1;
/** The lengths tube is best cut to, by units: where its holes are the same at both ends. */
const EVEN = { in: 0.5, mm: 8 };
/** What's left off a tube so that it fits between others, in millimeters. */
const CUT_SHORT = 0.6;
/** Half as wide as a strip of plate between two holes has to be, in millimeters: 3/4 in. Assumed. */
const STRIP = 19.05;
/** How many times what joining its holes takes a plate drawn around them can cover. */
const SPREAD = 1.5;
/** How far a plate's edge comes in from straight to be a dip, in millimeters: 1/8 in. */
const DIP = 3.2;
/** A dip that takes out more of a plate than this is there for a reason. */
const SMALL_DIP = 0.1;

const MADE_BY: Record<Process, string> = {
    pocketed: "needs pockets milled part of the way through",
    billet: "has to be milled from billet",
    lathe: "has to be made on a lathe"
};

/** Parts made a way the team hasn't said it can, or that nobody has said how to make. */
export function checkShop(
    { parts, settings }: Assembly,
    findings: Finding[]
): void {
    for (const part of eachEntry(parts)) {
        const { id, entry } = part.entry;
        const category = categoryOf(part);
        const isPocketed =
            category === "pocketed" ||
            (category === "plate" && "step" in entry && hasPockets(part));
        const process = isPocketed ? "pocketed" : category;
        if (
            process === "pocketed" ||
            process === "billet" ||
            process === "lathe"
        ) {
            if (settings.allow.includes(process)) continue;
            findings.push({
                check: "shop",
                severity: "error",
                parts: [id],
                message: `${labelOf(id)} ${MADE_BY[process]}.`,
                fix: "Make it another way, unless your team can do that.",
                inFile: `Only if the person says they can, add "${process}" to allow in frcdesign.json`
            });
        } else if (process === "other") {
            const isUnsaid = !("category" in entry && entry.category);
            findings.push({
                check: "shop",
                severity: isUnsaid ? "warning" : "consideration",
                parts: [id],
                ...(isUnsaid
                    ? {
                          message: `Nothing says how ${labelOf(id)} is made.`,
                          inFile: "Give it a category, or buy if it's bought"
                      }
                    : {
                          message: `${labelOf(id)} may be hard to make.`,
                          fix: "Check that your team can. It isn't cut stock, a plate or a print."
                      })
            });
        }
    }
}

/** Tube with holes of the team's own, which takes longer to make and to change than prepunched. */
export function checkTubes({ parts }: Assembly, findings: Finding[]): void {
    for (const { entry } of eachEntry(parts)) {
        const { entry: made, id } = entry;
        if (!("shape" in made) || made.shape !== "tube") continue;
        if (made.stock || made.buy || made.mockup) continue;
        if (!Object.keys(made.holes ?? {}).length) continue;
        findings.push({
            check: "custom-tube",
            severity: "consideration",
            parts: [id],
            message: `${labelOf(id)} has holes of its own to drill.`,
            fix: "Consider prepunched tube, whose holes fit most parts, or a plate if it's short.",
            inFile: "Give it stock instead of size and wall. parts stock lists them"
        });
    }
}

/** Windows in a tube that cut partway through its holes, leave too little beside one, or have square corners. */
export function checkWindows(
    { parts, file }: Assembly,
    findings: Finding[]
): void {
    for (const part of eachEntry(parts)) {
        const { id, entry: made, units } = part.entry;
        if (!("shape" in made) || made.shape !== "tube") continue;
        const mm = MM_IN[units];
        const rows = rowsIn(part);
        const windows = (made.windows ?? []).map((window, i) => ({
            window,
            name: `window ${i + 1}`,
            walls: wallsBeside(window, rows, mm)
        }));
        const square = windows.filter(
            ({ window: { corner = 0 } }) => corner * mm < BIT_RADIUS
        );
        if (square.length) {
            findings.push({
                check: "sharp-corner",
                severity: "warning",
                parts: [id],
                message: `${labelOf(id)} has unfilleted corners.`,
                inFile: `Give its ${listed(square.map(({ name }) => name))} a corner of 0.0625 in or more`
            });
        }
        const cut = windows.filter(({ walls }) =>
            walls.some(({ wall }) => wall < 0)
        );
        if (cut.length) {
            findings.push({
                check: "sharp-corner",
                severity: "warning",
                parts: [id],
                message: `${labelOf(id)} has a pocket that cuts partway through its holes, which leaves sharp inside corners.`,
                fix: "Open the pocket up past the whole holes, or stop it short of them.",
                inFile: `Its ${listed(cut.map(({ name }) => name))}`
            });
        }
        for (const { name, walls } of windows) {
            const [thin] = walls
                .filter(({ wall, enough }) => wall >= 0 && wall < enough - 0.01)
                .sort((a, b) => a.wall - b.wall);
            if (!thin) continue;
            findings.push({
                check: "hole-edge",
                severity: "warning",
                parts: [id],
                message: `${labelOf(id)} has a hole too close to a pocket.`,
                fix: `Leave ${length(thin.enough, file.units)} or more between them, or open the pocket up past the hole. There's ${length(thin.wall, file.units)}.`,
                inFile: `Its ${name}`
            });
        }
    }
}

/** Each of a tube's holes, on the face it's in, in millimeters. One a window cuts is as big as most of its row. */
function rowsIn({ model }: Part): { at: Frame; radius: number }[] {
    const { holes } = model.geometry;
    return [...model.connectors.values()].flatMap((frames) => {
        const found = frames.map(({ origin, z }) => {
            const there = holes.filter(({ start, end }) =>
                [start, end].every((point) => {
                    const away = sub(point, origin);
                    const across = scale(z, dot(away, z));
                    return norm(sub(away, across)) < ON_HOLE;
                })
            );
            return there.length
                ? Math.max(...there.map(({ radius }) => radius))
                : undefined;
        });
        const radii = found
            .filter((radius) => radius !== undefined)
            .sort((a, b) => a - b);
        const usual = radii[Math.floor(radii.length / 2)];
        return frames.flatMap((at, i) => {
            const radius = found[i] ?? usual;
            return radius ? [{ at, radius }] : [];
        });
    });
}

/** How much is left between a window and each hole it doesn't take in whole, less than 0 where it cuts one. */
function wallsBeside(
    { face, at, size, corner = 0, through }: TubeWindow,
    rows: readonly { at: Frame; radius: number }[],
    mm: number
): { wall: number; enough: number }[] {
    const isUp = face.endsWith("z");
    const sign = face.startsWith("+") ? 1 : -1;
    const spots = (typeof at[0] === "number" ? [at] : at) as Point[];
    const [halfLong, halfAcross] = size.map((side) => (side * mm) / 2);
    const round = Math.min(corner * mm, halfLong, halfAcross);
    return rows.flatMap(({ at: { origin, z }, radius }) => {
        const facing = z[isUp ? 2 : 1] * sign;
        if (through ? Math.abs(facing) < PARALLEL : facing < PARALLEL) {
            return [];
        }
        return spots.flatMap(([x, across]) => {
            const long = Math.abs(origin[0] - x * mm) - halfLong + round;
            const wide =
                Math.abs(origin[isUp ? 1 : 2] - across * mm) -
                halfAcross +
                round;
            const away =
                Math.hypot(Math.max(long, 0), Math.max(wide, 0)) +
                Math.min(Math.max(long, wide), 0) -
                round;
            return away <= ON_HOLE - radius
                ? []
                : [{ wall: away - radius, enough: Math.min(radius, 4) }];
        });
    });
}

/** Tubes that end at something, with nothing in them to screw it to. */
export function checkTubeEnds(
    worlds: readonly World[],
    fastened: readonly Fastened[],
    welds: readonly (readonly string[])[],
    findings: Finding[]
): void {
    /** Plates screwed or riveted to something. */
    const platesOn = (world: World) =>
        fastened
            .filter(({ held }) => held.includes(world))
            .flatMap(({ held }) =>
                held.filter(({ part }) => plateOf(part) !== undefined)
            );
    for (const tube of worlds) {
        const { part, at } = tube;
        const { entry } = part.entry;
        if (!("shape" in entry) || entry.shape !== "tube" || entry.mockup) {
            continue;
        }
        if (welds.some((pair) => pair.includes(part.id))) continue;
        const { bounds } = part.model.geometry;
        const [long, y, z] = bounds[1];
        const wall = part.model.wallMm ?? 0;
        const others = worlds.filter(
            (each) => each !== tube && !each.part.model.fastener
        );
        const holding = (points: Point3[], most: number) =>
            others.find(
                (each) =>
                    near(tube, { box: grown(each.box) }) &&
                    points.filter((point) =>
                        holds(each.placed, pointFrom(at, point))
                    ).length >= most
            );
        const against = [0, long].flatMap((end) => {
            const out = end ? 1 : -1;
            const [sideY, sideZ] = [y - wall / 2, z - wall / 2];
            const past = end + out * 0.5;
            const met = holding(
                [
                    [past, sideY, 0.3],
                    [past, -sideY, 0.3],
                    [past, 0.3, sideZ],
                    [past, 0.3, -sideZ]
                ],
                3
            );
            if (!met) return [];
            const inside = end - out * 4;
            const isFilled = holding(
                [0.35, 0.6, 0.8].flatMap((part): Point3[] => [
                    [inside, y * part, z * part],
                    [inside, -y * part, z * part],
                    [inside, y * part, -z * part],
                    [inside, -y * part, -z * part]
                ]),
                2
            );
            if (isFilled) return [];
            // A plate on each side does as well
            const own = new Set(platesOn(tube));
            const both = new Set(platesOn(met).filter((each) => own.has(each)));
            return both.size > 1 ? [] : [met.part.id];
        });
        if (!against.length) continue;
        findings.push({
            check: "tube-plug",
            severity: "consideration",
            parts: [part.id, ...new Set(against)],
            message: `${labelOf(part.id)} has no plug where it meets ${listed(against)}.`,
            fix: "Consider a tube plug in its end, with screws into it.",
            inFile: "parts assembly plugs lists those that fit, and puts one in"
        });
    }
}

/** Plugs that aren't screwed both to their tube and to what it ends at. */
export function checkPlugs(
    worlds: readonly World[],
    fastened: readonly Fastened[],
    welds: readonly (readonly string[])[],
    findings: Finding[]
): void {
    for (const plug of worlds) {
        const { id, model } = plug.part;
        if (model.part !== "tubePlugs/tubePlug") continue;
        if (welds.some((pair) => pair.includes(id))) continue;
        const middle = pointFrom(plug.at, middleOf(model.geometry.mesh));
        const tube = worlds.find(({ part, at }) => {
            const { entry } = part.entry;
            if (!("shape" in entry) || entry.shape !== "tube") return false;
            const [low, high] = part.model.geometry.bounds;
            return pointFrom(inverse(at), middle).every(
                (value, i) => value > low[i] && value < high[i]
            );
        });
        if (!tube) continue;
        const into = fastened.filter(({ held }) => held.includes(plug));
        const isInTube = into.some(({ held }) => held.includes(tube));
        // Not through the tube, so in by its end
        const isOnOther = into.some(
            ({ held }) => held.length > 1 && !held.includes(tube)
        );
        if (isInTube && isOnOther) continue;
        const own = labelOf(id);
        const rail = labelOf(tube.part.id);
        findings.push({
            check: "loose-plug",
            severity: "warning",
            parts: [id, tube.part.id],
            message: isInTube
                ? `${own} is only screwed to ${rail}.`
                : into.length
                  ? `No screw holds ${rail} to ${own}.`
                  : `${own} has no screws.`,
            fix: isInTube
                ? "Screw what the tube ends at to it. If it ends at nothing, use a short 3D printed block, with screws through it into nuts."
                : "Screw through the tube's side into it."
        });
    }
}

type Point3 = [number, number, number];

function grown([low, high]: World["box"]): World["box"] {
    return [
        low.map((value) => value - 1) as Point3,
        high.map((value) => value + 1) as Point3
    ];
}

/** Plates with far more to them than their holes need. */
export function checkPlateSizes(assembly: Assembly, findings: Finding[]): void {
    const bumpers = bumperFolders(assembly);
    for (const part of eachEntry(assembly.parts)) {
        const { id, entry, units } = part.entry;
        if (!("shape" in entry) || entry.shape !== "plate") continue;
        // Their boards are as long as the robot
        if (bumpers.some((folder) => id.startsWith(folder))) continue;
        if (categoryOf(part) !== "plate") continue;
        const holes = holesOf(entry);
        if (holes.length < 3) continue;
        const mm = MM_IN[units];
        const size = (area: number) =>
            `${Number(area.toPrecision(3))} sq ${units}`;
        if (!Array.isArray(entry.outline)) {
            if (entry.lighten) continue;
            const { outline, windows } = outlineOf(entry);
            const covered = [outline, ...windows].reduce(
                (sum, loop) => sum + areaOf(loop),
                0
            );
            const joining = joinedArea(
                holes.map(({ at, radius }) => ({
                    at,
                    radius: Math.max(
                        STRIP / mm,
                        radius + Math.max(radius / 2, HOLE_WALL / mm)
                    )
                }))
            );
            if (covered < joining * SPREAD) continue;
            findings.push({
                check: "plate-size",
                severity: "consideration",
                parts: [id],
                message: `${labelOf(id)} has a lot of plate between its holes.`,
                fix: `Consider arms from one to the next. It covers ${size(covered)}, and joining them takes about ${size(joining)}.`,
                inFile: "Give its outline links of only the holes next to each other, or bend its long edges in with arcs"
            });
            continue;
        }
        const needed = areaOf(
            footprint(
                holes.flatMap(({ at: [x, y], radius }) => {
                    const reach = radius + Math.max(radius, HOLE_WALL / mm);
                    return around(reach).map(
                        ([dx, dy]): Point3 => [x + dx, y + dy, 0]
                    );
                })
            )
        );
        const own = Math.abs(areaOf(entry.outline));
        if (own < needed * SPARE) continue;
        if ((own - needed) * mm ** 2 < WORTH_TRIMMING) continue;
        findings.push({
            check: "plate-size",
            severity: "consideration",
            parts: [id],
            message: `${labelOf(id)} reaches past its holes further than it needs to.`,
            fix: `Consider trimming its outline to go around them. It covers ${size(own)}, and they need about ${size(needed)}.`,
            inFile: "assembly plate draws it, and says which edges could bend in",
            changes: [
                changeTo(part, ["outline"], { wall: pocketedAs(mm).wall })
            ]
        });
    }
}

/** Printed parts that a hex or spline turns with nothing metal between them, and printed gears with small teeth. */
export function checkPrints(
    { parts }: Assembly,
    pressed: readonly (readonly [string, string])[],
    findings: Finding[]
): void {
    const metal = new Set(
        parts.filter((part) => categoryOf(part) !== "print").map(({ id }) => id)
    );
    for (const part of eachEntry(parts)) {
        const { id, entry } = part.entry;
        if (categoryOf(part) !== "print") continue;
        const pitches = [entry, ...layersOf(entry)].flatMap((each) =>
            "pitch" in each && each.pitch ? [each.pitch] : []
        );
        const pitch = Math.max(...pitches);
        const bore =
            "bore" in entry && typeof entry.bore === "object"
                ? entry.bore.profile
                : part.model.choices?.boreType;
        const isDriven = /^hex|spline/i.test(bore ?? "");
        const hasAdapter = pressed.some(
            ([each, into]) => into === part.id && metal.has(each)
        );
        if (isDriven && !hasAdapter) {
            findings.push({
                check: "print-bore",
                severity: "consideration",
                parts: [id],
                message: `${labelOf(id)} is printed, and its shaft can round out its bore.`,
                fix: "Consider a metal print adapter pressed into it.",
                inFile: "Name an adapter on it, and add a printAdapter that's fixedTo it"
            });
        }
        const isBare = (each: object) =>
            "belt" in each && !("flanges" in each && each.flanges);
        const bare: (string | number)[][] = [
            ...(isBare(entry) ? [[]] : []),
            ...layersOf(entry).flatMap((each, i) =>
                isBare(each) ? [["layers", i]] : []
            )
        ];
        if (bare.length) {
            findings.push({
                check: "print-flange",
                severity: "consideration",
                parts: [id],
                message: `${labelOf(id)} has a printed pulley with no flanges.`,
                fix: "Consider flanges, so its belt can't walk off and wear away.",
                changes: bare.map((at) =>
                    changeTo(part, [...at, "flanges"], "small")
                )
            });
        }
        if (pitch > PRINTED_PITCH) {
            findings.push({
                check: "print-teeth",
                severity: "consideration",
                parts: [id],
                message: `${labelOf(id)} has small teeth for a printed gear.`,
                fix: `Consider ${PRINTED_PITCH} DP or larger teeth. These are ${pitch} DP.`
            });
        }
    }
}

/** Printed plates that hold two gears that mesh, which move apart when it flexes. */
export function checkPrintedGearboxes(
    worlds: readonly World[],
    findings: Finding[]
): void {
    const gears = worlds.flatMap((world) => {
        const gear = gearOf(world.part);
        return gear ? [{ ...gear, world }] : [];
    });
    const printed = worlds.filter(
        ({ part }) => categoryOf(part) === "print" && plateOf(part)
    );
    for (const { part, at } of printed) {
        const { thickness } = plateOf(part)!;
        const mm = MM_IN[part.entry.units];
        const { outline } = edgeOf(plateOf(part)!);
        const held = gears.flatMap(({ world, spaced, pitch }) => {
            const own = within(inverse(at), world.at);
            const [x, y, z] = own.origin;
            const isHeld =
                Math.abs(own.z[2]) > PARALLEL &&
                z > -BESIDE_PLATE &&
                z < thickness * mm + BESIDE_PLATE &&
                isInside(outline, [x / mm, y / mm]);
            return isHeld ? [{ at: [x, y], z, spaced, pitch }] : [];
        });
        const isMeshed = held.some((a, i) =>
            held.slice(i + 1).some((b) => {
                const apart = Math.hypot(a.at[0] - b.at[0], a.at[1] - b.at[1]);
                const ideal = ((a.spaced + b.spaced) / 2 / a.pitch) * MM_IN.in;
                return a.pitch === b.pitch && Math.abs(apart - ideal) < 1;
            })
        );
        if (!isMeshed) continue;
        findings.push({
            check: "print-gearbox",
            severity: "warning",
            parts: [part.id],
            message: `${labelOf(part.id)} is printed, and holds a gearbox together.`,
            fix: "Make it from 1/4 in aluminum. A print flexes under load, and then the gears skip."
        });
    }
}

/** Thick aluminum plates with nothing cut out between their holes. */
export function checkPockets(assembly: Assembly, findings: Finding[]): void {
    for (const part of eachEntry(assembly.parts)) {
        const { id, units } = part.entry;
        const plate = plateOf(part);
        if (!plate || plate.lighten || categoryOf(part) !== "plate") continue;
        const mm = MM_IN[units];
        const isMetal = /alum/i.test(part.model.material ?? "");
        if (!isMetal || plate.thickness * mm < THICK_PLATE) continue;
        // Ribs between fewer make no triangle
        if (holesOf(plate).length < 3) continue;
        // Its outline comes first
        const isMisshapen = findings.some(
            ({ check, parts }) =>
                ["plate-size", "plate-dips"].includes(check) &&
                parts.includes(id)
        );
        if (isMisshapen) continue;
        const { outline, cutouts } = edgeOf(plate);
        const lighten = pocketedAs(mm);
        const whole = Math.abs(areaOf(outline));
        const saved =
            trussPockets(ribbedOf(plate, lighten, cutouts)).reduce(
                (sum, pocket) => sum + Math.abs(areaOf(pocket)),
                0
            ) / whole;
        const grams = whole * saved * plate.thickness * mm ** 3 * ALUMINUM;
        if (saved < WORTH_POCKETS || grams < WORTH_GRAMS) continue;
        findings.push({
            check: "plate-pockets",
            severity: "consideration",
            parts: [id],
            message: `${labelOf(id)} has no pockets.`,
            fix: `Consider ribs from hole to hole, with pockets between. It'd be ${Math.round(saved * 100)}% lighter.`,
            changes: [changeTo(part, ["lighten"], lighten)]
        });
    }
}

/** Pocketed plates that bend too easily, and holes that only one rib holds. */
export function checkPocketed(
    worlds: readonly World[],
    findings: Finding[]
): void {
    const seen = new Set<string>();
    for (const { part, placed, at } of worlds) {
        const { id, units } = part.entry;
        const plate = plateOf(part);
        if (seen.has(id) || !plate?.lighten) continue;
        seen.add(id);
        const { wall, tab = wall, rib, corner = 0 } = plate.lighten;
        if (PLASTIC.test(part.model.material ?? "")) {
            findings.push({
                check: "plate-flimsy",
                severity: "consideration",
                parts: [id],
                message: `${labelOf(id)} is plastic, with pockets.`,
                fix: "Consider leaving them out. They save little in plastic, and it bends far more easily with them.",
                changes: [changeTo(part, ["lighten"], undefined)]
            });
        }
        const mm = MM_IN[units];
        const lone = holesOf(plate).filter(({ at: [x, y], radius }) => {
            const out = radius + tab + corner;
            const isSolid = Array.from({ length: AROUND_HOLE }, (_, i) => {
                const angle = (i * 2 * Math.PI) / AROUND_HOLE;
                // All the way out, since a wall across a pocket doesn't hold it
                return [0.2, 0.6, 1].every((share) => {
                    const from = radius + tab + share * corner;
                    const point: Point3 = [
                        (x + from * Math.cos(angle)) * mm,
                        (y + from * Math.sin(angle)) * mm,
                        (plate.thickness / 2) * mm
                    ];
                    return holds(placed, pointFrom(at, point));
                });
            });
            const starts = isSolid.filter(
                (each, i) => each && !isSolid.at(i - 1)
            ).length;
            const share = isSolid.filter(Boolean).length / AROUND_HOLE;
            const across = 2 * out * Math.sin(Math.PI * Math.min(share, 0.5));
            // As wide as what's around the hole, it's no rib
            const most = Math.min(ONE_RIB * rib, 1.8 * (radius + tab));
            return starts === 1 && across < most;
        });
        if (!lone.length) continue;
        const names = lone.map(({ name }) => name);
        const isMany = lone.length > 1;
        findings.push({
            check: "plate-rib",
            severity: "warning",
            parts: [id],
            message: `Only one rib holds ${isMany ? `each of ${lone.length} holes` : "a hole"} in ${labelOf(id)}.`,
            fix: "Add a rib to it from another side, or leave out a pocket beside it. On one rib, it bends with every load.",
            inFile: `${names.join(", ")}. Give its lighten ribs, such as [["${names[0]}", "another hole"]]`
        });
    }
}

function plateOf({ entry: { entry } }: Part): Plate | undefined {
    return "shape" in entry && entry.shape === "plate" ? entry : undefined;
}

/** Plates whose edges go in and out where they could be straight, but for those with too much to them already. */
export function checkPlateDips(assembly: Assembly, findings: Finding[]): void {
    for (const part of eachEntry(assembly.parts)) {
        const { id, entry, units } = part.entry;
        if (!("shape" in entry) || entry.shape !== "plate") continue;
        if (categoryOf(part) !== "plate" || Array.isArray(entry.outline)) {
            continue;
        }
        // Each of its dips is worth it
        if (entry.outline.tight) continue;
        if (
            findings.some(
                ({ check, parts }) =>
                    check === "plate-size" && parts.includes(id)
            )
        ) {
            continue;
        }
        const { outline } = outlineOf(entry);
        const whole = Math.abs(areaOf(outline));
        const small = dipsOf(outline).filter(
            ({ area, depth }) =>
                depth * MM_IN[units] > DIP && area < whole * SMALL_DIP
        );
        const bumps = bumpsOf(outline).filter(
            (depth) => depth * MM_IN[units] > BUMP
        );
        if (bumps.length && small.length < 2) {
            findings.push({
                check: "plate-dips",
                severity: "consideration",
                parts: [id],
                message: `${labelOf(id)}'s edge dips in at the ends of a side that could be straight.`,
                fix: "Consider one straight side, with a fillet at each end.",
                inFile: "Give what's along that side circles of one size: the holes at its ends the same wall as those between them"
            });
            continue;
        }
        if (small.length < 2) continue;
        const added = small.reduce((sum, { area }) => sum + area, 0) / whole;
        findings.push({
            check: "plate-dips",
            severity: "consideration",
            parts: [id],
            message: `${labelOf(id)}'s edge dips in ${small.length} times.`,
            fix: `Consider straight edges there, but where something's in the way. They'd add ${Math.ceil(added * 100)}% to it.`,
            inFile: "Put the holes on both sides of a dip in one link"
        });
    }
}

/** Where an outline comes in from a string pulled around it. */
function dipsOf(outline: readonly Point[]): { area: number; depth: number }[] {
    const taut = new Set(
        footprint(outline.map(([x, y]): Point3 => [x, y, 0])).map(String)
    );
    const start = outline.findIndex((point) => taut.has(String(point)));
    const around = [...outline.slice(start), ...outline.slice(0, start + 1)];
    const dips: { area: number; depth: number }[] = [];
    let dip = [around[0]];
    for (const point of around.slice(1)) {
        dip.push(point);
        if (!taut.has(String(point))) continue;
        const [[ax, ay], [bx, by]] = [dip[0], point];
        const size = Math.hypot(bx - ax, by - ay);
        const depth = Math.max(
            ...dip.map(
                ([x, y]) =>
                    Math.abs((bx - ax) * (y - ay) - (by - ay) * (x - ax)) / size
            )
        );
        dips.push({ area: Math.abs(areaOf(dip)), depth });
        dip = [point];
    }
    return dips;
}

/** How far out an edge goes where it bulges a little between two fillets. */
function bumpsOf(outline: readonly Point[]): number[] {
    const count = outline.length;
    const turns = outline.map(([x, y], i) => {
        const [ax, ay] = outline[(i + count - 1) % count];
        const [bx, by] = outline[(i + 1) % count];
        const way = Math.atan2(by - y, bx - x) - Math.atan2(y - ay, x - ax);
        return (Math.atan2(Math.sin(way), Math.cos(way)) * 180) / Math.PI;
    });
    const isIn = (i: number) => turns[i % count] < -0.01;
    const start = turns.findIndex((_, i) => isIn(i) && !isIn(i + 1));
    if (start < 0) return [];
    const bumps: number[] = [];
    let side = [start];
    for (let i = start + 1; i <= start + count; i++) {
        side.push(i % count);
        if (!isIn(i)) continue;
        const inner = side.slice(1, -1);
        const turned = inner.reduce((sum, k) => sum + turns[k], 0);
        if (inner.length && turned < BUMP_TURN) {
            const [a, b] = [outline[side[0]], outline[i % count]];
            bumps.push(
                Math.max(...inner.map((k) => awayFrom(outline[k], a, b)))
            );
        }
        side = [i % count];
    }
    return bumps;
}

function awayFrom([x, y]: Point, [ax, ay]: Point, [bx, by]: Point): number {
    const size = Math.hypot(bx - ax, by - ay) || 1;
    return Math.abs((bx - ax) * (y - ay) - (by - ay) * (x - ax)) / size;
}

/** Cutouts too small for a router bit, or to save anything. */
export function checkSmallPockets(
    assembly: Assembly,
    findings: Finding[]
): void {
    for (const part of eachEntry(assembly.parts)) {
        const { id, units } = part.entry;
        const plate = plateOf(part);
        if (!plate || categoryOf(part) !== "plate") continue;
        const bit = BIT_RADIUS / MM_IN[units];
        const small = edgeOf(plate).cutouts.filter(
            ({ outline }) =>
                !isWorthCutting(outline, bit) || narrowest(outline) < 2 * bit
        );
        if (!small.length) continue;
        const isMany = small.length > 1;
        const near = small.map(({ outline: [[x, y]] }) => {
            return `[${+x.toFixed(2)}, ${+y.toFixed(2)}]`;
        });
        findings.push({
            check: "small-pocket",
            severity: "warning",
            parts: [id],
            message: `${labelOf(id)} has ${isMany ? `${small.length} cutouts` : "a cutout"} too small for a 1/8 in router bit.`,
            fix: `Leave ${isMany ? "them" : "it"} out, or make ${isMany ? "them" : "it"} bigger. Cutting one that small takes time and saves nothing.`,
            inFile: `Near ${listed(near)}`
        });
    }
}

/** How wide a shape is at its narrowest, measured across each of its sides. */
function narrowest(outline: readonly Point[]): number {
    return Math.min(
        ...outline.flatMap((a, i) => {
            const b = outline[(i + 1) % outline.length];
            if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 1e-6) return [];
            return [Math.max(...outline.map((point) => awayFrom(point, a, b)))];
        })
    );
}

/** Tubes cut to an odd length, but for those between swerve modules, which the frame's size sets. */
export function checkTubeLengths(
    assembly: Assembly,
    worlds: readonly World[],
    findings: Finding[]
): void {
    const swerves = worlds.filter(({ part }) =>
        /^(blockSwerves|swerves)\//.test(part.model.part ?? "")
    );
    for (const part of eachEntry(assembly.parts)) {
        const { id, entry, units } = part.entry;
        if (!("shape" in entry) || entry.shape !== "tube") continue;
        if (entry.mockup || !entry.stock) continue;
        const step = EVEN[units];
        const even = Math.round(entry.length / step) * step;
        const off = Math.abs(entry.length - even) * MM_IN[units];
        if (off <= CUT_SHORT) continue;
        const own = worlds.filter((world) => world.part.entry.id === id);
        const isInFrame = own.some((world) =>
            swerves.some((swerve) => near(world, swerve))
        );
        if (isInFrame) continue;
        const [less, more] = [Math.floor, Math.ceil].map(
            (round) => +(round(entry.length / step) * step).toFixed(3)
        );
        findings.push({
            check: "tube-length",
            severity: "consideration",
            parts: [id],
            message: `${labelOf(id)} is an odd length, ${entry.length} ${units}.`,
            fix: `Consider ${less} or ${more} ${units}. An even length is easy to measure and cut, and leaves the same holes at both ends.`
        });
    }
}

/** Whether a plate along one of its own axes has a flat face between its top and bottom. */
function hasPockets({ model }: Part): boolean {
    const { bounds, mesh } = model.geometry;
    const sizes = [0, 1, 2].map((axis) => bounds[1][axis] - bounds[0][axis]);
    const axis = sizes.indexOf(Math.min(...sizes));
    const { triangles, normals } = mesh;
    for (let i = 0; i < normals.length; i += 3) {
        if (Math.abs(normals[i + axis]) < PARALLEL) continue;
        const at = triangles[i * 3 + axis];
        if (at > bounds[0][axis] + 0.05 && at < bounds[1][axis] - 0.05) {
            return true;
        }
    }
    return false;
}

/** The biggest usual corner that fits a loop, in the file's units. */
function cornerFor(loop: readonly Point[], units: Units): number | undefined {
    return CORNERS.map((corner) => corner / MM_IN[units]).find((corner) =>
        rounded(loop, corner)
    );
}

function eachEntry(parts: readonly Part[]): Part[] {
    const seen = new Set<string>();
    return parts.filter(({ entry }) => {
        if (seen.has(entry.id)) return false;
        seen.add(entry.id);
        return true;
    });
}

/** Plates with corners a router can't cut, or that are sharp to touch, and points where a notch meets their edge. */
export function checkCorners({ parts }: Assembly, findings: Finding[]): void {
    for (const part of eachEntry(parts)) {
        const { id, entry, units } = part.entry;
        if (!("shape" in entry) || entry.shape !== "plate") continue;
        if (categoryOf(part) !== "plate") continue;
        const loops = [
            {
                name: "outline",
                at: [] as (string | number)[],
                loop: entry.outline as Point[],
                hasEars: false,
                ...(Array.isArray(entry.outline)
                    ? loopOf(
                          { outline: entry.outline, corner: entry.corner },
                          units,
                          false
                      )
                    : { inside: 0, outside: 0, isShallow: false })
            },
            ...(entry.cutouts ?? []).map((cutout, i) => ({
                name: `cutout ${i + 1}`,
                at: ["cutouts", i],
                loop: cutout.outline,
                hasEars: cutout.dogEars !== undefined,
                ...loopOf(cutout, units, true)
            }))
        ].filter(({ inside, outside }) => inside + outside > 0);
        const { outline } = outlineOf(entry);
        const cutsPoint = (entry.cutouts ?? []).findIndex((cutout) =>
            hasPoint(outline, cutout.outline)
        );
        if (cutsPoint >= 0) {
            findings.push({
                check: "sharp-corner",
                severity: "warning",
                parts: [id],
                message: `${labelOf(id)} has a sharp point someone could cut themselves on.`,
                fix: "End it in a short, round nub, or cut it off.",
                inFile: `Where its cutout ${cutsPoint + 1} meets its outline`
            });
        }
        if (!loops.length) continue;
        const names = loops.map(({ name }) => name).join(" and ");
        const isUncut = loops.some(({ inside }) => inside);
        findings.push({
            check: "sharp-corner",
            severity: "warning",
            parts: [id],
            message: `${labelOf(id)} has unfilleted corners.`,
            inFile: loops.every(({ isShallow }) => isShallow)
                ? `Where the edge of its ${names} bends in, which a cutter can't leave sharp. assembly fix rounds only those corners`
                : `Give its ${names} a corner${isUncut ? ", of 0.0625 in or more inside, which is what a 1/8 in router bit leaves. If something square fits in there, give it dogEars instead" : ""}`,
            changes: loops.flatMap(({ name, at, loop, hasEars, ...sharp }) => {
                if (hasEars) return [];
                const isCutout = name !== "outline";
                const corner = sharp.isShallow
                    ? undefined
                    : cornerFor(loop, units);
                if (corner) return [changeTo(part, [...at, "corner"], corner)];
                const filled =
                    sharp.inside && filletedInside(loop, units, isCutout);
                return filled
                    ? [changeTo(part, [...at, "outline"], filled)]
                    : [];
            })
        });
    }
}

/** Plates whose curves don't meet smoothly, or that have corners where something else in the file doesn't say to round them. */
export function checkPlateJoins(assembly: Assembly, findings: Finding[]): void {
    for (const part of eachEntry(assembly.parts)) {
        const { id, entry, units } = part.entry;
        if (!("shape" in entry) || entry.shape !== "plate") continue;
        if (categoryOf(part) !== "plate") continue;
        const edge = edgeOf(entry);
        const isFlagged = findings.some(
            ({ check, parts }) => check === "sharp-corner" && parts[0] === id
        );
        if (!edge.isRound || isFlagged) continue;
        const near = (points: readonly Point[]) =>
            listed(
                points
                    .slice(0, 3)
                    .map((at) => `[${at.map((v) => +v.toFixed(2)).join(", ")}]`)
            );
        const corners = cornersOf(edge);
        const sharp = corners.filter(({ turn }) => Math.abs(turn) > SHARP_TURN);
        if (sharp.length) {
            findings.push({
                check: "sharp-corner",
                severity: "warning",
                parts: [id],
                message: `${labelOf(id)} has unfilleted corners.`,
                inFile: `Near ${near(sharp.map(({ at }) => at))}. A cutout's corner also rounds where it meets the edge, and the plate's corner rounds where links meet`
            });
        }
        const holes = holesOf(entry);
        const round = holes.filter(
            ({ at, radius }) =>
                radius * 2 * MM_IN[units] > ROUND_HOLE &&
                flatsAround(edge.outline, at, radius)
        );
        if (round.length) {
            const names = listed(round.map(({ name }) => name));
            findings.push({
                check: "plate-round",
                severity: "consideration",
                parts: [id],
                message: `${labelOf(id)}'s edge is nearly a circle, but in flats.`,
                fix: "Consider a circle around all of what's there.",
                inFile: `Around ${names}. Give its link one circle there, [x, y, radius], that has the holes around it inside`,
                changes: circled(
                    part,
                    entry,
                    round.map(({ name }) => name)
                )
            });
        }
        const rough = [
            ...corners
                .filter(({ turn }) => Math.abs(turn) <= SHARP_TURN)
                .map(({ at }) => at),
            // Not a notch's sides, which can be short
            ...(Array.isArray(entry.outline)
                ? []
                : shortJoins(
                      outlineOf(entry).outline,
                      SHORT_JOIN / MM_IN[units]
                  ))
        ];
        if (!rough.length) continue;
        findings.push({
            check: "plate-joins",
            severity: "consideration",
            parts: [id],
            message: `${labelOf(id)}'s edge isn't smooth where its curves meet.`,
            fix: "Consider arcs that are tangent to what they meet, with no short straight piece between them.",
            inFile: `Near ${near(rough)}. An arc link is tangent to the circles it goes through, and a larger corner blends links`,
            changes: blended(part, entry)
        });
    }
}

/** A plate's links with one circle around each of these holes and what's beside it, if that leaves it round. */
function circled(part: Part, plate: Plate, names: readonly string[]): Change[] {
    const { outline } = plate;
    if (Array.isArray(outline)) return [];
    const holes = holesOf(plate);
    const reach = ({ radius, wall = outline.wall }: (typeof holes)[number]) =>
        radius + wall;
    const links = structuredClone(
        outline.links ?? [Object.keys(plate.holes ?? {})]
    );
    for (const name of names) {
        const { at, radius } = holes.find((hole) => hole.name === name)!;
        const near = flatsAround(edgeOf(plate).outline, at, radius)!;
        const reaches = holes
            .map((hole) => {
                const away = Math.hypot(hole.at[0] - at[0], hole.at[1] - at[1]);
                return away + reach(hole);
            })
            .filter((each) => each < near * NEARLY_ROUND);
        const size = Math.ceil(Math.max(near, ...reaches) * 100) / 100;
        const link = links.find(
            (each) =>
                Array.isArray(each) &&
                each.some((one) => one === name || one === name.split("#")[0])
        );
        if (!Array.isArray(link)) return [];
        link.push([...at, size]);
    }
    const after = edgeOf({ ...plate, outline: { ...outline, links } });
    const isRound = names.every((name) => {
        const { at, radius } = holes.find((hole) => hole.name === name)!;
        return !flatsAround(after.outline, at, radius);
    });
    return isRound ? [changeTo(part, ["outline", "links"], links)] : [];
}

/** The least bigger corner that leaves a plate's edge smooth, and about the same size. */
function blended(part: Part, plate: Plate): Change[] {
    const { outline } = plate;
    if (Array.isArray(outline)) return [];
    const { units } = part.entry;
    const size = Math.abs(areaOf(edgeOf(plate).outline));
    const now = plate.corner ?? outline.wall;
    const corner = BLENDS.map((times) => +(now * times).toFixed(2)).find(
        (each) => {
            const changed = { ...plate, corner: each };
            const edge = edgeOf(changed);
            const joins = shortJoins(
                outlineOf(changed).outline,
                SHORT_JOIN / MM_IN[units]
            );
            const added = Math.abs(areaOf(edge.outline)) / size - 1;
            return (
                !cornersOf(edge).length && !joins.length && added < BLEND_ADDS
            );
        }
    );
    return corner === undefined ? [] : [changeTo(part, ["corner"], corner)];
}

/** Whether a notch leaves a point of plate where its edge crosses the outline. */
function hasPoint(outline: readonly Point[], notch: readonly Point[]): boolean {
    const edges = (loop: readonly Point[]) =>
        loop.map((from, i): [Point, Point] => [
            from,
            loop[(i + 1) % loop.length]
        ]);
    return edges(outline).some(([a, b]) =>
        edges(notch).some(([c, d]) => {
            const [ux, uy] = [b[0] - a[0], b[1] - a[1]];
            const [vx, vy] = [d[0] - c[0], d[1] - c[1]];
            const cross = ux * vy - uy * vx;
            if (Math.abs(cross) < 1e-9) return false;
            const [wx, wy] = [c[0] - a[0], c[1] - a[1]];
            const s = (wx * vy - wy * vx) / cross;
            const t = (wx * uy - wy * ux) / cross;
            if (s < 0 || s > 1 || t < 0 || t > 1) return false;
            // The plate is between the ways along each that stay on it
            const nudge = 1e-4;
            const on = (from: Point, x: number, y: number): Point => [
                from[0] + x * nudge,
                from[1] + y * nudge
            ];
            const at: Point = [a[0] + ux * s, a[1] + uy * s];
            const out = isInside(notch, on(at, ux, uy)) ? -1 : 1;
            const into = isInside(outline, on(at, vx, vy)) ? 1 : -1;
            const cos =
                (out * into * (ux * vx + uy * vy)) /
                (Math.hypot(ux, uy) * Math.hypot(vx, vy));
            return cos > Math.cos((SHARP_POINT * Math.PI) / 180);
        })
    );
}

/** How far a loop turns at each of its points, in degrees, and the shorter of its sides there. */
function turnsOf(
    loop: readonly Point[],
    isCutout: boolean
): { turn: number; isInside: boolean; side: number }[] {
    const isLeftTurn = areaOf(loop) > 0;
    return loop.map((at, i) => {
        const before = loop.at(i - 1)!;
        const after = loop[(i + 1) % loop.length];
        const a = [at[0] - before[0], at[1] - before[1]];
        const b = [after[0] - at[0], after[1] - at[1]];
        const turn =
            (Math.atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1]) *
                180) /
            Math.PI;
        return {
            turn: Math.abs(turn),
            isInside: (turn > 0 === isLeftTurn) === isCutout,
            side: Math.min(Math.hypot(...a), Math.hypot(...b))
        };
    });
}

/** Whether a turn is a corner, and not part of a curve drawn as straight lines. */
function isCorner(turn: number, side: number, units: Units): boolean {
    if (turn >= SHARP_TURN) return true;
    const off = (side * MM_IN[units] * turn * Math.PI) / 180 / 8;
    return turn > KINK && off > OFF_CURVE;
}

/** A loop with only its inside corners rounded, which a cutter can't leave sharp. */
function filletedInside(
    loop: readonly Point[],
    units: Units,
    isCutout: boolean
): Point[] | undefined {
    const mm = MM_IN[units];
    const radii = turnsOf(loop, isCutout).map(({ turn, isInside, side }) => {
        if (!isInside || !isCorner(turn, side, units)) return 0;
        const most = Math.min(FILLET_BACK, (side * mm) / 3);
        const isIn = (radius: number) =>
            radius * Math.tan((turn * Math.PI) / 360) <= most;
        return (FILLETS.find(isIn) ?? 0) / mm;
    });
    if (!radii.some(Boolean)) return undefined;
    const digits = units === "mm" ? 2 : 3;
    return rounded(loop, radii)?.map(
        (at) => at.map((each) => Number(each.toFixed(digits))) as Point
    );
}

/** How many of a loop's corners are sharp, by whether they're inside ones: those the plate goes around. */
function loopOf(
    {
        outline,
        corner = 0,
        dogEars = 0
    }: { outline: readonly Point[]; corner?: number; dogEars?: number },
    units: Units,
    isCutout: boolean
): { inside: number; outside: number; isShallow: boolean } {
    let [inside, outside] = [0, 0];
    let isShallow = true;
    const isCut = Math.max(corner, dogEars / 2) * MM_IN[units] >= BIT_RADIUS;
    for (const { turn, isInside, side } of turnsOf(outline, isCutout)) {
        if (isInside) {
            if (isCut || !isCorner(turn, side, units)) continue;
            inside++;
        } else {
            if (corner || turn < SHARP_TURN) continue;
            outside++;
        }
        if (turn >= SHARP_TURN) isShallow = false;
    }
    return { inside, outside, isShallow };
}

/** Whether it's made as a tube. */
export function isTube({ entry: { entry } }: Part): boolean {
    return "shape" in entry && entry.shape === "tube";
}

/** Where a part is along a tube, if it's in it, and whether its lip stops it going further in. */
export function spanIn(
    tube: World,
    world: World
): { from: number; to: number; hasLip: boolean } | undefined {
    const [low, high] = tube.part.model.geometry.bounds;
    const [from, to] = spanAt(
        world.part.model.geometry.mesh,
        within(inverse(tube.at), world.at)
    );
    const isInside =
        to[0] > low[0] + AT_LIP &&
        from[0] < high[0] - AT_LIP &&
        [1, 2].every(
            (axis) =>
                from[axis] > low[axis] - AT_LIP &&
                to[axis] < high[axis] + AT_LIP
        );
    if (!isInside) return undefined;
    const hasLip = [1, 2].some(
        (axis) =>
            from[axis] < low[axis] + AT_LIP && to[axis] > high[axis] - AT_LIP
    );
    return { from: from[0], to: to[0], hasLip };
}

/** Where in a tube a screw goes through both its walls, squeezing them together. */
function squeezeAt(tube: World, { screw, tip }: Fastened): Point3 | undefined {
    const [low, high] = tube.part.model.geometry.bounds;
    const into = inverse(tube.at);
    const head = pointFrom(into, screw.at.origin);
    const end = pointFrom(into, add(screw.at.origin, scale(screw.at.z, -tip)));
    const through = [1, 2].find((axis) => {
        const [least, most] = [head[axis], end[axis]].sort((a, b) => a - b);
        return least < low[axis] + AT_LIP && most > high[axis] - AT_LIP;
    });
    if (through === undefined) return undefined;
    const spot = scale(add(head, end), 0.5);
    spot[through] = (low[through] + high[through]) / 2;
    return spot;
}

/** Whether a block has a slot from a screw to one end of it, so that it slides along the tube until it catches there. */
function isSlotted(
    tube: World,
    block: World,
    spot: Point3,
    end: number
): boolean {
    const steps = Math.ceil(Math.abs(end - spot[0]) / SLOT_STEP);
    return Array.from({ length: steps }, (_, i) => (i + 0.5) / steps).every(
        (share) => {
            const along = spot[0] + (end - spot[0]) * share;
            const at = pointFrom(tube.at, [along, spot[1], spot[2]]);
            return !holds(block.placed, at);
        }
    );
}

/** Whether there's nothing in a tube from one place along it to another, but for its screws. */
function isClear(
    tube: World,
    from: number,
    to: number,
    others: readonly World[]
): boolean {
    const [, high] = tube.part.model.geometry.bounds;
    const wall = tube.part.model.wallMm ?? 0;
    const spread = (least: number, most: number) => {
        const steps = Math.ceil((most - least) / CLEAR_STEP);
        return Array.from(
            { length: steps + 1 },
            (_, i) => least + ((most - least) * i) / steps
        );
    };
    const across = (axis: 1 | 2) => {
        const half = high[axis] - wall - PAST_END;
        return spread(-half, half);
    };
    const spots = spread(
        Math.min(from, to) + PAST_END,
        Math.max(from, to)
    ).flatMap((x) =>
        across(1).flatMap((y) =>
            across(2).map((z) => pointFrom(tube.at, [x, y, z]))
        )
    );
    const range = (pick: (...values: number[]) => number): Point3 => [
        spots.reduce((so, [x]) => pick(so, x), spots[0][0]),
        spots.reduce((so, [, y]) => pick(so, y), spots[0][1]),
        spots.reduce((so, [, , z]) => pick(so, z), spots[0][2])
    ];
    const box: World["box"] = [range(Math.min), range(Math.max)];
    return !others.some(
        (each) =>
            near({ box }, each) &&
            spots.some(
                (spot) =>
                    near({ box: [spot, spot] }, each) &&
                    holds(each.placed, spot)
            )
    );
}

/**
 * Printed blocks in a tube that are longer than its screws need, that stop just short of more of them, that are too far
 * in to put there, or that can fall further in. One with a slot that catches on a screw is neither of the last two.
 */
export function checkCrushBlocks(
    worlds: readonly World[],
    fastened: readonly Fastened[],
    findings: Finding[]
): void {
    const fasteners = new Set(
        fastened.flatMap(({ screw, nuts }) => [screw, ...nuts])
    );
    const tubes = new Set(
        fastened.flatMap(({ held }) => held.filter(({ part }) => isTube(part)))
    );
    for (const tube of tubes) {
        const [low, high] = tube.part.model.geometry.bounds;
        const wall = tube.part.model.wallMm ?? 0;
        const inside = new Map<World, ReturnType<typeof spanIn>>();
        const squeezes: {
            screw: World;
            at: number;
            spot: Point3;
            isBacked: boolean;
        }[] = [];
        for (const each of fastened) {
            if (!each.held.includes(tube)) continue;
            for (const other of each.held) {
                if (other !== tube && !inside.has(other)) {
                    inside.set(other, spanIn(tube, other));
                }
            }
            const spot = squeezeAt(tube, each);
            if (!spot) continue;
            const isBacked = each.held.some((other) => inside.get(other));
            squeezes.push({ screw: each.screw, at: spot[0], spot, isBacked });
        }
        const others = (block: World) =>
            worlds.filter(
                (each) =>
                    each !== tube && each !== block && !fasteners.has(each)
            );
        /** Whether something is in the tube at a place along it. */
        const isClosedAt = (along: number) =>
            [-0.6, 0, 0.6].some((share) =>
                [1, 2].some((axis) => {
                    const point: Point3 = [along, 0, 0];
                    point[axis] = share * (high[axis] - wall);
                    const spot = pointFrom(tube.at, point);
                    return worlds.some(
                        (each) =>
                            each !== tube &&
                            !fasteners.has(each) &&
                            near({ box: [spot, spot] }, each) &&
                            holds(each.placed, spot)
                    );
                })
            );
        for (const [block, span] of inside) {
            if (!span || categoryOf(block.part) !== "print") continue;
            const { from, to, hasLip } = span;
            const own = labelOf(block.part.id);
            const rail = labelOf(tube.part.id);
            const ask = (message: string, fix: string, more: World[] = []) => {
                findings.push({
                    check: "crush-block",
                    severity: "consideration",
                    parts: [
                        ...more.map(({ part }) => part.id),
                        block.part.id,
                        tube.part.id
                    ],
                    message,
                    fix
                });
            };
            const backed = squeezes.filter(({ at }) => at >= from && at <= to);
            const isCaughtGoing = (end: number) =>
                backed.some(({ spot }) => isSlotted(tube, block, spot, end));
            if (Math.min(from - low[0], high[0] - to) > DEEPEST_BLOCK) {
                if (isCaughtGoing(from) || isCaughtGoing(to)) continue;
                ask(
                    `${own} is in the middle of ${rail}, where it's hard to put.`,
                    "Consider a slot from its first screw hole to its end, so it slides in until it catches on a screw that's already through the tube. Or leave it out: a screw straight through is fine, or its head can go through a bigger hole in the near wall to clamp the far one."
                );
                continue;
            }
            const isAtStart = from - low[0] < high[0] - to;
            /** How far past the block's inner end a place is. */
            const past = (along: number) =>
                isAtStart ? along - to : from - along;
            const spare = Math.min(...backed.map(({ at }) => -past(at)));
            const inner = isAtStart ? to : from;
            const depth = isAtStart ? to - low[0] : high[0] - from;
            const most = Math.min(FARTHEST_SCREW, (high[0] - low[0]) / 2);
            const short: World[] = [];
            let reached = 0;
            for (const { screw, at, isBacked } of squeezes.toSorted(
                (one, other) => past(one.at) - past(other.at)
            )) {
                const further = past(at);
                if (isBacked || further <= 0) continue;
                if (further - reached > MORE_BLOCK || depth + further > most) {
                    break;
                }
                if (!isClear(tube, inner, at, others(block))) break;
                short.push(screw);
                reached = further;
            }
            if (short.length) {
                ask(
                    `${own} stops short of ${listed(short.map(({ part }) => part.id))}, which can crush ${rail}.`,
                    "Consider a longer one that reaches there too. Not every screw needs a block, but it's easy where one is already close.",
                    short
                );
            } else if (backed.length && spare > PAST_SCREW) {
                ask(
                    `${own} is longer than it needs to be.`,
                    "Consider one that ends just past its last screw."
                );
            }
            const end = isAtStart ? low[0] - PAST_END : high[0] + PAST_END;
            if (!hasLip && !isClosedAt(end) && !isCaughtGoing(inner)) {
                ask(
                    `${own} can fall into ${rail}.`,
                    "Consider a lip on it as wide as the tube, so it stops at the end with its holes lined up."
                );
            }
        }
    }
}

function around(radius: number): Point[] {
    return Array.from({ length: 8 }, (_, i): Point => {
        const angle = (i * Math.PI) / 4;
        return [radius * Math.cos(angle), radius * Math.sin(angle)];
    });
}

/** The longest a standoff is, in millimeters: 4 in. Much longer, and a screw through it is hard to find. */
const LONGEST_STANDOFF = 102;

/** Standoffs with a screw into each end, where one through them would do. */
export function checkStandoffs(
    fastened: readonly Fastened[],
    turning: readonly (readonly World[])[],
    findings: Finding[]
): void {
    const spinning = new Set(turning.map(([, shaft]) => shaft));
    const byShaft = new Map<World, World[]>();
    for (const { screw, nuts, held } of fastened) {
        if (nuts.length) continue;
        for (const each of held) {
            const { entry } = each.part.entry;
            if (!("shape" in entry) || entry.shape !== "shaft") continue;
            const long = each.part.model.geometry.bounds[1][2];
            const isAlong = Math.abs(dot(screw.at.z, each.at.z)) > PARALLEL;
            if (spinning.has(each) || long > LONGEST_STANDOFF || !isAlong) {
                continue;
            }
            byShaft.set(each, [...(byShaft.get(each) ?? []), screw]);
        }
    }
    const standoffs = [...byShaft].flatMap(([shaft, screws]) => {
        const ways = new Set(
            screws.map((screw) => dot(screw.at.z, shaft.at.z) > 0)
        );
        return ways.size === 2 ? [shaft] : [];
    });
    for (const [{ part }] of byEntry(standoffs)) {
        const { id } = part.entry;
        findings.push({
            check: "through-screw",
            severity: "consideration",
            parts: [id],
            message: `${labelOf(id)} takes a screw in each end.`,
            fix: "Consider one long screw through it all, with a nut. It's fewer parts, and nothing to tap."
        });
    }
}
