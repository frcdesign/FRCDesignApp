import type { AssemblyFile } from "./file.ts";
import type { Assembly, Part } from "./load.ts";

/** An assembly's file, then each inside it, with what its names start with here. */
export function eachFile({
    file,
    assemblies
}: Pick<Assembly, "file" | "assemblies">): {
    file: AssemblyFile;
    folder: string;
}[] {
    return [
        { file, folder: "" },
        ...assemblies.map(({ id, file }) => ({ file, folder: `${id}/` }))
    ];
}

/** An entry's parts, or the one copy named with `#`. */
export function partsNamed(
    { parts }: Pick<Assembly, "parts">,
    name: string
): Part[] {
    return parts.filter(({ id, entry }) => id === name || entry.id === name);
}

/** What starts the names of parts in bumpers: nothing, for a file of only bumpers. */
export function bumperFolders(assembly: Assembly): string[] {
    return eachFile(assembly)
        .filter(({ file }) => file.kind === "bumpers")
        .map(({ folder }) => folder);
}
