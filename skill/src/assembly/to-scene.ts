import { createHash } from "node:crypto";
import { dirname, relative, resolve } from "node:path";
import type { Dialog } from "../../../fs/src/cli/dialog.ts";
import { isBattery } from "./electronics.ts";
import { categoryOf, modificationOf } from "./category.ts";
import { frameOutline } from "./footprint.ts";
import { isLaterLink, isLink } from "./energy-chains.ts";
import { type Assembly, drawnOf, movedIn } from "./load.ts";
import type { Place } from "./motion.ts";
import { eachFile } from "./names.ts";
import type {
    AssemblyDocument,
    AssemblyScene,
    SceneLimits,
    SceneMount,
    SceneModel
} from "./scene.ts";
import type { PartEntry } from "./file.ts";
import { parametersOf } from "./parameters.ts";
import { labelOf } from "./report.ts";
import { MM_IN } from "./shapes.ts";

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
    fileOf: (path: string) => string,
    /** Worked out from every part of its frame, unless they're known. */
    limits = limitsOf(assembly)
): AssemblyScene {
    const { file, parts, poses, placed, isLeftOut } = assembly;
    const { motion, places } = assembly;
    const models: SceneModel[] = [];
    const dialogs: Dialog[] = [];
    const indices = new Map<string, number>();
    const frames = poses.map((pose) => ({ pose, at: placed(pose) }));
    return {
        name: file.name,
        units: file.units,
        poses,
        models,
        dialogs,
        motion: {
            ...motion,
            poses: Object.fromEntries(
                poses.map((pose) => [pose, movedIn(file, pose)])
            )
        },
        parts: parts.flatMap((part, i) => {
            // An energy chain is one part to look at
            if (isLaterLink(part)) return [];
            const { entry } = part;
            const id = isLink(part) ? entry.id : part.id;
            const model = isLink(part)
                ? { ...part.model, massGrams: part.chain.massGrams }
                : part.model;
            // Copies with connectors or a weight of their own are still one shape
            const key = JSON.stringify([model.key, model.massGrams]);
            const parameters = parametersOf(part);
            const drawnAs = JSON.stringify([
                key,
                parameters,
                model.made?.settings
            ]);
            let index = indices.get(drawnAs);
            if (index === undefined) {
                index = models.length;
                indices.set(drawnAs, index);
                const { name, vendor, partNumber, url, material } = model;
                const { massGrams, made } = model;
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
                    ...(made && {
                        made: {
                            dialog: placeOf(dialogs, made.dialog),
                            settings: made.settings,
                            feature: made.feature
                        }
                    }),
                    ...(parameters.length > 0 && { parameters }),
                    bounds: mesh.bounds,
                    mesh
                });
            }
            return {
                id,
                entry: entry.id,
                category: categoryOf(part),
                ...(isBattery(part) && { isBattery: true }),
                modified: modificationOf(part),
                on: mountsOf(entry.entry),
                model: index,
                placed: Object.fromEntries(
                    frames.flatMap(({ pose, at }) => {
                        if (isLeftOut(part, pose)) return [];
                        const { x, y, z, origin } = at[i];
                        const meters = origin.map((value) => value / 1000);
                        return [[pose, [...x, ...y, ...z, ...meters]]];
                    })
                ),
                place: isMoved(places[i]) ? places[i] : undefined
            };
        }),
        folders: eachFile(assembly).flatMap(({ file: each, folder }) =>
            Object.entries(each.folders ?? {}).map(([name, inside]) => ({
                id: folder + name,
                entries: inside.map((entry) => folder + entry)
            }))
        ),
        limits,
        assemblies: assembly.assemblies.map(({ id, name, path }) => ({
            id,
            name,
            file: fileOf(path)
        }))
    };
}

/** Its copies are each on their own, such as `Plate.bearing#2`. */
function mountsOf(entry: PartEntry): SceneMount[] {
    const names = "on" in entry ? [entry.on ?? []].flat() : [];
    return [...new Set(names.map((name) => name.split("#")[0]))].map((name) => {
        const [part, ...at] = name.split(".");
        return {
            part: labelOf(part),
            at: at.length > 0 ? at.join(".") : undefined
        };
    });
}

function placeOf(dialogs: Dialog[], dialog: Dialog): number {
    const found = dialogs.indexOf(dialog);
    return found < 0 ? dialogs.push(dialog) - 1 : found;
}

function isMoved(place: Place): boolean {
    return !("at" in place) || place.joint !== undefined;
}

export function limitsOf(assembly: Assembly): SceneLimits | undefined {
    const { limits, units } = assembly.file;
    if (!limits?.reach) return undefined;
    const meters = MM_IN[units] / 1000;
    return {
        frame: frameOutline(assembly).map(([x, y]) => [x / 1000, y / 1000]),
        reach: limits.reach * meters,
        height: limits.height && limits.height * meters
    };
}
