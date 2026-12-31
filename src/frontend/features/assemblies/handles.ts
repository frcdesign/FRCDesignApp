import {
    ConeGeometry,
    CylinderGeometry,
    Group,
    type Material,
    Mesh,
    MeshBasicMaterial,
    Quaternion,
    TorusGeometry,
    Vector3
} from "three";
import {
    cross,
    dot,
    type Frame,
    pointFrom,
    scale,
    sub,
    unit,
    type Vec3,
    within
} from "../../../../skill/src/assembly/frames.ts";
import type {
    Driver,
    MotionJoint,
    Mover
} from "../../../../skill/src/assembly/motion.ts";
import { threeColor } from "./three-color";

/** What someone drags to move a part, on one of the joints that move it. */
export interface Handle {
    driver: Driver;
    type: Mover["type"];
    /** Its middle, with Z along the slide or about the turn, before the joint moved. In millimeters. */
    home: Frame;
}

/** How far an arrow goes from the middle by itself, in pixels. */
const ARROW = 56;
/** How big a ring is, and how much bigger each one around it. */
const RING = 46;
const RING_STEP = 16;
/** From the outermost ring to the arrows around it, and how long each of those is. */
const CLEAR = 12;
const STUB = 38;
const THICK = 2.5;
const HEAD = { radius: 8, length: 18 };
/** How far a ring goes each way before its arrowheads, in radians, which leaves a gap between them. */
const RING_ENDS = (3 * Math.PI) / 4;
const SAMPLES = 60;
/** Shorter than this, an arrow points at whoever's looking. */
const FLAT = 14;

/** The handle for moving a part by a joint. `middle` is the part's, before the joint moved. */
export function handleAt(
    driver: Driver,
    type: Mover["type"],
    { origin, axis }: MotionJoint,
    middle: Vec3
): Handle {
    const away = sub(middle, origin);
    const along = scale(axis, dot(away, axis));
    const out = sub(away, along);
    const x = Math.hypot(...out) > 1 ? unit(out) : acrossOf(axis);
    const y = cross(axis, x);
    const at =
        type === "slide"
            ? middle
            : pointFrom({ origin, x, y, z: axis }, [0, 0, dot(away, axis)]);
    return { driver, type, home: { origin: at, x, y, z: axis } };
}

