/**
 * A `GeometryEngine` (see icons.ts) backed by GEOS compiled to WebAssembly (the `geos-wasm` package), calling its C API
 * as shapely does, so icons come out as shapely drew them. The WebAssembly is inlined in the package, so this runs in
 * Node, a Worker and the browser alike.
 */

import initGeosJs from "geos-wasm";
import { type GeometryEngine, type Shape, type XY, setGeometryEngine } from "./icons.ts";

type Ptr = number;

/** The parts of geos-wasm's API used here (its global-context C functions, and the Emscripten module). */
interface Geos {
    Module: {
        _malloc(size: number): Ptr;
        _free(ptr: Ptr): void;
        HEAPF64: Float64Array;
        HEAPU32: Uint32Array;
    };
    GEOSGeom_destroy(g: Ptr): void;
    GEOSGeom_clone(g: Ptr): Ptr;
    GEOSGeomTypeId(g: Ptr): number;
    GEOSisEmpty(g: Ptr): number;
    GEOSCoordSeq_copyFromBuffer(buf: Ptr, size: number, hasZ: number, hasM: number): Ptr;
    GEOSCoordSeq_copyToBuffer(s: Ptr, buf: Ptr, hasZ: number, hasM: number): number;
    GEOSCoordSeq_getSize(s: Ptr, size: Ptr): number;
    GEOSGeom_getCoordSeq(g: Ptr): Ptr;
    GEOSGeom_createPoint(s: Ptr): Ptr;
    GEOSGeom_createLineString(s: Ptr): Ptr;
    GEOSGeom_createLinearRing(s: Ptr): Ptr;
    GEOSGeom_createPolygon(shell: Ptr, holes: Ptr, count: number): Ptr;
    GEOSGeom_createCollection(type: number, geoms: Ptr, count: number): Ptr;
    GEOSGetExteriorRing(g: Ptr): Ptr;
    GEOSGetNumInteriorRings(g: Ptr): number;
    GEOSGetInteriorRingN(g: Ptr, n: number): Ptr;
    GEOSGetNumGeometries(g: Ptr): number;
    GEOSGetGeometryN(g: Ptr, n: number): Ptr;
    GEOSBufferWithStyle(g: Ptr, width: number, quadSegs: number, cap: number, join: number, mitre: number): Ptr;
    GEOSUnaryUnion(g: Ptr): Ptr;
    GEOSDifference(a: Ptr, b: Ptr): Ptr;
    GEOSIntersection(a: Ptr, b: Ptr): Ptr;
    GEOSTopologyPreserveSimplify(g: Ptr, tolerance: number): Ptr;
    GEOSArea(g: Ptr, area: Ptr): number;
    GEOSCovers(a: Ptr, b: Ptr): number;
    GEOSGeom_getXMin(g: Ptr, value: Ptr): number;
    GEOSGeom_getYMin(g: Ptr, value: Ptr): number;
    GEOSGeom_getXMax(g: Ptr, value: Ptr): number;
    GEOSGeom_getYMax(g: Ptr, value: Ptr): number;
}

const POINT = 0;
const LINESTRING = 1;
const LINEARRING = 2;
const POLYGON = 3;
const MULTIPOLYGON = 6;
const COLLECTION = 7;
const JOIN_ROUND = 1;
const MITRE_LIMIT = 5.0;

/** numpy's `round(x, digits)`: scaled, rounded half to even (`rint`), scaled back. */
export function npRound(value: number, digits: number): number {
    const scale = 10 ** digits;
    const scaled = value * scale;
    const floor = Math.floor(scaled);
    const rest = scaled - floor;
    let rounded = rest < 0.5 ? floor : rest > 0.5 ? floor + 1 : floor % 2 === 0 ? floor : floor + 1;
    if (rounded === 0 && (scaled < 0 || Object.is(scaled, -0))) rounded = -0;
    return rounded / scale;
}

class GeosShape implements Shape {
    readonly kind = "shape";
    constructor(readonly ptr: Ptr) {}
}

