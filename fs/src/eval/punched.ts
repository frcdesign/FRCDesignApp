/**
 * Round holes straight through a solid's flat faces, made in brepkit's JSON for a solid: each is a loop in the faces it
 * goes through, and a round face between them. A boolean finds the same holes by trying every face on every other, which
 * takes seconds for a tube with hundreds. Lengths are in millimeters.
 */

import type { Brep, BrepEdge, BrepFace } from "./offset-faces.ts";
import { add, cross, dot, norm, perpendicular, scale, sub, unit, type Vec3 } from "./vectors.ts";

/** How near to anything else a hole can be and still be made here: closer, and a boolean decides. */
const CLEAR = 1e-3;
/** How near two flat faces are to be in one plane */
const SAME = 1e-7;
const PARALLEL = 1e-9;
const ARC_POINTS = 16;

/** What a hole takes: a cylinder from `from` to `to` along its axis. */
export interface Drill {
    origin: Vec3;
    axis: Vec3;
    radius: number;
    /** Any point on its seam. A hole's is there too, as a cut's is: brepkit can hang joining what touches one with another. */
    seam: Vec3;
    from: number;
    to: number;
}

interface Box {
    least: Vec3;
    most: Vec3;
}

interface Circle {
    center: Vec3;
    axis: Vec3;
    radius: number;
}

/** A loop around a face: its edges as points, and how far a point in its plane is from it, or less. */
interface Loop {
    points: readonly Vec3[];
    /** A whole circle's, which is quicker to tell if a point is in */
    circle?: Circle;
    distance: (p: Vec3) => number;
}

interface Face {
    face: BrepFace & { reversed?: boolean };
    box: Box;
    /** A flat face's, out of the solid, and how far along it the face is */
    plane?: { normal: Vec3; at: number; loops: Loop[] };
}

interface Punched {
    brep: Brep;
    /** Which of the drills each face after the solid's own is around */
    rounds: number[];
    /** The drills that aren't made: they only partly go through, or are too near something */
    left: number[];
}

