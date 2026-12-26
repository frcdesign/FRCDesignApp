import { categoryOf, modificationOf } from "./category.ts";
import { check } from "./checks.ts";
import type { Assembly } from "./load.ts";
import type { AssemblyScene, SceneModel } from "./scene.ts";

/** `fileOf` names the file at a path, as its `AssemblyDocument` does. */
export function toScene(
    assembly: Assembly,
    fileOf: (path: string) => string
): AssemblyScene {
    const { file, parts, poses, placed } = assembly;
    const models: SceneModel[] = [];
    const indices = new Map<object, number>();
    const frames = poses.map((pose) => ({ pose, at: placed(pose) }));
    return {
        name: file.name,
        units: file.units,
        poses,
        models,
        parts: parts.map((part, i) => {
            const { id, entry, model } = part;
            let index = indices.get(model);
            if (index === undefined) {
                index = models.length;
                indices.set(model, index);
                const { name, vendor, partNumber, url, material } = model;
                const { massGrams, page: mesh } = model;
                models.push({
                    name,
                    vendor,
                    partNumber,
                    url,
                    material,
                    massGrams,
                    mesh
                });
            }
            return {
                id,
                entry: entry.id,
                category: categoryOf(part),
                modified: modificationOf(part),
                model: index,
                placed: Object.fromEntries(
                    frames.map(({ pose, at }) => {
                        const { x, y, z, origin } = at[i];
                        const meters = origin.map((value) => value / 1000);
                        return [pose, [...x, ...y, ...z, ...meters]];
                    })
                )
            };
        }),
        assemblies: assembly.assemblies.map(({ id, name, path }) => ({
            id,
            name,
            file: fileOf(path)
        })),
        report: check(assembly)
    };
}
