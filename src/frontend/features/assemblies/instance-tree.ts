import type { TreeNodeData } from "@mantine/core";
import { labelOf } from "../../../../skill/src/assembly/report.ts";
import type {
    AssemblyScene,
    SceneAssembly
} from "../../../../skill/src/assembly/scene.ts";

/** A row of the instance list: a part, a part's copies as one, an assembly or a folder. */
export interface Instance extends TreeNodeData {
    label: string;
    /** What it is, beside what the file calls it. */
    detail: string;
    /** The ids of every part in it. */
    parts: string[];
    assembly?: SceneAssembly;
    isFolder?: boolean;
    children?: Instance[];
}

/** A folder's `value`, which no part or assembly in the same place can share. */
export function folderValue(id: string): string {
    return `${id}/`;
}

/** An assembly's instances as its file has them, each `value` its id. */
export function instanceTree(scene: AssemblyScene): Instance[] {
    const roots: Instance[] = [];
    const known = new Map<string, Instance>();
    const assemblies = new Map(scene.assemblies.map((each) => [each.id, each]));

    const folders = new Map(
        scene.folders.flatMap(({ id, entries }) =>
            entries.map((entry) => [entry, folderValue(id)])
        )
    );

    const add = (instance: Instance) => {
        known.set(instance.value, instance);
        const around = aroundOf(instance.value);
        if (!around) roots.push(instance);
        else (inside(around).children ??= []).push(instance);
        return instance;
    };
    const aroundOf = (value: string) => folders.get(value) ?? above(value);
    const inside = (value: string): Instance => {
        const isFolder = value.endsWith("/");
        const id = isFolder ? value.slice(0, -1) : value;
        const assembly = assemblies.get(value);
        const label = labelOf(id);
        const detail = assembly?.name ?? "";
        return (
            known.get(value) ??
            add({
                value,
                label,
                detail: detail === label ? "" : detail,
                parts: [],
                assembly,
                isFolder
            })
        );
    };

    for (const { id, entry, model } of scene.parts) {
        const detail = scene.models[model].name;
        const row =
            known.get(entry) ??
            add({ value: entry, label: labelOf(entry), detail, parts: [] });
        row.parts.push(id);
        if (id !== entry) {
            (row.children ??= []).push({
                value: id,
                label: labelOf(id),
                detail,
                parts: [id]
            });
        }
        for (let each = aroundOf(entry); each; each = aroundOf(each)) {
            inside(each).parts.push(id);
        }
    }
    return roots;
}

/** The assembly that a part, assembly or folder is in, or an empty string. */
function above(value: string): string {
    const id = value.replace(/\/$/, "");
    return id.slice(0, Math.max(0, id.lastIndexOf("/")));
}

/** The fewest rows for some parts, each with the rows it's in, the outermost first. */
export function pathsTo(
    instances: Instance[],
    parts: ReadonlySet<string>
): string[][] {
    return instances.flatMap(({ value, parts: inside, children = [] }) =>
        // A group of one is no answer to where its part is
        children.length !== 1 && inside.every((id) => parts.has(id))
            ? [[value]]
            : pathsTo(children, parts).map((path) => [value, ...path])
    );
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