export function punched(brep: Brep, drills: readonly Drill[]): Punched | undefined {
    const places = new Map(brep.vertices.map(({ id, position }) => [id, position]));
    const edges = new Map(brep.edges.map((edge) => [edge.id, edge]));
    const faces: Face[] = [];
    for (const face of brep.faces) {
        const found = readFace(face, edges, places);
        if (found === undefined) return undefined;
        faces.push(found);
    }
    const next = (items: readonly { id: number }[]) => items.reduce((most, { id }) => Math.max(most, id), -1) + 1;
    let [vertex, edge, face] = [next(brep.vertices), next(brep.edges), next(brep.faces)];
    const made: Punched = { brep: { ...brep, vertices: [...brep.vertices], edges: [...brep.edges], faces: [] }, rounds: [], left: [] };

    const isApart = (a: Box, b: Box) => a.least.some((least, i) => least > b.most[i]! + CLEAR || b.least[i]! > a.most[i]! + CLEAR);
    /** The flat faces a drill goes through, in order, or undefined if it isn't a hole straight through them. */
    const through = (drill: Drill): { at: number; face: Face }[] | undefined => {
        const box = around(drill);
        const crossed: { at: number; face: Face }[] = [];
        for (const each of faces) {
            if (isApart(each.box, box)) continue;
            const { plane } = each;
            if (plane === undefined) return undefined;
            const slant = dot(plane.normal, drill.axis);
            if (Math.abs(slant) < PARALLEL) {
                if (Math.abs(dot(plane.normal, drill.origin) - plane.at) > drill.radius + CLEAR) continue;
                return undefined;
            }
            if (Math.abs(slant) < 1 - PARALLEL) return undefined;
            const at = (plane.at - dot(plane.normal, drill.origin)) / slant;
            // One that ends on a face goes through it, unless the solid is on the other side of it
            const [before, after] = [at - drill.from, drill.to - at];
            const isOn = [before, after].map((past) => Math.abs(past) < SAME);
            if ([before, after].some((past, i) => !isOn[i] && Math.abs(past) < CLEAR)) return undefined;
            if (slant < 0 ? isOn[1] || before < -SAME || after < 0 : isOn[0] || after < -SAME || before < 0) continue;
            const center = add(drill.origin, scale(drill.axis, at));
            if (plane.loops.some((loop) => loop.distance(center) < drill.radius + CLEAR)) return undefined;
            if (isWithin(plane, center)) crossed.push({ at, face: each });
        }
        crossed.sort((a, b) => a.at - b.at);
        const isIn = (each: { face: Face }) => dot(each.face.plane!.normal, drill.axis) < 0;
        // Into the solid, then out of it, each time
        return crossed.length && crossed.length % 2 === 0 && crossed.every((each, i) => isIn(each) === (i % 2 === 0)) ? crossed : undefined;
    };

    drills.forEach((drill, index) => {
        const crossed = through(drill);
        if (crossed === undefined) {
            made.left.push(index);
            return;
        }
        const out = sub(drill.seam, drill.origin);
        const x = unit(sub(out, scale(drill.axis, dot(out, drill.axis))));
        const rims = crossed.map(({ at, face: { plane, face: flat } }) => {
            const center = add(drill.origin, scale(drill.axis, at));
            const id = vertex++;
            made.brep.vertices.push({ id, position: add(center, scale(x, drill.radius)) });
            // Clockwise around the face's own normal, as a hole's loop is, whichever side of it the solid is on
            const axis = scale(plane!.normal, flat.reversed ? -1 : 1);
            const circle = { center, axis, radius: drill.radius };
            const rim = { id: edge++, startVertex: id, endVertex: id, curveType: "circle", curveParams: { ...circle, xAxis: x } };
            made.brep.edges.push(rim);
            flat.innerWires.push({ edges: [rim.id], orientations: [false] });
            plane!.loops.push(circleLoop(circle));
            return { rim, vertex: id, at, isAlong: dot(axis, drill.axis) > 0 };
        });
        for (let i = 0; i < rims.length; i += 2) {
            const [start, end] = [rims[i]!, rims[i + 1]!];
            const seam = { id: edge++, startVertex: start.vertex, endVertex: end.vertex, curveType: "line", curveParams: null };
            made.brep.edges.push(seam);
            const round: Face["face"] = {
                id: face++,
                outerWireEdges: [start.rim.id, seam.id, end.rim.id, seam.id],
                outerWireOrientations: [start.isAlong, true, !end.isAlong, false],
                innerWires: [],
                reversed: true,
                surfaceType: "cylinder",
                surfaceParams: { origin: drill.origin, axis: drill.axis, radius: drill.radius, refDir: perpendicular(drill.axis) } as { origin: Vec3; axis: Vec3; radius: number }
            };
            faces.push({ face: round, box: around({ ...drill, from: start.at, to: end.at }) });
            made.rounds.push(index);
        }
    });
    made.brep.faces = faces.map((each) => each.face);
    return made.rounds.length ? made : undefined;
}

function readFace(face: BrepFace & { reversed?: boolean }, edges: ReadonlyMap<number, BrepEdge>, places: ReadonlyMap<number, Vec3>): Face | undefined {
    const own = { ...face, innerWires: face.innerWires.map((wire) => ({ ...wire })) };
    const wires = [{ edges: face.outerWireEdges, orientations: face.outerWireOrientations }, ...face.innerWires];
    const loops: Loop[] = [];
    for (const wire of wires) {
        const pieces = wire.edges.map((id, i) => pieceOf(edges.get(id)!, wire.orientations[i]!, places));
        if (pieces.some((piece) => piece === undefined)) return undefined;
        const [only] = pieces;
        if (pieces.length === 1 && only!.circle) {
            loops.push(only!);
            continue;
        }
        loops.push({ points: pieces.flatMap((piece) => piece!.points), distance: (p) => Math.min(...pieces.map((piece) => piece!.distance(p))) });
    }
    if (face.surfaceType === "plane") {
        const { normal, d } = face.surfaceParams;
        const side = face.reversed ? -1 : 1;
        return { face: own, box: boxOf(loops[0]!.points, 0), plane: { normal: scale(normal, side), at: d * side, loops } };
    }
    // Between its edges, a cylinder bulges by less than its radius; another surface might by any amount
    const isStraight = face.surfaceType === "cylinder" || face.surfaceType === "cone";
    if (!isStraight) return undefined;
    return { face: own, box: boxOf(loops.flatMap(({ points }) => points), 0) };
}

