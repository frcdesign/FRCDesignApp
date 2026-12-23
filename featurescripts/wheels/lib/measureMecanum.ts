/**
 * Measures a mecanum or vectored intake wheel's STEP file for `buildMecanumWheel` (mecanumWheel.fs): each distinct
 * solid once, exactly, as the revolve of its profile through its axis or the extrude of its section, and how many copies
 * of it are spaced round the wheel's axis. A solid that's neither turned nor a prism is listed, to be measured by hand
 * (`lib/mecanum.ts`'s `HAND_MEASURED`).
 *
 *     npx tsx featurescripts/wheels/lib/measureMecanum.ts <file.step> <model> [solid index...]
 *
 * writes `vendor/mecanum/<vendor>-<file>.json`, its numbers in millimeters, in the wheel's frame: its axis on Z, its
 * middle at the origin. Given indices, it measures only those solids, each on its own: to read one by hand.
 */

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { measureSolid, measureTurned, readSolids } from "../../../fs/src/cli/measure-solids.ts";
import { boolean, bounds, explore, loadKernel, type Oc, type Shape, volume } from "../../../fs/src/cli/reduce-model.ts";
import { scriptArguments } from "../../../fs/src/cli/definitions.ts";
import { dirname, join } from "../../../fs/src/util/path.ts";
import { modulePath } from "../../../fs/src/cli/definitions.ts";
import type { MecanumModel, MecanumSolid } from "./mecanum.ts";

type Vec = [number, number, number];
const dot = (a: readonly number[], b: readonly number[]): number => a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;
const round = (value: number): number => Math.round(value * 1000) / 1000 || 0;
/** How far a copy may stray from where its first, turned, would be, in mm: vendors place them by hand. */
const POSITION = 0.05;
const unitRound = (value: number): number => Math.round(value * 1e6) / 1e6 || 0;

function centroidOf(oc: Oc, shape: Shape): Vec {
    const props = new oc.GProp_GProps_1();
    oc.BRepGProp.VolumeProperties_1(shape, props, false, false, false);
    const center = props.CentreOfMass();
    return [center.X(), center.Y(), center.Z()];
}

function surfaceArea(oc: Oc, shape: Shape): number {
    const props = new oc.GProp_GProps_1();
    oc.BRepGProp.SurfaceProperties_1(shape, props, false, false);
    return props.Mass();
}

/** The wheel's frame in the file's: its axis along the file's axis it's narrowest across, its middle its box's. */
function wheelFrame(oc: Oc, solids: Shape[]): { center: Vec; axes: [Vec, Vec, Vec]; diameter: number; width: number } {
    const boxes = solids.map((solid) => bounds(oc, solid));
    const lo = [0, 1, 2].map((i) => Math.min(...boxes.map(([l]) => l[i]!)));
    const hi = [0, 1, 2].map((i) => Math.max(...boxes.map(([, h]) => h[i]!)));
    const size = [0, 1, 2].map((i) => hi[i]! - lo[i]!);
    const axis = size.indexOf(Math.min(...size));
    // How far it reaches along the axis, to a micron, halving the gap between where a slab past it holds some of the
    // solids near its end and where it holds none. A box bounds a spline face past where it reaches, and a distance can
    // land on the face's untrimmed surface
    const end = (side: 1 | -1): number => {
        const bound = side > 0 ? hi[axis]! : lo[axis]!;
        const near = solids.filter((_, i) => Math.abs(boxes[i]![side > 0 ? 1 : 0][axis]! - bound) < 0.5);
        const far = 1e4;
        const corner = (at: number, across: number) => new oc.gp_Pnt_3(...([0, 1, 2].map((i) => (i === axis ? at : across)) as [number, number, number]));
        const reaches = (at: number) => {
            const slab = new oc.BRepPrimAPI_MakeBox_4(corner(at, -far), corner(bound + side, far)).Shape();
            return near.some((solid) => volume(oc, boolean(oc, "Common", [solid], [slab])) > 1e-9);
        };
        let [inside, outside] = [bound - side, bound];
        while (Math.abs(outside - inside) > 1e-4) {
            const middle = (inside + outside) / 2;
            if (reaches(middle)) inside = middle;
            else outside = middle;
        }
        return (inside + outside) / 2;
    };
    // Its middle stays its box's: what was measured by hand is placed from it
    size[axis] = end(1) - end(-1);
    const e = (i: number): Vec => [0, 1, 2].map((j) => (j === i ? 1 : 0)) as Vec;
    const z = e(axis);
    const x = e((axis + 1) % 3);
    const y = e((axis + 2) % 3);
    const others = size.filter((_, i) => i !== axis);
    return { center: [0, 1, 2].map((i) => (lo[i]! + hi[i]!) / 2) as Vec, axes: [x, y, z], diameter: round(Math.max(...others)), width: round(size[axis]!) };
}

