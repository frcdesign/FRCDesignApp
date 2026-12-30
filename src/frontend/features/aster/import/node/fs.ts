/** Files in memory, for the plugin's code to read and write in a browser. */
const files = new Map<string, Uint8Array<ArrayBuffer>>();

export function readFileSync(path: string): Uint8Array<ArrayBuffer>;
export function readFileSync(path: string, encoding: string): string;
export function readFileSync(
    path: string,
    encoding?: string
): Uint8Array<ArrayBuffer> | string {
    const bytes = files.get(path);
    if (!bytes) throw new Error(`There's no ${path}`);
    return encoding ? new TextDecoder().decode(bytes) : bytes;
}

export function writeFileSync(
    path: string,
    content: string | Uint8Array<ArrayBuffer>
): void {
    files.set(
        path,
        typeof content === "string"
            ? new TextEncoder().encode(content)
            : content
    );
}

/** What's in a folder, at any depth. */
function pathsIn(folder: string): string[] {
    const start = folder.endsWith("/") ? folder : `${folder}/`;
    return [...files.keys()].filter((path) => path.startsWith(start));
}

export function existsSync(path: string): boolean {
    return files.has(path) || pathsIn(path).length > 0;
}

/** A file, or a folder with all that's in it. */
export function rmSync(path: string): void {
    for (const each of [path, ...pathsIn(path)]) files.delete(each);
}

/** Folders are only in the names of what's in them. */
export function mkdirSync(): undefined {
    return undefined;
}

export function readdirSync(folder: string): string[] {
    const from = folder.replace(/\/$/, "").length + 1;
    return [
        ...new Set(
            pathsIn(folder).map((path) => path.slice(from).split("/")[0])
        )
    ];
}
