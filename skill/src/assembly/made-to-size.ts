/** Guesses what a shape from another CAD program is, where the library makes it to any size or doesn't list it. */
import type { PartLibrary, PartRecord } from "../library.ts";
import type { Bought } from "./file.ts";
import { volumeOf } from "./fit.ts";
import { cross, norm, sub, type Vec3 } from "./frames.ts";
import type { Geometry } from "./geometry.ts";
import type { Named } from "./matching.ts";
import { MM_IN } from "./shapes.ts";

const PULLEY = "customPulleys/customPulley";
const SPACER = "customSpacers/customSpacer";

/** From one tooth of a 5mm HTD belt to the next, and from its pitch line in to the tips of a pulley's teeth. */
const PITCH = 5;
const TO_TIPS = 0.571;
/** How much wider a pulley is between its flanges than its belt. */
const BELT_ROOM = 2.1;
/** What the library's pulley allows. */
const MOST_SLOPE = 60;
const BELT_WIDTHS: Record<string, number> = {
    _9_MM: 9,
    _15_MM: 15,
    _18_MM: 18
};

const HEXES = { HEX_1_2_IN: 0.5, HEX_3_8_IN: 0.375 };
/** Longer than this, it's likelier a tube. */
const LONGEST_SPACER = 6;
const SAME = 0.15;

/** The pulleys and spacers made to order that it could be, each still to be tried against its shape. */
export function madeToSize(
    library: PartLibrary,
    { name, color }: { name: string; color?: string },
    geometry: Geometry
): Named[] {
    const values = /pulley|\bhtd/i.test(name)
        ? pulleys(name, geometry)
        : spacers(name, geometry);
    return values.flatMap(({ part, ...each }) => {
        const [first] = library.parts[part]?.records ?? [];
        if (!first) return [];
        const record: PartRecord = {
            ...first,
            name: each.name,
            values: { ...each.values, ...(color && { color: color.slice(1) }) }
        };
        return [{ part, record, isDevice: false }];
    });
}

interface Guess {
    part: string;
    name: string;
    values: Record<string, string>;
}

/** A printed 5mm HTD pulley of the teeth in its name, if it has a cylinder of their size. */
function pulleys(name: string, geometry: Geometry): Guess[] {
    const teeth = Number(/\b(\d{2,3})\s?t\b/i.exec(name)?.[1]);
    const round = roundIn(geometry);
    if (!teeth || !round) return [];
    const pitchRadius = (teeth * PITCH) / (2 * Math.PI);
    const radii = geometry.shanks.map(({ radius }) => radius);
    // One for two belts has a flange between them too
    const flanges = geometry.shanks.filter(({ radius }) =>
        isNear(radius, round.radius)
    );
    if (
        flanges.length > 2 ||
        !radii.some((each) => isNear(each, pitchRadius - TO_TIPS))
    ) {
        return [];
    }
    const flange = round.radius - pitchRadius;
    const rim = Math.min(
        ...flanges.map(({ start, end }) => norm(sub(end, start)))
    );
    const said = Number(/\b(\d{1,2})\s?mm\b(?! htd)/i.exec(name)?.[1]);
    return Object.entries(BELT_WIDTHS)
        .filter(([, width]) => !said || width === said)
        .map(([beltWidth, width]) => ({
            beltWidth,
            flangeWidth: (round.length - width - BELT_ROOM) / 2
        }))
        .filter(({ flangeWidth }) => flangeWidth > 0.3 && flangeWidth < 6)
        .map(({ beltWidth, flangeWidth }) => ({
            part: PULLEY,
            name: `${teeth}t 5mm HTD Pulley (Custom)`,
            values: {
                beltType: "_5_MM_HTD",
                teeth: String(teeth),
                beltWidth,
                ...(flange > 0.3
                    ? {
                          flangeSize: "CUSTOM",
                          flangeHeight: inches(flange),
                          flangeWidth: inches(flangeWidth),
                          flangeAngle: slope(flangeWidth - rim, flange)
                      }
                    : { flanges: "false" }),
                boreType: "HEX_1_2_IN"
            }
        }));
}

