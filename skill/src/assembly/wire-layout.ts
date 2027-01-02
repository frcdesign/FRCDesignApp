/** Where an assembly's wires are held, and what there is to run more on, for the viewer's electrical view. */
import { isCable } from "./cables.ts";
import { categoryOf } from "./category.ts";
import { FINDS_WAY, type PartEntry } from "./file.ts";
import { dot, type Vec3 } from "./frames.ts";
import type { Assembly, Part } from "./load.ts";
import { isMotor } from "./motors.ts";
import { eachFile, partsNamed } from "./names.ts";
import { plateShapeOf } from "./plate-shape.ts";
import type {
    SceneBoard,
    SceneTie,
    SceneWirePath,
    SceneWiring
} from "./scene.ts";
import { near, worldOf } from "./world.ts";

/** An imported part is a plate to run wires on from this large and up to this thick, in square millimeters and millimeters. */
const LEAST_AREA = 6000;
const THICKEST = 13;
/** How far electronics can stand off what they're on, in millimeters. */
const STANDS_OFF = 10;

/** A motor, or a swerve module with two. What one is bolted to is rarely what its wires run on. */
export function isDriven(part: Part): boolean {
    return (
        isMotor(part) || /^(blockSwerves|swerves)\//.test(part.model.part ?? "")
    );
}

export type WireLayout = Required<
    Pick<SceneWiring, "boards" | "paths" | "ties" | "unreached">
>;

export function wireLayoutOf(
    assembly: Assembly,
    devices: readonly Part[]
): WireLayout {
    const ties = tiesIn(assembly);
    const paths = (assembly.wirePaths?.paths ?? []).map(
        ({ id, on, line, wires, places }): SceneWirePath => ({
            id,
            ...on,
            line: line.map(inMeters),
            wires,
            places
        })
    );
    const held = new Set([...ties, ...paths].flatMap(({ part }) => part ?? []));
    const at = assembly.placed("start");
    const boxOf = (part: Part) =>
        worldOf(part, at[assembly.parts.indexOf(part)]);
    const mounted = devices
        .filter((part) => !isDriven(part))
        .map((part) => {
            const [least, most] = boxOf(part).box;
            const grown = (by: number) => (value: number) => value + by;
            return {
                box: [
                    least.map(grown(-STANDS_OFF)) as Vec3,
                    most.map(grown(STANDS_OFF)) as Vec3
                ] as [Vec3, Vec3]
            };
        });
    const boards = assembly.parts.flatMap((part): SceneBoard[] => {
        const board = devices.includes(part) ? undefined : boardOf(part);
        if (!board) return [];
        const isUsed =
            held.has(part.id) ||
            mounted.some((device) => near(device, boxOf(part)));
        return [{ ...board, ...(isUsed && { isUsed }) }];
    });
    return {
        boards,
        paths,
        ties,
        unreached: (assembly.wirePaths?.unreached ?? []).map(({ id }) => id)
    };
}

/** What a wire path can be drawn on, as `surfaceOf` takes it. */
function boardOf(part: Part): SceneBoard | undefined {
    const { entry } = part.entry;
    const shape = "shape" in entry ? entry.shape : undefined;
    if (shape === "tube") return { part: part.id };
    const flat =
        shape === undefined && categoryOf(part) !== "cots"
            ? plateShapeOf(part.model.geometry.mesh)
            : undefined;
    const isPlate =
        shape === "plate" ||
        (flat && flat.area >= LEAST_AREA && flat.thickness <= THICKEST);
    if (!isPlate) return undefined;
    const top: Vec3 = flat?.normal ?? [0, 0, 1];
    const { triangles } = part.model.geometry.mesh;
    let [low, high] = [Infinity, -Infinity];
    for (let i = 0; i < triangles.length; i += 3) {
        const own = dot(
            [triangles[i], triangles[i + 1], triangles[i + 2]],
            top
        );
        low = Math.min(low, own);
        high = Math.max(high, own);
    }
    return { part: part.id, top, heights: [low / 1000, high / 1000] };
}

/** Every zip tie that a wire is through. */
function tiesIn(assembly: Assembly): SceneTie[] {
    const ties = new Map<string, SceneTie>();
    for (const { file, folder } of eachFile(assembly)) {
        for (const [name, { through = [] }] of Object.entries(
            file.cables ?? {}
        )) {
            for (const reference of through) {
                if (reference === FINDS_WAY) continue;
                const id = folder + reference;
                const known = ties.get(id);
                if (known) known.wires.push(folder + name);
                else {
                    const tie = tieAt(assembly, id);
                    if (tie) ties.set(id, { ...tie, wires: [folder + name] });
                }
            }
        }
    }
    return [...ties.values()];
}

/** None where it's a hole or an energy chain. */
function tieAt(
    assembly: Assembly,
    id: string
): Omit<SceneTie, "wires"> | undefined {
    const [on, connector] = id.split(".");
    if (!connector) return undefined;
    const [part] = partsNamed(assembly, on);
    if (!part || isCable(part)) return undefined;
    const [word, copy] = connector.split("#");
    const entry = part.entry.entry as PartEntry & {
        ties?: Record<string, unknown>;
        holes?: Record<string, unknown>;
    };
    const isHole =
        !entry.ties?.[word] &&
        (entry.connectors?.[word]?.hole ?? entry.holes?.[word]);
    const at = part.model.connectors.get(word)?.at(Number(copy ?? 1) - 1);
    if (isHole || !at) return undefined;
    return {
        id,
        part: part.id,
        at: inMeters(at.origin),
        along: at.x,
        out: at.z
    };
}

function inMeters(point: Vec3): Vec3 {
    return point.map((value) => Number((value / 1000).toFixed(5))) as Vec3;
}
