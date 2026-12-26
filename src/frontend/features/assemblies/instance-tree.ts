import type { TreeNodeData } from "@mantine/core";
import type {
    AssemblyScene,
    SceneAssembly
} from "../../../../skill/src/assembly/scene.ts";

/** A row of the instance list: a part, a part's copies as one, or an assembly. */
export interface Instance extends TreeNodeData {
    label: string;
    /** What it is, beside what the file calls it. */
    detail: string;
    /** The ids of every part in it. */
    parts: string[];
    assembly?: SceneAssembly;
    children?: Instance[];
}

/** An assembly's instances as its file has them, each `value` its id. */
export function instanceTree(scene: AssemblyScene): Instance[] {
    const roots: Instance[] = [];
    const known = new Map<string, Instance>();
    const assemblies = new Map(scene.assemblies.map((each) => [each.id, each]));

    const add = (instance: Instance, folder: string) => {
        known.set(instance.value, instance);
        if (!folder) roots.push(instance);
        else (inside(folder).children ??= []).push(instance);
        return instance;
    };
    const inside = (id: string): Instance => {
        const assembly = assemblies.get(id);
        const detail = assembly?.name ?? "";
        return (
            known.get(id) ??
            add(
                { value: id, label: nameOf(id), detail, parts: [], assembly },
                folderOf(id)
            )
        );
    };

    for (const { id, entry, model } of scene.parts) {
        const detail = scene.models[model].name;
        const folder = folderOf(entry);
        const row =
            known.get(entry) ??
            add(
                { value: entry, label: nameOf(entry), detail, parts: [] },
                folder
            );
        row.parts.push(id);
        if (id !== entry) {
            (row.children ??= []).push({
                value: id,
                label: nameOf(id),
                detail,
                parts: [id]
            });
        }
        for (let each = folder; each; each = folderOf(each)) {
            inside(each).parts.push(id);
        }
    }
    return roots;
}

function folderOf(id: string): string {
    return id.slice(0, Math.max(0, id.lastIndexOf("/")));
}

function nameOf(id: string): string {
    return id.slice(id.lastIndexOf("/") + 1);
}

/** The ids of the rows whose every part is one of these. */
export function rowsWithin(
    instances: Instance[],
    parts: ReadonlySet<string>
): string[] {
    return instances.flatMap((each) => [
        ...(each.parts.every((id) => parts.has(id)) ? [each.value] : []),
        ...rowsWithin(each.children ?? [], parts)
    ]);
}
