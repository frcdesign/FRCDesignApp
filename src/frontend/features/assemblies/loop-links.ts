import {
    BoxGeometry,
    type BufferGeometry,
    CylinderGeometry,
    EdgesGeometry,
    ExtrudeGeometry,
    Group,
    InstancedMesh,
    LineBasicMaterial,
    LineSegments,
    MathUtils,
    Matrix4,
    Mesh,
    MeshStandardMaterial,
    Path,
    Shape,
    Vector2,
    Vector3
} from "three";
import {
    mergeGeometries,
    toCreasedNormals
} from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {
    linksTo,
    type LoopPath,
    loopPath,
    type LoopWheel,
    nearestOn,
    pointOn
} from "../../../../skill/src/assembly/loop-path.ts";
import type { SceneLoop } from "../../../../skill/src/assembly/scene.ts";
import { BEHIND_EDGES, EDGE_COLOR } from "../generated-parts/part-object";
import type { Detail } from "./detail";

/** A share of a chain's pitch, as #25 and #35 both nearly are. */
const ROLLER = 0.265;
const PIN = 0.18;
const PLATE = 0.125;
const BETWEEN_PLATES = 0.5;
/** How far a belt's teeth stick out, as a share of its pitch, as HTD, GT2 and RT25 all nearly do. */
const TOOTH_DEPTH = 0.38;
/** How wide a belt's tooth is at its root and its tip, as a share of its pitch. */
const TOOTH_ROOT = 0.62;
const TOOTH_TIP = 0.48;
/** How far apart the points around a belt's bends are, in radians. */
const BEND = Math.PI / 32;

