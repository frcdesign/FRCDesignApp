/** Stands in for `node:fs` in the browser, over a robot's files held in memory; see `scripts/node-in-browser.ts`. */
const files = new Map<string, Uint8Array<ArrayBuffer>>();

export function writeFileSync(
    path: string,
    data: Uint8Array<ArrayBuffer> | string
): void {
    files.set(
        path,
        typeof data === "string" ? new TextEncoder().encode(data) : data
    );
}

export function readFileSync(path: string): Uint8Array<ArrayBuffer>;
export function readFileSync(path: string, encoding: "utf8" | "utf-8"): string;
export function readFileSync(path: string, encoding?: string) {
    const bytes = files.get(path);
    if (!bytes) throw new Error(`There's no file ${path}`);
    return encoding ? new TextDecoder().decode(bytes) : bytes;
}

export function existsSync(path: string): boolean {
    return (
        files.has(path) ||
        [...files.keys()].some((each) => isInside(each, path))
    );
}

export function readdirSync(folder: string): string[] {
    return [
        ...new Set(
            [...files.keys()]
                .filter((each) => isInside(each, folder))
                .map((each) => each.slice(folder.length + 1).split("/")[0])
        )
    ];
}

function isInside(path: string, folder: string): boolean {
    return path.startsWith(`${folder}/`);
}