export function measureMecanum(oc: Oc, bytes: Uint8Array, only?: number[]): MecanumModel & { manual: unknown[] } {
    const read = readSolids(oc, bytes);
    const frame = wheelFrame(
        oc,
        read.map(({ shape }) => shape)
    );
    const toWheel = (p: readonly number[]): Vec => frame.axes.map((axis) => round(dot(p.map((c, i) => c - frame.center[i]!), axis))) as Vec;
    const direction = (d: readonly number[]): Vec => frame.axes.map((axis) => unitRound(dot(d, axis))) as Vec;

    const all = read.map(({ shape, color }, index) => {
        const [x, y, z] = toWheel(centroidOf(oc, shape));
        return { index, shape, color, volume: volume(oc, shape), area: surfaceArea(oc, shape), x, y, radius: Math.hypot(x, y), angle: Math.atan2(y, x), z };
    });
    // Vendors leave a solid in twice, one on the other: it's counted once
    const info = all.filter(
        (solid, i) =>
            !all
                .slice(0, i)
                .some(
                    (other) =>
                        Math.abs(other.volume / solid.volume - 1) < 1e-4 &&
                        Math.abs(other.area / solid.area - 1) < 1e-4 &&
                        Math.hypot(other.x - solid.x, other.y - solid.y, other.z - solid.z) < POSITION
                )
    );
    const chosen = only ? info.filter(({ index }) => only.includes(index)) : info;

    // Groups of copies: the same volume and area, as far from the axis, at the same height, equally spaced round it
    const groups: (typeof info)[] = [];
    for (const solid of chosen) {
        const same = (other: (typeof info)[number]): boolean =>
            Math.abs(other.volume / solid.volume - 1) < 1e-4 &&
            Math.abs(other.area / solid.area - 1) < 1e-4 &&
            Math.abs(other.radius - solid.radius) < POSITION &&
            Math.abs(other.z - solid.z) < POSITION &&
            solid.radius > 0.01;
        const group = only ? undefined : groups.find((each) => same(each[0]!));
        if (group) group.push(solid);
        else groups.push([solid]);
    }
    const spaced = (group: (typeof info)[number][]): boolean => {
        const step = (2 * Math.PI) / group.length;
        return group.every(({ angle }) => {
            const turns = (angle - group[0]!.angle) / step;
            return Math.abs(turns - Math.round(turns)) * step * group[0]!.radius < POSITION;
        });
    };
    const placed = groups.flatMap((group) => (spaced(group) ? [group] : group.map((solid) => [solid])));
    const turnedOf = new Map(placed.map((group) => [group, measureTurned(oc, group[0]!.shape, group[0]!.index, group[0]!.color)]));

    // Turned solids on one axis, such as a roller's core, tire and caps, are fused and measured as one: their shared
    // faces, measured apart, nearly coincide, which OpenCascade's union drops solids on
    const fusedInto = new Map<(typeof info)[number][], (typeof info)[number][]>();
    const fused = new Map<(typeof info)[number][], Shape>();
    for (const group of placed) {
        const turned = turnedOf.get(group)!;
        if (turned.unturned !== 0 || fusedInto.has(group)) continue;
        const origin = toWheel(turned.origin);
        const axis = direction(turned.axis);
        const onAxis = (p: Vec): boolean => {
            const d = p.map((c, i) => c - origin[i]!) as Vec;
            const along = dot(d, axis);
            return Math.hypot(...d.map((c, i) => c - along * axis[i]!)) < 0.01;
        };
        let shape = group[0]!.shape;
        for (const other of placed) {
            const its = turnedOf.get(other)!;
            if (other === group || other.length !== group.length || its.unturned !== 0 || fusedInto.has(other) || fused.has(other)) continue;
            const member = other.find(({ radius, angle, z }) => onAxis([radius * Math.cos(angle), radius * Math.sin(angle), z]));
            if (member === undefined) continue;
            // Its axis, turned round the wheel's from its group's first to this member
            const turn = member.angle - other[0]!.angle;
            const [ax, ay, az] = direction(its.axis);
            const memberAxis: Vec = [ax * Math.cos(turn) - ay * Math.sin(turn), ax * Math.sin(turn) + ay * Math.cos(turn), az];
            if (Math.abs(Math.abs(dot(memberAxis, axis)) - 1) > 1e-4) continue;
            const union = boolean(oc, "Fuse", [shape], [member.shape]);
            if (explore(oc, union, "TopAbs_SOLID").length !== 1) continue;
            shape = explore(oc, union, "TopAbs_SOLID")[0]!;
            fusedInto.set(other, group);
        }
        if (shape !== group[0]!.shape) fused.set(group, shape);
    }

    const solids: MecanumSolid[] = [];
    const manual: unknown[] = [];
    for (const group of placed) {
        if (fusedInto.has(group)) continue;
        const first = group[0]!;
        const copies = group.length;
        const shape = fused.get(group) ?? first.shape;
        const turned = shape === first.shape ? turnedOf.get(group)! : measureTurned(oc, shape, first.index, first.color);
        if (turned.unturned === 0) {
            solids.push({
                index: first.index,
                ...(first.color === undefined ? {} : { color: first.color }),
                volume: round(volume(oc, shape)),
                shape: { revolve: turned.profile },
                origin: toWheel(turned.origin),
                x: direction(turned.across),
                z: direction(turned.axis),
                copies
            });
            continue;
        }
        if (shape !== first.shape) throw new Error(`Solid ${first.index}, fused with those on its axis, isn't turned`);
        const prism = measureSolid(oc, first.shape, first.index, first.color);
        if (prism.unprismatic === 0) {
            // The measured frame shares the file's origin: its columns are its axes in the file
            const column = (i: number): number[] => prism.frame.map((row) => row[i]!);
            solids.push({
                index: first.index,
                ...(first.color === undefined ? {} : { color: first.color }),
                volume: round(first.volume),
                shape: { extrude: prism.layers.map(({ bottom, top, faces }) => ({ bottom, top, faces })) },
                origin: toWheel([0, 0, 0]),
                x: direction(column(0)),
                z: direction(column(2)),
                copies
            });
            continue;
        }
        manual.push({
            indices: group.map(({ index }) => index),
            color: first.color,
            volume: round(first.volume),
            centroid: { radius: round(first.radius), angle: round((first.angle * 180) / Math.PI), z: round(first.z) },
            unprismatic: prism.unprismatic,
            axis: direction(column2(prism.frame)),
            unturned: turned.unturned
        });
    }
    return {
        diameter: frame.diameter,
        width: frame.width,
        volume: round(info.reduce((sum, { volume }) => sum + volume, 0)),
        fileFrame: { center: frame.center.map(round) as Vec, axes: frame.axes },
        solids,
        manual
    };
}

