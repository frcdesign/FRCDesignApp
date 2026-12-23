/**
 * A closed profile revolved all the way around an axis, as a STEP file: a face for each of its lines and arcs, whole
 * around the axis, with one seam.
 *
 * brepkit's own revolve splits a profile with an arc in it into quarters, and its API makes no other whole face than a
 * profile of lines gives. Its STEP reader makes them all, so `Solids.revolve` reads this.
 */

import type { Piece } from "./regions.ts";
import { add, cross, scale, type Vec3 } from "./vectors.ts";

/** Where a profile is: its points are (distance from the axis, distance along it), in millimeters. */
export interface RevolveFrame {
    origin: Vec3;
    axis: Vec3;
    /** From the axis toward the profile */
    out: Vec3;
}

/** How near the axis is on it, in millimeters */
const ON_AXIS = 1e-7;

/** `loop` counterclockwise, or undefined for one with a spline, or that this can't make. */
export function revolvedStep(loop: readonly Piece[], frame: RevolveFrame): string | undefined {
    if (loop.length < 2 || loop.some((piece) => piece.kind === "spline")) return undefined;
    const lines: string[] = [];
    const push = (entity: string): string => `#${lines.push(`#${lines.length + 1} = ${entity};`)}`;
    const vector = (kind: string, p: Vec3) => push(`${kind}('', (${p.map(real).join(", ")}))`);
    const point = (r: number, z: number) => vector("CARTESIAN_POINT", at(frame, r, z));
    const placement = (z: number, axis: Vec3) =>
        push(`AXIS2_PLACEMENT_3D('', ${point(0, z)}, ${vector("DIRECTION", axis)}, ${vector("DIRECTION", frame.out)})`);
    const down = scale(frame.axis, -1);

    const corners = loop.map(({ start: [r, z] }) => {
        const vertex = push(`VERTEX_POINT('', ${point(Math.abs(r) < ON_AXIS ? 0 : r, z)})`);
        if (Math.abs(r) < ON_AXIS) return { vertex };
        const circle = push(`CIRCLE('', ${placement(z, frame.axis)}, ${real(r)})`);
        return { vertex, circle: push(`EDGE_CURVE('', ${vertex}, ${vertex}, ${circle}, .T.)`) };
    });
    const oriented = (edge: string, forward: boolean) => push(`ORIENTED_EDGE('', *, *, ${edge}, ${forward ? ".T." : ".F."})`);
    const bound = (kind: string, edges: readonly string[]) => push(`${kind}('', ${push(`EDGE_LOOP('', (${edges.join(", ")}))`)}, .T.)`);
    const faces: string[] = [];
    for (const [i, piece] of loop.entries()) {
        const [from, to] = [corners[i]!, corners[(i + 1) % loop.length]!];
        const [[r0, z0], [r1, z1]] = [piece.start, piece.end];
        if (piece.kind === "line" && from.circle === undefined && to.circle === undefined) continue;
        // Its outside is on the right of a counterclockwise profile, whose circles go around with it on their left
        const rims = [...(from.circle ? [oriented(from.circle, true)] : []), ...(to.circle ? [oriented(to.circle, false)] : [])];
        if (piece.kind === "line" && Math.abs(z1 - z0) < ON_AXIS) {
            const surface = push(`PLANE('', ${placement(z0, r1 > r0 ? down : frame.axis)})`);
            const outerFirst = r0 > r1 ? rims : [...rims].reverse();
            const bounds = outerFirst.map((rim, k) => bound(k === 0 ? "FACE_OUTER_BOUND" : "FACE_BOUND", [rim]));
            faces.push(push(`ADVANCED_FACE('', (${bounds.join(", ")}), ${surface}, .T.)`));
            continue;
        }
        let surface: string;
        let curve: string;
        let outward: boolean;
        if (piece.kind === "line") {
            const [dr, dz] = [r1 - r0, z1 - z0];
            const along = push(`VECTOR('', ${vector("DIRECTION", scale(add(scale(frame.out, dr), scale(frame.axis, dz)), 1 / Math.hypot(dr, dz)))}, 1.)`);
            curve = push(`LINE('', ${point(r0, z0)}, ${along})`);
            outward = dz > 0;
            if (Math.abs(dr) < ON_AXIS) {
                surface = push(`CYLINDRICAL_SURFACE('', ${placement(z0, frame.axis)}, ${real(r0)})`);
            } else {
                // From its wide end, along the axis the way it widens
                const [r, z] = r1 > r0 ? [r1, z1] : [r0, z0];
                surface = push(`CONICAL_SURFACE('', ${placement(z, dr * dz > 0 ? frame.axis : down)}, ${real(r)}, ${real(Math.atan2(Math.abs(dr), Math.abs(dz)))})`);
            }
        } else if (piece.kind === "arc") {
            const [r, z] = piece.center;
            // Counterclockwise from out toward the axis is about the direction that takes it there
            const about = scale(cross(frame.out, frame.axis), Math.sign(piece.sweep));
            const center = push(`AXIS2_PLACEMENT_3D('', ${point(r, z)}, ${vector("DIRECTION", about)}, ${vector("DIRECTION", frame.out)})`);
            curve = push(`CIRCLE('', ${center}, ${real(piece.radius)})`);
            outward = piece.sweep > 0;
            // A torus that crosses itself has parts brepkit can't tell apart
            if (Math.abs(r) >= ON_AXIS && r < piece.radius) return undefined;
            surface =
                Math.abs(r) < ON_AXIS
                    ? push(`SPHERICAL_SURFACE('', ${placement(z, frame.axis)}, ${real(piece.radius)})`)
                    : push(`TOROIDAL_SURFACE('', ${placement(z, frame.axis)}, ${real(r)}, ${real(piece.radius)})`);
        } else {
            return undefined;
        }
        const seam = push(`EDGE_CURVE('', ${from.vertex}, ${to.vertex}, ${curve}, .T.)`);
        const around = [
            ...(from.circle ? [oriented(from.circle, true)] : []),
            oriented(seam, true),
            ...(to.circle ? [oriented(to.circle, false)] : []),
            oriented(seam, false)
        ];
        faces.push(push(`ADVANCED_FACE('', (${bound("FACE_OUTER_BOUND", around)}), ${surface}, ${outward ? ".T." : ".F."})`));
    }
    const solid = push(`MANIFOLD_SOLID_BREP('', ${push(`CLOSED_SHELL('', (${faces.join(", ")}))`)})`);
    const length = push("( LENGTH_UNIT() NAMED_UNIT(*) SI_UNIT(.MILLI.,.METRE.) )");
    const angle = push("( NAMED_UNIT(*) PLANE_ANGLE_UNIT() SI_UNIT($,.RADIAN.) )");
    const context = push(
        `( GEOMETRIC_REPRESENTATION_CONTEXT(3) GLOBAL_UNIT_ASSIGNED_CONTEXT((${length}, ${angle})) REPRESENTATION_CONTEXT('', '') )`
    );
    push(`ADVANCED_BREP_SHAPE_REPRESENTATION('', (${solid}), ${context})`);
    return `ISO-10303-21;\nHEADER;\nFILE_DESCRIPTION((''), '2;1');\nFILE_NAME('', '', (''), (''), '', '', '');\nFILE_SCHEMA(('AUTOMOTIVE_DESIGN'));\nENDSEC;\nDATA;\n${lines.join("\n")}\nENDSEC;\nEND-ISO-10303-21;\n`;
}

function at({ origin, axis, out }: RevolveFrame, r: number, z: number): Vec3 {
    return add(origin, add(scale(out, r), scale(axis, z)));
}

function real(value: number): string {
    return value.toExponential(16).toUpperCase().replace("E+", "E");
}