export function geosEngine(geos: Geos): GeometryEngine {
    const heap = geos.Module;
    const finalizer = new FinalizationRegistry<Ptr>((ptr) => geos.GEOSGeom_destroy(ptr));

    function own(ptr: Ptr): GeosShape {
        if (!ptr) throw new Error("GEOS operation failed");
        const shape = new GeosShape(ptr);
        finalizer.register(shape, ptr);
        return shape;
    }

    const ptr = (shape: Shape): Ptr => (shape as GeosShape).ptr;

    function sequence(points: readonly XY[]): Ptr {
        const buffer = heap._malloc(Math.max(1, points.length) * 16);
        const values = heap.HEAPF64;
        points.forEach(([x, y], i) => {
            values[buffer / 8 + 2 * i] = x;
            values[buffer / 8 + 2 * i + 1] = y;
        });
        const result = geos.GEOSCoordSeq_copyFromBuffer(buffer, points.length, 0, 0);
        heap._free(buffer);
        return result;
    }

    function coordinates(g: Ptr): XY[] {
        const sequence = geos.GEOSGeom_getCoordSeq(g);
        const sizePtr = heap._malloc(4);
        geos.GEOSCoordSeq_getSize(sequence, sizePtr);
        const size = heap.HEAPU32[sizePtr / 4]!;
        heap._free(sizePtr);
        const buffer = heap._malloc(Math.max(1, size) * 16);
        geos.GEOSCoordSeq_copyToBuffer(sequence, buffer, 0, 0);
        const values = heap.HEAPF64;
        const points: XY[] = [];
        for (let i = 0; i < size; i++) points.push([values[buffer / 8 + 2 * i]!, values[buffer / 8 + 2 * i + 1]!]);
        heap._free(buffer);
        return points;
    }

    function pointers(values: readonly Ptr[]): Ptr {
        const array = heap._malloc(Math.max(1, values.length) * 4);
        heap.HEAPU32.set(values, array / 4);
        return array;
    }

    function polygonOf(rings: readonly Ptr[]): Ptr {
        const holes = pointers(rings.slice(1));
        const result = geos.GEOSGeom_createPolygon(rings[0]!, holes, rings.length - 1);
        heap._free(holes);
        return result;
    }

    function collection(type: number, members: readonly Ptr[]): Ptr {
        const array = pointers(members);
        const result = geos.GEOSGeom_createCollection(type, array, members.length);
        heap._free(array);
        return result;
    }

    /** A copy of g with each coordinate mapped (as shapely's `set_coordinates` sets them). */
    function mapped(g: Ptr, map: (point: XY) => XY): Ptr {
        if (geos.GEOSisEmpty(g)) return geos.GEOSGeom_clone(g);
        const type = geos.GEOSGeomTypeId(g);
        const mappedSequence = (line: Ptr): Ptr => sequence(coordinates(line).map(map));
        switch (type) {
            case POINT:
                return geos.GEOSGeom_createPoint(mappedSequence(g));
            case LINESTRING:
                return geos.GEOSGeom_createLineString(mappedSequence(g));
            case LINEARRING:
                return geos.GEOSGeom_createLinearRing(mappedSequence(g));
            case POLYGON: {
                const rings = [geos.GEOSGetExteriorRing(g)];
                for (let i = 0; i < geos.GEOSGetNumInteriorRings(g); i++) rings.push(geos.GEOSGetInteriorRingN(g, i));
                return polygonOf(rings.map((ring) => geos.GEOSGeom_createLinearRing(mappedSequence(ring))));
            }
            default: {
                const members: Ptr[] = [];
                for (let i = 0; i < geos.GEOSGetNumGeometries(g); i++) members.push(mapped(geos.GEOSGetGeometryN(g, i), map));
                return collection(type, members);
            }
        }
    }

    function double(get: (value: Ptr) => number): number {
        const value = heap._malloc(8);
        try {
            if (!get(value)) throw new Error("GEOS operation failed");
            return heap.HEAPF64[value / 8]!;
        } finally {
            heap._free(value);
        }
    }

    function rings(g: Ptr): XY[][] {
        const result = [coordinates(geos.GEOSGetExteriorRing(g)).slice(0, -1)];
        for (let i = 0; i < geos.GEOSGetNumInteriorRings(g); i++) {
            result.push(coordinates(geos.GEOSGetInteriorRingN(g, i)).slice(0, -1));
        }
        return result;
    }

    return {
        polygon(points) {
            const [first, last] = [points[0], points[points.length - 1]];
            const closed = first && last && first[0] === last[0] && first[1] === last[1] ? points : [...points, first!];
            return own(polygonOf([geos.GEOSGeom_createLinearRing(sequence(closed))]));
        },
        box(x0, y0, x1, y1) {
            return this.polygon([[x1, y0], [x1, y1], [x0, y1], [x0, y0], [x1, y0]]);
        },
        point(center) {
            return own(geos.GEOSGeom_createPoint(sequence([center])));
        },
        lineString(points) {
            return own(geos.GEOSGeom_createLineString(sequence(points)));
        },
        buffer(shape, distance, quadSegs, capStyle = 1) {
            return own(geos.GEOSBufferWithStyle(ptr(shape), distance, quadSegs, capStyle, JOIN_ROUND, MITRE_LIMIT));
        },
        translate(shape, dx, dy) {
            // shapely's affine_transform: a*x + b*y + xoff, with the identity matrix
            if (geos.GEOSisEmpty(ptr(shape))) return shape;
            return own(mapped(ptr(shape), ([x, y]) => [1.0 * x + 0.0 * y + dx, 0.0 * x + 1.0 * y + dy]));
        },
        union(shapes) {
            const members = collection(COLLECTION, shapes.map((shape) => geos.GEOSGeom_clone(ptr(shape))));
            try {
                return own(geos.GEOSUnaryUnion(members));
            } finally {
                geos.GEOSGeom_destroy(members);
            }
        },
        difference(a, b) {
            return own(geos.GEOSDifference(ptr(a), ptr(b)));
        },
        intersection(a, b) {
            return own(geos.GEOSIntersection(ptr(a), ptr(b)));
        },
        roundAndSimplify(shape, digits, tolerance) {
            const rounded = mapped(ptr(shape), ([x, y]) => [npRound(x, digits), npRound(y, digits)]);
            try {
                return own(geos.GEOSTopologyPreserveSimplify(rounded, tolerance));
            } finally {
                geos.GEOSGeom_destroy(rounded);
            }
        },
        polygons(shape) {
            const g = ptr(shape);
            const type = geos.GEOSGeomTypeId(g);
            const members: Ptr[] = [];
            if (type === MULTIPOLYGON || type === COLLECTION) {
                for (let i = 0; i < geos.GEOSGetNumGeometries(g); i++) members.push(geos.GEOSGetGeometryN(g, i));
            } else members.push(g);
            const result: XY[][][] = [];
            for (const member of members) {
                if (geos.GEOSGeomTypeId(member) !== POLYGON) throw new Error("Only polygons can be drawn.");
                if (!geos.GEOSisEmpty(member)) result.push(rings(member));
            }
            return result;
        },
        bounds(shape) {
            const g = ptr(shape);
            return [
                double((v) => geos.GEOSGeom_getXMin(g, v)),
                double((v) => geos.GEOSGeom_getYMin(g, v)),
                double((v) => geos.GEOSGeom_getXMax(g, v)),
                double((v) => geos.GEOSGeom_getYMax(g, v))
            ];
        },
        area(shape) {
            return double((v) => geos.GEOSArea(ptr(shape), v));
        },
        covers(a, b) {
            const result = geos.GEOSCovers(ptr(a), ptr(b));
            if (result === 2) throw new Error("GEOS operation failed");
            return result === 1;
        },
        exterior(shape) {
            return coordinates(geos.GEOSGetExteriorRing(ptr(shape))).slice(0, -1);
        }
    };
}

let loading: Promise<GeometryEngine> | null = null;

/** The GEOS engine, loading GEOS the first time. */
export function loadGeosEngine(): Promise<GeometryEngine> {
    loading ??= initGeosJs().then((geos) => geosEngine(geos as unknown as Geos));
    return loading;
}

/** Sets GEOS as icons' geometry engine (see `setGeometryEngine`). */
export async function useGeos(): Promise<void> {
    setGeometryEngine(await loadGeosEngine());
}
