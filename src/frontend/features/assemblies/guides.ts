import {
    BackSide,
    Box3,
    BufferGeometry,
    ConeGeometry,
    CylinderGeometry,
    Float32BufferAttribute,
    Group,
    type Material,
    Mesh,
    MeshBasicMaterial,
    SphereGeometry
} from "three";
import { Line2 } from "three/examples/jsm/lines/Line2.js";
import { LineGeometry } from "three/examples/jsm/lines/LineGeometry.js";
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js";
import type { SceneLimits } from "../../../../skill/src/assembly/scene.ts";
import { threeColor } from "./three-color";

/** Which are shown. */
export interface GuidesShown {
    hasOrigin: boolean;
    hasLimits: boolean;
}

export interface GuideColors {
    x: string;
    y: string;
    z: string;
    limits: string;
}

/** How long the origin's axes are, in pixels. */
const AXIS = 44;
const ARC_STEP = Math.PI / 48;

/** What's drawn around an assembly to measure it by: its origin, and how far it may reach. */
export class Guides {
    readonly root = new Group();
    private readonly origin = new Group();
    private readonly limits = new Group();

    constructor(private readonly colors: GuideColors) {
        const material = (color: string) =>
            // Seen through the robot standing on it
            new MeshBasicMaterial({
                color: threeColor(color),
                depthTest: false,
                transparent: true
            });
        const axis = (color: string) => {
            const one = new Group();
            const line = new Mesh(
                new CylinderGeometry(1, 1, AXIS, 8),
                material(color)
            );
            line.position.y = AXIS / 2;
            const head = new Mesh(new ConeGeometry(4, 11, 12), material(color));
            head.position.y = AXIS;
            one.add(line, head);
            return one;
        };
        const [x, y, z] = [axis(colors.x), axis(colors.y), axis(colors.z)];
        x.rotation.z = -Math.PI / 2;
        z.rotation.x = Math.PI / 2;
        const middle = new Mesh(new SphereGeometry(3.5), material(colors.z));
        this.origin.add(x, y, z, middle);
        this.origin.traverse((child) => (child.renderOrder = 1));
        this.origin.visible = false;
        this.limits.visible = false;
        this.root.add(this.origin, this.limits);
    }

    load(limits: SceneLimits | undefined): void {
        free(this.limits);
        this.limits.clear();
        if (!limits) return;
        const { frame, reach, height } = limits;
        const color = threeColor(this.colors.limits);
        const line = new LineMaterial({ color, linewidth: 2 });
        const thin = new LineMaterial({ color, linewidth: 1, opacity: 0.6 });
        thin.transparent = true;
        const around = outlineAround(frame, reach);
        this.limits.add(loop(frame, 0, thin), loop(around, 0, line));
        if (height === undefined) return;
        const sides = new Mesh(
            wall(around, height),
            new MeshBasicMaterial({
                color,
                // Only the far ones, or the near ones would tint the robot
                side: BackSide,
                transparent: true,
                opacity: 0.1,
                depthWrite: false
            })
        );
        this.limits.add(loop(around, height, line), sides);
    }

    show({ hasOrigin, hasLimits }: GuidesShown): void {
        this.origin.visible = hasOrigin;
        this.limits.visible = hasLimits;
    }

    /** Keeps the origin one size on screen. */
    resize(metersPerPixel: number): void {
        this.origin.scale.setScalar(metersPerPixel);
    }

    /** What the limits take up, when they're shown. */
    bounds(): Box3 {
        const box = new Box3();
        return this.limits.visible ? box.setFromObject(this.limits) : box;
    }

    dispose(): void {
        free(this.root);
    }
}

/** An outline this far outside another, which goes counterclockwise, and round its corners. */
export function outlineAround(
    outline: readonly [number, number][],
    reach: number
): [number, number][] {
    const count = outline.length;
    const facing = outline.map(([x, y], i) => {
        const [nextX, nextY] = outline[(i + 1) % count];
        return Math.atan2(x - nextX, nextY - y);
    });
    return outline.flatMap(([x, y], i): [number, number][] => {
        const from = facing[(i + count - 1) % count];
        const turn = Math.atan2(
            Math.sin(facing[i] - from),
            Math.cos(facing[i] - from)
        );
        // Inside a notch, the two sides meet short of its corner
        if (turn <= 0) {
            const far = reach / Math.max(Math.cos(turn / 2), 0.1);
            const angle = from + turn / 2;
            return [[x + far * Math.cos(angle), y + far * Math.sin(angle)]];
        }
        const steps = Math.ceil(turn / ARC_STEP);
        return Array.from({ length: steps + 1 }, (_, k) => {
            const angle = from + (turn * k) / steps;
            return [x + reach * Math.cos(angle), y + reach * Math.sin(angle)];
        });
    });
}

function loop(
    outline: readonly [number, number][],
    z: number,
    material: LineMaterial
): Line2 {
    const geometry = new LineGeometry();
    geometry.setPositions(
        [...outline, outline[0]].flatMap(([x, y]) => [x, y, z])
    );
    return new Line2(geometry, material);
}

function wall(
    outline: readonly [number, number][],
    height: number
): BufferGeometry {
    const corners = outline.flatMap(([x, y], i) => {
        const [nextX, nextY] = outline[(i + 1) % outline.length];
        const [a, b] = [
            [x, y, 0],
            [nextX, nextY, 0]
        ];
        const [c, d] = [
            [nextX, nextY, height],
            [x, y, height]
        ];
        return [...a, ...b, ...c, ...a, ...c, ...d];
    });
    return new BufferGeometry().setAttribute(
        "position",
        new Float32BufferAttribute(corners, 3)
    );
}

function free(group: Group): void {
    group.traverse((child) => {
        if (!(child instanceof Mesh)) return;
        const { geometry, material } = child as Mesh<BufferGeometry, Material>;
        geometry.dispose();
        material.dispose();
    });
}