/** An edge from its start to its end, along its loop: some of its points, without the last. */
function pieceOf({ curveType, curveParams, startVertex, endVertex }: BrepEdge, isForward: boolean, places: ReadonlyMap<number, Vec3>): Loop | undefined {
    const [start, end] = [places.get(startVertex)!, places.get(endVertex)!];
    if (curveType === "line") {
        const along = sub(end, start);
        const size = dot(along, along) || 1;
        const distance = (p: Vec3) => {
            const t = Math.max(0, Math.min(1, dot(sub(p, start), along) / size));
            return norm(sub(p, add(start, scale(along, t))));
        };
        return { points: [isForward ? start : end], distance };
    }
    if (curveType !== "circle") return undefined;
    const circle = curveParams as Circle;
    const { center, axis, radius } = circle;
    if (startVertex === endVertex) return circleLoop(circle, start);
    const x = unit(sub(start, center));
    const y = cross(axis, x);
    const angle = Math.atan2(dot(sub(end, center), y), dot(sub(end, center), x));
    const sweep = angle <= 0 ? angle + 2 * Math.PI : angle;
    const points = Array.from({ length: ARC_POINTS + 1 }, (_, i) => onCircle(center, x, y, radius, (sweep * i) / ARC_POINTS));
    // Off the end of the arc it's farther than this, never nearer
    return { points: (isForward ? points : points.reverse()).slice(0, -1), distance: fromCircle(circle) };
}

function circleLoop(circle: Circle, start?: Vec3): Loop {
    const { center, axis, radius } = circle;
    const x = start ? unit(sub(start, center)) : perpendicular(axis);
    const y = cross(axis, x);
    // A little outside, so that their box holds the whole circle
    const over = radius / Math.cos(Math.PI / (2 * ARC_POINTS));
    const points = Array.from({ length: 2 * ARC_POINTS }, (_, i) => onCircle(center, x, y, over, (Math.PI * i) / ARC_POINTS));
    return { points, circle, distance: fromCircle(circle) };
}

function onCircle(center: Vec3, x: Vec3, y: Vec3, radius: number, angle: number): Vec3 {
    return add(center, add(scale(x, radius * Math.cos(angle)), scale(y, radius * Math.sin(angle))));
}

function fromCircle({ center, axis, radius }: Circle): (p: Vec3) => number {
    return (p) => {
        const from = sub(p, center);
        const along = dot(from, axis);
        return Math.hypot(norm(sub(from, scale(axis, along))) - radius, along);
    };
}

/** Whether a point in a flat face's plane is in the face, and not in a hole in it. */
function isWithin({ normal, loops }: NonNullable<Face["plane"]>, p: Vec3): boolean {
    const x = perpendicular(normal);
    const y = cross(normal, x);
    const flat = (q: Vec3) => [dot(sub(q, p), x), dot(sub(q, p), y)] as const;
    const holds = ({ points, circle }: Loop) => {
        if (circle) return norm(sub(p, circle.center)) < circle.radius;
        let isIn = false;
        let [fromX, fromY] = flat(points.at(-1)!);
        for (const point of points) {
            const [toX, toY] = flat(point);
            if (fromY > 0 !== toY > 0 && fromX - (fromY * (toX - fromX)) / (toY - fromY) > 0) isIn = !isIn;
            [fromX, fromY] = [toX, toY];
        }
        return isIn;
    };
    return holds(loops[0]!) && !loops.slice(1).some(holds);
}

function around({ origin, axis, radius, from, to }: Drill): Box {
    const ends = [from, to].map((at) => add(origin, scale(axis, at)));
    const reach = axis.map((along) => radius * Math.sqrt(Math.max(0, 1 - along * along)));
    const { least, most } = boxOf(ends, 0);
    return { least: least.map((value, i) => value - reach[i]!) as Vec3, most: most.map((value, i) => value + reach[i]!) as Vec3 };
}

function boxOf(points: readonly Vec3[], by: number): Box {
    const least: Vec3 = [Infinity, Infinity, Infinity];
    const most: Vec3 = [-Infinity, -Infinity, -Infinity];
    for (const point of points) {
        for (let i = 0; i < 3; i++) {
            least[i] = Math.min(least[i]!, point[i]! - by);
            most[i] = Math.max(most[i]!, point[i]! + by);
        }
    }
    return { least, most };
}
