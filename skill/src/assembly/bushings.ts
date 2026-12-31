import type { Part } from "./load.ts";
import type { Power } from "./power.ts";
import { type Finding, labelOf } from "./report.ts";
import { isIn, shaftSize } from "./shaft-slide.ts";
import { besideAxis, near, type World } from "./world.ts";

const BUSHING = /bushing|sleeve bearing|oil-embedded|oilite/i;
/** The fastest what slides in each can go, in feet a minute: Oilube's for SAE 841 bronze, and igus's for its G300 running dry. */
const FASTEST = { bronze: 1200, plastic: 196 };
/** From here a bearing is worth it whatever the bushing, in turns a minute. Assumed. */
const FAST = 1000;
/** How far off a shaft's axis a bushing on it can be, in millimeters. */
const ON_SHAFT = 1;
const MM_FT = 304.8;

export function isBushing({ model }: Part): boolean {
    return (
        /^\w*bushings\//i.test(model.part ?? "") ||
        (model.part === undefined && BUSHING.test(model.name))
    );
}

function materialOf({ model }: Part): keyof typeof FASTEST | undefined {
    const said = `${model.material ?? ""} ${model.name}`;
    if (/bronze|oil-embedded|oilite/i.test(said)) return "bronze";
    return /nylon|plastic|acetal|delrin|igus|iglide|petg|pla\b|printed/i.test(
        said
    )
        ? "plastic"
        : undefined;
}

/** Bushings on shafts that turn fast enough to heat them up. */
export function checkBushings(
    worlds: readonly World[],
    turning: readonly (readonly [World, World])[],
    power: Power,
    findings: Finding[]
): void {
    const known = new Set(turning.map(([bearing]) => bearing));
    const pairs = [
        ...turning.filter(([{ part }]) => isBushing(part)),
        ...worlds
            .filter((each) => isBushing(each.part) && !known.has(each))
            .flatMap((bushing) => shaftsThrough(bushing, turning))
    ];
    for (const [bushing, shaft] of pairs) {
        const { part } = bushing;
        const housing = worlds.find(
            (each) =>
                each !== shaft &&
                each !== bushing &&
                near(bushing, each) &&
                isIn(bushing, each)
        );
        const rpm = Math.max(
            speedOf(shaft, power),
            housing ? speedOf(housing, power) : 0
        );
        const speed = (rpm * 2 * Math.PI * rubsAt(bushing, shaft)) / MM_FT;
        const material = materialOf(part);
        const most = FASTEST[material ?? "bronze"];
        if (rpm < FAST && speed <= most) continue;
        const isPast = speed > most;
        findings.push({
            check: "bushing-speed",
            severity: isPast ? "warning" : "consideration",
            parts: [part.id, shaft.part.id],
            message: isPast
                ? `${labelOf(shaft.part.id)} turns too fast for ${labelOf(part.id)}.`
                : `${labelOf(part.id)} could get hot, as ${labelOf(shaft.part.id)} turns fast.`,
            fix: `${isPast ? "Use" : "Consider"} a ball bearing there. It turns up to ${Math.round(rpm / 10) * 10} rpm, and slides at ${Math.round(speed)} ft a minute.${isPast ? ` A ${material ?? "bronze"} bushing takes about ${most}.` : " A bushing suits what turns slowly, such as a pivot."}`
        });
    }
}

/** How far out a bushing slides, in millimeters: one with a hex bore turns with its shaft, inside its hole. */
function rubsAt({ part }: World, shaft: World): number {
    const { shanks, holes } = part.model.geometry;
    return holes.length || !shanks.length
        ? shaftSize(shaft).radius
        : Math.min(...shanks.map(({ radius }) => radius));
}

/** The shafts through an imported bushing, whose bore tells. */
function shaftsThrough(
    bushing: World,
    turning: readonly (readonly [World, World])[]
): [World, World][] {
    const shafts = new Set(turning.map(([, shaft]) => shaft));
    return [...shafts].flatMap((shaft): [World, World][] => {
        if (!near(bushing, shaft)) return [];
        const { at, long, radius } = shaftSize(shaft);
        const isOn = bushing.holes.some((hole) => {
            const beside = besideAxis(hole, at.origin, at.z);
            return (
                beside !== undefined &&
                beside.offset < ON_SHAFT &&
                hole.radius < radius * 1.2 &&
                Math.min(beside.to, long) - Math.max(beside.from, 0) > ON_SHAFT
            );
        });
        return isOn ? [[bushing, shaft]] : [];
    });
}

/** As fast as a motor turns something with nothing to push, in turns a minute. */
function speedOf({ part }: World, power: Power): number {
    return power
        .drivesOf(part.id)
        .reduce(
            (most, { spec, turns }) =>
                Math.max(most, (spec?.freeRpm ?? 0) / Math.abs(turns)),
            0
        );
}
