import type {
    SceneAssembly,
    ScenePart
} from "../../../../skill/src/assembly/scene.ts";

/** The assemblies that every one of these parts, assemblies or folders is in, the closest first. */
export function assembliesAround(
    assemblies: readonly SceneAssembly[],
    ids: readonly string[]
): SceneAssembly[] {
    return assemblies
        .filter(({ id }) => ids.every((each) => each.startsWith(`${id}/`)))
        .sort((a, b) => b.id.length - a.id.length);
}

/** The ids of an assembly's parts, at any depth. */
export function partsInside(
    parts: readonly ScenePart[],
    { id }: SceneAssembly
): string[] {
    return parts
        .filter((part) => part.id.startsWith(`${id}/`))
        .map((part) => part.id);
}
