import { createHash } from "node:crypto";
import { dirname, relative, resolve } from "node:path";
import { isBattery } from "./electronics.ts";
import { categoryOf, isGuess, modificationOf } from "./category.ts";
import { frameOutline } from "./footprint.ts";
import { isLaterPiece, isLink, isPiece, wholeMassOf } from "./energy-chains.ts";
import { type Assembly, drawnOf, movedIn, type Part } from "./load.ts";
import type { Place } from "./motion.ts";
import { plateShapeOf } from "./plate-shape.ts";
import type { RunPart } from "./runs.ts";
import { eachFile } from "./names.ts";
import type {
    AssemblyDocument,
    AssemblyScene,
    SceneLimits,
    SceneModel
} from "./scene.ts";
import { MM_IN } from "./shapes.ts";
import { spinsOf } from "./spins.ts";
import { withSlides } from "./tensioner-slides.ts";

/** Names files by their path from the top assembly's folder. */
export function fileNamer(top: string): (path: string) => string {
    const folder = dirname(resolve(top));
    return (path) => relative(folder, path).replaceAll("\\", "/");
}

/** The top assembly, then each inside it, once. */
export function documentsOf(
    assembly: Assembly,
    top: string
): (AssemblyDocument & { path: string })[] {
    const fileOf = fileNamer(top);
    return [
        { name: assembly.file.name, path: resolve(top) },
        ...assembly.assemblies
    ]
        .map(({ name, path }) => ({ file: fileOf(path), name, path }))
        .filter(
            (each, i, all) =>
                all.findIndex(({ file }) => file === each.file) === i
        );
}

/** `fileOf` names the file at a path, as its `AssemblyDocument` does. */
export function toScene(
    assembly: Assembly,
    fileOf: (path: string) => string
): AssemblyScene {
    const { file, parts, poses, placed, isLeftOut } = assembly;
    const { motion, places, slides } = withSlides(assembly);
    const models: SceneModel[] = [];
    const indices = new Map<string, number>();
    const { trains, spins, loops } = spinsOf(assembly, slides);
    const frames = poses.map((pose) => ({ pose, at: placed(pose) }));
    return {
        name: file.name,
        units: file.units,
        poses,
        models,
        motion: {
            ...motion,
            poses: Object.fromEntries(
                poses.map((pose) => [pose, movedIn(file, pose)])
            )
        },
        parts: parts.flatMap((part, i) => {
            // An energy chain or rope is one part to look at
            if (isLaterPiece(part)) return [];
            const { entry } = part;
            const id = isLink(part) ? entry.id : part.id;
            const model = isPiece(part)
                ? { ...part.model, massGrams: wholeMassOf(part) }
                : part.model;
            // Copies with connectors or a weight of their own are still one shape
            const key = JSON.stringify([model.key, model.massGrams]);
            let index = indices.get(key);
            if (index === undefined) {
                index = models.length;
                indices.set(key, index);
                const { name, vendor, partNumber, url, material } = model;
                const { massGrams } = model;
                const { page: mesh } = drawnOf(model);
                models.push({
                    name,
                    shape: createHash("sha256")
                        .update(key)
                        .digest("hex")
                        .slice(0, 16),
                    vendor,
                    partNumber,
                    url,
                    material,
                    massGrams,
                    plate:
                        categoryOf(part) === "cots"
                            ? undefined
                            : plateShapeOf(model.geometry.mesh),
                    bounds: mesh.bounds,
                    mesh
                });
            }
            return {
                id,
                entry: entry.id,
                category: categoryOf(part),
                ...(isGuess(part) && { isGuess: true }),
                ...(isBattery(part) && { isBattery: true }),
                modified: modificationOf(part),
                model: index,
                placed: Object.fromEntries(
                    frames.flatMap(({ pose, at }) => {
                        if (isLeftOut(part, pose)) return [];
                        const { x, y, z, origin } = at[i];
                        const meters = origin.map((value) => value / 1000);
                        return [[pose, [...x, ...y, ...z, ...meters]]];
                    })
                ),
                place: isMoved(places[i]) ? places[i] : undefined,
                spin: spins.get(part),
                run: isRun(part)
                    ? {
                          type: part.run.type,
                          around: part.around.map(({ part }) => part.id),
                          loop: loops.get(part)
                      }
                    : undefined
            };
        }),
        trains,
        folders: eachFile(assembly).flatMap(({ file: each, folder }) =>
            Object.entries(each.folders ?? {}).map(([name, inside]) => ({
                id: folder + name,
                entries: inside.map((entry) => folder + entry)
            }))
        ),
        startingPose: assembly.file.startingPose,
        shownPose: assembly.file.shownPose,
        limits: limitsOf(assembly),
        assemblies: assembly.assemblies.map(({ id, name, path }) => ({
            id,
            name,
            file: fileOf(path)
        }))
    };
}

function isRun(part: Part): part is RunPart {
    return "run" in part;
}

function isMoved(place: Place): boolean {
    return !("at" in place) || place.joint !== undefined;
}

function limitsOf(assembly: Assembly): SceneLimits | undefined {
    const { limits, units } = assembly.file;
    if (!limits?.reach) return undefined;
    const meters = MM_IN[units] / 1000;
    return {
        frame: frameOutline(assembly).map(([x, y]) => [x / 1000, y / 1000]),
        reach: limits.reach * meters,
        height: limits.height && limits.height * meters
    };
}
