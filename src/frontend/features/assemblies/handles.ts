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

/** Half of an arrow's length, in pixels. */
const ARROW = 56;
const RING = 46;
const THICK = 2.5;
const HEAD = { radius: 8, length: 18 };
/** Around a ring, from its arrows to their middle. */
const HEAD_TURN = 0.3;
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

/** The points along a handle, in pixels from its middle. */
function pointsOf(type: Mover["type"]): Vec3[] {
    return Array.from({ length: SAMPLES + 1 }, (_, i) => {
        const part = i / SAMPLES;
        if (type === "slide") return [0, 0, (part * 2 - 1) * ARROW];
        const angle = part * 2 * Math.PI;
        return [RING * Math.cos(angle), RING * Math.sin(angle), 0];
    });
}

/** The handles on what's picked, one size on screen however close it is. */
export class Handles {
    readonly root = new Group();
    private shown: { handle: Handle; object: Group; at: Frame }[] = [];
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
        this.shown = handles.map((handle) => {
            const object =
                handle.type === "slide"
                    ? arrow(this.material)
                    : ring(this.material);
            object.traverse((child) => (child.renderOrder = 2));
            this.root.add(object);
            return { handle, object, at: handle.home };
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
            const { handle, object } = each;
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
            const flat = new Vector3(...at.z).cross(facing).length() * ARROW;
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
        for (const { handle, object, at } of this.shown) {
            if (!object.visible) continue;
            for (const offset of pointsOf(handle.type)) {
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

function arrow(material: Material): Group {
    const line = new Mesh(
        new CylinderGeometry(THICK, THICK, 2 * (ARROW - HEAD.length), 10),
        material
    );
    line.rotation.x = Math.PI / 2;
    const ends = [1, -1].map((way) =>
        head(
            material,
            new Vector3(0, 0, way * (ARROW - HEAD.length / 2)),
            new Vector3(0, 0, way)
        )
    );
    return new Group().add(line, ...ends);
}

function ring(material: Material): Group {
    const line = new Mesh(new TorusGeometry(RING, THICK, 8, 72), material);
    const heads = [1, -1].map((way) => {
        const angle = way * HEAD_TURN;
        const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
        return head(
            material,
            new Vector3(RING * cos, RING * sin, 0),
            new Vector3(-sin * way, cos * way, 0)
        );
    });
    return new Group().add(line, ...heads);
}
