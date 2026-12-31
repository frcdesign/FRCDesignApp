import {
    BoxGeometry,
    type BufferGeometry,
    CylinderGeometry,
    ExtrudeGeometry,
    Group,
    InstancedMesh,
    Matrix4,
    Mesh,
    MeshStandardMaterial,
    Path,
    Shape,
    Vector2
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {
    type LoopPath,
    loopPath,
    pointOn
} from "../../../../skill/src/assembly/loop-path.ts";
import type { SceneLoop } from "../../../../skill/src/assembly/scene.ts";
import type { Detail } from "./detail";

/** A share of a chain's pitch, as #25 and #35 both nearly are. */
const ROLLER = 0.265;
const PIN = 0.18;
const PLATE = 0.125;
const BETWEEN_PLATES = 0.5;
/** How far a belt's cords are above the bottom of its teeth's gaps, as a share of its pitch. */
const CORD_DEPTH = 0.115;
/** How wide a belt's tooth is at its root and its tip, as a share of its pitch. */
const TOOTH_ROOT = 0.62;
const TOOTH_TIP = 0.4;
/** How far apart the points around a belt's bends are, in radians. */
const BEND = Math.PI / 32;

const INNER_LINK = 0xa3a8b0;
const OUTER_LINK = 0x7b818a;
const RUBBER = 0x212124;

/** One shape that's drawn at each of some of a loop's links. */
interface Links {
    mesh: InstancedMesh;
    /** Which link its first is, and how many on each next is. */
    from: number;
    every: number;
}

/** A belt or chain whose links go around it, in meters. */
export class LoopLinks {
    readonly object = new Group();
    private readonly links: Links[];

    private constructor(
        private readonly loop: SceneLoop,
        private readonly path: LoopPath,
        links: Links[],
        still: Mesh[]
    ) {
        this.links = links;
        this.object.add(...still, ...links.map(({ mesh }) => mesh));
        this.move(0);
    }

    /** Nothing where it can't be laid out, or is only drawn as a band. */
    static of(
        loop: SceneLoop,
        isChain: boolean,
        detail: Detail
    ): LoopLinks | undefined {
        if (detail === "low") return undefined;
        const path = loopPath(loop.wheels, loop.pitch, isChain);
        if (!path) return undefined;
        const { count } = path;
        if (!isChain) {
            const material = new MeshStandardMaterial({
                color: RUBBER,
                roughness: 0.8
            });
            const mesh = new InstancedMesh(
                toothGeometry(loop, detail),
                material,
                count
            );
            const band = new Mesh(bandGeometry(loop, path), material.clone());
            return new LoopLinks(
                loop,
                path,
                [{ mesh, from: 0, every: 1 }],
                [band]
            );
        }
        const each = [true, false].map((isInner, from): Links => {
            const material = new MeshStandardMaterial({
                color: isInner ? INNER_LINK : OUTER_LINK,
                metalness: 0.6,
                roughness: 0.42
            });
            const geometry = linkGeometry(loop, isInner, detail);
            const mesh = new InstancedMesh(geometry, material, count / 2);
            return { mesh, from, every: 2 };
        });
        return new LoopLinks(loop, path, each, []);
    }

    /** Puts its links where they are once that many have gone past, counterclockwise. */
    move(past: number): void {
        const { wheels, first } = this.loop;
        const matrix = new Matrix4();
        for (const { mesh, from, every } of this.links) {
            for (let i = 0; i < mesh.count; i++) {
                const link = first + past + from + i * every;
                const a = pointOn(wheels, this.path, link);
                const b = pointOn(wheels, this.path, link + 1);
                const [x, y] = [b.x - a.x, b.y - a.y];
                const size = Math.hypot(x, y);
                const [along, up] = [x / size, y / size];
                // X goes along it, and Y in toward its wheels
                matrix.set(
                    along * (size / this.loop.pitch),
                    -up,
                    0,
                    a.x / 1000,
                    up * (size / this.loop.pitch),
                    along,
                    0,
                    a.y / 1000,
                    0,
                    0,
                    1,
                    0,
                    0,
                    0,
                    0,
                    1
                );
                mesh.setMatrixAt(i, matrix);
            }
            mesh.instanceMatrix.needsUpdate = true;
        }
    }

    dispose(): void {
        for (const child of this.object.children) {
            const mesh = child as Mesh<BufferGeometry, MeshStandardMaterial>;
            mesh.geometry.dispose();
            mesh.material.dispose();
            if (mesh instanceof InstancedMesh) mesh.dispose();
        }
    }
}

const inMeters = (geometry: BufferGeometry) => geometry.scale(1e-3, 1e-3, 1e-3);

/** A chain's link from its pin at the origin to its next along X, in meters. */
function linkGeometry(
    { pitch, inside, width }: SceneLoop,
    isInner: boolean,
    detail: Detail
): BufferGeometry {
    const isHigh = detail === "high";
    const thick = PLATE * pitch;
    const inner = (BETWEEN_PLATES * pitch) / 2;
    const from = isInner ? inner : inner + thick;
    const plate = new ExtrudeGeometry(plateShape(pitch, inside, isHigh), {
        depth: thick,
        bevelEnabled: false,
        curveSegments: isHigh ? 8 : 3
    });
    const plates = [from, -from - thick].map((z) =>
        plate.clone().translate(0, 0, z)
    );
    const round = (radius: number, across: number) =>
        [0, pitch].map((x) =>
            new CylinderGeometry(radius, radius, across, isHigh ? 16 : 6)
                .rotateX(Math.PI / 2)
                .translate(x, 0, 0)
        );
    const pins = isInner
        ? round(ROLLER * pitch, 2 * inner)
        : round(PIN * pitch, width);
    const whole = [...plates, ...pins].map((each) => each.toNonIndexed());
    return inMeters(mergeGeometries(whole));
}

/** Round about each pin, and in high detail drawn in between them. */
function plateShape(pitch: number, half: number, isWaisted: boolean): Shape {
    const shape = new Shape();
    if (!isWaisted) {
        shape.absarc(0, 0, half, Math.PI / 2, (3 * Math.PI) / 2, false);
        shape.absarc(pitch, 0, half, -Math.PI / 2, Math.PI / 2, false);
        return shape;
    }
    const lean = Math.PI / 5;
    const waist = half * 0.72;
    shape.absarc(0, 0, half, lean, 2 * Math.PI - lean, false);
    const end = new Vector2(
        pitch - half * Math.cos(lean),
        -half * Math.sin(lean)
    );
    shape.quadraticCurveTo(pitch / 2, -waist, end.x, end.y);
    shape.absarc(pitch, 0, half, Math.PI + lean, Math.PI - lean, false);
    shape.quadraticCurveTo(
        pitch / 2,
        waist,
        half * Math.cos(lean),
        half * Math.sin(lean)
    );
    return shape;
}

/** A belt's tooth in the middle of its link, pointing in toward its wheels, in meters. */
function toothGeometry(
    { pitch, inside, width }: SceneLoop,
    detail: Detail
): BufferGeometry {
    const root = CORD_DEPTH * pitch;
    if (detail === "medium") {
        const depth = inside - root;
        return inMeters(
            new BoxGeometry(
                ((TOOTH_ROOT + TOOTH_TIP) / 2) * pitch,
                depth,
                width
            ).translate(pitch / 2, root + depth / 2, 0)
        );
    }
    const middle = pitch / 2;
    const [wide, narrow] = [TOOTH_ROOT, TOOTH_TIP].map(
        (share) => (share * pitch) / 2
    );
    const shape = new Shape();
    shape.moveTo(middle - wide, root);
    shape.lineTo(middle + wide, root);
    shape.bezierCurveTo(
        middle + narrow,
        root + (inside - root) * 0.3,
        middle + narrow,
        inside,
        middle,
        inside
    );
    shape.bezierCurveTo(
        middle - narrow,
        inside,
        middle - narrow,
        root + (inside - root) * 0.3,
        middle - wide,
        root
    );
    return inMeters(
        new ExtrudeGeometry(shape, {
            depth: width,
            bevelEnabled: false,
            curveSegments: 6
        }).translate(0, 0, -width / 2)
    );
}

/** The part of a belt behind its teeth, which looks the same as it goes around, in meters. */
function bandGeometry(loop: SceneLoop, { stretches }: LoopPath) {
    const { wheels, pitch, outside, width } = loop;
    const around = (past: number) =>
        stretches.flatMap(({ wheel, from, sweep }) => {
            const { center, radius } = wheels[wheel];
            const pieces = Math.max(1, Math.ceil(sweep / BEND));
            return Array.from({ length: pieces + 1 }, (_, i) => {
                const out = from + (sweep * i) / pieces;
                return new Vector2(
                    center[0] + (radius + past) * Math.cos(out),
                    center[1] + (radius + past) * Math.sin(out)
                );
            });
        });
    const shape = new Shape(around(outside));
    shape.holes.push(new Path(around(-CORD_DEPTH * pitch).reverse()));
    return inMeters(
        new ExtrudeGeometry(shape, {
            depth: width,
            bevelEnabled: false
        }).translate(0, 0, -width / 2)
    );
}