/** How far a flange leans out past the belt, over its height. */
function slope(lean: number, height: number): string {
    if (lean < SAME) return "0 deg";
    const degrees = (Math.atan2(lean, height) * 180) / Math.PI;
    return `${Math.min(Math.round(degrees), MOST_SLOPE)} deg`;
}

/** A round spacer, by how much of it its bore leaves. One for a screw has to be called a spacer. */
function spacers(name: string, geometry: Geometry): Guess[] {
    const round = roundIn(geometry);
    const { shanks, holes } = geometry;
    if (
        !round ||
        round.length > LONGEST_SPACER * MM_IN.in ||
        !shanks.length ||
        !shanks.every(({ radius }) => isNear(radius, round.radius))
    ) {
        return [];
    }
    const bore =
        Math.PI * round.radius ** 2 - volumeOf(geometry) / round.length;
    const size = {
        outside: inches(2 * round.radius),
        length: inches(round.length)
    };
    const guess = (values: Record<string, string>): Guess => ({
        part: SPACER,
        name: `${size.length.replace(" in", '"')} Spacer (Custom)`,
        values: { ...values, ...size }
    });
    if (!holes.length) {
        return Object.entries(HEXES)
            .filter(([, across]) => {
                const own = (Math.sqrt(3) / 2) * (across * MM_IN.in) ** 2;
                return bore > own * 0.95 && bore < own * 1.12;
            })
            .map(([boreType]) => guess({ boreType, fit: "NONE" }));
    }
    const [{ radius }] = holes;
    const isPlain =
        holes.every((each) => isNear(each.radius, radius)) &&
        Math.abs(bore - Math.PI * radius ** 2) < bore * 0.03;
    return isPlain && /spacer/i.test(name)
        ? [guess({ boreType: "ROUND", boreDiameter: inches(2 * radius) })]
        : [];
}

/** What to buy for a belt, which the library has none of. Its shape has to be about as long as its name says. */
export function boughtBelt(
    name: string,
    geometry: Geometry
): Bought | undefined {
    if (!/belt|\bhtd/i.test(name) || /pulley/i.test(name)) return undefined;
    const said = Number(/\b(\d{2,4})\s?t\b/i.exec(name)?.[1]);
    const [low, high] = geometry.bounds;
    const spans = high.map((each, axis) => each - low[axis]);
    const axis = spans.indexOf(Math.min(...spans));
    const long = areaAround(geometry, axis) / 2 / spans[axis];
    // Some give a belt's millimeters as if they were its teeth
    const teeth = [said, said / PITCH].find(
        (each) => Math.abs(each * PITCH - long) < long * 0.05
    );
    if (!teeth || !Number.isInteger(teeth)) return undefined;
    const width = spans[axis] < 12 ? 9 : 15;
    return {
        name: `${teeth}T 5mm HTD Belt, ${width} mm wide`,
        vendor: "Any"
    };
}

/** Its surface that faces out from an axis, or in to it. */
function areaAround({ mesh: { triangles, normals } }: Geometry, axis: number) {
    let area = 0;
    for (let i = 0; i < triangles.length; i += 9) {
        if (Math.abs(normals[i / 3 + axis]) > 0.1) continue;
        const [p, q, r] = [0, 3, 6].map(
            (k) => [...triangles.subarray(i + k, i + k + 3)] as Vec3
        );
        area += norm(cross(sub(q, p), sub(r, p))) / 2;
    }
    return area;
}

/** How big it is, if all it is goes around one axis, from the widest round face on it. */
function roundIn({ bounds: [low, high], shanks }: Geometry) {
    const widest = Math.max(0, ...shanks.map(({ radius }) => radius));
    const spans = high.map((each, axis) => each - low[axis]);
    const axis = shanks.find(({ radius }) => radius === widest);
    if (!axis) return undefined;
    const along = sub(axis.end, axis.start).map(Math.abs);
    const most = along.indexOf(Math.max(...along));
    const across = spans.filter((_, i) => i !== most);
    if (!across.every((each) => Math.abs(each - 2 * widest) < 1)) {
        return undefined;
    }
    return { radius: widest, length: spans[most] };
}

function inches(mm: number): string {
    return `${Number((mm / MM_IN.in).toFixed(4))} in`;
}

function isNear(a: number, b: number): boolean {
    return Math.abs(a - b) < SAME;
}
