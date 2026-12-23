/** Offsets of chains of lines and arcs in a plane, as `opOffsetWire` makes them. */

import { reversed, type Piece, type Region } from "./regions.ts";
import { dist, type Point } from "./sketch.ts";

/** How near points are the same, in meters, and directions, in radians */
const TOLERANCE = 1e-8;
const SMOOTH = 1e-6;

/** An edge to offset, and what it's called. */
export interface Source {
    tid: string;
    piece: Piece;
}

export interface Band {
    /** Between the two offsets, or an offset and the chain itself where the other is zero */
    region: Region;
    /** Each piece around the region that's an offset of an edge, with that edge's name */
    sources: Source[];
    /** Each offset's curves, end to end */
    curves: Piece[][];
}

/** The band `outward` and `inward` of each chain the edges make. */
export function offsetBands(edges: readonly Source[], outward: number, inward: number): Band[] {
    if (outward + inward <= TOLERANCE) throw new Error("The offsets make a band with no width");
    return chains(edges).map(({ chain, closed }) => {
        chain.slice(closed ? 0 : 1).forEach(({ piece }, i) => {
            const before = chain[closed ? (i + chain.length - 1) % chain.length : i]!.piece;
            if (chain.length > 1 && turn(before, piece) > SMOOTH) throw new Error("Offsetting edges that meet at a corner isn't supported");
        });
        if (!closed && Math.abs(outward - inward) > TOLERANCE) throw new Error("An open chain can only be offset the same distance both ways");
        // Outward is to the right of a counterclockwise loop
        const loop = closed && area(chain.map(({ piece }) => piece)) < 0 ? chain.map(flipped).reverse() : chain;
        const [right, left] = [outward, -inward].map((distance) => loop.map(({ tid, piece }) => ({ tid, piece: offset(piece, distance) }))) as [Source[], Source[]];
        const back = left.map(flipped).reverse();
        const pieces = (sources: readonly Source[]) => sources.map(({ piece }) => piece);
        const end = (from: readonly Source[], to: readonly Source[]): Piece => ({ kind: "line", start: from.at(-1)!.piece.end, end: to[0]!.piece.start });
        const region: Region = closed
            ? { outer: pieces(right), holes: [pieces(back)], nested: false }
            : { outer: [...pieces(right), end(right, back), ...pieces(back), end(back, right)], holes: [], nested: false };
        const curves = [...(outward > TOLERANCE ? [pieces(right)] : []), ...(inward > TOLERANCE ? [pieces(left)] : [])];
        return { region, sources: [...right, ...back], curves };
    });
}

function flipped({ tid, piece }: Source): Source {
    return { tid, piece: reversed(piece) };
}

/** The edges end to end, in the direction of each chain's first. */
function chains(edges: readonly Source[]): { chain: Source[]; closed: boolean }[] {
    const left = [...edges];
    const found: { chain: Source[]; closed: boolean }[] = [];
    const take = (at: Point, starting: boolean): Source | undefined => {
        const near = (p: Point) => dist(p, at) < TOLERANCE;
        const i = left.findIndex(({ piece }) => near(piece.start) || near(piece.end));
        if (i < 0) return undefined;
        const [next] = left.splice(i, 1);
        return near(starting ? next!.piece.start : next!.piece.end) ? next! : flipped(next!);
    };
    for (let first = left.shift(); first !== undefined; first = left.shift()) {
        const chain = [first];
        const closed = () => dist(chain[0]!.piece.start, chain.at(-1)!.piece.end) < TOLERANCE;
        for (let next = closed() ? undefined : take(chain.at(-1)!.piece.end, true); next !== undefined; next = closed() ? undefined : take(next.piece.end, true)) chain.push(next);
        for (let before = closed() ? undefined : take(chain[0]!.piece.start, false); before !== undefined; before = take(before.piece.start, false)) chain.unshift(before);
        found.push({ chain, closed: closed() });
    }
    return found;
}

/** Which way a piece is going at its start or end. */
function heading(piece: Piece, atEnd: boolean): number {
    if (piece.kind === "spline") throw new Error("Only lines and arcs can be offset");
    if (piece.kind === "line") return Math.atan2(piece.end[1] - piece.start[1], piece.end[0] - piece.start[0]);
    const p = atEnd ? piece.end : piece.start;
    return Math.atan2(p[1] - piece.center[1], p[0] - piece.center[0]) + (Math.sign(piece.sweep) * Math.PI) / 2;
}

function turn(from: Piece, to: Piece): number {
    const angle = heading(to, false) - heading(from, true);
    return Math.abs(Math.atan2(Math.sin(angle), Math.cos(angle)));
}

/** Twice the area pieces enclose, positive when they go counterclockwise. */
function area(pieces: readonly Piece[]): number {
    return pieces.reduce((total, piece) => {
        const chord = piece.start[0] * piece.end[1] - piece.start[1] * piece.end[0];
        return total + chord + (piece.kind === "arc" ? piece.radius ** 2 * (piece.sweep - Math.sin(piece.sweep)) : 0);
    }, 0);
}

/** A piece moved `distance` to its right. */
function offset(piece: Piece, distance: number): Piece {
    if (piece.kind === "spline") throw new Error("Only lines and arcs can be offset");
    if (piece.kind === "line") {
        const length = dist(piece.start, piece.end);
        const across: Point = [((piece.end[1] - piece.start[1]) / length) * distance, (-(piece.end[0] - piece.start[0]) / length) * distance];
        const move = (p: Point): Point => [p[0] + across[0], p[1] + across[1]];
        return { kind: "line", start: move(piece.start), end: move(piece.end) };
    }
    const radius = piece.radius + Math.sign(piece.sweep) * distance;
    if (radius < TOLERANCE) throw new Error("The offset is bigger than the radius of an arc");
    const grow = (p: Point): Point => [
        piece.center[0] + ((p[0] - piece.center[0]) * radius) / piece.radius,
        piece.center[1] + ((p[1] - piece.center[1]) * radius) / piece.radius
    ];
    const start = grow(piece.start);
    return { ...piece, start, end: piece.start === piece.end ? start : grow(piece.end), radius };
}
