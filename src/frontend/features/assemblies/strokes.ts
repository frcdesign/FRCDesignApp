import {
    type Object3D,
    SphereGeometry,
    Mesh,
    MeshBasicMaterial,
    Vector3
} from "three";
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js";
import { LineSegments2 } from "three/examples/jsm/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/examples/jsm/lines/LineSegmentsGeometry.js";
import type { Vec3 } from "../../../../skill/src/assembly/frames.ts";
import { threeColor } from "./three-color";

/** A line over the drawing, seen through whatever is in front of it. */
export interface Stroke {
    key: string;
    /** What its points are on, and move with. The robot itself, without. */
    part?: string;
    /** In that part's own axes, in meters. */
    points: readonly Vec3[];
    color: string;
    /** In pixels. */
    width: number;
    /** Whether a click on it is for it, rather than what's behind it. */
    isPickable?: boolean;
    /** Whether each of its points is marked. */
    hasEnds?: boolean;
}

/** How large what marks a point is, for how wide its line is. */
const END = 1.6;

/** Draws strokes on the parts they're on. */
export class Strokes {
    private drawn: { stroke: Stroke; on: Object3D; mark: Object3D }[] = [];
    private readonly lines = new Map<string, LineMaterial>();
    private readonly ends = new Map<string, MeshBasicMaterial>();

    show(
        strokes: readonly Stroke[],
        bodyOf: (part: string | undefined) => Object3D | undefined
    ): void {
        this.clear();
        for (const stroke of strokes) {
            const on = bodyOf(stroke.part);
            if (!on || stroke.points.length === 0) continue;
            const mark = this.markOf(stroke);
            on.add(mark);
            this.drawn.push({ stroke, on, mark });
        }
    }

    /** The pickable one nearest a point of the canvas, within reach of it. */
    near(
        [x, y]: [number, number],
        toPixels: (at: Vector3) => [number, number],
        reach: number
    ): string | undefined {
        let nearest: { key: string; by: number } | undefined;
        for (const { stroke, on } of this.drawn) {
            if (!stroke.isPickable || !isSeen(on)) continue;
            on.updateWorldMatrix(true, false);
            const ends = stroke.points.map((point) =>
                toPixels(on.localToWorld(new Vector3(...point)))
            );
            for (let i = 1; i < ends.length; i++) {
                const [[ax, ay], [bx, by]] = [ends[i - 1], ends[i]];
                const long = (bx - ax) ** 2 + (by - ay) ** 2;
                const along = (x - ax) * (bx - ax) + (y - ay) * (by - ay);
                const t = long ? Math.max(0, Math.min(1, along / long)) : 0;
                const away = Math.hypot(
                    x - ax - t * (bx - ax),
                    y - ay - t * (by - ay)
                );
                if (away < (nearest?.by ?? reach)) {
                    nearest = { key: stroke.key, by: away };
                }
            }
        }
        return nearest?.key;
    }

    /** Has what marks a point the same size however close it's looked at. */
    scale(metersPerPixel: number): void {
        for (const { stroke, mark } of this.drawn) {
            if (!stroke.hasEnds) continue;
            const size = stroke.width * END * metersPerPixel;
            for (const each of mark.children) each.scale.setScalar(size);
        }
    }

    dispose(): void {
        this.clear();
        for (const material of [
            ...this.lines.values(),
            ...this.ends.values()
        ]) {
            material.dispose();
        }
    }

    clear(): void {
        for (const { mark } of this.drawn) {
            mark.removeFromParent();
            mark.traverse((each) => (each as Mesh).geometry.dispose());
        }
        this.drawn = [];
    }

    private markOf({ points, color, width, hasEnds }: Stroke): Object3D {
        const pairs = points
            .slice(1)
            .flatMap((point, i) => [...points[i], ...point]);
        const mark = new LineSegments2(
            // One that has only started has no length yet
            new LineSegmentsGeometry().setPositions(
                pairs.length ? pairs : [...points[0], ...points[0]]
            ),
            this.lineOf(color, width)
        );
        mark.userData.isTag = true;
        mark.renderOrder = 2;
        if (!hasEnds) return mark;
        const end = this.endOf(color);
        for (const point of points) {
            const dot = new Mesh(new SphereGeometry(1, 12, 8), end);
            dot.position.set(...point);
            dot.renderOrder = 2;
            mark.add(dot);
        }
        return mark;
    }

    private lineOf(color: string, linewidth: number): LineMaterial {
        const key = `${color} ${linewidth}`;
        const known = this.lines.get(key);
        if (known) return known;
        const made = new LineMaterial({
            color: threeColor(color),
            linewidth,
            depthTest: false,
            transparent: true
        });
        this.lines.set(key, made);
        return made;
    }

    private endOf(color: string): MeshBasicMaterial {
        const known = this.ends.get(color);
        if (known) return known;
        const made = new MeshBasicMaterial({
            color: threeColor(color),
            depthTest: false,
            transparent: true
        });
        this.ends.set(color, made);
        return made;
    }
}

function isSeen(object: Object3D | null): boolean {
    for (let each = object; each; each = each.parent) {
        if (!each.visible) return false;
    }
    return true;
}
