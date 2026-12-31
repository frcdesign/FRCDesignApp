/** Which of a part's triangles are beside each other, kept small and quick to work out since a part can have half a million. */

/** Points this close are one, in meters. */
const WELD = 1e-5;
/** How wide a cell is that points are looked up by, in meters: wide enough that few are by a side of one. */
const CELL = 16 * WELD;

export interface Joined {
    /** The triangles that share one of a triangle's sides, 0 to 2 around it. */
    beside: (triangle: number, side: number) => number[];
    /** Whether a drawn edge is along that side. A curved one is drawn finer than the triangles, so none is. */
    isEdge: (triangle: number, side: number) => boolean;
}

export function join(
    triangles: Float32Array,
    edges: ArrayLike<number>
): Joined {
    const sides = triangles.length / 3;
    const weld = welder(sides + edges.length / 3);
    const corners = new Int32Array(sides);
    for (let i = 0; i < sides; i++) corners[i] = weld(triangles, i * 3);

    /** The corner a side goes on to. */
    const nextOf = (side: number) =>
        corners[side % 3 === 2 ? side - 2 : side + 1];
    const lowOf = (side: number) => Math.min(corners[side], nextOf(side));
    const highOf = (side: number) => Math.max(corners[side], nextOf(side));

    // Every side, in order of its lower corner
    const starts = new Int32Array(weld.count() + 1);
    for (let side = 0; side < sides; side++) starts[lowOf(side) + 1]++;
    for (let i = 1; i < starts.length; i++) starts[i] += starts[i - 1];
    const filled = starts.slice();
    const sorted = new Int32Array(sides);
    for (let side = 0; side < sides; side++) {
        sorted[filled[lowOf(side)]++] = side;
    }

    const between = (a: number, b: number) => {
        const found: number[] = [];
        const low = Math.min(a, b);
        for (let i = starts[low]; i < starts[low + 1]; i++) {
            if (highOf(sorted[i]) === Math.max(a, b)) found.push(sorted[i]);
        }
        return found;
    };
    const edgeSides = new Uint8Array(sides);
    for (let i = 0; i < edges.length; i += 6) {
        const [a, b] = [weld(edges, i), weld(edges, i + 3)];
        // One of its ends can be nowhere on the triangles
        if (Math.max(a, b) >= starts.length - 1) continue;
        for (const side of between(a, b)) edgeSides[side] = 1;
    }
    return {
        beside: (triangle, side) => {
            const at = triangle * 3 + side;
            return between(corners[at], nextOf(at))
                .map((each) => Math.floor(each / 3))
                .filter((each) => each !== triangle);
        },
        isEdge: (triangle, side) => edgeSides[triangle * 3 + side] === 1
    };
}

/** Numbers points, the same for those that are as good as one. */
function welder(most: number) {
    const slots = 2 ** Math.ceil(Math.log2(Math.max(most, 8) * 1.5));
    /** The last point of each slot, and the one before each in its slot, counted from 1. */
    const lasts = new Int32Array(slots);
    const befores = new Int32Array(most + 1);
    const points = new Float32Array((most + 1) * 3);
    let count = 0;
    const slotOf = (x: number, y: number, z: number) =>
        (Math.imul(x, 73856093) ^
            Math.imul(y, 19349663) ^
            Math.imul(z, 83492791)) &
        (slots - 1);
    /** The cell over a side the point is by, or the same one. */
    const overFrom = (cell: number, at: number) => {
        const along = at / CELL - cell;
        if (along < WELD / CELL) return cell - 1;
        return along > 1 - WELD / CELL ? cell + 1 : cell;
    };
    const weld = (values: ArrayLike<number>, i: number): number => {
        const x = values[i];
        const y = values[i + 1];
        const z = values[i + 2];
        const cellX = Math.floor(x / CELL);
        const cellY = Math.floor(y / CELL);
        const cellZ = Math.floor(z / CELL);
        const overX = overFrom(cellX, x);
        const overY = overFrom(cellY, y);
        const overZ = overFrom(cellZ, z);
        for (let over = 0; over < 8; over++) {
            if (over & 1 && overX === cellX) continue;
            if (over & 2 && overY === cellY) continue;
            if (over & 4 && overZ === cellZ) continue;
            let id =
                lasts[
                    slotOf(
                        over & 1 ? overX : cellX,
                        over & 2 ? overY : cellY,
                        over & 4 ? overZ : cellZ
                    )
                ];
            for (; id; id = befores[id]) {
                const dx = points[id * 3] - x;
                const dy = points[id * 3 + 1] - y;
                const dz = points[id * 3 + 2] - z;
                if (dx * dx + dy * dy + dz * dz < WELD * WELD) return id - 1;
            }
        }
        const id = ++count;
        points[id * 3] = x;
        points[id * 3 + 1] = y;
        points[id * 3 + 2] = z;
        const slot = slotOf(cellX, cellY, cellZ);
        befores[id] = lasts[slot];
        lasts[slot] = id;
        return id - 1;
    };
    weld.count = () => count;
    return weld;
}
