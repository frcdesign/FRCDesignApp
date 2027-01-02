import { createHash } from "node:crypto";
import { dirname, relative, resolve } from "node:path";
import { isBattery } from "./electronics.ts";
import { categoryOf, isGuess, modificationOf } from "./category.ts";
import { frameOutline } from "./footprint.ts";
import { isLaterPiece, isLink, isPiece, wholeMassOf } from "./energy-chains.ts";
import { touches } from "./floating.ts";
import {
    type Assembly,
    drawnOf,
    movedIn,
    type Part,
    startingPoseOf
} from "./load.ts";
import type { Place } from "./motion.ts";
import { plateShapeOf } from "./plate-shape.ts";
import type { RunPart } from "./runs.ts";
import { eachFile } from "./names.ts";
import type {
    AssemblyDocument,
    AssemblyScene,
    SceneLimits,
    SceneModel,
    SceneSize,
    SceneSequence
} from "./scene.ts";
import { piecePaths, touchingOn } from "./piece-path.ts";
import { sceneDrivesOf } from "./scene-drives.ts";
import { playedStops, sequenceMover, withSequences } from "./sequences.ts";
import { MM_IN } from "./shapes.ts";
import { sizesIn } from "./sizing.ts";
import { spinsOf } from "./spins.ts";
import { withSlides } from "./tensioner-slides.ts";
import { worldOf } from "./world.ts";
import { wiringOf } from "./wiring.ts";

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

/** Each two of a scene's parts that touch as it starts, by index, lower first. It can take half a minute for a whole robot. */
export function touchingIn(assembly: Assembly): [number, number][] {
    const pose = startingPoseOf(assembly.file);
    const at = assembly.placed(pose);
    const firsts = new Map<Part["entry"], number>();
    let count = 0;
    const placed = assembly.parts.flatMap((part, i) => {
        if (!isLaterPiece(part)) firsts.set(part.entry, count++);
        const isDrawn =
            !assembly.isLeftOut(part, pose) &&
            part.model.geometry.mesh.triangles.length > 0;
        return isDrawn
            ? [{ index: firsts.get(part.entry)!, world: worldOf(part, at[i]) }]
            : [];
    });
    const pairs = new Map<string, [number, number]>();
    placed.forEach((one, i) => {
        for (const other of placed.slice(0, i)) {
            const pair: [number, number] = [other.index, one.index];
            const key = pair.join();
            if (
                other.index !== one.index &&
                !pairs.has(key) &&
                touches(one.world, other.world)
            ) {
                pairs.set(key, pair);
            }
        }
    });
    return [...pairs.values()];
}

/** `fileOf` names the file at a path, as its `AssemblyDocument` does. */
export function toScene(
    assembly: Assembly,
    fileOf: (path: string) => string
): AssemblyScene {
    const { file, parts, poses, placed, isLeftOut } = assembly;
    const slid = withSlides(assembly);
    const { slides } = slid;
    const { motion, places } = withSequences(assembly, slid);
    const models: SceneModel[] = [];
    const indices = new Map<string, number>();
    const { trains, spins, loops } = spinsOf(assembly, slides);
    const frames = poses.map((pose) => ({ pose, at: placed(pose) }));
    const paths = new Map(
        piecePaths(assembly).map((path) => [path.sequence, path])
    );
    const sequences = assembly.sequences.map(
        (sequence): SceneSequence => ({
            name: sequence.name,
            mover: sequenceMover(sequence.name),
            steps: sequence.steps.map(({ pose }) => pose),
            stops: playedStops(assembly, sequence),
            piece: sequence.piece && {
                part: sequence.piece.part.id,
                shownBy: sequence.piece.shownBy,
                touching: touchingOn(paths.get(sequence.name)!)
            }
        })
    );
    return {
        name: file.name,
        units: file.units,
        poses,
        ...(sequences.length && { sequences }),
        models,
        motion: {
            ...motion,
            poses: Object.fromEntries(
                poses.map((pose) => [pose, movedIn(file, pose)])
            )
        },
        parts: parts.flatMap((part, i) => {
            // An energy chain or rope is one part to look at
            if (isPiece(part) && part.index > 0) return [];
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
        drives: sceneDrivesOf(assembly),
        folders: eachFile(assembly).flatMap(({ file: each, folder }) =>
            Object.entries(each.folders ?? {}).map(([name, inside]) => ({
                id: folder + name,
                entries: inside.map((entry) => folder + entry)
            }))
        ),
        sizes: sceneSizesOf(assembly, fileOf),
        startingPose: assembly.file.startingPose,
        shownPose: assembly.file.shownPose,
        wiring: wiringOf(assembly),
        limits: limitsOf(assembly),
        assemblies: assembly.assemblies.map(({ id, name, path }) => ({
            id,
            name,
            file: fileOf(path)
        }))
    };
}

function sceneSizesOf(
    assembly: Assembly,
    fileOf: (path: string) => string
): SceneSize[] | undefined {
    const sizes = sizesIn(assembly).map(({ size, sets }): SceneSize => {
        const { path, name, value, unit, formula, why, step } = size;
        // How far something goes doesn't change what it is or where
        const shaped = sets.filter(
            ({ isPart, field }) => isPart && field[0] !== "moves"
        );
        return {
            id: `${fileOf(path)} ${name}`,
            name,
            value,
            unit,
            formula,
            why,
            step,
            sets: [...new Set(shaped.map(({ id }) => id))]
        };
    });
    return sizes.length ? sizes : undefined;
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