function acrossOf(axis: Vec3): Vec3 {
    return unit(cross(axis, Math.abs(axis[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]));
}

/** What a handle's drawn between, in pixels from its middle: a ring's radius, or where an arrow starts and ends each way. */
interface Size {
    from: number;
    to: number;
}

/** Rings go around each other, and arrows start outside them, so that none is drawn over another. */
function sizesOf(handles: readonly Handle[]): Size[] {
    let next = RING;
    const rings = handles.map(({ type }) => {
        if (type !== "turn") return undefined;
        const radius = next;
        next += RING_STEP;
        return radius;
    });
    const outermost = next - RING_STEP;
    const arrow =
        next === RING
            ? { from: 0, to: ARROW }
            : { from: outermost + CLEAR, to: outermost + CLEAR + STUB };
    return rings.map((radius) =>
        radius === undefined ? arrow : { from: radius, to: radius }
    );
}

/** The points along a handle, in pixels from its middle. */
function pointsOf(type: Mover["type"], { from, to }: Size): Vec3[] {
    return Array.from({ length: SAMPLES + 1 }, (_, i) => {
        const way = (i / SAMPLES) * 2 - 1;
        if (type === "slide") {
            return [0, 0, Math.sign(way) * from + way * (to - from)];
        }
        const angle = way * (RING_ENDS + HEAD.length / to);
        return [to * Math.cos(angle), to * Math.sin(angle), 0];
    });
}

/** The handles on what's picked, one size on screen however close it is. */
export class Handles {
    readonly root = new Group();
    private shown: {
        handle: Handle;
        size: Size;
        object: Group;
        at: Frame;
    }[] = [];
    private readonly material: MeshBasicMaterial;
    private size = 1;

    constructor(color: string) {
        this.material = new MeshBasicMaterial({
            color: threeColor(color),
            // Seen through the part it moves
            depthTest: false,
            transparent: true
        });
    }

    show(handles: Handle[]): void {
        this.clear();
        const sizes = sizesOf(handles);
        this.shown = handles.map((handle, i) => {
            const size = sizes[i];
            const object =
                handle.type === "slide"
                    ? arrow(this.material, size)
                    : ring(this.material, size.to);
            object.traverse((child) => (child.renderOrder = 2));
            this.root.add(object);
            return { handle, size, object, at: handle.home };
        });
    }

    /** Puts each where its joint has moved it. `facing` is toward the camera. */
    place(
        joints: readonly Frame[],
        metersPerPixel: number,
        facing: Vector3
    ): void {
        this.size = metersPerPixel;
        for (const each of this.shown) {
            const { handle, object, size } = each;
            const at = within(joints[handle.driver.joint], handle.home);
            each.at = at;
            const { matrix } = object;
            matrix
                .makeBasis(
                    new Vector3(...at.x),
                    new Vector3(...at.y),
                    new Vector3(...at.z)
                )
                .setPosition(new Vector3(...at.origin).divideScalar(1000))
                .decompose(object.position, object.quaternion, object.scale);
            object.scale.setScalar(metersPerPixel);
            const flat =
                new Vector3(...at.z).cross(facing).length() *
                (size.to - size.from);
            object.visible = handle.type === "turn" || flat > FLAT;
        }
    }

    /** The handle closest to a pointer, and where on it, in meters. */
    near(
        [x, y]: readonly [number, number],
        toPixels: (at: Vector3) => [number, number],
        reach: number
    ): { handle: Handle; point: Vector3 } | undefined {
        let least = reach;
        let nearest: { handle: Handle; point: Vector3 } | undefined;
        for (const { handle, size, object, at } of this.shown) {
            if (!object.visible) continue;
            for (const offset of pointsOf(handle.type, size)) {
                const point = new Vector3(
                    ...pointFrom(at, scale(offset, this.size * 1000))
                ).divideScalar(1000);
                const [px, py] = toPixels(point);
                const off = Math.hypot(px - x, py - y);
                if (off >= least) continue;
                least = off;
                nearest = { handle, point };
            }
        }
        return nearest;
    }

    dispose(): void {
        this.clear();
        this.material.dispose();
    }

    private clear(): void {
        this.root.traverse((child) => {
            if (child instanceof Mesh) (child as Mesh).geometry.dispose();
        });
        this.root.clear();
        this.shown = [];
    }
}

const UP = new Vector3(0, 1, 0);

function head(material: Material, at: Vector3, toward: Vector3): Mesh {
    const mesh = new Mesh(
        new ConeGeometry(HEAD.radius, HEAD.length, 16),
        material
    );
    mesh.position.copy(at);
    mesh.quaternion.copy(new Quaternion().setFromUnitVectors(UP, toward));
    return mesh;
}

function arrow(material: Material, { from, to }: Size): Group {
    const parts = [1, -1].flatMap((way) => {
        const length = to - from - HEAD.length;
        const line = new Mesh(
            new CylinderGeometry(THICK, THICK, length, 10),
            material
        );
        line.rotation.x = Math.PI / 2;
        line.position.z = way * (from + length / 2);
        const tip = new Vector3(0, 0, way * (to - HEAD.length / 2));
        return [line, head(material, tip, new Vector3(0, 0, way))];
    });
    return new Group().add(...parts);
}

function ring(material: Material, radius: number): Group {
    const line = new Mesh(
        new TorusGeometry(radius, THICK, 8, 72, 2 * RING_ENDS),
        material
    );
    line.rotation.z = -RING_ENDS;
    const heads = [1, -1].map((way) => {
        // A straight arrowhead is on the ring at its middle
        const angle = way * (RING_ENDS + HEAD.length / 2 / radius);
        const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
        return head(
            material,
            new Vector3(radius * cos, radius * sin, 0),
            new Vector3(-sin * way, cos * way, 0)
        );
    });
    return new Group().add(line, ...heads);
}