/** Faces that meet at more than this, in degrees, have an edge between them. */
const SHARP = 35;
const STEEL = 0x8c9199;
const RUBBER = 0x2b2b2f;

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
    private readonly links: Links[] = [];
    /** What's behind a belt's teeth, or all of a loop with no links drawn. */
    private readonly band: Mesh | undefined;
    private wheels: readonly LoopWheel[];
    /** Between which of its links an inline tensioner is, at the start. */
    private readonly gap: [number, number] | undefined;
    /** That, and wherever else it stops and starts again. */
    private readonly gaps: [number, number][];
    private slid = 0;
    private past = 0;

    private constructor(
        private readonly loop: SceneLoop,
        private readonly isChain: boolean,
        detail: Detail,
        private path: LoopPath
    ) {
        this.wheels = loop.wheels;
        const { count } = path;
        if (isChain && detail !== "low") {
            this.links = [true, false].map((isInner, from): Links => {
                const material = new MeshStandardMaterial({
                    color: STEEL,
                    roughness: 0.42,
                    ...BEHIND_EDGES
                });
                const geometry = linkGeometry(loop, isInner, detail);
                const mesh = new InstancedMesh(geometry, material, count / 2);
                return { mesh, from, every: 2 };
            });
        } else if (loop.joined ?? loop.breaks) {
            // Its gaps move, which a band's can't
            const material = new MeshStandardMaterial({
                color: STEEL,
                roughness: 0.42,
                ...BEHIND_EDGES
            });
            const mesh = new InstancedMesh(
                blockGeometry(loop),
                material,
                count
            );
            this.links = [{ mesh, from: 0, every: 1 }];
        } else {
            const material = new MeshStandardMaterial({
                color: isChain ? STEEL : RUBBER,
                roughness: 0.8,
                ...BEHIND_EDGES
            });
            this.band = new Mesh(this.bandGeometry(), material);
            this.object.add(this.band);
            if (detail !== "low") {
                const geometry = toothGeometry(loop, detail);
                const mesh = new InstancedMesh(
                    geometry,
                    material.clone(),
                    count
                );
                this.links = [{ mesh, from: 0, every: 1 }];
            }
        }
        for (const { mesh } of this.links) {
            this.object.add(mesh);
            if (isChain && detail !== "low") this.object.add(edgesOn(mesh));
        }
        const gapOf = (
            ends: Pick<NonNullable<SceneLoop["joined"]>, "from" | "to">
        ): [number, number] => {
            const [from, to] = [ends.from, ends.to]
                .map(this.linksAt)
                .sort((a, b) => a - b);
            return to - from < count / 2 ? [from, to] : [to, from + count];
        };
        const { joined, breaks = [] } = loop;
        this.gap = joined && gapOf(joined);
        this.gaps = [...(this.gap ? [this.gap] : []), ...breaks.map(gapOf)];
        this.lay();
    }

    /** Nothing where it can't be laid out. */
    static of(
        loop: SceneLoop,
        isChain: boolean,
        detail: Detail
    ): LoopLinks | undefined {
        const path = loopPath(loop.wheels, loop.pitch, isChain);
        return path && new LoopLinks(loop, isChain, detail, path);
    }

    private readonly linksAt = (at: readonly [number, number]) =>
        nearestOn(this.wheels, this.path, at)?.links ?? 0;

    /** Puts it where it is once that many links have gone past, counterclockwise, and its idler has slid by an amount. */
    move(past: number, slid = 0): void {
        const { slides, wheels, pitch } = this.loop;
        const hasSlid = slides !== undefined && slid !== this.slid;
        if (!hasSlid && past === this.past) return;
        this.past = past;
        if (hasSlid) {
            this.slid = slid;
            const idler = wheels[wheels.length - 1];
            const [x, y] = idler.center;
            const [byX, byY] = slides.by;
            this.wheels = [
                ...wheels.slice(0, -1),
                { ...idler, center: [x + byX * slid, y + byY * slid] }
            ];
            this.path =
                loopPath(this.wheels, pitch, this.isChain, this.path.count) ??
                this.path;
            if (this.band) {
                this.band.geometry.dispose();
                this.band.geometry = this.bandGeometry();
            }
        }
        this.lay();
    }

    /** What going around that far does to an inline tensioner, in the loop's axes. */
    joinedBy(): Matrix4 {
        if (!this.gap) return new Matrix4();
        const middle = (this.gap[0] + this.gap[1]) / 2;
        const at = (links: number) => {
            const { x, y, out } = pointOn(this.wheels, this.path, links);
            return new Matrix4()
                .makeRotationZ(out)
                .setPosition(x / 1000, y / 1000, 0);
        };
        return at(middle + this.past).multiply(at(middle).invert());
    }

    private lay(): void {
        const { wheels, path, past, isChain } = this;
        const { fits, pitch } = this.loop;
        const fit =
            (fits && linksTo(wheels, path, fits.wheel, fits.angle)) ?? 0;
        // A chain's pins are at the ends of its links, and a belt's teeth in the middle of theirs
        const first = isChain ? fit : fit - 0.5;
        const matrix = new Matrix4();
        for (const { mesh, from, every } of this.links) {
            for (let i = 0; i < mesh.count; i++) {
                const link = first + from + i * every;
                if (this.isInGap(link + 0.5)) {
                    mesh.setMatrixAt(i, matrix.makeScale(0, 0, 0));
                    continue;
                }
                const a = pointOn(wheels, path, link + past);
                const b = pointOn(wheels, path, link + past + 1);
                const [x, y] = [b.x - a.x, b.y - a.y];
                const size = Math.hypot(x, y);
                const long = size / pitch;
                const [along, up] = [x / size, y / size];
                // X goes along it, and Y in toward its wheels
                matrix
                    .makeBasis(
                        new Vector3(along * long, up * long, 0),
                        new Vector3(-up, along, 0),
                        new Vector3(0, 0, 1)
                    )
                    .setPosition(a.x / 1000, a.y / 1000, 0);
                mesh.setMatrixAt(i, matrix);
            }
            mesh.instanceMatrix.needsUpdate = true;
            // What's clicked and fitted is found by these
            mesh.boundingSphere = null;
            mesh.boundingBox = null;
        }
    }

    private isInGap(link: number): boolean {
        const { count } = this.path;
        return this.gaps.some(
            ([from, to]) =>
                (((link - from) % count) + count) % count < to - from
        );
    }

    private bandGeometry(): BufferGeometry {
        return bandAround(this.loop, this.wheels, this.path);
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

/** The edges of each of a mesh's instances, which three.js draws of lines too if they say they're one. */
function edgesOn({ geometry, instanceMatrix, count }: InstancedMesh) {
    // three.js takes points closer than a tenth of a unit for one
    const inMillimeters = geometry.clone().scale(1e3, 1e3, 1e3);
    const edges = new LineSegments(
        inMeters(new EdgesGeometry(inMillimeters, SHARP)),
        new LineBasicMaterial({ color: EDGE_COLOR })
    );
    // Its shape alone, at the middle, isn't where any of it is
    edges.frustumCulled = false;
    edges.raycast = () => undefined;
    edges.userData.isInstanced = true;
    return Object.assign(edges, {
        isInstancedMesh: true,
        instanceMatrix,
        instanceColor: null,
        morphTexture: null,
        count
    });
}

const inMeters = <T extends BufferGeometry>(geometry: T): T =>
    geometry.scale(1e-3, 1e-3, 1e-3);

/** All of a link that a plain chain shows, from its pin at the origin along X, in meters. */
function blockGeometry({
    pitch,
    inside,
    outside,
    width
}: SceneLoop): BufferGeometry {
    return inMeters(
        new BoxGeometry(pitch, inside + outside, width).translate(
            pitch / 2,
            (inside - outside) / 2,
            0
        )
    );
}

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
        curveSegments: isHigh ? 16 : 6
    });
    const plates = [from, -from - thick].map((z) =>
        plate.clone().translate(0, 0, z)
    );
    const round = (radius: number, across: number) =>
        [0, pitch].map((x) =>
            new CylinderGeometry(radius, radius, across, isHigh ? 24 : 12)
                .rotateX(Math.PI / 2)
                .translate(x, 0, 0)
        );
    const pins = isInner
        ? round(ROLLER * pitch, 2 * inner)
        : round(PIN * pitch, width);
    const whole = [...plates, ...pins].map((each) => each.toNonIndexed());
    return inMeters(
        toCreasedNormals(mergeGeometries(whole), MathUtils.degToRad(SHARP))
    );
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
    { pitch, inside, width: whole }: SceneLoop,
    detail: Detail
): BufferGeometry {
    // Into the band behind it, and a hair narrower, so that no two faces are in one place
    const root = inside * 0.8;
    const tip = inside + TOOTH_DEPTH * pitch;
    const width = whole * 0.98;
    if (detail === "medium") {
        const depth = tip - root;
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
        root + (tip - root) * 0.3,
        middle + narrow,
        tip,
        middle,
        tip
    );
    shape.bezierCurveTo(
        middle - narrow,
        tip,
        middle - narrow,
        root + (tip - root) * 0.3,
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

/** All of a loop, which looks the same as it goes around, in meters. */
function bandAround(
    { inside, outside, width }: SceneLoop,
    wheels: readonly LoopWheel[],
    { stretches }: LoopPath
): BufferGeometry {
    const around = (past: number) =>
        stretches.flatMap(({ wheel, from, sweep }) => {
            const { center, radius, isOutside } = wheels[wheel];
            const reach = (isOutside ? -radius : radius) + past;
            const pieces = Math.max(1, Math.ceil(Math.abs(sweep) / BEND));
            return Array.from({ length: pieces + 1 }, (_, i) => {
                const out = from + (sweep * i) / pieces;
                return new Vector2(
                    center[0] + reach * Math.cos(out),
                    center[1] + reach * Math.sin(out)
                );
            });
        });
    const shape = new Shape(around(outside));
    shape.holes.push(new Path(around(-inside).reverse()));
    return inMeters(
        new ExtrudeGeometry(shape, {
            depth: width,
            bevelEnabled: false
        }).translate(0, 0, -width / 2)
    );
}