const column2 = (frame: number[][]): number[] => frame.map((row) => row[2]!);

const script = scriptArguments(import.meta.url);
if (script !== null) {
    const [file, model, ...indices] = script;
    if (file === undefined || model === undefined) {
        console.error("Usage: npx tsx featurescripts/wheels/lib/measureMecanum.ts <file.step> <model> [solid index...]");
        process.exit(1);
    }
    const oc = await loadKernel();
    const measured = measureMecanum(oc, readFileSync(file), indices.length ? indices.map(Number) : undefined);
    if (indices.length) {
        console.log(JSON.stringify(measured, undefined, 2));
    } else {
        const folder = join(dirname(dirname(modulePath(import.meta.url))), "vendor", "mecanum");
        mkdirSync(folder, { recursive: true });
        const { manual, ...kept } = measured;
        writeFileSync(join(folder, `${model.replace("/", "-")}.json`), JSON.stringify(kept) + "\n");
        // Its size and volume, which every kind's model has (`ModelMeasurements`): its solids are all it's built from
        const sized = { diameter: kept.diameter, width: kept.width, outline: [], cuts: [], volume: kept.volume, reducedVolume: kept.volume };
        writeFileSync(join(dirname(folder), "models", `${model.replace("/", "-")}.json`), JSON.stringify(sized) + "\n");
        console.log(`${model}: ${measured.diameter} x ${measured.width} mm, ${measured.solids.length} solids measured, ${manual.length} by hand`);
        console.log(JSON.stringify(manual, undefined, 2));
    }
    process.exit(0);
}
